# Phase 4 — Laravel Backend Deployment

**Project:** Corporación Azul Platform
**Date:** December 2026
**Environment:** Staging
**Status:** Completed


## 1. API Hosting Configuration

| Property | Result |
|---|---|
| Hosting provider | HelioHost |
| Server | Tommy |
| Control panel | Plesk |
| API URL | https://api.johanlopezrey1.helioho.st |
| PHP | 8.3.37 |
| PHP handler | FastCGI application |
| Deployment method | Native PHP hosting |
| Document root | api.johanlopezrey1.helioho.st/public |
| HTTPS | Verified |
| HTTP to HTTPS redirection | HTTP 301 |


## 2. Backend Preparation

| Property | Result |
|---|---|
| Source branch | staging |
| Deployment revision | b86a1d2 |
| Local automated tests | 41 passed |
| Deployment archive | Approximately 8.4 MB |
| Composer dependencies | Included in vendor/ |
| Laravel public entry point | Included |
| Apache rewrite configuration | Included (public/.htaccess) |
| Local environment file | Excluded |


## 3. Backend Deployment

| Configuration | Result |
|---|---|
| Application files | Uploaded and extracted |
| Application root | api.johanlopezrey1.helioho.st/ |
| Public directory | public/ |
| Standard file permissions | 644 |
| Standard directory permissions | 755 |
| Group and other write permissions | Removed |
| Application storage | Operational |
| Deployment archive | Outside the public document root |

### Hosting limitations

| Limitation | Resolution |
|---|---|
| PHP command unavailable | Used Plesk's Run a PHP script task |
| PHP binary path unavailable | Selected PHP 8.3.37 through Plesk |
| proc_open disabled | Used supported Artisan commands and Tinker |

Artisan commands were executed as one-time tasks using
the following configuration:

| Property | Value |
|---|---|
| Task type | Run a PHP script |
| Script path | api.johanlopezrey1.helioho.st/artisan |
| PHP version | 8.3.37 |
| Execution method | Run Now |
| Recurring execution | Not required |

Restricted PHP functions were not enabled.


## 4. Environment Configuration

### Essential security settings

| Configuration | Result |
|---|---|
| Environment file permissions | 600 |
| Direct access to .env | HTTP 403 |
| Direct access to .env.example | HTTP 403 |
| Direct access to composer.json | HTTP 403 |
| Direct access to .user.ini | HTTP 403 |
| Direct access to deployment archive | HTTP 404 |
| Laravel debug mode | Disabled |
| PHP display_errors | Off (effective local value) |
| PHP display_startup_errors | Off |
| PHP log_errors | On |

### Staging environment and application key

| Configuration | Result |
|---|---|
| APP_ENV | staging |
| APP_DEBUG | false |
| APP_URL | https://api.johanlopezrey1.helioho.st |
| APP_KEY | Generated successfully |
| Application environment | Verified using Artisan |
| Configuration cache | Cleared successfully |

The staging environment file was created from the
existing .env.example template.

The application key was generated directly on the
staging server using Artisan.


### WordPress connection and credentials

| Variable | Result |
|---|---|
| WORDPRESS_BASE_URL | https://cms.johanlopezrey1.helioho.st |
| WORDPRESS_BASIC_AUTH_USERNAME | Configured server-side |
| WORDPRESS_BASIC_AUTH_PASSWORD | Configured server-side |
| WP_CONTACT_BRIDGE_URL | https://cms.johanlopezrey1.helioho.st/wp-json/ca/v1/contact |
| WP_CONTACT_BRIDGE_TOKEN | Configured server-side |
| Authorized CMS REST access | HTTP 200 |
| Laravel product retrieval | HTTP 200 |

The WordPress connection uses the hosting-level HTTP
Basic Authentication credentials rather than the
WordPress administration login.

The contact bridge token matches the existing token
configured on the WordPress staging CMS.

No credentials, application keys or token values
are included in this document.


### CORS, cache and session settings

| Configuration | Result |
|---|---|
| CORS_ALLOWED_ORIGINS | http://localhost:5173 |
| CACHE_STORE | file |
| Cache write and read | Passed |
| SESSION_DRIVER | file |
| SESSION_SECURE_COOKIE | true |
| SESSION_HTTP_ONLY | true |
| SESSION_SAME_SITE | lax |
| SESSION_DOMAIN | null |


## 5. API Functional Testing

### Health check and content endpoints

| Endpoint | Result |
|---|---|
| GET /api/v1/ping | HTTP 200 |
| GET /api/v1/products | HTTP 200 |
| GET /api/v1/product-filters | HTTP 200 |
| GET /api/v1/products/10 | HTTP 200 |
| GET /api/v1/products/999999999 | HTTP 404 |

The Laravel API successfully retrieves product data
from the remote WordPress CMS.


### Contact form integration

| Test | Result |
|---|---|
| Endpoint | POST /api/v1/contact |
| Valid contact submission | Success: true |
| WordPress contact entry | Entry ID 22 |
| Fluent Forms target | Form ID 3 |
| Submitted fields | Verified |
| Privacy consent | Verified |
| Contact persistence | Verified |

The successful contact submission was confirmed
directly within the WordPress Fluent Forms dashboard.


### Input validation and error handling

| Test | Result |
|---|---|
| Empty request | HTTP 422 |
| Invalid email | HTTP 422 |
| Invalid subject | HTTP 422 |
| Invalid state | HTTP 422 |
| Privacy consent not accepted | HTTP 422 |
| Nonexistent product | HTTP 404 |

Upstream WordPress server and connection failures
are covered by local automated tests expecting
HTTP 502 and HTTP 503 respectively.

No upstream service outage was intentionally
induced in the staging environment.


### Rate limiting and security headers

| Test | Result |
|---|---|
| Contact rate-limit configuration | 5 requests per minute per IP |
| Request exceeding rate limit | HTTP 429 |
| Content-Type | application/json |
| X-Content-Type-Options | nosniff |
| Referrer-Policy | strict-origin-when-cross-origin |
| Allowed CORS origin | http://localhost:5173 |
| Unapproved CORS origin | Requesting origin not authorized |

The contact endpoint successfully rejected requests
exceeding the configured rate limit.


### Final deployment validation

| Verification | Result |
|---|---|
| Laravel log review | Passed |
| Latest recorded error | December 11, 2026, 19:38:36 |
| Recorded error type | Upstream HTTP 401 |
| Error resolution | WordPress credentials corrected |
| New unexpected errors | None observed |
| CORS preflight request | HTTP 204 |
| Preflight allowed origin | http://localhost:5173 |
| Preflight allowed methods | Includes POST |
| Preflight allowed headers | Includes content-type |
| Latest Fluent Forms submission | Entry ID 22 |
| Total Fluent Forms entries | 3 |
| Entries created by invalid requests | None observed |
| Entries created by rate-limited requests | None observed |


## 6. Deployment Issues and Resolutions

| Issue | Resolution |
|---|---|
| Missing application encryption key | Generated APP_KEY using Artisan |
| Initial CORS misconfiguration | Configured the frontend development origin |
| PHP error display enabled | Configured public/.user.ini and verified runtime values |
| PHP CLI command unavailable | Used Plesk PHP scheduled tasks |
| proc_open unavailable | Used supported Artisan and Tinker commands |
| WordPress HTTP 401 | Corrected hosting-level authentication credentials |
| Laravel products endpoint HTTP 502 | Resolved upstream authentication failure |
| Redis-oriented cache configuration | Changed to the file cache |
| PowerShell character encoding | Configured UTF-8 output encoding |


## 7. Completion Status

| Task | Status |
|---|---|
| 4.1 API hosting configuration | Completed |
| 4.2 Backend preparation | Completed |
| 4.3 Backend deployment | Completed |
| 4.4 Environment configuration | Completed |
| 4.5 API functional testing | Completed |

**Conclusion:** The Laravel staging backend is deployed
on HelioHost and communicates successfully with the
WordPress CMS.

Content retrieval, contact persistence, input validation,
rate limiting, security response headers and CORS
preflight requests have been validated.

The backend operates remotely without depending on the
local Laragon environment.

The performed tests represent functional deployment
validation rather than a comprehensive security or
performance audit.
The existing production website was left unchanged.

**Next phase:** Phase 5 — Database Configuration.
Evaluate whether Laravel requires an independent
remote database before proceeding to frontend deployment.