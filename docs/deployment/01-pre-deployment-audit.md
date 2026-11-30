# Phase 1 — Pre-deployment Audit

**Project:** Corporación Azul Platform  
**Audit date:** November 2026  
**Environment:** Local development  
**Status:** Completed

## 1. Repository Structure

The project follows a monorepo architecture hosted on GitHub, allowing multiple application components to be maintained within a single version-controlled repository.

**Repository name:** `corporacion-azul-platform`

```text
corporacion-azul-platform/
├── backend/
├── frontend/
├── wordpress/
│   └── plugins/
├── docs/
├── .gitignore
└── README.md
```

- **Backend:** Laravel API.
- **Frontend:** React, TypeScript and Vite.
- **WordPress:** Custom plugins and CMS integrations.
- **Docs:** Technical reports and project documentation.
- **Version control:** Git and GitHub.
- **Main branch:** `main`.

The WordPress installation is maintained independently of the monorepo.

**Conclusion:** The repository structure supports independent service deployment while maintaining centralized source control.

## 2. Runtime Versions & Dependencies

The application runtimes and dependencies were identified to establish the technical requirements for the deployment environment.

| Technology | Version |
|---|---|
| PHP | 8.3.36 |
| Composer | 2.10.3 |
| Laravel | 13.31.0 |
| Node.js | 22.23.4 |
| npm | 10.9.9 |
| React | ^19.2.8 |
| React Router | ^8.5.1 |
| TypeScript | ~6.0.2 |
| Vite | 8.3.7 |
| WordPress | 7.1.5 |
| MySQL | 8.4.3 |
| Apache | 2.4.69 |

React, React Router and TypeScript versions represent declared dependency constraints.

**Verification results:**

- All 15 evaluated PHP platform requirements passed.
- Composer and npm lock files are versioned.
- Local runtime compatibility was confirmed.

**Conclusion:** The local environment satisfies the evaluated application requirements. Remote runtime compatibility remains pending.

## 3. Environment Variables

Environment variables are used to separate application configuration from source code and manage communication between services.

### Configuration files

| File | Purpose |
|---|---|
| `backend/.env` | Laravel local configuration |
| `backend/.env.example` | Laravel configuration template |
| `frontend/.env.local` | React local configuration |
| `wp-config.php` | WordPress configuration |

### Current configuration

| Variable | Value |
|---|---|
| APP_ENV | local |
| APP_DEBUG | true |
| APP_URL | http://localhost:8080 |
| VITE_API_BASE_URL | http://127.0.0.1:8000 |
| WORDPRESS_BASE_URL | http://corporacion-azul-wp.test |
| DB_CONNECTION | mysql |
| SESSION_DRIVER | file |
| CACHE_STORE | file |
| QUEUE_CONNECTION | database |
| FILESYSTEM_DISK | local |

### Sensitive configuration

- Application encryption key.
- Database credentials.
- WordPress Contact Bridge token.
- SMTP credentials.

Sensitive environment files are excluded from Git. Preliminary repository inspections did not identify tracked credential files within the evaluated scope.

**Conclusion:** The application supports environment-based configuration. Dedicated staging settings must be prepared before deployment.

## 4. WordPress & REST API

WordPress operates as a headless CMS responsible for content management, product classification and contact form processing.

### Infrastructure

| Component | Configuration |
|---|---|
| WordPress | 7.1.5 |
| PHP | 8.3.36 |
| Database engine | MySQL 8.4.3 |
| Character set | utf8mb4 |
| Collation | utf8mb4_unicode_520_ci |
| Total installation size | 152.19 MB |
| Database size | 2.86 MB |
| Media uploads | 2.73 MB |
| Active plugins | 4 |

### Active plugins

| Plugin | Version |
|---|---|
| CAZ Contact Bridge | 0.1.0 |
| CAZ Content Model | 0.1.0 |
| Fluent Forms | 6.2.17 |
| FluentSMTP | 2.4.5 |

### REST API endpoints

| Method | Endpoint | Status |
|---|---|---|
| GET | /wp-json/ | 200 OK |
| GET | /wp-json/wp/v2/ca_product | 200 OK |
| GET | /wp-json/wp/v2/ca_brand | 200 OK |
| GET | /wp-json/wp/v2/ca_product_category | 200 OK |
| POST | /wp-json/ca/v1/contact | Registered |

The content API successfully returned one product, one brand and one product category.

**Conclusion:** WordPress is operational as a headless CMS. Persistent storage, a MySQL-compatible database and HTTPS are required for staging.

## 5. Laravel Configuration

Laravel operates as an intermediary application layer between the React frontend and the WordPress CMS.

### Application responsibilities

- API request handling.
- Input validation.
- Product data normalization.
- WordPress integration.
- Contact form processing.
- Security middleware.
- Error handling.

### API endpoints

| Method | Endpoint | Result |
|---|---|---|
| GET | /api/v1/ping | Passed |
| GET | /api/v1/products | Passed |
| GET | /api/v1/product-filters | Passed |
| GET | /api/v1/products/{id} | Passed |
| POST | /api/v1/contact | Validation and mocked success passed |

### Security controls

| Control | Implementation |
|---|---|
| Rate limiting | 5 requests/minute/IP for contact |
| Input validation | Laravel FormRequest |
| Authentication | Bearer Token for Contact Bridge |
| CORS | Explicit origin allowlist |
| MIME sniffing protection | nosniff |
| Referrer Policy | strict-origin-when-cross-origin |
| HSTS | Conditional production configuration |
| Health check | /up |

### Database independence

Dependency isolation testing demonstrated that the four GET endpoints and contact request validation can operate without a valid default Laravel database connection.

The successful contact submission was also tested through HTTP mocking.

**Conclusion:** Laravel is not expected to require a dedicated database, Redis instance or independent queue worker. Real contact submission and email delivery remain pending integration testing.

## 6. React Build Configuration

The frontend uses React, TypeScript and Vite to generate optimized static production artifacts.

### Build configuration

| Property | Value |
|---|---|
| Root directory | frontend/ |
| Build command | npm run build |
| Output directory | dist/ |
| Development port | 5173 |
| Routing | BrowserRouter |
| Hosting type | Static hosting |
| API environment variable | VITE_API_BASE_URL |

No hardcoded local URLs were detected in the inspected frontend source files.

**Conclusion:** The frontend is suitable for static hosting. SPA fallback configuration and the remote Laravel API URL are required.

**Next phase:** Phase 2 — Repository Preparation.