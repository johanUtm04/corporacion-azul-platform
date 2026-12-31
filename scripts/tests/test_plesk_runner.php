<?php

/**
 * End-to-end sandbox test for scripts/deploy/plesk_runner.php.
 *
 * Simulates HelioHost layout locally:
 *   - Builds a real production Laravel tree via composer install --no-dev in temp.
 *   - Runs deploy-runner.php from inside a fake app root (with sentinel .env,
 *     uploads, sessions and logs that must never be overwritten or deleted).
 *   - Verifies Deploy #1, Deploy #2 (stale cleanup + content overwrite + dedup),
 *     and a tampered archive failure (atomic pre-check + safe public error JSON).
 *
 * Run from repository root (local dev machine with exec/proc_open allowed):
 *   php -d extension=zip -d opcache.enable_cli=0 scripts/tests/test_plesk_runner.php
 */

declare(strict_types=1);

$repoRoot = dirname(__DIR__, 2);
$runnerSourcePath = $repoRoot . '/scripts/deploy/plesk_runner.php';
$builderScript = $repoRoot . '/scripts/deploy/build_backend_release.py';
$backendSource = $repoRoot . '/backend';

$zipProbe = runProcess([PHP_BINARY, '-r', 'echo extension_loaded("zip") ? "yes" : "no";']);
$phpBaseArgs = [PHP_BINARY, '-d', 'opcache.enable_cli=0'];
if (trim($zipProbe['stdout']) !== 'yes') {
    if (DIRECTORY_SEPARATOR === '\\' && ! is_file(dirname(PHP_BINARY) . '/ext/php_zip.dll')) {
        fwrite(STDERR, "PHP zip extension is not available. Install/enable php_zip.\n");
        exit(2);
    }
    $phpBaseArgs[] = '-d';
    $phpBaseArgs[] = 'extension=zip';
}

$failures = 0;

function check(bool $condition, string $message): void
{
    global $failures;
    if ($condition) {
        echo "  PASS {$message}\n";
    } else {
        $failures++;
        echo "  FAIL {$message}\n";
    }
}

/** Run a process via proc_open (local test harness only — never in runner).
 *  Redirect stdout/stderr directly to files to avoid pipe-buffer deadlocks. */
function runProcess(array $command, ?string $cwd = null): array
{
    $outFile = tempnam(sys_get_temp_dir(), 'caz-out-');
    $errFile = tempnam(sys_get_temp_dir(), 'caz-err-');
    $nullDevice = DIRECTORY_SEPARATOR === '\\' ? 'NUL' : '/dev/null';

    $descriptors = [
        0 => ['file', $nullDevice, 'r'],
        1 => ['file', $outFile, 'w'],
        2 => ['file', $errFile, 'w'],
    ];

    try {
        $proc = proc_open($command, $descriptors, $pipes, $cwd);
        if (! is_resource($proc)) {
            throw new RuntimeException('Failed to start process: ' . implode(' ', $command));
        }

        $code = proc_close($proc);
        $stdout = (string) file_get_contents($outFile);
        $stderr = (string) file_get_contents($errFile);
    } finally {
        @unlink($outFile);
        @unlink($errFile);
    }

    return ['code' => $code, 'stdout' => $stdout, 'stderr' => $stderr];
}

function readJsonFile(string $path): ?array
{
    if (! is_file($path)) {
        return null;
    }
    $raw = file_get_contents($path);
    if (! is_string($raw)) {
        return null;
    }
    $decoded = json_decode($raw, true);
    return is_array($decoded) ? $decoded : null;
}

function rrmdir(string $dir): void
{
    if (! is_dir($dir)) {
        return;
    }
    $it = new RecursiveIteratorIterator(
        new RecursiveDirectoryIterator($dir, FilesystemIterator::SKIP_DOTS),
        RecursiveIteratorIterator::CHILD_FIRST
    );
    foreach ($it as $item) {
        if ($item->isDir() && ! $item->isLink()) {
            @rmdir($item->getPathname());
        } else {
            @unlink($item->getPathname());
        }
    }
    for ($i = 0; $i < 5; $i++) {
        if (@rmdir($dir)) {
            return;
        }
        usleep(200000);
    }
}



function copyTreeRecursive(string $base, string $current, string $dstCurrent, callable $skip): void
{
    foreach (scandir($current) as $item) {
        if ($item === '.' || $item === '..') {
            continue;
        }
        $from = $current . '/' . $item;
        $rel = substr($from, strlen($base) + 1);
        $to = $dstCurrent . '/' . $item;
        if ($skip($rel)) {
            continue;
        }
        if (is_dir($from) && ! is_link($from)) {
            if (! is_dir($to)) {
                mkdir($to, 0755, true);
            }
            copyTreeRecursive($base, $from, $to, $skip);
        } elseif (is_file($from)) {
            copy($from, $to);
        }
    }
}

$startedAt = microtime(true);

// 1. Static guarantee: runner must never call disabled PHP execution functions.
echo "\n[1] Static checks on plesk_runner.php\n";
$code = file_get_contents($runnerSourcePath);
$tokens = token_get_all($code);
$forbiddenFns = ['proc_open', 'exec', 'shell_exec', 'system', 'passthru', 'popen'];
$foundCalls = [];
$count = count($tokens);
for ($i = 0; $i < $count; $i++) {
    $t = $tokens[$i];
    if (is_array($t) && $t[0] === T_STRING && in_array(strtolower($t[1]), $forbiddenFns, true)) {
        // Look ahead for '(' and behind for non-method access.
        $j = $i + 1;
        while ($j < $count && is_array($tokens[$j]) && $tokens[$j][0] === T_WHITESPACE) {
            $j++;
        }
        $k = $i - 1;
        while ($k >= 0 && is_array($tokens[$k]) && $tokens[$k][0] === T_WHITESPACE) {
            $k--;
        }
        $prev = $k >= 0 ? $tokens[$k] : null;
        $isMethodOrStatic = is_array($prev) && in_array($prev[0], [T_OBJECT_OPERATOR, T_DOUBLE_COLON], true);
        if (! $isMethodOrStatic && isset($tokens[$j]) && $tokens[$j] === '(') {
            $foundCalls[] = $t[1] . ' at line ' . $t[2];
        }
    }
}
check($foundCalls === [], 'plesk_runner.php contains zero calls to exec/proc_open/shell_exec/system/passthru/popen' . ($foundCalls ? ' (' . implode(', ', $foundCalls) . ')' : ''));

$sandbox = sys_get_temp_dir() . '/caz-plesk-runner-test-' . bin2hex(random_bytes(4));
echo "\nSandbox: {$sandbox}\n";

rrmdir($sandbox);
mkdir($sandbox, 0755, true);
$src = $sandbox . '/src';
$live = $sandbox . '/live';
mkdir($src, 0755, true);
mkdir($live, 0755, true);

try {
    // Build clean source copy without local .env, vendor, node_modules.
    copyTreeRecursive($backendSource, $backendSource, $src, function (string $rel): bool {
        $top = explode('/', str_replace('\\', '/', $rel))[0];
        return in_array($top, ['vendor', 'node_modules', '.git'], true)
            || $rel === '.env'
            || str_starts_with($rel, 'storage/logs/laravel.log');
    });

    copy($src . '/.env.example', $src . '/.env');
    // Test-only files to verify lifecycle behavior.
    file_put_contents($src . '/public/stale-in-v1-only.txt', "only-in-v1\n");

    // Locate composer.phar for prod install.
    $composerPhar = getenv('COMPOSER_PHAR') ?: 'C:\\laragon\\bin\\composer\\composer.phar';
    if (! is_file($composerPhar)) {
        throw new RuntimeException('Set COMPOSER_PHAR to composer.phar path for local test.');
    }

    echo "\n[2] composer install --no-dev in isolated source directory\n";
    $installArgs = [
        ...$phpBaseArgs,
        $composerPhar,
        'install',
        '--working-dir=' . $src,
        '--no-dev',
        '--prefer-dist',
        '--optimize-autoloader',
        '--no-interaction',
        '--no-progress',
    ];
    $res = runProcess($installArgs, $src);
    if ($res['code'] !== 0) {
        echo $res['stdout'] . "\n" . $res['stderr'] . "\n";
        throw new RuntimeException('composer install failed');
    }
    check(! is_dir($src . '/vendor/phpunit'), 'Production vendor install excludes phpunit (dev packages)');

    // Set up live directory with pre-existing server state (sentinels).
    echo "\n[3] Preparing simulated HelioHost app root with server state\n";
    $sentinelEnv = "APP_ENV=staging\nAPP_KEY=base64:SENTINEL_KEY_NEVER_TOUCH_1234567890=\nDB_CONNECTION=none\nCACHE_STORE=file\nSESSION_DRIVER=file\nQUEUE_CONNECTION=sync\nAPP_DEBUG=false\n";
    file_put_contents($live . '/.env', $sentinelEnv);
    mkdir($live . '/storage/logs', 0755, true);
    mkdir($live . '/storage/app/public/uploads', 0755, true);
    mkdir($live . '/storage/framework/sessions', 0755, true);
    file_put_contents($live . '/storage/logs/laravel.log', "SENTINEL EXISTING LOG\n");
    file_put_contents($live . '/storage/app/public/uploads/client-file.txt', 'SENTINEL USER UPLOAD');
    file_put_contents($live . '/storage/framework/sessions/sess_sentinel', 'SENTINEL SESSION DATA');
    file_put_contents($live . '/artisan', "<?php // OLD SERVER ARTISAN PLACEHOLDER\n");
    copy($runnerSourcePath, $live . '/deploy-runner.php');

    $runnerCmd = [...$phpBaseArgs, $live . '/deploy-runner.php'];
    $pythonCmd = (strtoupper(substr(PHP_OS, 0, 3)) === 'WIN') ? 'python' : 'python3';

    // ---------- DEPLOY 1 ----------
    echo "\n[4] Deploy #1 (fresh release onto existing state)\n";
    $sha1 = str_repeat('a', 40);
    mkdir($live . '/.deploy-incoming', 0755, true);

    $build1 = runProcess([$pythonCmd, $builderScript, '--source', $src, '--output', $live . '/.deploy-incoming/release.zip', '--sha', $sha1]);
    if ($build1['code'] !== 0) {
        echo $build1['stdout'] . $build1['stderr'];
        throw new RuntimeException('Release 1 build failed');
    }
    file_put_contents($live . '/.deploy-incoming/deploy.trigger', json_encode(['deployId' => 'test-dep-001', 'sha' => $sha1]));

    // Run with cwd = sandbox root (NOT $live) to prove runner uses its own path, not cwd.
    $run1 = runProcess($runnerCmd, $sandbox);
    if ($run1['code'] !== 0) {
        echo "Runner 1 stdout: {$run1['stdout']}\nstderr: {$run1['stderr']}\n";
        echo "Log:\n" . file_get_contents($live . '/.deploy-incoming/deploy.log') . "\n";
    }
    check($run1['code'] === 0, 'Deploy #1 runner exited with code 0');

    $status1 = readJsonFile($live . '/public/release.json') ?? [];
    check(($status1['status'] ?? '') === 'success' && ($status1['deployId'] ?? '') === 'test-dep-001', 'release.json reports status=success for test-dep-001');
    check((string) @file_get_contents($live . '/.env') === $sentinelEnv, '.env preserved byte-for-byte');
    check(str_contains((string) @file_get_contents($live . '/storage/logs/laravel.log'), 'SENTINEL EXISTING LOG'), 'Existing storage/logs/laravel.log content preserved (never wiped)');
    check((string) @file_get_contents($live . '/storage/app/public/uploads/client-file.txt') === 'SENTINEL USER UPLOAD', 'User upload in storage/app/public preserved');
    check((string) @file_get_contents($live . '/storage/framework/sessions/sess_sentinel') === 'SENTINEL SESSION DATA', 'Session file in storage preserved');
    check(is_file($live . '/deploy-runner.php'), 'deploy-runner.php itself survived deploy');
    check(is_file($live . '/public/stale-in-v1-only.txt'), 'v1-only file present after Deploy #1');
    check((string) @file_get_contents($live . '/artisan') === (string) @file_get_contents($src . '/artisan'), 'Old artisan file replaced with release artisan');
    check(! is_dir($live . '/tests'), 'tests/ directory NOT deployed to server');
    check(! is_file($live . '/.env.example'), '.env.example NOT deployed from zip');
    check(! is_file($live . '/.deploy-incoming/release.zip'), 'Incoming release.zip cleaned up after deploy');
    check(! is_file($live . '/storage/framework/down') && ! is_file($live . '/storage/framework/maintenance.php'), 'Maintenance mode lifted after successful deploy');

    // ---------- DEPLOY 2 ----------
    echo "\n[5] Deploy #2 (stale file removal, content update, idempotency)\n";
    unlink($src . '/public/stale-in-v1-only.txt');
    file_put_contents($src . '/public/added-in-v2.txt', 'v2-content');
    file_put_contents($src . '/public/robots.txt', file_get_contents($src . '/public/robots.txt') . "\n# v2-test\n");

    $sha2 = str_repeat('b', 40);
    $build2 = runProcess([$pythonCmd, $builderScript, '--source', $src, '--output', $live . '/.deploy-incoming/release.zip', '--sha', $sha2]);
    if ($build2['code'] !== 0) {
        echo $build2['stdout'] . $build2['stderr'];
        throw new RuntimeException('Release 2 build failed');
    }
    file_put_contents($live . '/.deploy-incoming/deploy.trigger', json_encode(['deployId' => 'test-dep-002', 'sha' => $sha2]));

    $run2 = runProcess($runnerCmd, $sandbox);
    if ($run2['code'] !== 0) {
        echo "Log:\n" . file_get_contents($live . '/.deploy-incoming/deploy.log') . "\n";
    }
    check($run2['code'] === 0, 'Deploy #2 runner exited with code 0');
    check(! file_exists($live . '/public/stale-in-v1-only.txt'), 'File removed between releases was cleaned up from live app');
    check(is_file($live . '/public/added-in-v2.txt') && (string) @file_get_contents($live . '/public/added-in-v2.txt') === 'v2-content', 'New v2 file deployed with correct content');
    check(str_contains((string) @file_get_contents($live . '/public/robots.txt'), '# v2-test'), 'Modified file content overwritten on server');
    check((string) @file_get_contents($live . '/.env') === $sentinelEnv, '.env still preserved after Deploy #2');
    check((string) @file_get_contents($live . '/storage/app/public/uploads/client-file.txt') === 'SENTINEL USER UPLOAD', 'Uploads still preserved after Deploy #2');

    $releaseJsonBefore = file_get_contents($live . '/public/release.json');
    file_put_contents($live . '/.deploy-incoming/deploy.trigger', json_encode(['deployId' => 'test-dep-002', 'sha' => $sha2]));
    $runDup = runProcess($runnerCmd, $sandbox);
    $releaseJsonAfter = file_get_contents($live . '/public/release.json');
    check($runDup['code'] === 0 && $releaseJsonBefore === $releaseJsonAfter && ! is_file($live . '/.deploy-incoming/deploy.trigger'), 'Duplicate trigger for same deployId is ignored idempotently');

    // ---------- DEPLOY 3 (tampered archive) ----------
    echo "\n[6] Negative test: tampered archive fails safely without touching live files\n";
    $sha3 = str_repeat('c', 40);
    $build3 = runProcess([$pythonCmd, $builderScript, '--source', $src, '--output', $live . '/.deploy-incoming/release.zip', '--sha', $sha3]);
    if ($build3['code'] !== 0) {
        throw new RuntimeException('Release 3 build failed');
    }

    // Tamper with a file inside the zip AFTER manifest was written.
    $tamperCode = '$z=new ZipArchive(); if ($z->open($argv[1])!==true) exit(2); $z->addFromString("public/robots.txt", "TAMPERED CONTENT\n"); $z->close();';
    $tamperRes = runProcess([...$phpBaseArgs, '-r', $tamperCode, $live . '/.deploy-incoming/release.zip']);
    if ($tamperRes['code'] !== 0) {
        throw new RuntimeException('Failed to tamper with test zip: ' . $tamperRes['stderr']);
    }

    file_put_contents($live . '/.deploy-incoming/deploy.trigger', json_encode(['deployId' => 'test-dep-bad', 'sha' => $sha3]));
    $run3 = runProcess($runnerCmd, $sandbox);
    check($run3['code'] === 1, 'Tampered archive runner exited with code 1');

    $statusErr = readJsonFile($live . '/public/release.json') ?? [];
    check(($statusErr['status'] ?? '') === 'error' && ($statusErr['errorCode'] ?? '') === 'checksum_mismatch', 'Public release.json reports checksum_mismatch error');
    check(! str_contains(json_encode($statusErr), $live), 'Public error JSON does NOT leak internal server file paths');
    check(str_contains((string) @file_get_contents($live . '/public/robots.txt'), '# v2-test') && ! str_contains((string) @file_get_contents($live . '/public/robots.txt'), 'TAMPERED'), 'Live application files untouched by tampered archive');
    check((string) @file_get_contents($live . '/.env') === $sentinelEnv, '.env still untouched after failed deploy');
    check(! is_file($live . '/storage/framework/down') && ! is_file($live . '/storage/framework/maintenance.php'), 'No maintenance mode flag left behind after failed deploy');

    echo "\n[7] Cleanup sandbox\n";
    rrmdir($sandbox);
    check(! is_dir($sandbox), 'Temporary sandbox removed');

    $total = microtime(true) - $startedAt;
    echo "\nCompleted in " . round($total, 1) . "s. Failures: {$failures}\n";
    exit($failures > 0 ? 1 : 0);
} catch (\Throwable $e) {
    fwrite(STDERR, "\nTest harness exception: " . $e->getMessage() . "\n" . $e->getTraceAsString() . "\n");
    rrmdir($sandbox);
    exit(1);
}
