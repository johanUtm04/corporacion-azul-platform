# Phase 6 — Frontend Deployment

**Project:** Corporación Azul Platform
**Date:** December 2026
**Environment:** Staging
**Status:** Completed


## 1. Frontend Preparation

### Repository and development environment

| Property | Result |
|---|---|
| Source branch | staging |
| Repository | johanUtm04/corporacion-azul-platform |
| Frontend directory | frontend/ |
| Application architecture | Single Page Application (SPA) |
| Frontend framework | React 19 |
| Programming language | TypeScript |
| Build tool | Vite 8.3.7 |
| Routing library | React Router |
| Node.js version | 22.23.4 |
| npm version | 10.9.9 |
| Dependency lock file | package-lock.json |
| Lock file version control | Verified |


### Environment variables

| Configuration | Result |
|---|---|
| Environment variable | VITE_API_BASE_URL |
| Local API URL | http://127.0.0.1:8000 |
| Staging API URL | https://api.johanlopezrey1.helioho.st |
| Local environment file | .env.local |
| Local environment file tracked | No |
| Git exclusion | Verified |
| Development server port | 5173 |
| Strict port configuration | Enabled |
| Preview server port | 5173 |


### Dependency audit and remediation

| Verification | Initial result | Final result |
|---|---|---|
| npm audit | 10 vulnerabilities | 0 reported vulnerabilities |
| Critical vulnerabilities | 1 | 0 |
| Moderate vulnerabilities | 9 | 0 |
| Production dependency audit | 0 vulnerabilities | 0 reported vulnerabilities |
| Dependency installation | Passed | Passed |
| ESLint validation | — | Passed |
| TypeScript compilation | Passed | Passed |
| Vite production build | Passed | Passed |

The initial dependency audit identified vulnerabilities
associated with development tooling and its transitive
dependencies.

Affected packages included cross-spawn, minimatch,
ESLint-related packages and TypeScript ESLint dependencies.

The dependency remediation was performed using:

    npm audit fix

Forced dependency updates were not required.

The dependency lock file was updated while the existing
package.json configuration was preserved.

A clean dependency installation, static analysis and
production build were subsequently executed using:

    npm ci
    npm audit
    npm run lint
    npm run build

The updated dependency tree reported no known
vulnerabilities at the time of the audit.

| Property | Result |
|---|---|
| Modified dependency file | frontend/package-lock.json |
| Dependency remediation revision | c988a78 |
| Commit message | fix(security): resolve frontend dependency vulnerabilities |
| Remote synchronization | Verified |


### Local build validation

| Verification | Result |
|---|---|
| Build command | npm run build |
| TypeScript compilation | Passed |
| Vite compilation | Passed |
| Transformed modules | 292 |
| Output directory | dist/ |
| HTML entry point | dist/index.html |
| JavaScript and CSS bundles | Generated |
| Public images | Included |
| Static resources | Included |
| Main JavaScript bundle | 267.45 kB |
| Main JavaScript bundle (gzip) | Approximately 84.82 kB |


## 2. Cloudflare Pages Preparation

| Property | Result |
|---|---|
| Hosting provider | Cloudflare |
| Hosting service | Cloudflare Pages |
| Deployment method | Git integration |
| Git provider | GitHub |
| GitHub account | johanUtm04 |
| Repository | corporacion-azul-platform |
| Repository access | Authorized |
| Repository selection | Completed |
| Build configuration access | Verified |
| Custom domain | Not configured |


## 3. Build and Deployment Configuration

### Cloudflare Pages project settings

| Configuration | Value |
|---|---|
| Project name | corporacion-azul-platform |
| Repository | johanUtm04/corporacion-azul-platform |
| Production branch | staging |
| Framework preset | React (Vite) |
| Root directory | frontend |
| Build command | npm run build |
| Build output directory | dist |
| Deployment type | Static frontend |
| Hosting environment | Staging |


### Build environment variables

| Variable | Value |
|---|---|
| VITE_API_BASE_URL | https://api.johanlopezrey1.helioho.st |
| NODE_VERSION | 22.23.4 |


## 4. Frontend Deployment

### Initial deployment

| Property | Result |
|---|---|
| Deployment platform | Cloudflare Pages |
| Project | corporacion-azul-platform |
| Source branch | staging |
| Deployment initiation | Successful |
| Build environment initialization | Successful |
| Repository cloning | Successful |
| Application compilation | Successful |
| Static asset deployment | Successful |
| Deployment status | Successful |
| Public accessibility | Verified |
| HTTPS | Verified |
| Frontend URL | https://corporacion-azul-platform.pages.dev |


### Build execution results

| Build stage | Observed duration |
|---|---|
| Build environment initialization | 3 seconds |
| Repository cloning | 1 second |
| Application build | 16 seconds |
| Global network deployment | 4 seconds |
| Vite compilation | 371 milliseconds |
| Static assets reported | 32 |


### Single Page Application routing

| Configuration | Result |
|---|---|
| Routing implementation | BrowserRouter |
| Client-side navigation | Passed |
| Direct route accessibility | Passed |
| Browser refresh on internal routes | Passed |
| Unknown route handling | Passed |
| Application Not Found page | Verified |
| Cloudflare native SPA routing | Operational |

The initial deployment contained a redirect rule
defined in frontend/public/_redirects:

    /* /index.html 200


## 5. Functional Validation

### Frontend navigation

| Route | Result |
|---|---|
| / | Passed |
| /productos | Passed |
| /marcas | Passed |
| /sucursales | Passed |
| /casos-de-exito | Passed |
| /nosotros | Passed |
| /contacto | Passed |
| Unknown route | Application Not Found page |


### Laravel CORS configuration

The Laravel staging environment was updated to
authorize the deployed Cloudflare Pages frontend.

The following origins were configured:

    CORS_ALLOWED_ORIGINS=http://localhost:5173,https://corporacion-azul-platform.pages.dev

The existing local development origin was preserved.

The Laravel configuration cache was cleared using a
one-time Plesk PHP scheduled task.

| Property | Value |
|---|---|
| Task type | Run a PHP script |
| Script path | api.johanlopezrey1.helioho.st/artisan |
| PHP version | 8.3.37 |
| Arguments | config:clear |
| Execution method | Run Now |
| Execution result | Successful |
| Recurring execution | Not required |


### CORS and API response validation

| Test | Result |
|---|---|
| API health check | HTTP 200 |
| Cloudflare Pages origin | Authorized |
| Local development origin | Authorized |
| Unapproved origin | Not authorized by CORS |
| Wildcard origin | Not used |
| Access-Control-Allow-Credentials | true |
| Vary | Origin |
| Content-Type | application/json |
| X-Content-Type-Options | nosniff |
| Referrer-Policy | strict-origin-when-cross-origin |


### CORS preflight validation

| Verification | Result |
|---|---|
| Endpoint | /api/v1/contact |
| Request method | OPTIONS |
| Response status | HTTP 204 |
| Allowed origin | https://corporacion-azul-platform.pages.dev |
| Allowed request method | POST |
| Allowed request header | content-type |
| Credentials support | Enabled |
| Preflight cache duration | 0 seconds |


### Product catalog and filter validation

| Test | Result |
|---|---|
| Product catalog endpoint | Passed |
| Product filters endpoint | Passed |
| Product catalog rendering | Passed |
| Product search | Passed |
| Brand filtering | Passed |
| Category filtering | Passed |
| Filter reset | Passed |
| Product images | Passed |
| Brand images | Passed |
| Remote WordPress content retrieval | Passed |


### Contact form integration

| Test | Result |
|---|---|
| Frontend route | /contacto |
| Backend endpoint | POST /api/v1/contact |
| Valid contact submission | Passed |
| Success notification | Displayed |
| Form reset | Passed |
| Laravel contact integration | Passed |
| WordPress contact persistence | Passed |
| Fluent Forms target | Form ID 3 |
| WordPress submission | Entry ID 24 |
| Fluent Forms serial number | 5 |
| Submission date | December 14, 2026 |
| Submission time (CMS display) | 16:29:13 |
| Privacy consent | Verified |


### Submitted field verification

| Field | Result |
|---|---|
| Name | Verified |
| Last name | Verified |
| Email address | Verified |
| Phone number | Verified |
| State | Verified |
| Subject | Verified |
| Message | Verified |
| Privacy consent | Verified |


### Static assets and responsive rendering

| Verification | Result |
|---|---|
| Desktop viewport | 1440 px |
| Tablet viewport | 768 px |
| Mobile viewport | 390 px |
| Responsive navigation | Passed |
| Mobile navigation menu | Passed |
| Corporate logo | Passed |
| Mascot assets | Passed |
| Product images | Passed |
| Brand images | Passed |
| Responsive product cards | Passed |
| Branch maps | Passed |
| Contact form usability | Passed |
| Unwanted horizontal scrolling | None reported |


### Browser console and network validation

| Verification | Result |
|---|---|
| JavaScript console errors | None reported |
| CORS errors | None reported |
| Mixed-content errors | None reported |
| Unexpected failed resource requests | None reported |
| Requests to localhost | None reported |
| Product API requests | Passed |
| Product filters API requests | Passed |
| Remote API connectivity | Passed |
| JavaScript resources | Passed |
| CSS resources | Passed |
| Image resources | Passed |


### End-to-end architecture validation

| Component | Hosting environment | Result |
|---|---|---|
| React frontend | Cloudflare Pages | Operational |
| Laravel REST API | HelioHost Tommy | Operational |
| WordPress CMS | HelioHost Tommy | Operational |
| WordPress database | HelioHost | Operational |
| Contact bridge | WordPress plugin | Operational |
| Fluent Forms | WordPress | Operational |

The deployed architecture follows the established
application service separation:

    React Frontend
          |
          v
    Laravel REST API
          |
          v
    WordPress Headless CMS
          |
          v
    WordPress Database


## 6. Deployment Issues and Resolutions

| Issue | Resolution |
|---|---|
| Initial dependency vulnerabilities | Resolved using npm audit fix |
| Outdated transitive dependencies | Updated through package-lock.json |
| Local API environment configuration | Configured remote API URL in Cloudflare Pages |
| Frontend origin not initially authorized | Added Cloudflare Pages origin to Laravel CORS configuration |
| Laravel configuration cache | Cleared through a one-time Plesk PHP task |
| Redundant SPA redirect rule | Ignored by Cloudflare; native SPA routing validated; repository cleanup pending verification |


## 7. Technical Documentation

| Property | Result |
|---|---|
| Documentation format | Markdown |
| Documentation directory | docs/deployment/ |
| Documentation file | 06-frontend-deployment.md |
| Deployment configuration | Documented |
| Dependency remediation | Documented |
| Functional validation | Documented |
| Deployment issues | Documented |
| Sensitive credentials | Excluded |


## 8. Completion Status

| Task | Status |
|---|---|
| 6.1 Frontend preparation | Completed |
| 6.2 Cloudflare Pages preparation | Completed |
| 6.3 Build and deployment configuration | Completed |
| 6.4 Frontend deployment | Completed |
| 6.5 Functional validation | Completed |
| 6.6 Technical documentation | Prepared |

**Conclusion:** The React frontend of the Corporación
Azul Platform has been successfully deployed to
Cloudflare Pages.

The frontend communicates with the remote Laravel
REST API, which integrates with the WordPress
staging CMS.

Application navigation, catalog rendering, product
filtering, contact form submission, WordPress
persistence, responsive rendering and browser
connectivity have been validated.

The application operates remotely without requiring
the local Laragon development environment.

The staging platform is accessible through:

https://corporacion-azul-platform.pages.dev

The performed tests represent functional deployment
validation rather than a comprehensive security,
performance, accessibility or compatibility audit.

The existing production website was left unchanged.

**Next phase:** Phase 7 — Service Integration.
Validate and consolidate communication between the
deployed frontend, Laravel backend, WordPress CMS
and supporting application services.