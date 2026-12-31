# Phase 9 — CI/CD

**Project:** Corporación Azul Platform
**Date:** December 23–24, 2026
**Environment:** Staging (production unchanged)
**Repository:** `johanUtm04/corporacion-azul-platform`
**Base branch:** `staging`
**Implementation branch:** `feat/ci-cd` (merged into `staging` via PR #18 on December 24, 2026)
**Status:** Completed — CI and live Continuous Deployment to both staging services validated end-to-end with manual approval; production unchanged

## 1. Phase Overview

Phase 9 implements automated continuous integration (CI) and continuous deployment (CD) for the Corporación Azul Platform monorepo. The design provides a Vercel-style promotion flow on GitHub Actions: code is pushed (optionally reviewed through pull requests), automated checks must pass, and a manual deployment approval step in GitHub controls when staging servers receive the release.

### 1.1 Objectives and roadmap mapping

| Roadmap item | Scope | Current status |
|---|---|---|
| 9.1 — Pipeline configuration | Workflow structure, triggers, runtimes, permissions, caching, concurrency, secrets model | Implemented and statically validated |
| 9.2 — Backend CI | Dependency audit, format check, automated tests, deploy tooling tests, WordPress plugin PHP lint | Implemented and validated locally and in a clean clone |
| 9.3 — Frontend CI | Clean install, dependency audit, unit tests, ESLint, production build, build artifact upload | Implemented and validated locally and in a clean clone |
| 9.4 — Continuous Deployment | Gated backend deploy to HelioHost and frontend deploy to Cloudflare Pages, smoke checks | Implemented; live execution pending one-time external setup |
| 9.5 — Pipeline validation | Static lint, unit and integration tests, clean-clone dry run, live read-only baseline checks, remote runs | Local validation complete; remote runs pending push and setup |
| 9.6 — Documentation | This document, operations runbook, future production blueprint | Prepared (remote evidence section to be updated after execution) |

### 1.2 Target staging promotion flow

```text
Developer workstation (feat/* branch or direct staging commit)
        |
        |  Pull Request to staging or main
        v
GitHub Actions CI (automatic, no deployment secrets required)
        |-- Backend CI (PHP 8.3): composer audit, Pint, tests, deploy tooling tests
        |-- Frontend CI (Node 22.23.4): npm audit, tests, ESLint, production build
        |-- WordPress custom plugin PHP syntax lint
        |
        |  Merge / push to staging (main does NOT deploy anywhere in Phase 9)
        v
Continuous Deployment workflow (on exact commit SHA)
        |
        |-- Re-runs Backend CI and Frontend CI via reusable workflows
        |   (jobs require both to succeed via needs + explicit success())
        |
        v
GitHub Environment "staging" — MANUAL APPROVAL (Required reviewers)
        |  (One approval covers both deployment jobs in the same run.
        |   Environment secrets are only exposed AFTER approval.)
        |
        |-- deploy-backend (HelioHost Tommy)          |-- deploy-frontend (Cloudflare Pages)
        |   composer install --no-dev on runner        |   Download frontend-dist artifact built in CI
        |   Build release.zip + SHA-256 manifest       |   Wrangler pages deploy --branch=staging
        |   Upload atomically via explicit FTPS (21)   |   Publish to corporacion-azul-platform.pages.dev
        |   Plesk Scheduled Task (PHP 8.3, every min)  |
        |     extracts after checksum verification     |
        |     preserves .env and storage/              |
        |     runs config:clear & cache:clear          |
        |     writes public/release.json              |
        |   Poll release.json by deployId             |
        v
Post-deploy HTTP smoke checks (non-destructive GET / OPTIONS only)
        |
        v
Pipeline PASS / FAIL (job summaries + logs + test artifacts)
```

`main` is never deployed by Phase 9 workflows. The existing production website is not modified.

## 2. Pipeline Configuration (9.1)

### 2.1 Workflow files

| File | Workflow name (`name:`) | Triggers | Role |
|---|---|---|---|
| `.github/workflows/backend-ci.yml` | `Backend CI` | `pull_request` to `main`/`staging`, `workflow_call`, `workflow_dispatch` | Backend CI and WordPress plugin syntax lint; reusable in CD |
| `.github/workflows/frontend-ci.yml` | `Frontend CI` | `pull_request` to `main`/`staging`, `workflow_call`, `workflow_dispatch` | Frontend CI and `frontend-dist` artifact upload; reusable in CD |
| `.github/workflows/continuous-deployment.yml` | `Continuous Deployment` | `push` to `staging`, `workflow_dispatch` | Re-verifies CI on target SHA, waits for environment approval, deploys and smoke-tests |

Design choices:

- No `paths` filters are used on pull request workflows, preventing pull requests from becoming stuck on skipped required status checks.
- Pull requests run `Backend CI` and `Frontend CI` as standalone workflows (visible under those exact names in the GitHub Actions tab and on PR checks). On push to `staging`, `Continuous Deployment` invokes both reusable workflows directly in the same run, so there are no duplicate CI runs for a single push and CD always deploys the exact commit that passed CI (`needs` with `github.sha` / checkout SHA consistency).
- Manual `workflow_dispatch` of `Continuous Deployment` accepts `ref` (branch or commit SHA, default `staging`), `deploy_backend` (boolean, default `true`), and `deploy_frontend` (boolean, default `true`). This also supports controlled rollback or deploying one component only.

### 2.2 Runtimes and tooling versions

| Component | Version / pin | Notes |
|---|---|---|
| Runner OS | `ubuntu-latest` | Linux parity with HelioHost PHP hosting |
| PHP | `8.3` | Matches `composer.json` (`^8.3`) and server PHP 8.3 |
| Composer | `2` (`composer:2`) | Lock-file installs only |
| Node.js | `22.23.4` | Exact version from Phase 1 audit and Cloudflare `NODE_VERSION` |
| npm | Bundled with Node 22.23.4 | `npm ci` uses `package-lock.json` |
| Python | System `python3` on GitHub runner | Standard library only (`zipfile`, `ftplib`, `hashlib`, `ssl`) |
| Wrangler | `4.177.0` | Pinned via `cloudflare/wrangler-action` `wranglerVersion` |

Pinned GitHub Actions (full commit SHA with version comment for supply-chain traceability):

| Action | Pinned version |
|---|---|
| `actions/checkout` | `v7.0.1` |
| `actions/setup-node` | `v7.2.0` |
| `actions/cache` | `v6.1.0` |
| `actions/upload-artifact` | `v7.0.2` |
| `actions/download-artifact` | `v8.0.2` |
| `shivammathur/setup-php` | `2.41.0` |
| `cloudflare/wrangler-action` | `v4.1.3` |

### 2.3 Security controls

- Minimal token permissions: `permissions: contents: read` everywhere (plus `actions: read` on the frontend download job). Deployments do not use GitHub Packages or Releases.
- `persist-credentials: false` on every `actions/checkout` step so the `GITHUB_TOKEN` is never left in git configuration files on disk.
- Reusable CI jobs do **not** use `secrets: inherit` and never reference environment deployment secrets. Deployment secrets are only referenced by jobs attached to `environment: staging`.
- GitHub Environment protection (`Required reviewers`) is used so environment secrets are not accessible to a workflow run until a designated reviewer approves the deployment.
- No credentials, tokens, application keys or passwords are written to YAML, logs or documentation. Passwords are never passed on CLI command lines (`upload_ftps.py` reads environment variables only).
- Explicit TLS certificate verification is enabled for FTPS (`ssl.create_default_context()`), with encrypted data connections (`prot_p()`).
- Line endings normalized to LF via root `.gitattributes` (`* text=auto eol=lf`); Python bytecode caches (`__pycache__/`, `*.pyc`) added to `.gitignore`.
- Laravel Boost was not installed: no Laravel application code or package changes beyond the approved lock-file security updates were made.

### 2.4 Caching, concurrency and timeouts

| Setting | Configuration |
|---|---|
| Composer cache | `actions/cache` on `~/.cache/composer`, keyed by `runner.os` and SHA-256 of `backend/composer.lock` |
| npm cache | `setup-node` built-in cache (`cache: npm`, `cache-dependency-path: frontend/package-lock.json`) |
| CI concurrency | Group per workflow and git ref, `cancel-in-progress: true` (obsolete PR runs cancel quickly) |
| CD concurrency | Single group `continuous-deployment-staging`, `cancel-in-progress: false` (deployments serialize and are never canceled mid-swap) |
| Timeouts | CI jobs 15 min (`wordpress-plugins-lint` 5 min); backend deploy 35 min (allows polling Plesk task); frontend deploy 15 min |

### 2.5 Secrets and variables model

Store deployment secrets under **GitHub → Settings → Environments → `staging` → Environment secrets** (or as repository secrets if preferred; environment scope is recommended). Values are never documented.

| Name | Kind | Default if omitted | Purpose |
|---|---|---|---|
| `FTP_SERVER` | Secret (or `vars`) | None (required) | FTPS hostname (must match server TLS certificate, e.g. `tommy2.heliohost.org`) |
| `FTP_PORT` | Secret or variable | `21` | Explicit FTPS port on HelioHost Tommy |
| `FTP_USERNAME` | Secret (or `vars`) | None (required) | Dedicated FTP username (recommended over main Plesk account) |
| `FTP_PASSWORD` | Secret | None (required) | Dedicated FTP password |
| `FTP_REMOTE_DIR` | Secret or variable | `.` | Remote Laravel app root containing `artisan` and `public/` (never the `public/` dir itself) |
| `CLOUDFLARE_API_TOKEN` | Secret | None (required) | Cloudflare token with Account → Cloudflare Pages → Edit permission |
| `CLOUDFLARE_ACCOUNT_ID` | Secret (or `vars`) | None (required) | Cloudflare account identifier |
| `STAGING_API_BASE_URL` | Variable (`vars`) | `https://api.johanlopezrey1.helioho.st` | API base URL baked into frontend bundle and used for smoke checks |
| `STAGING_FRONTEND_URL` | Variable (`vars`) | `https://corporacion-azul-platform.pages.dev` | Frontend origin used for smoke checks and CORS verification |
| `CLOUDFLARE_PAGES_PROJECT` | Variable (`vars`) | `corporacion-azul-platform` | Cloudflare Pages project name |

### 2.6 Security and style baseline remediation before enabling blocking gates

Checks run on December 23, 2026, prior to writing CI showed that blocking `composer audit`, `npm audit` and `vendor/bin/pint --test` would have failed immediately. With approval, minimal remediation was applied (commit `f9b7d8b`):

| Finding | Initial state | Remediation | Final state |
|---|---|---|---|
| Composer advisory: `league/commonmark` | 2.10.15 affected (`<2.11.1`, medium DoS advisory published December 22, 2026) | `composer update league/commonmark laravel/pint --with-dependencies --minimal-changes` → `2.11.2` | Resolved; 0 advisories |
| Composer advisory: `laravel/pint` | v1.32.1 affected (medium arbitrary file write advisory, dev tool) | Updated to `v1.33.0` (only these 2 packages changed in `composer.lock`) | Resolved; 0 advisories |
| npm advisory: `semver` | 1 moderate ReDoS advisory | `npm audit fix` (lock file only; `package.json` unchanged) | 0 vulnerabilities |
| Code style drift | 14 existing PHP files failed `vendor/bin/pint --test` | Ran `vendor/bin/pint` once (formatting only) | `pint --test` passes; 54 Laravel tests pass |

Note: updating `composer.lock` also prepares a fix for the previously documented local/hosted dependency mismatch (`SEC-02`), because the next backend deployment ships a clean `vendor/` built from this lock file (including `league/commonmark` 2.11.2).

## 3. Backend CI (9.2)

Workflow: `.github/workflows/backend-ci.yml`.

| Step | Command | Blocking |
|---|---|---|
| Checkout | `actions/checkout` at target `ref` (default `github.sha`), `persist-credentials: false` | Yes |
| PHP setup | `shivammathur/setup-php` PHP `8.3`, `coverage: none`, extensions `mbstring, xml, curl, zip, dom, fileinfo`, `composer:2` | Yes |
| Composer cache | Restore cache for `backend/composer.lock` | Yes |
| Validate manifest | `composer validate --no-check-publish` | Yes |
| Install dependencies | `composer install --prefer-dist --no-interaction --no-progress` | Yes |
| Isolated test `.env` | Copy `.env.example` to `.env` and run `php artisan key:generate --force` on runner | Yes |
| Dependency security audit | `composer audit` | Yes |
| Style check | `vendor/bin/pint --test` | Yes |
| Laravel tests | `php artisan test --log-junit="${RUNNER_TEMP}/backend-junit.xml"` | Yes |
| JUnit artifact | Upload `backend-test-results` (14-day retention, `if: always()`) | Non-blocking upload |
| Deploy PHP script lint | `php -l` on `plesk_runner.php` and `test_plesk_runner.php` | Yes |
| Release/uploader unit tests | `python3 scripts/tests/test_deploy_scripts.py` | Yes |
| Plesk runner integration test | `COMPOSER_PHAR="$(command -v composer)" php -d opcache.enable_cli=0 scripts/tests/test_plesk_runner.php` | Yes |

Job environment overrides guarantee database independence without provisioning MySQL or Redis on the runner:

- `APP_ENV=testing`
- `DB_CONNECTION=none`
- `CACHE_STORE=array`
- `SESSION_DRIVER=array`
- `QUEUE_CONNECTION=sync`

These override the MySQL/Redis defaults still present in `backend/.env.example` (matching the Phase 5 architecture decision that Laravel uses no independent database).

### WordPress custom plugin syntax lint

A lightweight job (`wordpress-plugins-lint`) checks `php -l` on every PHP file under `wordpress/plugins/` (currently `ca-contact-bridge.php` and `ca-content-model.php`). It **does not deploy WordPress**. WordPress filesystems contain third-party plugins, themes and uploads; keeping CMS plugin deployment manual avoids overwriting unrelated server state.

## 4. Frontend CI (9.3)

Workflow: `.github/workflows/frontend-ci.yml`.

| Step | Command | Blocking |
|---|---|---|
| Checkout | `actions/checkout` at target `ref`, `persist-credentials: false` | Yes |
| Node setup | `actions/setup-node` `22.23.4` with npm cache | Yes |
| Clean install | `npm ci --no-audit --no-fund` | Yes |
| Dependency audit | `npm audit --audit-level=low` | Yes |
| Unit tests | `npm test` (`node --test`, 13 tests) | Yes |
| Lint | `npm run lint` (ESLint) | Yes |
| Production build | `npm run build` (`tsc -b && vite build`) | Yes |
| Output verification | Assert `dist/index.html` exists and `dist/assets` contains files | Yes |
| Build artifact | Upload `frontend/dist` as `frontend-dist` (7-day retention, `if-no-files-found: error`) | Yes (upload failure fails job) |

`VITE_API_BASE_URL` defaults to `https://api.johanlopezrey1.helioho.st` (overridable via `STAGING_API_BASE_URL` variable or reusable `api_base_url` input). Because Vite inlines environment variables at build time, the exact bundle that passes CI is the one later deployed by `deploy-frontend` — CD never rebuilds the frontend independently.

Observation recorded during validation: running `npm run build` locally without `VITE_API_BASE_URL` set produced bundle `/assets/index-BYgOlnDZ.js`, whereas building with `VITE_API_BASE_URL=https://api.johanlopezrey1.helioho.st` produced `/assets/index-Bcwo0yYs.js` — identical to the bundle currently served on Cloudflare Pages. This confirmed that the live Pages deployment was built with its configured staging API URL, and that local builds without `.env.local` fall back to local API defaults.

## 5. Continuous Deployment (9.4)

Workflow: `.github/workflows/continuous-deployment.yml`.

### 5.1 Gating and manual approval

- Both `deploy-backend` and `deploy-frontend` declare `needs: [backend-ci, frontend-ci]` and an `if:` expression that includes an explicit `success()` status check in addition to event/input checks. If either CI suite fails or is canceled, deployment jobs are skipped.
- Both deployment jobs use `environment: staging` (with `url:` pointing to the respective service). Once `Required reviewers` is configured on the `staging` environment in GitHub, both jobs pause at **Waiting** and show a **Review deployments → Approve and deploy** button. Approving the environment once releases both jobs in that run.
- If deployment secrets are missing after approval, a pre-flight step fails immediately with an actionable message naming the exact missing secret(s).

### 5.2 Backend CD architecture (HelioHost Tommy constraints)

HelioHost shared hosting imposes constraints documented in Phase 4 and confirmed in the official HelioHost wiki:

- SSH shell access is disabled (and repeated failed SSH login attempts can cause firewall IP blocking).
- `proc_open`, `exec` and `popen` are disabled in PHP, so `composer install` cannot run scripts or spawn subprocesses on the server (finding `SEC-03`).
- PHP Artisan commands run reliably through Plesk **Scheduled Tasks → "Run a PHP script"** with PHP 8.3, as established in Phases 4–6.

Accordingly, backend CD uses **runner-built release ZIP + FTPS upload + server-side PHP runner**:

1. **Build on runner:** After CI passes, `deploy-backend` runs `composer install --no-dev --prefer-dist --optimize-autoloader` on the Ubuntu runner (where package discovery and script execution are supported) and runs `scripts/deploy/build_backend_release.py`.
   - Produces a single `release.zip` (~8–10 MiB compressed) with `vendor/` production dependencies, `.release-manifest.json` (SHA-256 of every file, commit SHA), and explicit empty directory entries for `storage/` runtime directories.
   - Excludes `.env` and every `.env.*` variant, `tests/`, `phpunit.xml`, `node_modules/`, `Dockerfile`, `compose.yaml`, `auth.json`, `public/hot`, `public/release.json`, `vendor/bin`, all `storage/` files (uploads, sessions, logs, cached views, maintenance flags), and `bootstrap/cache/config.php` (keeps only `packages.php`, `services.php` and `.gitignore`). Includes `public/.htaccess` and `artisan`.
2. **Upload via explicit FTPS:** `scripts/deploy/upload_ftps.py` (Python standard library `ftplib.FTP_TLS`, TLS verification enabled, `prot_p()` data encryption, passive mode):
   - Connects to `FTP_SERVER:FTP_PORT` (default port `21`) and changes to `FTP_REMOTE_DIR` (default `.`).
   - **Remote safety check:** lists directory entries and refuses to upload unless both `artisan` and `public` exist there (prevents accidentally deploying into a webroot `public/` folder or wrong site directory).
   - Creates `.deploy-incoming/` via `MKD` if missing **without** changing current directory.
   - Uploads archive to `.deploy-incoming/release-<deployId>.zip.part` and verifies remote byte size with `SIZE`. On size mismatch it deletes the partial file and aborts.
   - Renames the verified archive atomically to `.deploy-incoming/release.zip`.
   - Uploads `deploy.trigger` **last** (also via temporary name + atomic rename) containing `deployId` (`<run_id>-<run_attempt>-<short_sha>`), commit `sha`, and timestamp. The runner therefore never sees a trigger before a complete, size-verified archive exists.
3. **Server-side execution (`scripts/deploy/plesk_runner.php`):** Placed once at `<app-root>/deploy-runner.php` (outside `public/`, alongside `artisan`) and invoked by a Plesk Scheduled Task ("Run a PHP script", PHP 8.3, every minute).
   - Non-blocking exclusive `flock()` lock prevents overlapping runs if a deploy takes longer than one minute.
   - Validates trigger format and deduplicates `deployId` against `state.json` (idempotent — duplicate triggers exit cleanly without redeploying).
   - Verifies `ZipArchive` availability; rejects any zip entry with absolute paths, drive letters, backslashes, `..`/`.` segments or protected targets (`.env*`, `storage/` files, `.deploy-incoming/`, `deploy-runner.php`, `public/release.json`) before extraction.
   - Extracts into an isolated staging directory `.deploy-incoming/staging-<deployId>` and verifies every file's SHA-256 against the manifest, and the manifest commit SHA against the trigger SHA, **before modifying live files**. Deletes `release.zip` after verification to conserve hosting disk quota.
   - Activates Laravel's native file-based maintenance mode (`storage/framework/down` JSON payload plus copying Laravel's `maintenance.php` stub) using plain PHP file operations — no subprocesses and no pre-loading of old Laravel classes.
   - Synchronizes each manifest file via copy-to-temp + checksum re-check + atomic `rename()`, with `0644` file permissions and `0755` directory creation. Never writes `.env*` or `storage/` files.
   - Deletes only stale files that were present in the previous release's manifest (`.deploy-incoming/manifest.json`) and are absent from the new manifest. Never deletes untracked files such as `deploy-runner.php`, uploads or user data.
   - Ensures runtime directories exist and are writable, then bootstraps Laravel **for the first time in the process** (loading the newly deployed classes) and runs `$kernel->call('config:clear')` and `$kernel->call('cache:clear')`, asserting exit code `0`. Both commands operate on file storage and do not require `proc_open` or a database.
   - Always removes maintenance-mode flags on completion **and** on failure (so a failed deploy never leaves staging stuck in maintenance mode).
   - Writes public status `public/release.json` (`running`, `success` or `error` with safe `errorCode` and sanitized `message` — never internal server paths or secrets). Detailed logs and stack traces are written only to private `.deploy-incoming/deploy.log` (outside `public/`, trimmed to bound disk usage).

4. **Release verification and backend smoke checks:** `scripts/ci/smoke-backend.mjs` polls `public/release.json?...` every 10 seconds (up to 20 minutes, allowing both 1-minute and 5-minute Plesk cron schedules) until it finds `deployId` equal to the current deployment's ID (HTTP 404 is treated as "previous release still serving"). On `status: error` it fails immediately and prints the error code and safe message; on timeout it exits non-zero with a troubleshooting checklist.

   Once confirmed, it runs non-destructive checks (with retry/backoff to absorb brief PHP-FPM/OPcache timestamp propagation):

   | Check | Expected result | Blocking |
   |---|---|---|
   | `GET /up` | HTTP 200 | Yes |
   | `GET /api/v1/ping` | HTTP 200 and JSON `status: "ok"` | Yes |
   | `GET /.env` (`redirect: manual`) | HTTP 403 or 404, no `APP_KEY=` in body | Yes |
   | `GET /composer.json` | HTTP 403 or 404 | Yes |
   | `GET /api/v1/ping` with `Origin: <frontend URL>` | HTTP 200 and `Access-Control-Allow-Origin` equals exact frontend origin | Yes |
   | `GET /api/v1/products` (up to 2 attempts) | HTTP 200 recorded; upstream 502/503/504 logged as warning due to documented intermittent WordPress latency (`SEC-04` / `SI-01`) | No (observational) |

   `POST /api/v1/contact` is **never** called by CI or CD smoke checks, so pipelines never create Fluent Forms entries or consume the 5-requests/minute rate limit.

### 5.3 Frontend CD architecture (Cloudflare Pages via Wrangler)

In Phases 6–7 the Pages project (`corporacion-azul-platform`) was connected with Git integration and `staging` configured as the primary (production) branch. With Git integration auto-deploy enabled, Cloudflare builds and publishes independently of GitHub Actions CI results. To guarantee that only CI-passing, manually approved builds go live:

1. `deploy-frontend` downloads the `frontend-dist` artifact uploaded by `frontend-ci` in the **same run** (no rebuild — exact tested bundle promotion).
2. Runs `cloudflare/wrangler-action` (`wranglerVersion: '4.177.0'`) with:
   `pages deploy frontend/dist --project-name=<CLOUDFLARE_PAGES_PROJECT or corporacion-azul-platform> --branch=staging --commit-hash=<SHA> --commit-dirty=true`
   - `--branch=staging` matches the Pages project's configured production branch (`staging` — see Phases 6 and 7), so it updates `https://corporacion-azul-platform.pages.dev` (which remains the **staging application URL**). It does not publish to `main` or to any production client domain.
3. `scripts/ci/smoke-frontend.mjs` runs post-deploy checks:

   | Check | Expected result |
   |---|---|
   | Homepage `GET /` | Eventually (within 15 attempts) returns HTTP 200 HTML containing `<div id="root">` and the exact `/assets/index-<hash>.js` script from the just-deployed `dist/index.html` (proves the new deployment is live, not stale cached HTML) |
   | SPA routes `/productos`, `/marcas`, `/contacto` | HTTP 200 and React root element present |
   | Main JS bundle asset | HTTP 200, `Content-Type` includes `javascript` (rejects SPA fallback `index.html` responses), body size > 1 KiB |
   | CORS preflight `OPTIONS /api/v1/contact` | HTTP 204 (or 200) with `Access-Control-Allow-Origin` equal to frontend origin (`OPTIONS` only — no form submission created) |

4. **Required one-time Cloudflare change (Branch control):** Cloudflare Pages officially supports deploying with Wrangler to an existing Git-integrated Pages project as long as automatic deployments are paused via Branch control (no need to recreate the project or disconnect Git). In Cloudflare dashboard → **Workers & Pages** → `corporacion-azul-platform` → **Settings → Build → Branch control**:
   - Turn off **Enable automatic production branch deployments**. This is the critical toggle so pushes to `staging` never publish to `https://corporacion-azul-platform.pages.dev` outside CI and approval.
   - Optionally set **Preview branch** to **None (Disable automatic branch deployments)** if you also want to disable PR preview builds. Keeping preview builds enabled is harmless to production/staging: preview builds only create temporary preview URLs (such as the `Cloudflare Pages` check seen on PR #18) and never overwrite `corporacion-azul-platform.pages.dev`.

### 5.4 Rollback strategy

Because Laravel has no independent database migrations and WordPress content lives outside Git deployments, code rollback is straightforward:

1. In GitHub → **Actions → Continuous Deployment → Run workflow** (`workflow_dispatch`):
   - Leave GitHub's built-in **Use workflow from** selector on branch **`staging`**. This keeps `github.ref_name` equal to `staging`, which satisfies the Environment `staging` deployment branch policy (configured to allow only branch `staging`).
   - Enter the previous known-good **commit SHA** into the workflow's `ref` input field (`ref` input controls `actions/checkout` for all jobs, so CI re-runs and deployment target that exact commit). Also select `deploy_backend` and/or `deploy_frontend` booleans as needed.
2. The workflow checks out that exact commit, re-runs Backend CI and Frontend CI on it, pauses for `staging` environment approval, and deploys the previous version with the same post-deploy smoke checks.
3. Alternatively, re-running an earlier successful workflow run (`Re-run all jobs`) redeploys that run's artifacts and commit after environment approval (new `run_attempt` produces a new `deployId`).

This is application-code rollback only; content changes made directly in WordPress admin are managed inside WordPress.

## 6. One-Time Setup and Operations Runbook

These steps are performed once by the repository owner and are required before live CD can run on `staging`. **Do not paste secret values into chat or commit them to Git.**

### Step 1 — GitHub Environment `staging` with manual approval and secrets

**Already configured via API on December 24, 2026 (verified via `GET /environments/staging`):**
- Environment name: `staging` (link: [Settings → Environments](https://github.com/johanUtm04/corporacion-azul-platform/settings/environments)).
- Protection rule: **Required reviewers** = `johanUtm04`, with `prevent_self_review` set to `false` (important for a solo maintainer who pushes commits themselves — otherwise GitHub prevents the triggering user from approving their own deployment). `wait_timer` = `0`.
- Protection rule: **Deployment branches** restricted to **Selected branches** with branch pattern `staging` only (so only the `staging` branch / `refs/heads/staging` runs can deploy to this environment).

**Remaining in Step 1 — add the deployment secrets yourself (values never pasted in chat):**

Open [Settings → Environments → `staging` → Environment secrets](https://github.com/johanUtm04/corporacion-azul-platform/settings/environments) (select `staging` → **Environment secrets → Add secret**) and create:
- `FTP_SERVER` (for example `tommy2.heliohost.org` — confirm the hostname from Plesk Connection Info / FileZilla; it must match the FTPS TLS certificate)
- `FTP_USERNAME` (dedicated FTP user)
- `FTP_PASSWORD`
- `CLOUDFLARE_API_TOKEN`
- `CLOUDFLARE_ACCOUNT_ID` (can also be a non-secret Environment variable under Configuration variables if preferred)

Optional (only if defaults differ from your setup): **Environment variables (Configuration variables)** for `FTP_PORT` (`21`), `FTP_REMOTE_DIR` (e.g. `/api.johanlopezrey1.helioho.st` — see Step 2), `STAGING_API_BASE_URL`, `STAGING_FRONTEND_URL`, `CLOUDFLARE_PAGES_PROJECT`.

### Step 2 — Dedicated FTP user and remote path on HelioHost (FTPS port 21)

1. In Plesk (`HelioHost → Websites & Domains`), locate FTP access for subscription `johanlopezrey1.helioho.st` (or *Websites & Domains → Hosting & DNS → Webspace settings* / FTP Access depending on Plesk view). Create a dedicated FTP account (for example `caz-ci-deploy`) restricted to the `api.johanlopezrey1.helioho.st` webspace/folder. Avoid reusing your main Plesk master password if a scoped FTP account is available.
2. Test in FileZilla with these settings:
   - Protocol: **FTP - File Transfer Protocol**
   - Encryption: **Require explicit FTP over TLS** (FTPS, port `21` — not plain unencrypted FTP, and not SSH on port 22)
   - Host: value from Plesk Connection Info (typically `tommy2.heliohost.org`), Port: `21`
   - Logon type: Normal, with the new FTP username and password.
3. Once connected, note the **remote directory path** shown by FileZilla where `artisan` and the `public/` folder reside (e.g. `/api.johanlopezrey1.helioho.st`, or `/` if the FTP user lands directly inside the Laravel app root). Set that as `FTP_REMOTE_DIR` variable/secret (if it is `/` or `.`, no variable is needed — default `.` works).
4. Confirm Plesk PHP settings for `api.johanlopezrey1.helioho.st` use **PHP 8.3** and have the `zip` (`ZipArchive`) extension enabled (Plesk PHP 8.3 builds normally include `zip`).

### Step 3 — Install `deploy-runner.php` and Plesk Scheduled Task (once)

1. Open Plesk **File Manager** for `api.johanlopezrey1.helioho.st`. Navigate to the application root directory (the folder containing `artisan` and `public/` — **outside** `public/`).
2. Create a new file named `deploy-runner.php` and paste the full contents of [`scripts/deploy/plesk_runner.php`](../../scripts/deploy/plesk_runner.php) from this repository. Save.
3. In Plesk go to **Scheduled Tasks** (also listed under *Tools & Settings* or subscription *Dev Tools* / *Scheduled Tasks*). Click **Add Task**:
   - Task type: **Run a PHP script**
   - Script path: `api.johanlopezrey1.helioho.st/deploy-runner.php` (select via the file picker to guarantee exact path)
   - Arguments: leave empty (script resolves `__DIR__` automatically)
   - PHP version: **8.3** (same selector used in Phase 4)
   - Run / Schedule: custom cron `* * * * *` (every minute). If Plesk enforces a 5-minute minimum on the UI preset, use `*/5 * * * *` — the pipeline polls up to 20 minutes and supports either interval.
   - Active / Enabled: checked. Notification: as desired (optional).
4. Click **Run Now** once to test: with no `deploy.trigger` present it exits quietly with code `0` and makes no changes. After it runs, `deploy-runner.php` sits harmlessly alongside `artisan` and survives every deployment (it is protected from overwrite and cleanup).

### Step 4 — Cloudflare API token

1. In Cloudflare dashboard, open **My Profile → API Tokens → Create Token → Create Custom Token**.
2. Permissions: **Account** | **Cloudflare Pages** | **Edit**.
3. Account Resources: **Include** → your specific Cloudflare account (least privilege).
4. Create and copy the token directly into GitHub Environment `staging` secret `CLOUDFLARE_API_TOKEN`.
5. Copy your **Account ID** from **Workers & Pages** overview (right-hand column or dashboard URL) into GitHub secret (or variable) `CLOUDFLARE_ACCOUNT_ID`.

### Step 5 — Switch Cloudflare Pages from Git auto-builds to CI/CD-controlled Wrangler

Do this **before the first approved deployment on `staging`** (or immediately after it succeeds, before any further unreviewed push to `staging`):

1. Cloudflare dashboard → **Workers & Pages → corporacion-azul-platform → Settings → Build** (in the Pages Git integration docs section title, `Settings → Build → Branch control`).
2. Under **Branch control**, turn off **Enable automatic production branch deployments** and save if prompted. This stops Cloudflare from auto-building/publishing `staging` pushes to `corporacion-azul-platform.pages.dev`, allowing Wrangler (called by approved GitHub Actions runs) to be the only publisher of the staging URL. Wrangler Direct Upload is officially supported on Git-integrated Pages projects when automatic deployments are disabled this way.
3. Optional: set **Preview branch** under Branch control to **None (Disable automatic branch deployments)** to also turn off automatic PR preview builds (otherwise PRs get harmless preview URLs and a `Cloudflare Pages` preview status check).

### Step 6 — Branch protection (recommended, optional)

Once the first PR run finishes and GitHub reports the exact check names, you may protect `main` (and optionally `staging`) under **Settings → Branches → Add rule**:

- Branch name pattern: `main` (repeat for `staging` only if you want to require PRs instead of allowing direct staging pushes — note: enabling "Require a pull request before merging" on `staging` will block direct pushes to `staging`).
- Enable **Require status checks to pass before merging** and select the exact check contexts observed on PR #18: **`Backend CI (PHP 8.3)`** and **`Frontend CI (Node 22)`** (plus optional **`WordPress Plugins PHP Lint`**). Do not add Cloudflare Pages preview checks as required if you prefer Cloudflare not to gate code review (and ignore any `Continuous Deployment / ...` caller-qualified names — on pull requests the checks report as the standalone job names listed above).
- Do **not** enable path filters on workflows used as required checks.

### Daily workflow for developers

1. Make changes locally on `feat/<name>` or `fix/<name>` (or directly on `staging` for small changes while `staging` does not require PRs).
2. Push branch and open a Pull Request to `staging` on GitHub. `Backend CI` and `Frontend CI` run automatically and report pass/fail on the PR.
3. Review and merge the PR into `staging` (or push directly to `staging` if branch rules allow).
4. GitHub Actions starts **Continuous Deployment** automatically: CI runs first on the exact commit.
5. When CI passes, both deploy jobs pause at **Waiting for approval** and GitHub emails/notifies the required reviewers. Open the run in GitHub Actions → **Review deployments** → **Approve and deploy**.
6. Both deploys proceed and run smoke checks. Open the workflow run's **Summary** tab to see deployment IDs, commit SHA, timings and smoke-check tables.

## 7. Pipeline Validation (9.5)

### 7.1 Local, static and clean-clone validation completed

All checks below were executed on December 23, 2026, on Windows 11 with PHP 8.3.38, Composer 2.10.3, Node v22.24.0 and Python 3.13.0. Remote CI runs on `ubuntu-latest` are recorded separately in Section 7.3 after push.

| Validation | Method / command | Result |
|---|---|---|
| Workflow static analysis | `actionlint` v1.7.12 on all 3 workflow files | **0 errors, 0 warnings** (YAML syntax, `workflow_call` input types, expressions and shellcheck all clean) |
| PHP dependency audit | `composer audit` | **0 advisories** (after updating `commonmark` to 2.11.2 and `pint` to v1.33.0) |
| npm dependency audit | `npm audit` / `npm audit --audit-level=low` | **0 vulnerabilities** |
| Composer manifest validation | `composer validate --no-check-publish` | Valid |
| Backend code style | `vendor/bin/pint --test` | **Passed** (14 files formatted once prior to enabling) |
| Backend automated tests | `php artisan test` | **54 passed, 177 assertions, 0 failed** |
| Deployment Python unit tests | `python scripts/tests/test_deploy_scripts.py` | **5/5 passed** |
| Plesk runner end-to-end sandbox test | `php scripts/tests/test_plesk_runner.php` (32 assertions across static + 2 deploys + dedup + tampered-zip negative test) | **32/32 passed, 0 failures** (97.5 s including isolated real `composer install --no-dev`) |
| WordPress plugin PHP syntax | `php -l` on all `wordpress/plugins/**/*.php` | **2/2 files passed** |
| Frontend tests, lint, build | `npm ci`, `npm test`, `npm run lint`, `npm run build` | **13 tests passed, ESLint passed, Vite build passed** (20 asset files; main bundle ~267 kB) |
| Clean-clone CI dry run | Fresh `git clone` of `feat/ci-cd` at `6bd72c2` into an empty temp dir (verified absence of `backend/.env`, `backend/vendor`, `frontend/node_modules`); executed exact workflow bash commands under `bash --noprofile --norc -eo pipefail` with staging `VITE_API_BASE_URL` | **All commands passed end-to-end**, including JUnit XML generation and deployment script tests; clean clone deleted afterwards |

### 7.2 Deployment tooling tests: scenarios covered and bugs caught

Unit and integration tests were written specifically to validate 9.4 deployment safety without needing live servers first. They caught and helped fix four real defects before any deployment happened:

| Issue found during local testing | Root cause | Resolution |
|---|---|---|
| FTPS uploader uploaded into `.deploy-incoming/.deploy-incoming` or wrong subpath | `ensure_remote_dir()` called `cwd()` into `.deploy-incoming` without returning, and `safe_remote_path()` ignored its base directory | Removed `cwd()` side effect (use `mkd` only); use explicit `.deploy-incoming/...` relative paths. Upgraded test mock to resolve canonical absolute paths and assert no `.part` files or root pollution remain |
| Runner failed writing initial `public/release.json` on a brand-new app root | `public/` directory did not exist before extracting release files | `writeJsonAtomic()` now creates missing parent directories automatically; regression covered by sandbox test |
| Local integration test hung during `composer install` | Test harness `proc_open` read `stdout` pipe to EOF before draining `stderr`, causing a classic pipe-buffer deadlock on Windows | Test harness `runProcess()` redirects stdout/stderr directly to temporary files instead of pipes |
| Child runner reported `missing_zip_extension` in local test | Child PHP processes do not inherit parent's `-d extension=zip` CLI flags | Test probes child PHP for `extension_loaded("zip")` and passes `-d extension=zip` explicitly only when the child lacks it |

Test scenario matrix:

| Area | Covered scenarios |
|---|---|
| Release builder (`build_backend_release.py`) | Includes `artisan`, `public/index.php`, `public/.htaccess`, prod `vendor/` and `bootstrap/cache/packages.php`; excludes `.env`, `.env.production`, `.env.example`, `auth.json`, `tests/`, `node_modules`, `storage` state/logs/uploads, cached config, Docker files; manifest SHA-256 matches each zipped file; fails if `vendor/` missing |
| FTPS uploader (`upload_ftps.py`) | Enables `prot_p()` TLS data channel and passive mode; uploads `.zip.part` then verifies size then renames then sends trigger **last**; refuses non-Laravel remote directories without writing anything; aborts on size mismatch without creating a trigger; passwords never appear in command arguments |
| Server runner (`plesk_runner.php`) | Static `token_get_all` proof of **zero** calls to `exec`, `proc_open`, `shell_exec`, `system`, `passthru`, `popen`; Deploy #1 onto existing state preserves `.env` byte-for-byte and preserves logs, uploads and session files; Deploy #2 removes stale files from previous manifest, updates modified files, adds new files and deduplicates repeated `deployId`; tampered archive fails with exit code 1 and `checksum_mismatch`, leaves live files and `.env` untouched, leaks no server paths in public JSON, and leaves no maintenance flag behind |
| Live baseline smoke checks (read-only) | `smoke-backend.mjs` passed all 5 blocking checks against current live staging (`/up` 200, `/api/v1/ping` 200 `status: ok`, `/.env` 403 with no `APP_KEY`, `/composer.json` 403, exact CORS origin header) and observational `/api/v1/products` returned HTTP 200 in ~1.5 s. Negative timeout test with nonexistent `deployId` correctly exited `1` after timeout. `smoke-frontend.mjs` passed all 6 checks against live Pages (including bundle match `index-Bcwo0yYs.js`, JS Content-Type check, SPA routes and CORS preflight HTTP 204) |

### 7.3 Remote validation status

Per Phase 8's evidence policy, remote runs and live deployments are recorded only after being actually executed and observed.

| Remote validation item | Status | Evidence |
|---|---|---|
| `Backend CI` and `Frontend CI` runs on `feat/ci-cd` pull request to `staging` | **Completed — Passed** (December 24, 2026) | PR [#18](https://github.com/johanUtm04/corporacion-azul-platform/pull/18) (`feat/ci-cd` → `staging`, head commit `0397ecf88a11931583982b9e44c6beb5f8223ef7`). Details in the table below. |
| No deployment triggered by pull request | **Completed — Verified** | API query of all workflow runs during PR #18 showed only `pull_request` runs of `Backend CI` and `Frontend CI`; **zero** `Continuous Deployment` runs were created by the PR. The `Cloudflare Pages` check on PR #18 was Cloudflare's own Git-integration **PR preview** check (preview URL only), not a production/staging site update. |
| `staging` Environment manual approval protection | **Completed — Verified live** | Environment `staging` configured via API (`required_reviewers` `johanUtm04`, `prevent_self_review: false`, `wait_timer: 0`, `branch_policy` for branch `staging` only). Observed live on CD run #1 (`51629946348`): CI jobs completed `success`, both `Deploy Backend` and `Deploy Frontend` entered `status: waiting` (`pending_deployments` count `1` for environment `staging`, ID `32031637497`). While paused, HTTP checks confirmed `/release.json` still HTTP 404 and live Pages bundle unchanged — zero server changes occurred before approval. |
| Failed CI / pre-deploy gating behavior | **Completed — Verified** (structural + live pre-deploy failure evidence) | `needs: [backend-ci, frontend-ci]` + explicit `success()` prevents deploys when CI fails. Additionally, CD runs #1–#4 failed during secret-format / credential-handshake checks **before any deployment was published or written to the server** (confirmed: failed jobs had smoke checks `skipped`; live `release.json` stayed 404 and Pages production alias stayed unchanged until run #5). Fault-injection commit with intentionally failing test was not pushed to `staging`. |
| Live backend CD to HelioHost staging after manual approval | **Completed — Passed** (December 24, 2026) | CD run #5 [`51632453449`](https://github.com/johanUtm04/corporacion-azul-platform/actions/runs/51632453449), job [`Deploy Backend (HelioHost staging)` 159595194890](https://github.com/johanUtm04/corporacion-azul-platform/actions/runs/51632453449/job/159595194890) → `success` on commit `8ce6c6be6ff1e35b81f222839666b7f93fb3b56b`. Live `https://api.johanlopezrey1.helioho.st/release.json` returns HTTP **200** with `status: "success"`, `deployId: "51632453449-1-8ce6c6b"`, `sha: "8ce6c6be..."`, `deployedAt: "2026-12-24T17:39:58Z"`, `durationSeconds: 23.41` (server runner only), `filesDeployed: 6616`. Details in Section 7.5. |
| Live frontend CD to Cloudflare Pages via Wrangler after manual approval | **Completed — Passed** (December 24, 2026) | Same CD run #5 [`51632453449`](https://github.com/johanUtm04/corporacion-azul-platform/actions/runs/51632453449), job [`Deploy Frontend (Cloudflare Pages staging)` 159595194852](https://github.com/johanUtm04/corporacion-azul-platform/actions/runs/51632453449/job/159595194852) → `success` in **19 s** (Wrangler deploy step 12 s). Wrangler deployment URL `https://21052812.corporacion-azul-platform.pages.dev`; Pages primary branch URL `https://corporacion-azul-platform.pages.dev` updated and all 6 smoke checks passed. Details in Section 7.5. |
| Rollback / manual `workflow_dispatch` verification | Optional — not executed live | Steps documented and compatible with branch policy in Section 5.4. |

### 7.4 PR #18 GitHub-hosted Linux CI run details

| Workflow | Run URL / ID | Result | Total wall time | Jobs and key step durations |
|---|---|---|---|---|
| `Frontend CI` (run #1) | [Run 51616282100](https://github.com/johanUtm04/corporacion-azul-platform/actions/runs/51616282100) | `success` (job `Frontend CI (Node 22)` — check context `Frontend CI (Node 22)`) | ~37 s (job 29 s) | Setup Node 22.23.4 (5 s), `npm ci` (3 s), `npm audit` (1 s), tests (7 s), ESLint (3 s), `npm run build` (4 s), verify `dist` (0 s), upload `frontend-dist` artifact (1 s) — all `success` |
| `Backend CI` (run #1) | [Run 51616282204](https://github.com/johanUtm04/corporacion-azul-platform/actions/runs/51616282204) | `success` (jobs `Backend CI (PHP 8.3)` and `WordPress Plugins PHP Lint` — check contexts `Backend CI (PHP 8.3)` and `WordPress Plugins PHP Lint`) | ~43 s | `Backend CI (PHP 8.3)` job 35 s: setup PHP 8.3 + Composer 2 (3 s), `composer install` (6 s), `.env` + `key:generate` (0 s), `composer audit` (1 s), Pint `--test` (0 s), `php artisan test` with JUnit report (2 s, 54 tests / 177 assertions), PHP script lint (0 s), Python deploy script tests 5/5 (0 s), Plesk runner sandbox integration test (13 s on Linux, all 32 checks), upload JUnit artifact (1 s). `WordPress Plugins PHP Lint` job 6 s (2 files linted). |

PR #18 state after first CI run: `mergeable: true`, `mergeable_state: clean`, all three workflow check-runs `success`. After recording evidence documentation on `feat/ci-cd`, a second CI run on head `d191b0af08907378700ea43f924b915078ff94ee` also passed (`Backend CI` run [`51616749807`](https://github.com/johanUtm04/corporacion-azul-platform/actions/runs/51616749807) ~36 s; `Frontend CI` run [`51616749834`](https://github.com/johanUtm04/corporacion-azul-platform/actions/runs/51616749834) ~36 s). PR #18 was merged into `staging` via merge commit `69bfaf42a8ce19b20b0cd7cd2cfaa857cf77e453` on December 24, 2026.

### 7.5 Live CD runs history and measured results (CD runs #1–#5 on `staging`)

Five `Continuous Deployment` runs were executed on `staging` between December 24, 2026, 16:59 UTC and 17:40 UTC. Runs #1–#4 failed safely during credential format or initial connection checks; run #5 completed end-to-end successfully.

| CD run | Commit | Result | What happened (evidence of safe failure / success) |
|---|---|---|---|
| #1 — [`51629946348`](https://github.com/johanUtm04/corporacion-azul-platform/actions/runs/51629946348) | `69bfaf4` | `failure` (safe) | First paused at manual approval; after approval, backend FTPS failed at DNS resolution (`gaierror` on `FTP_SERVER` string) and frontend Wrangler rejected `CLOUDFLARE_ACCOUNT_ID` format. Smoke checks `skipped`; nothing uploaded, nothing deployed. |
| #2 — [`51631248165`](https://github.com/johanUtm04/corporacion-azul-platform/actions/runs/51631248165) | `36cbc1f` | `failure` (safe) | New host normalization rejected `FTP_SERVER` (`'='` label character detected); frontend pre-flight rejected `CLOUDFLARE_API_TOKEN` format. Nothing uploaded, nothing deployed. |
| #3 — [`51631615614`](https://github.com/johanUtm04/corporacion-azul-platform/actions/runs/51631615614) | `4e2fa01` | `failure` (safe) | Diagnostics pinpointed `'='` label wrapper in `FTP_SERVER` and non-standard 54-char token string. Nothing uploaded, nothing deployed. |
| #4 — [`51632024216`](https://github.com/johanUtm04/corporacion-azul-platform/actions/runs/51632024216) | `8c2f477` | `failure` (safe) | `FTP_SERVER` normalized and **connected to `tommy2.heliohost.org:21` over TLS**, but HelioHost returned `530 Login incorrect`. Cloudflare verify API returned HTTP 400 `code 6111` (`Invalid format for Authorization header` — non-ASCII smart-quote wrapper character). Nothing uploaded, nothing deployed. |
| #5 — [`51632453449`](https://github.com/johanUtm04/corporacion-azul-platform/actions/runs/51632453449) | `8ce6c6b` | **`success`** | CI passed on `staging` → paused at Environment `staging` approval → approved → both backend and frontend deployed live to staging and passed all post-deploy smoke checks. |

**Resolutions that led to run #5 success:**
1. **`FTP_SERVER` format:** value normalized in `scripts/deploy/upload_ftps.py` (strips `KEY=` label prefixes of any kind, surrounding quotes, URL schemes and trailing paths) to reach `tommy2.heliohost.org` cleanly.
2. **HelioHost `530 Login incorrect`:** resolved by resetting/syncing the FTP password in Plesk (HelioHost's documented fix for Plesk/FTP password desynchronization) and verifying login locally in WinSCP/FileZilla before re-saving `FTP_USERNAME` and `FTP_PASSWORD` in GitHub Environment secrets.
3. **`FTP_REMOTE_DIR` target path:** FTP login lands in the account home directory (containing `api.johanlopezrey1.helioho.st`, `cms.johanlopezrey1.helioho.st`, `bin`, `usr`, `var`, etc.). Configured GitHub Environment **variable** `FTP_REMOTE_DIR = api.johanlopezrey1.helioho.st` (non-secret variable — workflow reads `${{ secrets.FTP_REMOTE_DIR || vars.FTP_REMOTE_DIR || '.' }}`). Uploader's remote safety check confirmed `artisan` and `public` inside that folder before uploading. `.deploy-incoming/` therefore resides at `/api.johanlopezrey1.helioho.st/.deploy-incoming/`, outside `public/`.
4. **Cloudflare API token format:** Cloudflare's current scannable token formats are `cfut_[40 chars][8-char checksum]` (user tokens) and `cfat_[40 chars][8-char checksum]` (account-owned tokens), with legacy 40-char tokens still valid. Added `scripts/ci/prepare_cf_secrets.py` to extract `cfut_`/`cfat_` tokens directly from surrounding quotes (`"`/`'`) or labels and extract 32-hex Account IDs from dashboard URLs if needed, register them with `::add-mask::`, and verify against Cloudflare's verify endpoints — `/user/tokens/verify` for user tokens and `/accounts/{account_id}/tokens/verify` for `cfat_` account tokens (falling back to the other endpoint automatically).

### 7.6 Measured timings and smoke results of successful live run #5 (`51632453449`)

| Metric | Value |
|---|---|
| Run commit SHA on `staging` | `8ce6c6be6ff1e35b81f222839666b7f93fb3b56b` |
| CI jobs in CD run (all `success`) | `Backend CI / Backend CI (PHP 8.3)` (29 s), `Backend CI / WordPress Plugins PHP Lint` (7 s), `Frontend CI / Frontend CI (Node 22)` (28 s) |
| Manual approval gate | Reached `status: waiting` with `pending_deployments` on Environment `staging`; approved before any deploy step ran |
| Release archive size / file count / SHA-256 | **8.33 MiB**, **6,616 files** (production `vendor/` only), SHA-256 `ec79cd828ece893023db34500931e9d7b88869143108df69f62fb4ff40e667fe` |
| Backend runner-side build steps | `composer install --no-dev` (3 s), build `release.zip` (1 s) |
| Backend FTPS upload (`upload_ftps.py`) | **2.6 s** upload-and-publish duration (workflow step 3 s) to `/api.johanlopezrey1.helioho.st/.deploy-incoming/`; archive size verified via `SIZE` and renamed atomically before trigger |
| Server runner execution (`plesk_runner.php` via Plesk PHP 8.3 task) | **23.41 s** (`durationSeconds` reported in `release.json`), `filesDeployed: 6616`, completed `2026-12-24T17:39:58Z`, `status: "success"` |
| Backend job total duration | **873 s** (~14 min 33 s) — dominated by polling wait until the server runner fired (`Wait for server runner and run smoke checks` step 858 s). With Plesk schedule set to every minute (`* * * * *`) and Active, expected total backend job time is ~2–3 minutes. |
| Backend post-deploy smoke checks | `/up` HTTP 200; `/api/v1/ping` HTTP 200 `status="ok"`; `/.env` HTTP 403 (no `APP_KEY`); `/composer.json` HTTP 403; CORS `Access-Control-Allow-Origin: https://corporacion-azul-platform.pages.dev`; observational `GET /api/v1/products` HTTP 200 in **1.8 s** — all blocking checks passed |
| Frontend deploy job | **19 s total** — artifact download (1 s), credential prep (0 s), Cloudflare token verify (0 s), Wrangler `pages deploy` (**12 s**), smoke checks (1 s) |
| Cloudflare Pages deployment URLs | Deployment URL `https://21052812.corporacion-azul-platform.pages.dev`; primary staging URL `https://corporacion-azul-platform.pages.dev` |
| Frontend post-deploy smoke checks | HTML served expected bundle `/assets/index-Bcwo0yYs.js` on attempt 1 (bundle hash unchanged because frontend source was unchanged in Phase 9, while Pages deployment `21052812` is the new active deployment); routes `/productos`, `/marcas`, `/contacto` HTTP 200; main JS asset HTTP 200 `application/javascript` (~261 KiB); CORS preflight `OPTIONS /api/v1/contact` HTTP 204 origin allowed — all 6 checks passed |
| Sensitive values in logs | All secrets rendered as `***` in GitHub Actions logs; dynamically cleaned tokens explicitly registered via `::add-mask::` |

### 7.7 Operational follow-up checks (post-validation state)

After live validation, confirm for routine daily use:
- Plesk Scheduled Task for `api.johanlopezrey1.helioho.st/deploy-runner.php` is **Active** and scheduled **every minute (`* * * * *`)** so future backend deploys do not wait on a multi-minute cron interval (in run #5 the runner fired roughly 14 minutes after upload, consistent with a longer configured schedule or manual Run Now).
- `deploy-runner.php` remains reachable only via CLI/Plesk tasks: HTTP `GET /deploy-runner.php` returns **404**, HTTP `GET /release.json` returns only non-sensitive deploy metadata (commit SHA, deployId, timestamps, duration, file count — equivalent to public commit info, no credentials).
- `scripts/ci/prepare_cf_secrets.py` runs inside `deploy-frontend` and adds no new CI job dependencies (its behavior is covered by unit tests executed in Backend CI).

## 8. Future Production Blueprint — `corporacionazul.com.mx` on Hostinger

The flow described during planning — *"make changes locally, push, and if all checks are okay it goes live after manual review (like Vercel)"* — is supported directly by this pipeline design and scales to production without replacing the CI/CD tool.

### 8.1 Why GitHub Actions orchestrates deploys instead of raw hosting Git webhooks

Hostinger's native **Advanced → GIT** feature (per official Hostinger documentation, 2026) connects a GitHub repository and branch and automatically pulls on push, replacing files in the target directory. It is designed to serve files **as-is from the repository** ("Does not run a build step — what's in the repo is what gets served") and runs on **every push** to its connected branch, before or regardless of your test results. Additionally, `vendor/` is not committed to Git.

Using raw Git pull webhooks (on Hostinger or Plesk Git) would bypass our CI gate. Keeping **GitHub Actions** as the orchestrator guarantees:

- Deployment only happens after `Backend CI` and `Frontend CI` succeed on the exact commit.
- An explicit manual approval (`production` GitHub Environment) is honored before touching the live site (Vercel-style *promote to production*).
- `vendor/` and frontend `dist/` are built reproducibly in CI and the server `.env` is never overwritten.

### 8.2 How the same pipeline maps to future production

| Concern | Current staging (Phase 9) | Future production (`corporacionazul.com.mx` on Hostinger) |
|---|---|---|
| Git branch | `staging` | `main` (protected: PR required, status checks required, require review) |
| GitHub Environment | `staging` (`Required reviewers`: you) | `production` (separate `Required reviewers`, separate production secrets) |
| Frontend hosting | Cloudflare Pages project `corporacion-azul-platform` (staging URL `corporacion-azul-platform.pages.dev`) | Keep Cloudflare Pages for frontend CDN (e.g. a production Pages project or the production deployment of the project) and point custom domain `corporacionazul.com.mx` + `www` via Cloudflare DNS — **or** deploy static `frontend/dist` to Hostinger `public_html` via SFTP/rsync if you prefer hosting the frontend on Hostinger too. Keeping frontend on Cloudflare Pages and backend/CMS on Hostinger preserves edge caching and instant Pages rollback. |
| Backend API URL | `https://api.johanlopezrey1.helioho.st` | e.g. `https://api.corporacionazul.com.mx` on Hostinger (Laravel `.env` with `APP_URL`, production MySQL/DB settings only if needed, `DB_CONNECTION=none` while DB-independent, `APP_ENV=production`, `APP_DEBUG=false`) |
| WordPress CMS | `cms.johanlopezrey1.helioho.st` | Production WordPress on Hostinger (`cms.corporacionazul.com.mx` or subdirectory), `WORDPRESS_BASE_URL`, `WP_CONTACT_BRIDGE_URL`, bridge token and (if protected) Basic Auth stored in server `.env` |
| Backend transport to server | Explicit FTPS port 21 + Plesk PHP runner (no SSH on HelioHost) | Hostinger Premium+ shared plans provide **SSH** (commonly port `65002`) and SSH keys: use `rsync` (delta sync with `--exclude` for `.env`, `storage/`, `bootstrap/cache/`, `deploy-runner` state) over SSH after uploading CI-built `vendor/`, or reuse the same ZIP + PHP runner / FTPS method without SSH. Post-deploy Artisan can run over SSH directly with the correct PHP binary (e.g. `/opt/alt/php83/usr/bin/php artisan config:cache` — invoking `php` from an SSH shell does **not** require PHP's `proc_open`, though Composer scripts on the server should still be avoided with `--no-scripts` since Hostinger shared PHP can also disable `proc_open`/`exec` and CLI `php` defaults to an older version than hPanel's web PHP). |
| Atomic releases / zero downtime | Brief file-based maintenance mode during ~seconds of atomic per-file renames | On Hostinger (with SSH), use release directories `releases/<sha>` + symlink switch `current` (`ln -sfn` shell binary where PHP `symlink()` is disabled) for near-zero-downtime swaps and **instant rollback** (point symlink back to previous release). Test symlink support on the Hostinger account before relying on it. |
| Database migrations | None (Laravel DB-independent by Phase 5 decision) | Only add `php artisan migrate --force` to production post-deploy if a future feature introduces real Laravel migrations — with backups first. |
| CORS and frontend env | `CORS_ALLOWED_ORIGINS` includes Cloudflare staging URL; `VITE_API_BASE_URL` points to staging API | Set `VITE_API_BASE_URL=https://api.corporacionazul.com.mx` in production CI job, and `CORS_ALLOWED_ORIGINS=https://corporacionazul.com.mx,https://www.corporacionazul.com.mx` on production Laravel `.env` |

### 8.3 Recommended two-stage Vercel-like promotion model for the future

1. **Stage environment (preview/staging):** Push/merge to `staging` → CI passes → manual approval on Environment `staging` → deployed to staging URLs (`corporacion-azul-platform.pages.dev` and staging API). Stakeholders review the live staging site.
2. **Production promotion:** Open PR from `staging` → `main` (or release branch). CI passes and you review the diff on GitHub. Merge to `main` → CD for `main` runs CI again → pauses at **Environment `production` manual approval** → you click **Approve and deploy** → production goes live and smoke checks verify `https://corporacionazul.com.mx`, `https://api.corporacionazul.com.mx/api/v1/ping` and CORS.
3. **Rollback:** Trigger production CD manually with the previous good commit SHA (or re-point symlink on Hostinger) after manual approval.

### 8.4 Prerequisites before touching `corporacionazul.com.mx`

Phase 8 explicitly closed staging work **without** establishing production readiness. Before pointing `corporacionazul.com.mx` to any new deployment, a dedicated production phase should address at minimum:

- Open security risk-matrix items (`SEC-04` intermittent API unavailability, `SEC-07` WordPress core/unused plugins maintenance, `SEC-09` HSTS decision for production, `SEC-10` server banner, `SEC-11` CORS scope review).
- WordPress SMTP/email delivery in production (SMTP delivery was deferred and mail guard retained in staging Phase 3 — contact notifications must work and be tested on the real domain).
- HTTP Basic Authentication removal/adjustment for public production frontend/API/CMS REST paths as appropriate (staging CMS is Basic-Auth protected; production public content endpoints must be reachable by Laravel without exposing admin endpoints).
- Backups and restore procedure for Hostinger databases/files, TLS certificates on all production domains, and a documented DNS cutover plan that preserves email records and can revert quickly.

The existing production website `corporacionazul.com.mx` remains **completely untouched** by Phase 9.

## 9. Issues and Resolutions Summary

| Issue / constraint | Resolution in Phase 9 |
|---|---|
| New dependency advisories broke `composer audit` and `npm audit` after Phase 8 closure | Minimal lock-file updates (`commonmark` 2.11.2, `pint` v1.33.0, `semver`) with re-verified tests; audits enforced in CI |
| Pint failed on 14 pre-existing PHP files | One-time formatting commit (formatting only) so `pint --test` can be a clean blocking check |
| HelioHost has no SSH shell and disables `proc_open` / `exec` | `vendor/` built on CI runner, ZIP uploaded via FTPS, server-side PHP runner executed via Plesk Scheduled Task using in-process Artisan (`Kernel::call`) |
| Risk of overwriting server `.env` or deleting uploads/logs/sessions during auto-deploy | `.env*` excluded from zip and protected in runner; `storage/` files never in manifest; deletion restricted strictly to stale files from previous manifest; all enforced in automated sandbox tests |
| Risk of deploying a corrupted or partial FTP upload | `.zip.part` upload + `SIZE` verification + atomic rename + trigger uploaded last; full SHA-256 manifest verification in staging dir before live sync |
| Risk of stuck maintenance mode or mixed classes after failed deploy | Laravel bootstrapped only after file sync; `disableMaintenance()` executed on both success and failure paths |
| Cloudflare Git integration deploys independently of GitHub CI | CI artifact `frontend-dist` deployed via Wrangler Direct Upload gated by `needs` and environment approval; documented switch to disable Pages automatic Git builds |
| CI token and action supply-chain hygiene | SHA-pinned actions, `contents: read` minimal permissions, `persist-credentials: false`, no `secrets: inherit` into CI jobs, LF `.gitattributes` |
| `FTP_SERVER` pasted with labels/quotes/schemes caused DNS/format failures on runs #1–#3 | Normalized host in `upload_ftps.py` (strip `KEY=` prefixes, quotes, URL schemes, trailing slashes) with unit tests; non-secret diagnostic categories printed on failure |
| HelioHost `530 Login incorrect` on FTPS port 21 despite correct hostname | HelioHost Plesk/FTP password sync issue — fixed by resetting FTP/system password in Plesk and confirming in WinSCP/FileZilla before saving secrets |
| FTP user lands in account home directory instead of API app root | Added Environment variable `FTP_REMOTE_DIR = api.johanlopezrey1.helioho.st`; uploader verifies `artisan` and `public` exist in target dir and refuses otherwise |
| Cloudflare new `cfut_`/`cfat_` token format and curly-quote wrappers caused HTTP 400 `6111` | Added `scripts/ci/prepare_cf_secrets.py` to extract `cfut_`/`cfat_` tokens cleanly, mask them via `::add-mask::`, and verify via `/user/tokens/verify` or `/accounts/{account_id}/tokens/verify` |
| First backend CD run took ~14.5 min despite runner taking 23.41 s | Upload & runner execution are fast; elapsed time is Plesk Scheduled Task cadence — keep task Active with cron `* * * * *` (every minute) |

## 10. Completion Status

| Task | Status |
|---|---|
| 9.1 Pipeline configuration | **Completed** (`actionlint` clean and executed on GitHub-hosted `ubuntu-latest` runners in PR CI and live CD runs) |
| 9.2 Backend CI | **Completed** (passed on GitHub Actions on PR #18 and on `staging`: 54 Laravel tests / 177 assertions, `composer audit`, Pint, deploy tooling tests — now 13 Python unit tests — Plesk runner sandbox test, WordPress plugin lint) |
| 9.3 Frontend CI | **Completed** (passed on GitHub Actions on PR #18 and on `staging`: `npm audit` 0 vulnerabilities, 13 tests, ESLint, production build, `frontend-dist` artifact) |
| 9.4 Continuous Deployment | **Completed** for staging (live backend deploy to HelioHost and live frontend deploy to Cloudflare Pages via Wrangler executed on December 24, 2026 after manual approval on Environment `staging`, with all post-deploy smoke checks passing; `main` does not deploy anywhere; production unchanged) |
| 9.5 Pipeline validation | **Completed** (local unit, integration, negative-path, live read-only baseline, clean-clone dry run, remote PR CI runs, verified manual approval pause with zero server changes while pending, safe pre-deployment failure behavior on runs #1–#4, and successful end-to-end live CD run #5 `51632453449`) |
| 9.6 Documentation | **Completed** (`docs/deployment/09-ci-cd.md` includes real run IDs, URLs, durations, live `release.json` metrics, credential-handshake troubleshooting record, runbook, rollback instructions and future Hostinger production blueprint) |

Scope notes (optional items intentionally not performed):
- Fault-injection commit with failing unit test was not pushed to `staging` to avoid breaking `staging`; CI gating is enforced by `needs: [backend-ci, frontend-ci]` plus explicit `success()`, and CD run #1 proved PRs never run CD and failed deploy runs stop before touching services.
- Branch protection rules on `staging`/`main` were documented with exact check contexts (`Backend CI (PHP 8.3)`, `Frontend CI (Node 22)`) but not enabled by default, so the owner keeps existing direct-push flexibility on `staging`.
- Live rollback via `workflow_dispatch` was documented with exact branch-policy-safe steps but not drilled against staging.

**Conclusion:** Phase 9 CI/CD is implemented, validated and operating on the **staging** environment. A push (or merge) to `staging` runs Backend CI and Frontend CI on Linux runners, pauses both deployments at the manual approval gate on GitHub Environment `staging` (no server changes occur while pending), and after approval deploys the exact CI-tested code to HelioHost (`api.johanlopezrey1.helioho.st`) and Cloudflare Pages (`corporacion-azul-platform.pages.dev`) and verifies them with non-destructive smoke checks. The `.env` file and `storage/` data on HelioHost were preserved, and the existing production website `corporacionazul.com.mx` remains unchanged.

**Operational reminder for future deploys:** Keep the HelioHost Plesk Scheduled Task **Active** and set its schedule to **every minute (`* * * * *`)** so the server runner picks up new releases promptly. In validated run #5 the runner itself took only **23.41 seconds**, whereas total job time was 873 s mainly while waiting for the runner to fire. Also note the convention of adding **`[skip ci]`** to documentation-only commits pushed directly to `staging` so they do not trigger a full deployment cycle.

**Next phase:** Phase 10 / Production preparation (when planned). Before targeting `corporacionazul.com.mx` on Hostinger, complete the production readiness prerequisites in Section 8.4 and configure a separate GitHub Environment `production` with manual approval. Staging CI/CD does not require further setup.
