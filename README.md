# Corporación Azul Platform

Corporate web platform designed to centralize and organize information about products, brands, branches, services, and company content.

The project is being developed as a modern web platform with a decoupled architecture, separating the frontend, backend, data layer, and content management system.

## Project Status

Version: v0.1

Current phase: Phase 9 — CI/CD completed for staging (staging CI and manual-approval CD to HelioHost and Cloudflare Pages validated live; production unchanged). Deployment reports are in `docs/deployment/`.

## Documentation Entry Points

- **Beginner's Manual (English):** [`docs/guides/beginner-guide.md`](docs/guides/beginner-guide.md) — project architecture, which files to edit, preview testing and safe publishing to staging.
- **Guía para principiantes (Español):** [`docs/guides/manual-principiante.md`](docs/guides/manual-principiante.md) — arquitectura del proyecto, qué archivo editar, pruebas en preview y publicación segura en staging.
- **Technical phase documentation:** [`docs/deployment/`](docs/deployment/) (Phases 1–9, including CI/CD).

## Technology Stack

### Frontend
- React
- TypeScript
- Vite

### Backend
- Laravel
- REST API

### Database
- MySQL

### Cache
- Redis

### Content Management
- Headless WordPress

## Repository Structure

```text
corporacion-azul-platform/
├── frontend/
├── backend/
├── docs/
│   ├── architecture/
│   ├── requirements/
│   └── decisions/
├── .gitignore
└── README.md
```

### Directory Responsibilities

- `frontend/`: Contains the public web application built with React and TypeScript.
- `backend/`: Contains the Laravel application and REST API.
- `docs/architecture/`: Contains architecture documentation and C4 diagrams.
- `docs/requirements/`: Contains functional and non-functional requirements.
- `docs/decisions/`: Contains Architecture Decision Records (ADRs) and other relevant technical decisions.
- `docs/deployment/`: Contains deployment phase reports (Phases 1–8) and the CI/CD documentation (`09-ci-cd.md`).

## CI/CD

GitHub Actions workflows live in `.github/workflows/`:

- **Backend CI** and **Frontend CI** run automatically on pull requests to `staging` and `main`.
- **Continuous Deployment** runs on pushes to `staging` (and manual dispatch), re-verifies CI on the exact commit, waits for manual approval on the GitHub Environment `staging`, and deploys the backend to HelioHost staging and the frontend to Cloudflare Pages staging (validated live on December 24, 2026).

Setup, secrets configuration, smoke checks, rollback and the future Hostinger production blueprint are documented in `docs/deployment/09-ci-cd.md`.
- `.gitignore`: Defines files and directories that Git should not track.
- `README.md`: Provides the main overview, setup information, and documentation entry point for the project.
