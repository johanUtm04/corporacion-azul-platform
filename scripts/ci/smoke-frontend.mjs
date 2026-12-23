#!/usr/bin/env node
/**
 * Post-deploy smoke checks for the React frontend on Cloudflare Pages.
 *
 * - Verifies Cloudflare serves the exact content-hashed JS bundle from the build
 *   we just deployed (proving the new deployment is live, not cached old HTML).
 * - Verifies SPA routes return HTTP 200 and the React root element.
 * - Verifies built JS asset loads and Laravel CORS preflight succeeds (OPTIONS only).
 */

import { existsSync, readFileSync, appendFileSync } from 'node:fs';
import path from 'node:path';

const frontendUrl = (process.env.FRONTEND_URL || 'https://corporacion-azul-platform.pages.dev').replace(/\/+$/, '');
const distDir = process.env.DIST_DIR || 'frontend/dist';
const apiBaseUrl = (process.env.API_BASE_URL || 'https://api.johanlopezrey1.helioho.st').replace(/\/+$/, '');

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function fetchTimeout(url, options = {}, timeoutMs = 20000) {
  return fetch(url, {
    redirect: 'manual',
    ...options,
    signal: AbortSignal.timeout(timeoutMs),
  });
}

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

let assetPath = '';
const indexHtmlPath = path.join(distDir, 'index.html');
if (existsSync(indexHtmlPath)) {
  const html = readFileSync(indexHtmlPath, 'utf8');
  const match = html.match(/<script[^>]+src="([^"]+)"/);
  if (match && match[1]) {
    assetPath = match[1].startsWith('http') ? match[1] : `${match[1].startsWith('/') ? '' : '/'}${match[1]}`;
  }
}

console.log(`Expected entry script: ${assetPath || '(not found locally — skipping hash check)'}`);

// 1. Poll homepage until Cloudflare Pages serves our deployment's HTML.
const propagationAttempts = Number(process.env.PROPAGATION_ATTEMPTS || 15);
const pollDelayMs = Number(process.env.PROPAGATION_DELAY_MS || 5000);
let homepageHtml = '';
for (let attempt = 1; attempt <= propagationAttempts; attempt++) {
  try {
    const res = await fetchTimeout(`${frontendUrl}/?smoke=${Date.now()}`, {
      headers: { 'Cache-Control': 'no-cache' },
    });
    const text = await res.text();
    if (res.status === 200 && (!assetPath || text.includes(assetPath))) {
      homepageHtml = text;
      console.log(`Cloudflare Pages is serving expected HTML on attempt ${attempt} (HTTP 200).`);
      break;
    }
    console.log(`Attempt ${attempt}/${propagationAttempts}: HTTP ${res.status}, asset match=${assetPath ? text.includes(assetPath) : true}; waiting...`);
  } catch (err) {
    console.log(`Attempt ${attempt}/${propagationAttempts}: request error ${err.message}; waiting...`);
  }
  await sleep(pollDelayMs);
}

const results = [];
async function record(name, fn) {
  try {
    const detail = await fn();
    results.push({ name, passed: true, detail });
    console.log(`PASS ${name} — ${detail}`);
  } catch (err) {
    results.push({ name, passed: false, detail: err.message });
    console.log(`FAIL ${name} — ${err.message}`);
  }
}

await record('Homepage serves deployed bundle', async () => {
  assert(homepageHtml !== '', 'Homepage never returned HTTP 200 with expected bundle hash');
  assert(homepageHtml.includes('id="root"'), 'Missing <div id="root"> in HTML');
  if (!assetPath) {
    const liveMatch = homepageHtml.match(/<script[^>]+src="([^"]+)"/);
    assetPath = liveMatch ? liveMatch[1] : '';
  }
  return `HTTP 200, bundle ${assetPath || 'present'}`;
});

for (const route of ['/productos', '/marcas', '/contacto']) {
  await record(`SPA route GET ${route}`, async () => {
    const res = await fetchTimeout(`${frontendUrl}${route}`);
    const html = await res.text();
    assert(res.status === 200, `Expected HTTP 200, got ${res.status}`);
    assert(html.includes('id="root"'), 'Missing React root container');
    return 'HTTP 200, SPA shell rendered';
  });
}

await record('Main JS bundle asset loads', async () => {
  assert(assetPath !== '', 'Local dist/index.html did not declare a script asset');
  const assetUrl = assetPath.startsWith('http') ? assetPath : `${frontendUrl}${assetPath}`;
  const res = await fetchTimeout(assetUrl);
  const text = await res.text();
  const contentType = res.headers.get('content-type') || '';
  assert(res.status === 200, `Expected HTTP 200, got ${res.status}`);
  assert(contentType.includes('javascript'), `Expected JavaScript Content-Type, got "${contentType}" (SPA fallback?)`);
  assert(text.length > 1000, `Asset body suspiciously small (${text.length} bytes)`);
  return `HTTP 200, ${contentType}, ${(text.length / 1024).toFixed(1)} KiB`;
});

await record('CORS preflight OPTIONS /api/v1/contact', async () => {
  const res = await fetchTimeout(`${apiBaseUrl}/api/v1/contact`, {
    method: 'OPTIONS',
    headers: {
      Origin: frontendUrl,
      'Access-Control-Request-Method': 'POST',
      'Access-Control-Request-Headers': 'content-type',
    },
  });
  const allowOrigin = res.headers.get('access-control-allow-origin');
  assert(res.status === 204 || res.status === 200, `Expected HTTP 204/200, got ${res.status}`);
  assert(allowOrigin === frontendUrl, `Expected Allow-Origin "${frontendUrl}", got "${allowOrigin}"`);
  return `HTTP ${res.status}, origin allowed`;
});

const failed = results.filter((r) => !r.passed);

const summaryFile = process.env.GITHUB_STEP_SUMMARY;
if (summaryFile) {
  const lines = [
    '### Frontend post-deploy smoke checks',
    '',
    '| Check | Result | Detail |',
    '|---|---|---|',
    ...results.map((r) => `| ${r.name} | ${r.passed ? '✅ Pass' : '❌ Fail'} | ${String(r.detail).replace(/\|/g, '\\|')} |`),
    '',
  ];
  appendFileSync(summaryFile, lines.join('\n'));
}

if (failed.length > 0) {
  console.error(`\n${failed.length} frontend smoke check(s) failed.`);
  process.exit(1);
}

console.log('\nAll frontend smoke checks passed.');
