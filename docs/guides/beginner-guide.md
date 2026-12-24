# Beginner's Manual — Corporación Azul Platform

> 🌐 **Language:** English | **[🇪🇸 Leer en Español](manual-principiante.md)**
>
> **Who is this guide for?** Anyone starting on the project with little or no prior experience in Git, React, Laravel, or CI/CD — and also stakeholders or team leads who need to review or approve changes.
>
> **What will you achieve with it?** Understand how the platform is structured, know which files to touch for everyday tasks, make changes safely, and publish to **staging** with confidence (with or without an AI coding agent).

**Repository:** `johanUtm04/corporacion-azul-platform`  
**Branch where this guide lives:** `staging` (it will also reach `main` when `staging` is eventually merged into `main`)  
**Language:** English  
**Guide version:** December 2026 — covers the live, validated Phase 9 CI/CD setup.

> 🔒 **Repository security rule #1:** the GitHub repository is **public** (anyone on the internet can read its code and documentation). Therefore, **never** write passwords, tokens, `.env` keys, personal data, or credential-containing backup files inside `docs/` or anywhere else in the project.

---

## Contents

1. The project in 5 minutes (what it does and how it fits together)
2. Environments: local vs. staging vs. production (which URL is which)
3. Git concepts in plain English
4. Repository map (what lives in each folder)
5. Setting up your computer (one time only)
6. How to see changes before publishing them (3 ways, from easiest to most complete)
7. Practical recipes: "which file do I edit to change...?"
8. Full daily workflow to publish to staging (with AI or manually)
9. What CI/CD does automatically and what you should check
10. How to roll back a change if something goes wrong
11. Security rules nobody should break
12. Common problems and quick fixes
13. Where to find the rest of the technical documentation
14. One-page cheat sheet (keep next to your monitor)

---

## 1. The project in 5 minutes

Corporación Azul Platform is a **corporate web platform** with a product catalog, brands, branches, success stories, and a contact form. It is built as a **monorepo** (one Git folder containing several separate applications that work together).

### Architecture at a glance

```text
Visitor's web browser
        |
        v
+-------------------------------+
| FRONTEND — React + TypeScript |
| Cloudflare Pages              |   Renders pages, buttons, catalog and contact form.
| (what users see)              |   Holds NO secret credentials.
+-------------------------------+
        |  HTTP requests (JSON)
        v
+-------------------------------+
| BACKEND API — Laravel (PHP)   |
| HelioHost (api.* subdomain)   |   Validates input, applies security (CORS, rate limit),
|                               |   normalizes products and talks to WordPress.
+-------------------------------+
        |  Authenticated HTTP requests
        v
+-------------------------------+
| CMS — Headless WordPress      |
| HelioHost (cms.* subdomain)   |   Where products, brands and categories are edited.
| + MySQL + Fluent Forms        |   Where contact messages are stored.
+-------------------------------+
```

### Why is it separated like this?

- **React (`frontend/`)** handles presentation and user interaction. It builds into static assets (HTML/CSS/JS) served fast by Cloudflare Pages.
- **Laravel (`backend/`)** is a **middle-tier REST API**: we never let the browser talk directly to WordPress. Laravel validates inputs, rate-limits contact submissions, keeps WordPress credentials secret, and returns clean, predictable JSON.
- **WordPress (CMS)** is the source of truth for content (products, brands, categories). Content changes made by editors in WordPress **appear immediately without rebuilding or redeploying code**.
- **MySQL database:** belongs to WordPress only. **Laravel has NO database of its own** (formal Phase 5 decision): the catalog lives in WordPress, branch data is a static TypeScript array (`branches.ts`), Laravel cache/sessions use the filesystem, and the queue connection is `sync`. That makes the backend lightweight and easy to deploy.

---

## 2. Environments: local vs. staging vs. production (which URL is which)

An **environment** is where a specific version of the project runs. Never mix them up:

| Environment | Frontend (React) | Backend API (Laravel) | WordPress CMS | Git branch that feeds it |
|---|---|---|---|---|
| **Local (your PC)** | `http://localhost:5173` (or Vite's port) | Local (`php artisan serve`, usually `:8000` or `:8080`) | Local on Laragon (`http://corporacion-azul-wp.test`) | Whatever branch you have checked out |
| **Staging (testing / stakeholder review)** | `https://corporacion-azul-platform.pages.dev` | `https://api.johanlopezrey1.helioho.st` | `https://cms.johanlopezrey1.helioho.st` (HTTP Basic Auth protected) | **`staging`** (via CI/CD with manual approval) |
| **PR Preview** | Temporary URL like `https://<hash>.corporacion-azul-platform.pages.dev` | Points to the configured staging API (see CORS note below) | Staging | PR branch (`feat/*`, `fix/*`) |
| **Real Production** | `corporacionazul.com.mx` (current live site — **not yet managed by this pipeline**) | Future production (planned on Hostinger) | Production | **`main` / future production phase — DO NOT connect yet** |

**Key things to remember:**
- **`staging` is our shared testing environment.** Everything deployed by this CI/CD goes to staging (`*.pages.dev`, `api.*.helioho.st`, `cms.*.helioho.st`).
- **Real production (`corporacionazul.com.mx`) is separate and untouched.** No push or PR to this repository changes the live production website.
- **CORS on previews:** Laravel enforces an explicit origin allowlist (`CORS_ALLOWED_ORIGINS`) that includes `http://localhost:5173` and `https://corporacion-azul-platform.pages.dev`. Temporary PR preview subdomains are **not** on that allowlist, so on a preview URL you can perfectly check **text, colors, layout and static pages**, but dynamic catalog calls or contact submissions may fail due to CORS. To review UI changes with real catalog data and no CORS issues, use **Method 2 in Section 6** (local frontend pointing to the staging API).
- **The staging contact form is live:** submitting it creates real entries in WordPress **Fluent Forms** on staging, and the endpoint is rate-limited to **5 submissions per minute per IP**. Never run automated bulk submissions against it.

---

## 3. Git concepts in plain English

Think of Git as a shared folder on the internet with a complete history of snapshots and changes.

| Term | What it means in plain English | Real example in this project |
|---|---|---|
| **Repository (repo)** | The project folder plus its full change history, hosted on GitHub. | `corporacion-azul-platform` |
| **Branch** | An isolated line of work where you can make changes without touching stable code. | `staging`, `feat/button-color` |
| **`main`** | Main stable code branch. **We do not push experiments here.** | Reserved for future production |
| **`staging`** | Integration and stakeholder-review branch. Publishes to staging after CI + manual approval. | Where we tested the hero text change |
| **`feat/...` or `fix/...`** | Short-lived branches for a new feature (`feat`) or a bug fix (`fix`). | `feat/hero-cerca-de-ti` |
| **Commit** | A saved snapshot locally with your changes and a message describing them. | `style(frontend): update hero heading...` |
| **Push (`git push`)** | Upload your commits from your PC to GitHub. **Pushing to a feature branch does NOT publish to staging.** | `git push -u origin feat/button-color` |
| **Pull / Fetch** | Download the latest commits from GitHub to your PC. | `git pull` on `staging` |
| **Pull Request (PR)** | A merge request on GitHub's website showing line-by-line changes and running automated tests (CI). | PR #18 and PR #19 into `staging` |
| **Merge** | Accept and integrate a PR's commits into the target branch (`staging`). | Merging a PR into `staging` |

### Branch strategy (Phase 2)

- **`main`** = stable application code.
- **`staging`** = integration and stakeholder review. Only publishes to staging after CI passes and someone approves on GitHub.
- **`feat/short-description`** = new feature or visual change.
- **`fix/short-description`** = bug fix.

---

## 4. Repository map (what lives in each folder)

```text
corporacion-azul-platform/
├── frontend/               # React + TypeScript + Vite application
├── backend/                # Laravel (PHP) REST API
├── wordpress/
│   └── plugins/            # Custom WordPress plugins (PHP)
├── scripts/                # CI/CD tooling (deployment & smoke checks)
├── .github/
│   └── workflows/          # GitHub Actions CI/CD definitions
├── docs/                   # All project documentation (safe for Git)
├── .gitattributes          # Normalizes line endings to LF across Windows/Linux
├── .gitignore              # Defines what Git must NOT track
└── README.md               # Repository landing page
```

### Inside `frontend/` (React)

| Path | Contents | Examples of what to edit here |
|---|---|---|
| `frontend/src/pages/` | Full pages per route: `Home`, `Products`, `Brands`, `Branches`, `SuccessStories`, `AboutUs`, `Contact`, `NotFound` | Change overall layout of About Us (`AboutUs/AboutUsPage.tsx`) |
| `frontend/src/features/` | Components and logic grouped by domain: `corporate`, `products`, `brands`, `branches`, `contact` | Hero in `corporate/HomeHero.tsx`, branches in `branches/branches.ts`, form schema in `contact/contactSchema.ts` |
| `frontend/src/components/layout/` | Pieces rendered across pages | `Header.tsx` (top nav/logo), `Footer.tsx` (footer) |
| `frontend/src/styles/` | Design tokens and global styles | **`tokens.css`** → corporate colors (`--color-primary`), fonts, tokens |
| `frontend/src/services/api/` | HTTP calls to Laravel API and Zod response validation | `products.ts`, `contact.ts`, `fetchApiJson.ts`, `productSchemas.ts` |
| `frontend/public/` | Static files copied as-is into `dist` | Images in `public/images/`, `favicon.svg` |
| `frontend/tests/` | Node automated tests (`npm test`) | `fetchApiJson.test.mjs` |
| `frontend/package.json` | Dependencies and npm scripts (`dev`, `build`, `lint`, `test`) | Usually do not edit by hand unless adding a package |

### Inside `backend/` (Laravel)

| Path | Contents | When to touch it |
|---|---|---|
| `backend/routes/api.php` | Endpoint list (`/api/v1/ping`, `/products`, `/products/{id}`, `/product-filters`, `/contact`) | Adding a new route or endpoint |
| `backend/app/Http/Controllers/` | Controllers: `Api/V1/ProductController.php`, `Api/ContactController.php` | Endpoint logic or HTTP status codes |
| `backend/app/Http/Requests/StoreContactRequest.php` | Contact form validation rules | Changing max lengths or required fields (**sync with React schema**) |
| `backend/app/Services/WordPress/` | HTTP client to WP (`WordPressClient.php`) and normalization (`ProductNormalizer.php`) | How Laravel fetches from WP and transforms names/categories/HTML entities |
| `backend/app/Services/WordPressContactClient.php` | HTTP client to WP Contact Bridge | Contact form submission integration |
| `backend/app/Http/Middleware/SecurityHeaders.php` | Security response headers (`X-Content-Type-Options`, etc.) | Security header adjustments |
| `backend/app/Providers/AppServiceProvider.php` | Service registration and `public-submissions` rate limiter (5/min) | Adjusting rate limits (carefully) |
| `backend/tests/Feature/` and `backend/tests/Unit/` | PHPUnit / Artisan tests | Add tests when you add behavior |
| `backend/composer.json` / `composer.lock` | PHP packages | Update via Composer, never by editing `vendor/` directly |

> **Never edit `backend/vendor/` or `frontend/node_modules/`:** they hold third-party libraries generated by Composer/npm and are **ignored by Git**. Any manual edit there is wiped out on the next `composer install` or `npm ci`.

### WordPress plugins (`wordpress/plugins/`)

- `ca-contact-bridge/ca-contact-bridge.php`: handles `POST /wp-json/ca/v1/contact` with token auth and saves to Fluent Forms (Form ID `3`).
- `ca-content-model/ca-content-model.php`: registers custom post type `ca_product` and taxonomies `ca_brand` and `ca_product_category`.

**Important:** these plugin files are version-controlled in the repo for backup and reference, but **WordPress filesystem deployment is still manual** on the server (not automatic in CI/CD). That protects uploaded media, third-party plugins and forms.

---

## 5. Setting up your computer (one time only)

On the main development machine (Windows with Laragon) everything is already installed. For a fresh machine you need:

1. **Git for Windows** (includes Git Credential Manager for GitHub sign-in).
2. **Node.js 22** (reference version: `22.23.4`; recent 22.x releases work).
3. **PHP 8.3 + Composer 2** (bundled with Laragon: `C:\laragon\bin\php\...` and `C:\laragon\bin\composer\...`).
4. **VS Code** (recommended; `Ctrl+Shift+F` searches across the whole codebase).

Verify in PowerShell:

```powershell
git --version
php -v
node -v
composer -V
cmd /c "npm -v"
```

### Important Windows PowerShell quirk (we hit this on this PC)

Some Laragon setups have PowerShell script execution disabled, so running `npm run build` directly throws:

```text
npm.ps1 cannot be loaded because running scripts is disabled on this system...
```

**Quick fix without changing system execution policies:** invoke `npm` through `cmd /c`:

```powershell
cmd /c "npm ci"
cmd /c "npm test"
cmd /c "npm run lint"
cmd /c "npm run build"
```

### Install dependencies (first time, or whenever `package-lock.json` / `composer.lock` changes)

From the repository root:

```powershell
# Frontend dependencies (clean, exact lock-file install)
cmd /c "cd frontend && npm ci"

# Backend dependencies
cd backend
composer install
cd ..
```

---

## 6. How to see changes before publishing them (3 ways)

### Method 1 — Automatic Cloudflare Preview on the PR ⭐ (easiest to share)

- **How it works:** open a Pull Request from your branch to `staging`. Cloudflare Pages automatically builds a preview and posts a comment on the PR with the **Preview URL** (takes ~20–40 seconds).
- **Great for:** reviewing text, headings, colors, images, responsive layout, and sharing a link with your boss via chat/email.
- **Limitation:** because of CORS, API calls from that temporary preview subdomain may be blocked (dynamic catalog). To review with real product data, use **Method 2** below.

### Method 2 — Local frontend connected to the live staging API ⭐ (best for real-data development)

You can run the frontend locally on your PC using **real staging product data** without starting Laravel or WordPress locally, and with **no CORS errors** because `http://localhost:5173` is already on the backend's CORS allowlist.

1. Create `frontend/.env.local` (protected by `.gitignore` via `*.local` — **never committed to GitHub**):

```ini
VITE_API_BASE_URL=https://api.johanlopezrey1.helioho.st
```

2. In PowerShell, from `frontend/`:

```powershell
cd C:\laragon\www\corporacion-azul-platform\frontend
cmd /c "npm run dev"
```

3. Open Chrome at **http://localhost:5173**
   - Saving edits in `frontend/src/...` updates the browser **instantly** (Vite Hot Reload).
   - Stop the server with `Ctrl + C` when done.
   - If you run a local `npm run build` while `.env.local` exists, your local `dist/` embeds that URL — `dist/` is gitignored and CI/CD always builds with its own clean environment variables, so remote deployments are unaffected.

### Method 3 — Full local stack (React + local Laravel + local WordPress)

Only needed when changing **Laravel PHP code or WordPress plugin code** and you want to test against local services without touching staging:

- **Local Laravel API:** from `backend/`, make sure `.env` exists (`copy .env.example .env` and `php artisan key:generate` if not already present) and run `php artisan serve` (defaults to port `8000`). Then set `VITE_API_BASE_URL=http://127.0.0.1:8000` in `frontend/.env.local`.
- **Local WordPress on Laragon:** `http://corporacion-azul-wp.test`.
- **Honest note on local stack status (documented in Phase 8, Section 8):** after a workstation restoration, WordPress local files and database were recovered, but the full React↔Laravel↔WordPress local integration and local WP admin login were not re-confirmed. In contrast, **Laravel's automated test suite passes without any database** (`php artisan test` → 54 tests). For UI work, Methods 1 and 2 are the most reliable options.

---

## 7. Practical recipes: "which file do I edit to change...?"

Universal shortcut: in VS Code press **`Ctrl + Shift + F`** and paste a visible sentence from the page. It takes you straight to the exact file.

| Task | Main file(s) (verified paths) | Details / cautions | Deploy needed? |
|---|---|---|---|
| Change homepage main heading (hero) | `frontend/src/features/corporate/HomeHero.tsx` | The `<h1>` has plain text plus an accent-colored `<span>`. Live example we applied: `Materiales para la construcción` + `<span> cerca de ti</span>` | Yes (frontend) |
| Change global corporate primary color (buttons, accents, brand links) | `frontend/src/styles/tokens.css` | `--color-primary` token (currently `#103b70` blue). Affects the **entire site** — check text contrast. | Yes (frontend) |
| Change only the hero button's style | `frontend/src/features/corporate/HomeHero.css` (classes like `.btn-primary` / `home-hero-secondary`) | `.btn-primary` may be shared by other sections; to target just one button, add a dedicated class in `HomeHero.css`. | Yes (frontend) |
| Edit top navigation or logo | `frontend/src/components/layout/Header.tsx` (plus `MobileMenu.tsx` for mobile) | Check both desktop and mobile menus | Yes (frontend) |
| Edit footer / static contact info | `frontend/src/components/layout/Footer.tsx` | — | Yes (frontend) |
| Edit branch addresses, hours or maps | `frontend/src/features/branches/branches.ts` | Static TypeScript dataset (not stored in WordPress) | Yes (frontend) |
| Edit "About Us" / Success Stories text | `frontend/src/pages/AboutUs/AboutUsPage.tsx` or `frontend/src/pages/SuccessStories/SuccessStoriesPage.tsx` | — | Yes (frontend) |
| **Add or edit products, brands or categories** | **No code changes** → WordPress admin dashboard (staging, or production when it exists) | Managed in `wp-admin`. Phase 7 proved updating a product **requires no rebuild and no redeploy** | **NO** (live immediately) |
| Change contact form validation rules | React: `frontend/src/features/contact/contactSchema.ts`<br>Backend: `backend/app/Http/Requests/StoreContactRequest.php`<br>WP bridge: `wordpress/plugins/ca-contact-bridge/ca-contact-bridge.php` | **Keep all 3 layers in sync** when changing rules (message max length, allowed subjects, etc.) and update tests on both sides | Yes (frontend + backend) |
| Change product API response or filters | `backend/app/Http/Controllers/Api/V1/ProductController.php`, `backend/app/Services/WordPress/ProductNormalizer.php` | Add tests in `backend/tests/Feature/WordPressProductTest.php`. Keep compatible with Zod (`productSchemas.ts`) or update both together | Yes (backend) |
| Change allowed CORS origins | Laravel server's `.env` file (`CORS_ALLOWED_ORIGINS`) — never `.env` in Git | Apply via `config:clear` on the server (automatically run by `deploy-runner.php` after deploys) | Server env change only |

---

## 8. Full daily workflow to publish to staging

### Path A — Asking an AI coding agent (fastest, zero typing of git commands)

You can ask an AI agent (such as OpenCode) connected to this project directly. The clearer you are about **what** you want and **how far** it should go, the fewer back-and-forth steps you need.

#### Magic phrases depending on how far you want to go

| What you want | What to tell the agent |
|---|---|
| Review first before publishing | *"Change [text/style] to [new value]. **Preview only first**, do not merge to staging yet."* |
| Put it live on the staging link now | *"Change [text/style] to [new value]. **Push it straight to staging** (merge + approval) and tell me when it is live."* |
| Quick frontend-only change (no backend) | *"Push it straight to staging **deploying only the frontend** (no backend) so it takes ~1 minute."* *(The workflow already supports `workflow_dispatch` with `deploy_backend: false`; the agent can trigger it after placing the commit on `staging`.)* |

#### What the agent should do for you (and you should verify)

1. Create a new branch (`feat/...` or `fix/...`) from up-to-date `staging`.
2. Make the edit and **run local checks** (`npm test`, `npm run lint`, `npm run build`, or `php artisan test` as applicable).
3. Push the branch and open a **Pull Request into `staging`**.
4. Wait for checks and **give you the Preview link** if you asked to review first.
5. If you asked to publish to staging: **merge into `staging`** and approve Environment `staging`, then **verify on the live URL** that the change is actually being served (not just "workflow finished").
6. Sync your local `staging` branch on your PC.

#### What you check in 2 minutes (simple human review)

- **On the PR (`Files changed` tab):** did only the expected files change? Are there **no** `.env`, `.env.local`, passwords, or `node_modules` files?
- **On the Preview:** does it look like what you asked? Does it look right on mobile (Chrome F12 → Toggle Device Toolbar)?
- **On the main link after approving:** hard-refresh with **`Ctrl + F5`** (bypasses browser cache) to confirm it is live.

---

### Path B — Manually via terminal (to learn doing it yourself)

Run these steps in order from the repository root (`C:\laragon\www\corporacion-azul-platform`).

#### Step 1 — Always start from clean, up-to-date `staging`

```powershell
git checkout staging
git pull
git status
```

`git status` should report *"working tree clean"*. Do not mix leftover changes from another task.

> *Note on `git pull` with Laragon:* if Git launches the interactive `helper-selector` in a non-interactive shell, use a normal interactive Git Bash / PowerShell window (so it can prompt once) or run `git fetch origin` followed by `git merge --ff-only origin/staging`.

#### Step 2 — Create your branch

```powershell
git checkout -b feat/my-descriptive-change
```

#### Step 3 — Edit the code

Open VS Code and edit the file(s) using the recipes in Section 7. If using Method 2 locally (`npm run dev`), you see changes live at `http://localhost:5173`.

#### Step 4 — Run local checks before pushing

For **frontend** changes:

```powershell
cd frontend
cmd /c "npm ci"
cmd /c "npm test"
cmd /c "npm run lint"
cmd /c "npm run build"
cd ..
```

For **backend** changes:

```powershell
cd backend
composer install
vendor/bin/pint          # auto-formats code style
vendor/bin/pint --test   # verifies style is clean
php artisan test         # runs the 54+ tests
cd ..
```

If anything fails locally, **fix it before pushing** — it saves you failed CI cycles.

#### Step 5 — Review what you are saving and commit

```powershell
git status
git diff
```

- `git status` shows modified and untracked files.
- `git diff` shows exact line changes.
- Confirm **no** `.env`, `.env.local`, `vendor/`, `node_modules/`, or `dist/` files appear.

Stage and commit:

```powershell
git add frontend/src/features/corporate/HomeHero.tsx   # use your real file path(s)
git commit -m "style(frontend): short description of the change"
```

**Commit message convention used in this repo** (Conventional Commits style):

| Prefix | When to use it | Example |
|---|---|---|
| `feat(...)` | New feature | `feat(contact): add company field` |
| `fix(...)` | Bug or security fix | `fix(api): fix taxonomy timeout` |
| `style(...)` | Visual change (color, text, CSS) | `style(frontend): update primary button color` |
| `docs(...)` | Documentation only | `docs(guides): add deploy example` |
| `test(...)` / `chore(...)` | Tests / tooling maintenance | `chore(ci): bump pinned action version` |

#### Step 6 — Push the branch to GitHub

```powershell
git push -u origin feat/my-descriptive-change
```

**What happens on this `push` (key reminder):**
- **The main staging URL does NOT change.** `corporacion-azul-platform.pages.dev` stays untouched.
- **CI does not run on this branch push yet** (by design, standalone CI workflows run on `pull_request`; `Continuous Deployment` runs on push to `staging`). CI starts as soon as you open the PR in the next step.

#### Step 7 — Open the Pull Request on GitHub

When `push` finishes, GitHub prints a direct link like:

```text
https://github.com/johanUtm04/corporacion-azul-platform/pull/new/feat/my-descriptive-change
```

Or go to **https://github.com/johanUtm04/corporacion-azul-platform/pulls** and click **New pull request**:
- **base:** `staging`  ←  **compare:** `feat/my-descriptive-change`
- Add a clear title and click **Create pull request**.

---

## 9. What CI/CD does automatically and what you should check

### Stage 1 — On the Pull Request (does NOT deploy the main staging site)

Checks appear at the bottom of the PR page:

| Check | What it does | Expected |
|---|---|---|
| **`Backend CI (PHP 8.3)`** | Validates composer files, runs `composer audit`, Pint style check, 54+ Laravel tests, and deployment script tests | ✅ `success` |
| **`Frontend CI (Node 22)`** | Runs `npm ci`, `npm audit`, 13+ tests, ESLint, production build and uploads `frontend-dist` artifact | ✅ `success` |
| **`WordPress Plugins PHP Lint`** | Checks PHP syntax of custom WordPress plugins | ✅ `success` |
| **`Cloudflare Pages`** | Builds a temporary **preview URL** for the frontend code on the PR (does not touch main staging URL) | ✅ `success` |

- **Where to grab the Preview link:** in the PR conversation, look for the comment from bot **cloudflare-workers-and-pages[bot]** ("Deploying corporacion-azul-platform ... Deploy successful!"). It includes the `Preview URL` and the cleaner `Branch Preview URL`.
- **What if a check turns red (`failure`)?** Click `Details` → on GitHub Actions look at the red step and read its last lines. You can paste that error or ask an agent: *"Check the failing checks on PR #XX and fix them on its branch."* The agent fixes, commits and pushes to the same branch, and the PR re-runs checks automatically.

### Stage 2 — Merge to `staging` (ready to deploy, but protected)

1. Once CI is green (and you reviewed the preview), click **Merge pull request** → **Confirm merge**.
2. GitHub starts the **`Continuous Deployment`** workflow (`push` to `staging`):
   - Re-runs `Backend CI` and `Frontend CI` on the **exact merge commit** now on `staging` (~40 seconds). If CI fails here, deploy jobs never run.
   - Then **pauses in yellow: `Waiting` / `Review deployments`** because it is protected by GitHub Environment **`staging`**.

While it is in **Waiting**, your websites remain completely unchanged (verified live in Phase 9: zero server files change before approval).

### Stage 3 — Manual approval and deployment

1. On the GitHub Actions run page (`Continuous Deployment`), click **Review deployments** (yellow/gray button).
2. Check the **`staging`** checkbox and click the green **Approve and deploy** button.
3. What gets deployed and approximate durations:
   - **Frontend (Cloudflare Pages):** downloads the `frontend-dist` artifact built in CI (does not rebuild) and deploys it with Wrangler → **~20 seconds** after approval. Automated smoke checks verify routes and CORS.
   - **Backend (HelioHost):** runs production `composer install --no-dev` on the runner, builds `release.zip` with a SHA-256 manifest, uploads it via FTPS to `.deploy-incoming/`, and waits for the **Plesk Scheduled Task** to execute `deploy-runner.php`. Server-side extraction takes **~23 seconds**, but **total wait time depends on Plesk's cron interval**:
     - With cron set to **every minute (`* * * * *`)**: the full backend job normally takes **~2–3 minutes**.
     - If the Plesk task has a longer interval (e.g., 15 minutes) or is inactive: the backend job keeps polling until Plesk runs the script (polling timeout is 20 minutes; job timeout is 35 minutes). If that happens, someone with Plesk access can click **Run Now** on the task or fix its cron schedule to `* * * * *`.

4. **If you want to publish a frontend-only change without waiting for Plesk:**
   - From GitHub web (no code edits): in **Actions → Continuous Deployment → Run workflow**, run manually with `ref` = `staging`, `deploy_backend` = `false`, `deploy_frontend` = `true` (after any earlier full run still queued/in-progress finishes or is canceled, since CD serializes runs in group `continuous-deployment-staging` without canceling in-flight runs).
   - Asking the AI agent: say *"publish only the frontend to staging"* and the agent handles orchestration via `workflow_dispatch` (e.g., merging with `[skip ci]` to suppress the redundant automatic full deploy, then dispatching frontend-only and approving).

### What if I only edited documentation (`docs/`, `README.md`)?

For **documentation-only** commits pushed directly to `staging`, include **`[skip ci]`** in the commit message:

```bash
git commit -m "docs(guides): fix example in manual [skip ci]"
```

GitHub Actions honors `[skip ci]` on the pushed head commit and **skips starting workflows**, avoiding unnecessary deployments. *(Never use `[skip ci]` on code changes you actually want deployed.)*

---

## 10. How to roll back a change if something goes wrong

Because **Laravel has no database migrations** (no business tables to roll back) and WordPress content is untouched by deployments, reverting code is safe and fast.

### Method 1 — GitHub "Revert" button on the PR (cleanest for beginners)

1. Go to **Pull requests → Closed** and open the PR that introduced the issue (e.g., PR #19).
2. Click the **Revert** button (in the PR's timeline). GitHub automatically creates a **new inverse PR** that undoes exactly those code changes.
3. Open that PR against `staging`, wait for green CI, merge it, and click **Approve and deploy** on Environment `staging`.
4. Within a few minutes `corporacion-azul-platform.pages.dev` is back to the previous version.

*Why `Revert` instead of deleting history?* It adds a new corrective commit without rewriting shared history — anyone who already pulled `staging` stays safe.

### Method 2 — Redeploy a previous known-good commit (no code edits)

In **Actions → Continuous Deployment → Run workflow**:
- Leave **Use workflow from** on branch **`staging`**. (Important: Environment `staging` has a deployment branch policy allowing only the `staging` branch.)
- In the `ref` input field, enter the **SHA of the previous good commit**.
- Choose `deploy_frontend = true` and `deploy_backend` as needed.
- When triggered, the workflow runs CI on that SHA, pauses for `staging` approval, and deploys that previous version after approval.

---

## 11. Security rules nobody should break

1. **The repository is public.** Anything committed (code, commits, `docs/`, PR descriptions, issues) is visible on the internet. If a secret is ever committed by mistake: **deleting it in the next commit is not enough** — it stays in Git history. **Rotate the secret immediately** (revoke it and generate a fresh one).
2. **Never commit `.env` or `.env.local`.** Both are covered by `.gitignore`. Check `git status` before every commit.
   - **GitHub Secret Scanning** works with Cloudflare: if a real `cfut_`/`cfat_` token is committed to a public repo, Cloudflare can **automatically revoke it** to protect your account.
3. **Passwords and tokens go only in GitHub Secrets/Variables, never in chat.** GitHub masks them as `***` in workflow logs and its API never returns secret values. Our scripts also clean stray quotes/prefixes and register dynamic masks (`::add-mask::`), but the rule stands: never paste secrets into chat.
4. **Never manually delete or overwrite `.env` or `storage/` on the server** during a deploy. The automated server runner (`deploy-runner.php`) is tested to preserve them.
5. **`deploy-runner.php` lives outside `public/`** (in the app root next to `artisan`, i.e., `api.johanlopezrey1.helioho.st/deploy-runner.php`). Its HTTP check `GET https://api.johanlopezrey1.helioho.st/deploy-runner.php` should always return **HTTP 404**.
6. **Do not disable CI security gates.** `composer audit`, `npm audit` and `pint --test` are intentionally blocking. If `audit` fails because a new advisory was published, do not blindly force-update or delete the step — apply a minimal lock-file fix, re-run tests, and commit the remediation.
7. **Production (`corporacionazul.com.mx`) is outside this pipeline.** Neither `staging` nor `main` deploys to real production today. Moving to Hostinger production later requires a dedicated production phase, a separate `production` GitHub Environment, and explicit approval.

---

## 12. Common problems and quick fixes

| Symptom | Likely cause | Quick fix |
|---|---|---|
| PowerShell red error `npm.ps1 ... running scripts is disabled` | Windows PowerShell script execution policy | Wrap the command: `cmd /c "npm run dev"` (or `npm run build`) |
| `git push` or `git pull` fails with `could not read Username ... terminal prompts disabled` or opens `helper-selector` | Laragon's system config sets `credential.helper helper-selector` with no selected helper; non-interactive shells cannot prompt | **Option A (GUI):** open PowerShell or Git Bash *normally* from your Start menu (not an agent shell), run `git pull`, and choose **manager** in the popup (saved permanently). **Option B (force GCM now):** run `git config --global credential.helper ""` followed by `git config --global --add credential.helper manager` (the empty value resets previous helpers including `helper-selector`) |
| Published and `corporacion-azul-platform.pages.dev` looks unchanged | Browser cache, run still *Waiting for approval*, or merged into another branch | 1) In GitHub Actions confirm the `Deploy Frontend` job (not just CI) is `success`. 2) Hard-refresh with `Ctrl + F5` or use Incognito |
| PR preview shows new text, but products fail to load | CORS: temporary preview subdomain is not in backend's `CORS_ALLOWED_ORIGINS` | Expected. Check text/styles on preview, and check catalog data with Method 2 (`localhost:5173` pointing to staging API) |
| After merging to `staging`, nothing changes for a long time | `Continuous Deployment` is in **`Waiting for approval`** | Open Actions → the `Continuous Deployment` run → **Review deployments → Approve and deploy** |
| `Deploy Frontend` finishes green in 20s but `Deploy Backend` keeps hanging after a text-only change | Change was frontend-only, but automatic CD also launched a backend deploy waiting on Plesk's cron | Your frontend is already live — no need to worry. To unblock future pushes from queueing behind it: click **Run Now** on the Plesk task (finishes in ~40s) or cancel that GitHub run (canceling does **not** undo an already-completed frontend deployment) |
| `composer audit` or `npm audit` fails in CI on a newly published advisory | A new security advisory was published after Phase 8 (happened with `commonmark` and `semver` at start of Phase 9) | Update minimally in `composer.lock` / `package-lock.json` (`composer update <pkg> -W --minimal-changes` or `npm audit fix`), run tests, and commit the remediation |
| CI fails on `pint --test` | PHP code formatting (import order, spacing, braces) | From `backend/` run `vendor/bin/pint` (formats only), verify `php artisan test`, commit and push |
| Backend deploy fails with `530 Login incorrect` on FTPS | HelioHost FTP password out of sync with Plesk password (known HelioHost quirk) | In Plesk reset the FTP/system user password, verify FileZilla connects on port 21 FTPS, and update `FTP_USERNAME` and `FTP_PASSWORD` in Environment `staging` secrets |
| Backend deploy fails with message saying remote dir lacks `artisan` | `FTP_REMOTE_DIR` is not pointing to the Laravel app root | FTP login lands in account home (containing `api.johanlopezrey1...`, `cms...`, `bin`, `usr`). Set Environment variable `FTP_REMOTE_DIR = api.johanlopezrey1.helioho.st` (the folder containing `artisan` and `public/`) |

---

## 13. Where to find the rest of the technical documentation

All technical documentation is version-controlled inside `docs/` (phase reports 01–09 are written in English):

| Document | What it covers |
|---|---|
| `docs/guides/manual-principiante.md` | **🇪🇸 Spanish version of this beginner's manual** |
| `docs/deployment/01-pre-deployment-audit.md` | Phase 1 — Pre-deployment audit: versions, env vars, endpoints, local baseline |
| `docs/deployment/02-repository-preparation.md` | Phase 2 — Repository prep: branch strategy, test Dockerfile, structure |
| `docs/deployment/03-wordpress-deployment.md` | Phase 3 — WordPress staging on HelioHost, plugins, Basic Auth, backups |
| `docs/deployment/04-laravel-backend-deployment.md` | Phase 4 — Laravel API on HelioHost (docroot `public/`, `.user.ini`, `.env` 600 perms, Plesk PHP tasks) |
| `docs/deployment/05-database-configuration.md` | Phase 5 — Why Laravel has no DB (`DB_CONNECTION=none`, file cache/session, sync queue) |
| `docs/deployment/06-frontend-deployment.md` | Phase 6 — React frontend on Cloudflare Pages, CORS, SPA routing, E2E checks |
| `docs/deployment/07-service-integration.md` | Phase 7 — Frontend–Backend–WordPress integration, contact contract, findings SI-01..SI-11 |
| `docs/deployment/08-security-and-testing.md` | Phase 8 — Security, risk matrix SEC-01..SEC-11, API contracts, taxonomy pagination, retries, tests |
| `docs/deployment/09-ci-cd.md` | Phase 9 — Full CI/CD: workflows, no-SSH HelioHost deploy, Wrangler, secrets, real run IDs, validation, rollback, future Hostinger plan |
| `docs/architecture/headless-wordpress-integration.md` | Technical design of headless WordPress integration |
| `docs/architecture/headless-contact-integration.md` | Technical design of contact flow with Contact Bridge and Fluent Forms |
| `docs/architecture/data-model/` | Content model JSON schema (`content-model.schema.json`) and valid/invalid samples |
| `README.md` (root) | General overview, stack and links to docs and CI/CD |

### Useful project links (staging and GitHub)

- **Staging website (main review link):** https://corporacion-azul-platform.pages.dev
- **Staging API (ping):** https://api.johanlopezrey1.helioho.st/api/v1/ping
- **GitHub repository:** https://github.com/johanUtm04/corporacion-azul-platform
- **Pull Requests:** https://github.com/johanUtm04/corporacion-azul-platform/pulls
- **GitHub Actions (workflows and runs):** https://github.com/johanUtm04/corporacion-azul-platform/actions
- **Settings → Environments (reviewers and secrets):** https://github.com/johanUtm04/corporacion-azul-platform/settings/environments
- **This guide on GitHub (`staging` branch):** https://github.com/johanUtm04/corporacion-azul-platform/blob/staging/docs/guides/beginner-guide.md
- **Spanish version on GitHub (`staging` branch):** https://github.com/johanUtm04/corporacion-azul-platform/blob/staging/docs/guides/manual-principiante.md

---

## 14. One-page cheat sheet (keep next to your monitor)

1. **Before editing anything:** be on clean, updated `staging` (`git checkout staging && git pull`) with `git status` clean.
2. **New branch for changes:** `git checkout -b feat/short-name` — never experiment directly on `main`.
3. **Text, color or React component?** Edit in `frontend/src/...` (global colors in `styles/tokens.css`; hero in `features/corporate/HomeHero.tsx`).
4. **Products, brands or categories?** Edit in **WordPress admin**, not code — they go live immediately with no deploy.
5. **Test locally before pushing:**
   - Frontend: `cmd /c "npm test"`, `cmd /c "npm run lint"`, `cmd /c "npm run build"` (inside `frontend/`).
   - Backend: `vendor/bin/pint` and `php artisan test` (inside `backend/`).
6. **Review before commit:** `git status` and `git diff` — confirm no `.env` or secrets.
7. **Push & open PR to `staging`:** `git push -u origin feat/...` and create PR with base `staging`.
   - Wait for **green CI** and **open the Cloudflare Preview URL** to review.
8. **Merge & Approve:** Merge PR into `staging` → on the `Continuous Deployment` run wait for *Waiting* → **Review deployments → Approve and deploy**.
9. **Verify live:** open `https://corporacion-azul-platform.pages.dev` with **`Ctrl + F5`** and confirm your change is there.
10. **Always secure:** public repo = zero passwords/tokens in code or docs. Do not touch production `corporacionazul.com.mx`. Add `[skip ci]` to documentation-only commits pushed straight to `staging`.

---

**Need a specific change done?** Ask the AI coding agent in this project: *"I want to [exact description]. Preview only first"* or *"Push straight to staging (frontend-only if applicable)"* and let the pipeline handle the rest.
