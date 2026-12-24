#!/usr/bin/env node
/**
 * Post-deploy smoke checks for the Laravel staging API on HelioHost.
 *
 * - Optionally waits until the server-side Plesk runner reports our exact deployId
 *   in public/release.json (status === "success").
 * - Runs non-destructive HTTP checks (GET / OPTIONS only; never POST contact).
 * - Treats /api/v1/products as observational by default due to documented
 *   intermittent WordPress upstream timeouts (SEC-04 / SI-01).
 */

const apiBaseUrl = (process.env.API_BASE_URL || 'https://api.johanlopezrey1.helioho.st').replace(/\/+$/, '');
const expectedDeployId = process.env.EXPECTED_DEPLOY_ID || '';
const expectedCommitSha = (process.env.EXPECTED_COMMIT_SHA || '').toLowerCase();
const frontendOrigin = process.env.FRONTEND_ORIGIN || 'https://corporacion-azul-platform.pages.dev';
const pollTimeoutSeconds = Number(process.env.DEPLOY_POLL_TIMEOUT_SECONDS || 1200);
const pollIntervalSeconds = Number(process.env.DEPLOY_POLL_INTERVAL_SECONDS || 10);

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function fetchTimeout(url, options = {}, timeoutMs = 20000) {
  return fetch(url, {
    redirect: 'manual',
    ...options,
    signal: AbortSignal.timeout(timeoutMs),
  });
}

function timestamp() {
  return new Date().toISOString();
}

async function waitForServerDeploy() {
  if (!expectedDeployId) {
    return;
  }

  const deadline = Date.now() + pollTimeoutSeconds * 1000;
  console.log(`Waiting for server runner to finish deployId="${expectedDeployId}" (timeout ${pollTimeoutSeconds}s)...`);

  while (Date.now() < deadline) {
    try {
      const url = `${apiBaseUrl}/release.json?deploy=${encodeURIComponent(expectedDeployId)}&ts=${Date.now()}`;
      const res = await fetchTimeout(url, { headers: { 'Cache-Control': 'no-cache' } }, 15000);
      const text = await res.text();

      if (res.status === 200) {
        let data = null;
        try {
          data = JSON.parse(text);
        } catch {
          data = null;
        }

        if (data && data.deployId === expectedDeployId) {
          if (data.status === 'error') {
            console.error(`Server runner reported ERROR: code=${data.errorCode} message=${data.message}`);
            console.error('Inspect .deploy-incoming/deploy.log via Plesk File Manager (outside public/).');
            process.exit(1);
          }
          if (data.status === 'success') {
            if (expectedCommitSha && typeof data.sha === 'string' && data.sha.toLowerCase() !== expectedCommitSha) {
              console.error(`SHA mismatch: server deployed ${data.sha}, expected ${expectedCommitSha}`);
              process.exit(1);
            }
            console.log(`Server confirmed deploy success (durationSeconds=${data.durationSeconds ?? 'n/a'}).`);
            return;
          }
          console.log(`[${timestamp()}] Deploy status: ${data.status}...`);
          await sleep(pollIntervalSeconds * 1000);
          continue;
        }

        console.log(`[${timestamp()}] Server is on previous deploy (${data?.deployId ?? 'unknown'}), still waiting...`);
      } else {
        console.log(`[${timestamp()}] release.json returned HTTP ${res.status}, waiting...`);
      }
    } catch (err) {
      console.log(`[${timestamp()}] Poll request error: ${err.message}, retrying...`);
    }

    await sleep(pollIntervalSeconds * 1000);
  }

  console.error(`Timed out after ${pollTimeoutSeconds}s waiting for deployId="${expectedDeployId}".`);
  console.error('Checklist: Is the Plesk Scheduled Task enabled and running every minute? Is PHP 8.3 selected? Check .deploy-incoming/deploy.log.');
  process.exit(1);
}

async function runCheck(name, fn, attempts = 5, retryDelayMs = 5000) {
  let lastError = null;
  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      const detail = await fn();
      return { name, passed: true, detail };
    } catch (err) {
      lastError = err;
      if (attempt < attempts) {
        console.log(`  [retry ${attempt}/${attempts - 1}] ${name}: ${err.message}`);
        await sleep(retryDelayMs);
      }
    }
  }
  return { name, passed: false, detail: lastError?.message || 'Unknown failure' };
}

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

await waitForServerDeploy();

const checks = [
  {
    name: 'Health route GET /up',
    run: async () => {
      const res = await fetchTimeout(`${apiBaseUrl}/up`);
      assert(res.status === 200, `Expected HTTP 200, got ${res.status}`);
      return 'HTTP 200';
    },
  },
  {
    name: 'Ping GET /api/v1/ping',
    run: async () => {
      const res = await fetchTimeout(`${apiBaseUrl}/api/v1/ping`, {
        headers: { Accept: 'application/json' },
      });
      assert(res.status === 200, `Expected HTTP 200, got ${res.status}`);
      const json = await res.json();
      assert(json && json.status === 'ok', `Unexpected payload status=${json?.status}`);
      return `HTTP 200, status="${json.status}"`;
    },
  },
  {
    name: 'Sensitive file .env blocked',
    run: async () => {
      const res = await fetchTimeout(`${apiBaseUrl}/.env`);
      const body = await res.text();
      assert(![301, 302, 307, 308].includes(res.status), `Unexpected redirect HTTP ${res.status}`);
      assert(res.status === 403 || res.status === 404, `Expected 403/404, got ${res.status}`);
      assert(!body.includes('APP_KEY='), 'Response body appears to expose APP_KEY');
      return `HTTP ${res.status} (no secrets exposed)`;
    },
  },
  {
    name: 'composer.json blocked',
    run: async () => {
      const res = await fetchTimeout(`${apiBaseUrl}/composer.json`);
      await res.text();
      assert(res.status === 403 || res.status === 404, `Expected 403/404, got ${res.status}`);
      return `HTTP ${res.status}`;
    },
  },
  {
    name: `CORS allows frontend origin`,
    run: async () => {
      const res = await fetchTimeout(`${apiBaseUrl}/api/v1/ping`, {
        headers: { Origin: frontendOrigin, Accept: 'application/json' },
      });
      const allowOrigin = res.headers.get('access-control-allow-origin');
      assert(res.status === 200, `Expected HTTP 200, got ${res.status}`);
      assert(allowOrigin === frontendOrigin, `Expected Access-Control-Allow-Origin "${frontendOrigin}", got "${allowOrigin}"`);
      return `Access-Control-Allow-Origin: ${allowOrigin}`;
    },
  },
];

const results = [];
for (const check of checks) {
  const result = await runCheck(check.name, check.run);
  results.push({ ...result, blocking: true });
  console.log(`${result.passed ? 'PASS' : 'FAIL'} ${result.name} — ${result.detail}`);
}

// Observational upstream check (non-blocking by default because of WP latency findings).
const observational = await runCheck(
  'Upstream catalog GET /api/v1/products (observational)',
  async () => {
    const start = Date.now();
    const res = await fetchTimeout(`${apiBaseUrl}/api/v1/products`, { headers: { Accept: 'application/json' } }, 25000);
    const elapsedMs = Date.now() - start;
    assert(res.status === 200, `HTTP ${res.status} after ${elapsedMs}ms (upstream WP timeout/latency)`);
    return `HTTP 200 in ${elapsedMs}ms`;
  },
  Number(process.env.PRODUCTS_CHECK_ATTEMPTS || 2),
  4000
);
results.push({ ...observational, blocking: false });
console.log(`${observational.passed ? 'PASS' : 'WARN'} ${observational.name} — ${observational.detail}`);

const blockingFailures = results.filter((r) => r.blocking && !r.passed);

const summaryFile = process.env.GITHUB_STEP_SUMMARY;
if (summaryFile) {
  const { appendFileSync } = await import('node:fs');
  const lines = [
    '### Backend post-deploy smoke checks',
    '',
    `| Check | Result | Blocking | Detail |`,
    `|---|---|---|---|`,
    ...results.map(
      (r) => `| ${r.name} | ${r.passed ? '✅ Pass' : r.blocking ? '❌ Fail' : '⚠️ Observed warning'} | ${r.blocking ? 'Yes' : 'No (upstream latency tracked in SEC-04/SI-01)'} | ${String(r.detail).replace(/\|/g, '\\|')} |`
    ),
    '',
  ];
  appendFileSync(summaryFile, lines.join('\n'));
}

if (blockingFailures.length > 0) {
  console.error(`\n${blockingFailures.length} blocking backend smoke check(s) failed.`);
  process.exit(1);
}

console.log('\nAll blocking backend smoke checks passed.');
