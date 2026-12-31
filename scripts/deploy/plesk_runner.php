<?php

/**
 * CAZ HelioHost Deploy Runner (server-side post-upload worker).
 *
 * Placement on HelioHost (one-time manual step):
 *   <api-app-root>/deploy-runner.php   (next to artisan, OUTSIDE public/ docroot)
 *
 * Scheduled task in Plesk:
 *   Task type: Run a PHP script
 *   PHP version: 8.3
 *   Script path: api.johanlopezrey1.helioho.st/deploy-runner.php
 *   Schedule: every minute (* * * * *)
 *
 * Constraints respected on HelioHost shared hosting:
 *   - Never calls exec(), shell_exec(), system(), passthru() or proc_open().
 *   - Laravel is bootstrapped ONLY AFTER new files are in place (no old/new class mixing).
 *   - .env, storage/ contents and .deploy-incoming/ are never overwritten or deleted.
 *   - Only files listed in the previous release manifest are ever removed (stale files).
 *   - Maintenance mode uses Laravel's native file driver and is always lifted in finally.
 */

declare(strict_types=1);

if (PHP_SAPI !== 'cli') {
    http_response_code(403);
    exit(1);
}

const PUBLIC_STATUS_FILE = 'public/release.json';
const MANIFEST_NAME = '.release-manifest.json';
const ALLOWED_BOOTSTRAP_CACHE = ['.gitignore', 'packages.php', 'services.php'];
const REQUIRED_RUNTIME_DIRS = [
    'storage/app/public',
    'storage/framework',
    'storage/framework/cache',
    'storage/framework/cache/data',
    'storage/framework/sessions',
    'storage/framework/views',
    'storage/logs',
    'bootstrap/cache',
];

class DeployFailure extends RuntimeException
{
    public function __construct(
        public readonly string $errorCode,
        public readonly string $safeMessage,
        string $detail = ''
    ) {
        parent::__construct($detail !== '' ? $detail : $safeMessage);
    }
}

function resolveAppRoot(): string
{
    $override = getenv('CAZ_DEPLOY_ROOT');
    if (is_string($override) && $override !== '') {
        return rtrim($override, '/\\');
    }

    foreach ($_SERVER['argv'] ?? [] as $arg) {
        if (str_starts_with($arg, '--root=')) {
            return rtrim(substr($arg, 7), '/\\');
        }
    }

    return __DIR__;
}

function writeLog(string $message, string $workDir): void
{
    $logFile = $workDir . '/deploy.log';
    $line = '[' . gmdate('Y-m-d\TH:i:s\Z') . '] ' . $message . PHP_EOL;

    if (is_file($logFile) && filesize($logFile) > 524288) {
        $existing = (string) file_get_contents($logFile);
        $tail = substr($existing, -262144);
        file_put_contents($logFile, $tail, LOCK_EX);
    }

    file_put_contents($logFile, $line, FILE_APPEND | LOCK_EX);
}

function writeJsonAtomic(string $path, array $data): void
{
    $dir = dirname($path);
    if (! is_dir($dir) && ! @mkdir($dir, 0755, true)) {
        throw new RuntimeException('Unable to create directory: ' . $dir);
    }

    $tmp = $path . '.tmp.' . getmypid();
    $json = json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES);
    if ($json === false) {
        throw new RuntimeException('json_encode failed');
    }
    if (file_put_contents($tmp, $json, LOCK_EX) === false) {
        throw new RuntimeException('Unable to write temporary JSON file: ' . $path);
    }
    if (! rename($tmp, $path)) {
        @unlink($tmp);
        throw new RuntimeException('Unable to replace JSON file: ' . $path);
    }
    @chmod($path, 0644);
}

function isSafeRelativePath(string $rel): bool
{
    if ($rel === '' || strlen($rel) > 500) {
        return false;
    }
    if (str_contains($rel, '\\') || str_contains($rel, "\0") || str_starts_with($rel, '/')) {
        return false;
    }
    if (preg_match('/^[A-Za-z]:/', $rel) === 1) {
        return false;
    }
    foreach (explode('/', $rel) as $segment) {
        if ($segment === '' || $segment === '.' || $segment === '..') {
            return false;
        }
    }
    $len = strlen($rel);
    for ($i = 0; $i < $len; $i++) {
        if (ord($rel[$i]) < 32) {
            return false;
        }
    }

    return true;
}

function isProtectedPath(string $rel): bool
{
    $parts = explode('/', $rel);
    $name = end($parts);

    if ($name === '.env' || str_starts_with($name, '.env.')) {
        return true;
    }
    if (str_starts_with($rel, 'storage/') || str_starts_with($rel, '.deploy-incoming/')) {
        return true;
    }
    if (in_array($rel, ['deploy-runner.php', PUBLIC_STATUS_FILE], true)) {
        return true;
    }
    if (str_starts_with($rel, 'bootstrap/cache/')) {
        return ! in_array($name, ALLOWED_BOOTSTRAP_CACHE, true);
    }

    return false;
}

function removeDirContents(string $dir): void
{
    if (! is_dir($dir) || is_link($dir)) {
        return;
    }
    $iterator = new RecursiveIteratorIterator(
        new RecursiveDirectoryIterator($dir, FilesystemIterator::SKIP_DOTS),
        RecursiveIteratorIterator::CHILD_FIRST
    );
    foreach ($iterator as $item) {
        $path = $item->getPathname();
        if ($item->isDir() && ! $item->isLink()) {
            @rmdir($path);
        } else {
            @unlink($path);
        }
    }
    @rmdir($dir);
}

function enableMaintenance(string $root, string $stagingDir): void
{
    $frameworkDir = $root . '/storage/framework';
    if (! is_dir($frameworkDir)) {
        @mkdir($frameworkDir, 0755, true);
    }

    $stubCandidates = [
        $stagingDir . '/vendor/laravel/framework/src/Illuminate/Foundation/Console/stubs/maintenance-mode.stub',
        $root . '/vendor/laravel/framework/src/Illuminate/Foundation/Console/stubs/maintenance-mode.stub',
    ];
    foreach ($stubCandidates as $stub) {
        if (is_file($stub)) {
            @copy($stub, $frameworkDir . '/maintenance.php');
            break;
        }
    }

    writeJsonAtomic($frameworkDir . '/down', [
        'except' => [],
        'redirect' => null,
        'retry' => 60,
        'refresh' => 60,
        'secret' => null,
        'status' => 503,
        'template' => null,
    ]);
}

function disableMaintenance(string $root): void
{
    $down = $root . '/storage/framework/down';
    $maintenancePhp = $root . '/storage/framework/maintenance.php';
    if (is_file($down)) {
        @unlink($down);
    }
    if (is_file($maintenancePhp)) {
        @unlink($maintenancePhp);
    }
}

function extractAndVerify(string $zipPath, string $stagingDir, string $expectedSha): array
{
    if (! class_exists('ZipArchive')) {
        throw new DeployFailure(
            'missing_zip_extension',
            'PHP ZipArchive extension is not enabled in the Plesk PHP binary.'
        );
    }

    if (! is_file($zipPath)) {
        throw new DeployFailure('missing_archive', 'Release archive was not found when trigger ran.');
    }

    if (is_dir($stagingDir)) {
        removeDirContents($stagingDir);
    }
    if (! @mkdir($stagingDir, 0755, true)) {
        throw new DeployFailure('staging_dir_failed', 'Could not create staging directory for release.');
    }

    $zip = new ZipArchive();
    $opened = $zip->open($zipPath);
    if ($opened !== true) {
        throw new DeployFailure('corrupt_archive', 'Release archive could not be opened as a zip file.');
    }

    for ($i = 0; $i < $zip->numFiles; $i++) {
        $entryName = $zip->getNameIndex($i);
        if (! is_string($entryName) || $entryName === '') {
            $zip->close();
            throw new DeployFailure('unsafe_archive', 'Archive contains an invalid entry name.');
        }
        $isDir = str_ends_with($entryName, '/');
        $clean = rtrim($entryName, '/');
        if (! isSafeRelativePath($clean)) {
            $zip->close();
            throw new DeployFailure('unsafe_archive', 'Archive contains an unsafe path entry.');
        }
        if (! $isDir && $clean !== MANIFEST_NAME && isProtectedPath($clean)) {
            $zip->close();
            throw new DeployFailure('protected_path_in_archive', 'Archive contains an entry for a protected path.');
        }
    }

    $extracted = $zip->extractTo($stagingDir);
    $zip->close();

    if (! $extracted) {
        throw new DeployFailure('extraction_failed', 'Failed to extract release archive into staging directory.');
    }

    foreach (['artisan', 'composer.json', 'public/index.php', 'public/.htaccess', 'bootstrap/app.php', 'vendor/autoload.php', 'bootstrap/cache/packages.php', MANIFEST_NAME] as $required) {
        if (! is_file($stagingDir . '/' . $required)) {
            throw new DeployFailure('incomplete_release', 'Release archive is missing required application files.');
        }
    }

    $manifestRaw = file_get_contents($stagingDir . '/' . MANIFEST_NAME);
    $manifest = json_decode((string) $manifestRaw, true);
    if (! is_array($manifest) || ! isset($manifest['sha'], $manifest['files']) || ! is_array($manifest['files'])) {
        throw new DeployFailure('invalid_manifest', 'Release manifest is missing or invalid.');
    }

    if (strtolower((string) $manifest['sha']) !== strtolower($expectedSha)) {
        throw new DeployFailure('sha_mismatch', 'Release archive commit SHA does not match deploy trigger.');
    }

    foreach ($manifest['files'] as $rel => $expectedHash) {
        if (! is_string($rel) || ! isSafeRelativePath($rel) || isProtectedPath($rel)) {
            throw new DeployFailure('unsafe_manifest', 'Release manifest contains an unsafe or protected file path.');
        }
        $filePath = $stagingDir . '/' . $rel;
        if (! is_file($filePath)) {
            throw new DeployFailure('missing_extracted_file', 'Extracted release is missing a manifest file.');
        }
        $actualHash = hash_file('sha256', $filePath);
        if (! is_string($actualHash) || ! hash_equals(strtolower((string) $expectedHash), strtolower($actualHash))) {
            throw new DeployFailure('checksum_mismatch', 'Checksum verification failed for an extracted file.');
        }
    }

    return $manifest;
}

function syncReleaseToLive(array $manifest, string $stagingDir, string $root, string $workDir, string $logDir): int
{
    foreach (REQUIRED_RUNTIME_DIRS as $dirRel) {
        $fullDir = $root . '/' . $dirRel;
        if (! is_dir($fullDir) && ! @mkdir($fullDir, 0755, true)) {
            throw new DeployFailure('runtime_dir_failed', 'Could not create a required Laravel runtime directory.', 'mkdir failed for ' . $dirRel);
        }
    }

    $files = $manifest['files'];
    $copied = 0;

    foreach ($files as $rel => $expectedHash) {
        if (! isSafeRelativePath($rel) || isProtectedPath($rel)) {
            throw new DeployFailure('unsafe_manifest', 'Manifest contains a protected path during sync.');
        }

        $src = $stagingDir . '/' . $rel;
        $dest = $root . '/' . $rel;
        $destDir = dirname($dest);
        if (! is_dir($destDir) && ! @mkdir($destDir, 0755, true)) {
            throw new DeployFailure('copy_failed', 'Could not create target directory during file sync.', 'mkdir failed for ' . $rel);
        }

        $tmpDest = $destDir . '/.caz-tmp-' . getmypid() . '-' . substr(md5($rel), 0, 8);
        try {
            if (! copy($src, $tmpDest)) {
                throw new RuntimeException('copy() failed for ' . $rel);
            }
            @chmod($tmpDest, 0644);

            if (hash_file('sha256', $tmpDest) !== strtolower((string) $expectedHash)) {
                throw new RuntimeException('Post-copy checksum mismatch for ' . $rel);
            }

            // Atomic per-file replace on POSIX so concurrent requests never read partial files.
            if (! @rename($tmpDest, $dest)) {
                // Fallback for non-POSIX filesystems (local Windows testing only).
                if (is_file($dest)) {
                    @unlink($dest);
                }
                if (! rename($tmpDest, $dest)) {
                    throw new RuntimeException('rename() failed for ' . $rel);
                }
            }
            $copied++;
        } finally {
            if (is_file($tmpDest)) {
                @unlink($tmpDest);
            }
        }
    }

    // Remove files from the previous release that are no longer part of the new release.
    $previousManifestPath = $workDir . '/manifest.json';
    if (is_file($previousManifestPath)) {
        $previous = json_decode((string) file_get_contents($previousManifestPath), true);
        $previousFiles = is_array($previous) && isset($previous['files']) && is_array($previous['files'])
            ? array_keys($previous['files'])
            : [];

        foreach ($previousFiles as $oldRel) {
            if (! is_string($oldRel) || ! isSafeRelativePath($oldRel) || isProtectedPath($oldRel)) {
                continue;
            }
            if (! array_key_exists($oldRel, $files)) {
                $oldFull = $root . '/' . $oldRel;
                if (is_file($oldFull)) {
                    @unlink($oldFull);
                    writeLog('Removed stale file: ' . $oldRel, $logDir);
                }
            }
        }
    }

    // Persist manifest for the next deployment's stale-file cleanup.
    writeJsonAtomic($workDir . '/manifest.json', $manifest);

    // Verify runtime writability before running Artisan.
    foreach (['storage/framework/cache/data', 'storage/framework/sessions', 'storage/framework/views', 'storage/logs', 'bootstrap/cache'] as $writableDir) {
        if (! is_writable($root . '/' . $writableDir)) {
            throw new DeployFailure('unwritable_runtime_dir', 'A Laravel runtime directory is not writable by PHP.', 'Not writable: ' . $writableDir);
        }
    }

    return $copied;
}

function runPostDeployArtisan(string $root, string $logDir): void
{
    // Composer and Laravel classes are loaded for the first time AFTER file sync.
    require_once $root . '/vendor/autoload.php';
    $app = require $root . '/bootstrap/app.php';
    $kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
    $kernel->bootstrap();

    $configExit = $kernel->call('config:clear');
    writeLog('artisan config:clear exit code=' . $configExit, $logDir);
    if ($configExit !== 0) {
        throw new DeployFailure('config_clear_failed', 'Laravel config:clear returned a non-zero exit code.');
    }

    $cacheExit = $kernel->call('cache:clear');
    writeLog('artisan cache:clear exit code=' . $cacheExit, $logDir);
    if ($cacheExit !== 0) {
        throw new DeployFailure('cache_clear_failed', 'Laravel cache:clear returned a non-zero exit code.');
    }
}

$root = resolveAppRoot();
$workDir = $root . '/.deploy-incoming';
$publicStatusFile = $root . '/' . PUBLIC_STATUS_FILE;
$triggerFile = $workDir . '/deploy.trigger';
$currentTriggerFile = $workDir . '/current.trigger';
$stateFile = $workDir . '/state.json';

if (! is_dir($workDir) && ! @mkdir($workDir, 0755, true)) {
    fwrite(STDERR, "Unable to create .deploy-incoming directory.\n");
    exit(1);
}

// Prevent overlapping cron executions.
$lockHandle = fopen($workDir . '/runner.lock', 'c');
if ($lockHandle === false || ! flock($lockHandle, LOCK_EX | LOCK_NB)) {
    // Another runner is currently active; exit quietly without error.
    if ($lockHandle !== false) {
        fclose($lockHandle);
    }
    exit(0);
}

$deployId = 'unknown';
$sha = 'unknown';
$startedAt = microtime(true);

try {
    if (! is_file($triggerFile)) {
        flock($lockHandle, LOCK_UN);
        fclose($lockHandle);
        exit(0);
    }

    $triggerRaw = file_get_contents($triggerFile);
    $trigger = json_decode((string) $triggerRaw, true);

    if (
        ! is_array($trigger)
        || ! isset($trigger['deployId'], $trigger['sha'])
        || ! is_string($trigger['deployId'])
        || ! is_string($trigger['sha'])
        || preg_match('/^[A-Za-z0-9._-]{1,128}$/', $trigger['deployId']) !== 1
        || preg_match('/^[0-9a-f]{7,40}$/i', $trigger['sha']) !== 1
    ) {
        @rename($triggerFile, $workDir . '/invalid-' . time() . '.trigger');
        writeLog('Discarded malformed deploy trigger file.', $workDir);
        flock($lockHandle, LOCK_UN);
        fclose($lockHandle);
        exit(0);
    }

    $deployId = $trigger['deployId'];
    $sha = $trigger['sha'];

    $state = is_file($stateFile) ? json_decode((string) file_get_contents($stateFile), true) : [];
    if (is_array($state) && ($state['lastProcessedDeployId'] ?? null) === $deployId) {
        writeLog('Skipping already processed deployId: ' . $deployId, $workDir);
        @unlink($triggerFile);
        flock($lockHandle, LOCK_UN);
        fclose($lockHandle);
        exit(0);
    }

    // Claim the trigger atomically.
    if (! @rename($triggerFile, $currentTriggerFile)) {
        writeLog('Could not claim deploy trigger (already claimed).', $workDir);
        flock($lockHandle, LOCK_UN);
        fclose($lockHandle);
        exit(0);
    }

    writeJsonAtomic($publicStatusFile, [
        'deployId' => $deployId,
        'sha' => $sha,
        'status' => 'running',
        'startedAt' => gmdate('Y-m-d\TH:i:s\Z'),
    ]);
    writeLog('Starting deployId=' . $deployId . ' sha=' . $sha, $workDir);

    $stagingDir = $workDir . '/staging-' . $deployId;
    $incomingZip = $workDir . '/release.zip';

    try {
        $manifest = extractAndVerify($incomingZip, $stagingDir, $sha);
        writeLog('Extracted and verified ' . count($manifest['files']) . ' files.', $workDir);

        // Free disk space from archive as soon as contents are verified in staging.
        @unlink($incomingZip);

        enableMaintenance($root, $stagingDir);

        $copied = syncReleaseToLive($manifest, $stagingDir, $root, $workDir, $workDir);
        writeLog('Synchronized ' . $copied . ' files into live application.', $workDir);

        runPostDeployArtisan($root, $workDir);

        // Always lift maintenance before reporting success so smoke checks see HTTP 200.
        disableMaintenance($root);
        removeDirContents($stagingDir);

        $finishedAt = gmdate('Y-m-d\TH:i:s\Z');
        $duration = round(microtime(true) - $startedAt, 2);

        writeJsonAtomic($stateFile, [
            'lastProcessedDeployId' => $deployId,
            'sha' => $sha,
            'status' => 'success',
            'finishedAt' => $finishedAt,
        ]);

        writeJsonAtomic($publicStatusFile, [
            'deployId' => $deployId,
            'sha' => $sha,
            'status' => 'success',
            'deployedAt' => $finishedAt,
            'durationSeconds' => $duration,
            'filesDeployed' => $copied,
        ]);

        writeLog('Deploy succeeded in ' . $duration . 's.', $workDir);

        flock($lockHandle, LOCK_UN);
        fclose($lockHandle);
        exit(0);
    } catch (\Throwable $e) {
        // CRITICAL: never leave the site in maintenance mode after a failed attempt.
        disableMaintenance($root);
        if (isset($stagingDir) && is_dir($stagingDir)) {
            removeDirContents($stagingDir);
        }

        $duration = round(microtime(true) - $startedAt, 2);
        $code = $e instanceof DeployFailure ? $e->errorCode : 'deploy_exception';
        $message = $e instanceof DeployFailure ? $e->safeMessage : 'Deploy failed during post-processing; check .deploy-incoming/deploy.log on server.';

        writeLog('Deploy FAILED (' . $code . '): ' . $e->getMessage() . ' in ' . $e->getFile() . ':' . $e->getLine(), $workDir);

        writeJsonAtomic($stateFile, [
            'lastProcessedDeployId' => $deployId,
            'sha' => $sha,
            'status' => 'error',
            'errorCode' => $code,
            'finishedAt' => gmdate('Y-m-d\TH:i:s\Z'),
        ]);

        writeJsonAtomic($publicStatusFile, [
            'deployId' => $deployId,
            'sha' => $sha,
            'status' => 'error',
            'errorCode' => $code,
            'message' => $message,
            'failedAt' => gmdate('Y-m-d\TH:i:s\Z'),
            'durationSeconds' => $duration,
        ]);

        flock($lockHandle, LOCK_UN);
        fclose($lockHandle);
        exit(1);
    }
} catch (\Throwable $outer) {
    writeLog('Outer runner error: ' . $outer->getMessage(), $workDir);
    flock($lockHandle, LOCK_UN);
    fclose($lockHandle);
    exit(1);
}
