# Instrucciones persistentes del proyecto — Corporación Azul Platform

> Este archivo lo carga OpenCode automáticamente al inicio de cada sesión nueva en esta carpeta.
> Léelo completo antes de actuar y respétalo durante toda la sesión. Mantén este documento actualizado cuando cambien reglas de colaboración o estado importante (sin incluir secretos).

## 1. Arquitectura y entornos (mapa rápido)

Plataforma corporativa de materiales para construcción con arquitectura desacoplada en un **monorepo**:

- **Frontend (`frontend/`):** React 19 + TypeScript + Vite + `react-router` + `zod`.
  - Staging: **Cloudflare Pages** en `https://corporacion-azul-platform.pages.dev` (deploy vía Wrangler desde GitHub Actions).
- **Backend API (`backend/`):** Laravel 13 (PHP 8.3) — API JSON bajo `/api/v1` (`/ping`, `/products`, `/products/{id}`, `/product-filters`, `/contact`).
  - Staging: **HelioHost Tommy (Plesk)** en `https://api.johanlopezrey1.helioho.st` (document root `.../public`).
  - **Laravel NO tiene base de datos propia** (Fase 5): en staging `DB_CONNECTION=none`, `CACHE_STORE=file`, `SESSION_DRIVER=file`, `QUEUE_CONNECTION=sync`. Los tests corren sin base de datos.
- **CMS (`wordpress/plugins/`):** WordPress headless en HelioHost (`https://cms.johanlopezrey1.helioho.st`) + MySQL + Fluent Forms (form ID `3`).
  - Los plugins personalizados (`ca-contact-bridge`, `ca-content-model`) viven versionados en el repo pero su despliegue en WordPress es **manual** (no se despliegan por CI/CD para proteger uploads, plugins y formularios).

### Entornos y seguridad de destino

| Entorno | Ruta / URL | Regla |
|---|---|---|
| **Staging** | Rama `staging` → `corporacion-azul-platform.pages.dev` / `api.johanlopezrey1.helioho.st` | Entorno de pruebas activo donde trabajamos |
| **`main`** | Rama `main` | Código estable. **NO desplegar a `main` ni hacer merge a `main` sin pedido y autorización explícita del usuario** |
| **Producción real** | `https://corporacionazul.com.mx` | **PROHIBIDO tocarla o desplegarla desde este pipeline.** Está fuera del CI/CD actual |

Datos importantes de la producción real (revisión de solo lectura realizada en diciembre 2026):
- Está alojada en un **VPS de HostPapa** (`172.96.176.168`), con **nameservers (`NS`) en ese mismo VPS**.
- Su **correo corporativo usa Google Workspace** (registros `MX` en `*.google.com`). Si en el futuro se migra DNS, **nunca cambiar nameservers a ciegas** ni eliminar registros `MX`/SPF/DKIM, porque se cortaría el correo corporativo.

## 2. Reglas de colaboración con el usuario (OBLIGATORIAS)

1. **Confirmación antes de actuar (regla #1 del usuario):**
   - Siempre preguntar **cómo quiere** el cambio y **esperar confirmación explícita** del usuario antes de **editar o crear archivos, crear ramas, hacer commit, push, abrir PRs o desplegar**.
   - Están permitidas sin pedir permiso previo únicamente **acciones de solo lectura**: leer archivos, revisar `git status`/`git log`/`git fetch` (fetch solo actualiza refs remotas locales de lectura, úsalo con cuidado si preguntan algo rápido), consultar `GET` públicos a staging o a GitHub API.
   - Si el usuario ya confirmó explícitamente un paso concreto y sus parámetros (por ejemplo eligiendo en opciones de `question`), ejecuta exactamente ese alcance confirmado y detente en el punto acordado (normalmente preview).
2. **Idiomas:**
   - Conversación con el usuario: **español** (claro, directo, con términos técnicos comunes en inglés si ayudan).
   - **Nombres de ramas** (`feat/...`, `fix/...`), **mensajes de commit** (Conventional Commits: `feat(frontend): ...`, `fix(security): ...`, `style(frontend): ...`, `docs(...): ...`, `chore(ci): ...`) y **títulos/cuerpos de PR y comentarios de código nuevos**: **en inglés**.
3. **Comunicación breve y clara:**
   - Al usuario no le gustan los muros de información ni las preguntas repetitivas. Sé concreto, da la respuesta directa primero y ofrece opciones accionables (usa la herramienta `question` cuando convenga con opciones cortas).
   - No hagas preguntas redundantes sobre cosas que el usuario ya confirmó. Si faltan datos específicos (ej. teléfono, color, texto), pide solo eso de forma puntual.
4. **Respetar trabajo existente:**
   - No elimines funciones, enlaces ni estilos existentes que no estén relacionados con el cambio pedido (en el pasado quedó claro que conservamos features como "Explorar marcas ↗" al agregar otra cosa).
   - No hagas refactorizaciones ni cambios fuera del alcance confirmado. Nunca uses `git push --force`, `git reset --hard` sobre cambios del usuario ni reescribas historial sin permiso explícito.
5. **No instalar dependencias sin permiso:**
   - Nunca ejecutes `composer require` (por ejemplo **Laravel Boost**) ni `npm install <nuevo-paquete>` ni cambies `package.json`/`composer.json` para agregar librerías sin autorización explícita del usuario.
   - Prefiere SVG inline y utilidades propias cuando evitan dependencias nuevas.

## 3. Flujo de trabajo Git y CI/CD (estado real Fase 9)

### Workflows existentes (`.github/workflows/`)

| Archivo | Nombre en GitHub | Cuándo corre | Qué hace |
|---|---|---|---|
| `backend-ci.yml` | `Backend CI` | PR a `staging`/`main`, `workflow_call`, `workflow_dispatch` | PHP 8.3: `composer validate`, `composer audit` (**bloqueante**), Pint `--test` (**bloqueante**), `php artisan test`, tests de scripts de deploy (Python `unittest` + runner Plesk sandbox en PHP) y `php -l` de plugins WP |
| `frontend-ci.yml` | `Frontend CI` | PR a `staging`/`main`, `workflow_call`, `workflow_dispatch` | Node `22.23.4`: `npm ci`, `npm audit` (**bloqueante**), `npm test`, `npm run lint`, `npm run build` (`VITE_API_BASE_URL` staging), sube artefacto `frontend-dist` |
| `continuous-deployment.yml` | `Continuous Deployment` | `push` a `staging`, `workflow_dispatch` (inputs `ref`, `deploy_backend`, `deploy_frontend`) | Corre CI reutilizable en el SHA exacto (`needs` + `success()`) → espera **aprobación manual** en GitHub Environment `staging` → despliega y corre smoke checks (`scripts/ci/smoke-backend.mjs`, `smoke-frontend.mjs`) |

Contextos de checks vistos en PR (para branch protection): `Backend CI (PHP 8.3)` y `Frontend CI (Node 22)`.

### Reglas del GitHub Environment `staging`

- Ya está creado en GitHub (`johanUtm04/corporacion-azul-platform`):
  - `Required reviewers`: `johanUtm04` con **`prevent_self_review: false`** (el usuario puede aprobar sus propios push).
  - Branch policy: solo permite desplegar a este environment la **rama `staging`** (`refs/heads/staging`).
  - Secretos ya configurados ahí (nombres, valores nunca visibles): `FTP_SERVER`, `FTP_USERNAME`, `FTP_PASSWORD`, `FTP_PORT` (default 21), `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`. Variable: `FTP_REMOTE_DIR` (`api.johanlopezrey1.helioho.st`).
  - En Cloudflare Pages está desactivado **Enable automatic production branch deployments** (`Settings → Build → Branch control`) para que solo Wrangler publique staging principal tras CI + aprobación. Los previews de PR siguen funcionando.

### Flujo estándar para un cambio

1. **Preguntar y esperar confirmación** del alcance exacto (diseño/textos, y si entrega en **solo preview** o **hasta staging**).
2. Actualizar refs locales: `git fetch origin` y partir rama desde `origin/staging` (no confíes en `origin/staging` sin hacer `fetch` antes, porque merges hechos por API no actualizan refs locales automáticamente).
3. Editar en rama inglesa (`feat/...`, `fix/...`), correr checks locales (ver Sección 5), commit y push en inglés.
4. Abrir **PR hacia `staging`** y **esperar que todos los checks salgan `success`** y `mergeable_state: clean`. **Nunca mergear con CI en rojo.**
5. Obtener link de preview desde el comentario del bot **`cloudflare-workers-and-pages[bot]`** en el PR (`Preview URL` y `Branch Preview URL`). Verificar por HTTP que el bundle/estilos/cambios esperados ya se sirven en el preview y que el link principal de staging sigue sin el cambio si se pidió solo preview.
6. **Detenerse y reportar al usuario** con links de preview si el alcance era preview. Solo publicar en `staging` tras confirmación explícita.

### Publicación rápida en `staging` SOLO frontend (~2 min, sin Plesk ni backend) — receta probada

Cuando el cambio es de frontend (o el usuario pide "solo frontend") y ya autorizó publicar en staging tras CI verde:

1. **Merge del PR** con API `PUT /repos/{owner}/{repo}/pulls/{n}/merge` usando `merge_method: "merge"` y un `commit_message` que **incluya `[skip ci]`** (así el push del merge NO dispara el deploy completo automático que también correría backend). Verificar tras unos segundos que hubo **0 runs** disparados por ese push.
2. **Disparo manual (`workflow_dispatch`) frontend-only** usando el **`workflow_id` numérico** obtenido de un run previo de `Continuous Deployment` (campo `workflow_id` de `/actions/runs`):
   - `POST /actions/workflows/{workflow_id}/dispatches` con body:
     `{"ref": "staging", "inputs": {"ref": "staging", "deploy_backend": false, "deploy_frontend": true}}` → respuesta esperada **HTTP 204**.
   - *Nota:* usar `workflow_id` numérico (no nombre de archivo) evita problemas de lookup por filename cuando el workflow aún no está en `main`.
3. Esperar a que el run nuevo (`event: "workflow_dispatch"`, `head_sha` = commit de merge) llegue a `pending_deployments` no vacío (pasó CI y espera aprobación).
4. Aprobar con `POST /actions/runs/{run_id}/pending_deployments` (`environment_ids`, `state: "approved"`, `comment`) si el usuario autorizó aprobar vía API, o pedirle que haga clic en **Approve and deploy** en el link del run.
5. Esperar `status: completed` y exigir **`conclusion: "success"`** (`Deploy Frontend` = `success`, `Deploy Backend` = `skipped`).

### Si toca deploy de backend (solo tras confirmación explícita)

- HelioHost Tommy **no tiene SSH shell** y tiene deshabilitados `proc_open`, `exec`, `popen`. **Nunca** uses `ssh`/`rsync` al puerto 22 ni intentes correr Composer en el servidor (HelioHost puede banear IPs por intentos SSH fallidos).
- CI construye `vendor/` de producción en el runner (`composer install --no-dev --optimize-autoloader`), genera `release.zip` (~8.3 MiB, con manifiesto SHA-256) y lo sube por **FTPS puerto 21** (`scripts/deploy/upload_ftps.py`, Python stdlib `ftplib`) a `.deploy-incoming/` (renombre atómico y trigger subido de último).
- `deploy-runner.php` vive **una sola vez** en el servidor en la raíz de la app (`api.johanlopezrey1.helioho.st/deploy-runner.php`, **fuera de `public/`** — HTTP debe dar 404) y lo corre el Scheduled Task de Plesk ("Run a PHP script", PHP 8.3).
- Tiempo: el runner extrae y limpia caché en ~23s, pero **la espera depende del intervalo del cron de Plesk** (si no está en `* * * * *` puede tardar varios minutos). Verifica `release.json` en vivo y `/api/v1/ping` = 200.

### Commits de solo documentación / `AGENTS.md`

- Al hacer push **directo** de solo documentación a `staging`, añade **`[skip ci]`** en el mensaje del commit (ej. `docs(guides): ... [skip ci]`) para que GitHub Actions no dispare ningún workflow. Después del push verifica por API que no se creó run nuevo.
- Si cambias `scripts/ci/*` y necesitas que un deploy de staging corra el script actualizado, recuerda que `Re-run failed jobs` usa los archivos del SHA original del run — es necesario correr desde el commit nuevo.

## 4. Seguridad, secretos y límites técnicos

- **Repositorio público en GitHub** (`johanUtm04/corporacion-azul-platform`): todo lo commiteado es público. **Cero contraseñas, tokens, claves `.env` o datos personales** en código, `docs/`, PRs o `AGENTS.md`. Al subir secretos reales de Cloudflare (`cfut_`/`cfat_`), Secret Scanning puede revocarlos automáticamente.
- **Secretos nunca en chat:** indica al usuario que guarde passwords/tokens directamente en GitHub → Settings → Environments → `staging` → Secrets. La API de GitHub solo devuelve **nombres y fechas** (`GET .../secrets`), nunca valores: puedes verificar nombres/timestamps sin pedir valores. En logs de GitHub Actions los secretos salen como `***` y los scripts registran máscaras (`::add-mask::`).
- **Tokens modernos de Cloudflare:** usan formato `cfut_`/`cfat_` (prefijo + 40 chars + checksum) y `scripts/ci/prepare_cf_secrets.py` ya los limpia y verifica con `/user/tokens/verify` o `/accounts/{account_id}/tokens/verify` (los `cfat_` son *account tokens* y necesitan el endpoint de accounts). No cambies esos scripts sin pruebas.
- **Tests de seguridad/auditorías en CI son bloqueantes a propósito.** No los desactives ni los pongas `continue-on-error: true`. Si fallan `composer audit` o `npm audit` por advisories publicados después, propón al usuario actualización mínima de lock files con confirmación previa (ya pasó el 28 dic con `egulias/email-validator` 4.0.5→4.0.7 que arregló 2 advisories **altos**).
- **WordPress Basic Auth y CORS:**
  - Las URLs de medios en `cms.johanlopezrey1.helioho.st` devuelven **HTTP 401** sin autenticación Basic → no uses URLs directas de WordPress para `<img>` públicos (como los logos de marcas). Para imágenes públicas usa archivos locales en `frontend/public/images/...` (Cloudflare CDN las sirve sin auth).
  - El backend CORS solo autoriza `http://localhost:5173` y `https://corporacion-azul-platform.pages.dev`. Los previews de PR muestran UI estática (hero, logos, textos, layout), pero las llamadas API pueden fallar por CORS desde esos subdominios temporales.
- **Formulario de contacto real:** `POST /api/v1/contact` crea entradas reales en Fluent Forms en staging y tiene límite **5 envíos/min/IP**. En smoke checks, scripts y pruebas de verificación **usa solo GET y OPTIONS, jamás POST automatizados a `/api/v1/contact`**.
- **Rollback:** recomendado botón **Revert** del PR en GitHub (PR inverso → CI verde → merge + approve). Para rollback por redespliegue manual usa `workflow_dispatch` con `ref` (input) = SHA previo y selector "Use workflow from" = rama `staging` (por la política de branch policy del environment).

## 5. Entorno local de esta PC (Windows + Laragon) — trucos que evitan errores conocidos

La shell de herramientas corre en PowerShell en `C:\laragon\www\corporacion-azul-platform` con restricciones particulares:

1. **PowerShell y `npm`:** la política de ejecución bloquea `npm.ps1`. Ejecuta siempre npm con `cmd /c`:
   - En `frontend/`: `cmd /c "npm test && npm run lint && npm run build"` (recomendado fijar `$env:VITE_API_BASE_URL="https://api.johanlopezrey1.helioho.st"` antes del build local para probar con URL staging, aunque `dist/` está gitignored).
   - Node de esta PC: `v22.24.0` (npm 10.9.9). Tests `.mjs` importan `.ts` directamente y funcionan nativos con `node --test`.
2. **PHP y Composer en Laragon:**
   - `php artisan test` funciona directo. `vendor/bin/pint --test` para verificar estilo (o `vendor/bin/pint <archivos>` solo sobre archivos tocados).
   - Para `composer update`/`install` que descomprime paquetes usa `zip`: `php -d extension=zip C:\laragon\bin\composer\composer.phar ...` (`php_zip.dll` existe en `ext/` pero no viene habilitada en `php.ini` CLI por defecto). `composer audit` y `composer validate` corren directo.
3. **Git push / `git credential` no interactivo en Laragon:**
   - La config de sistema de Laragon usa `credential.helper=helper-selector` sin seleccionar y el entorno del agente tiene `GIT_TERMINAL_PROMPT=0`, lo que provoca `could not read Username` o procesos colgados de selector. Pasar `credential.helper=` vacío antes reinicia la lista multi-valor:
     ```powershell
     $env:GIT_TERMINAL_PROMPT='0'; $env:GCM_INTERACTIVE='Never'
     git -c "credential.helper=" -c "credential.helper=C:/laragon/bin/git/mingw64/bin/git-credential-manager.exe" push origin <rama>
     ```
   - El usuario `johanUtm04` ya tiene credencial guardada en Git Credential Manager con scopes `repo, workflow`. Para GitHub API en scripts Node obtén token en memoria con `execFileSync('git', ['-c', 'credential.helper=', '-c', 'credential.helper=' + GCM, 'credential', 'fill'], { input: 'protocol=https\nhost=github.com\n\n', encoding: 'utf8' })` (donde `GCM` es la ruta de `git-credential-manager.exe`) — **nunca imprimas el token ni encabezados Authorization en stdout**.
   - Nunca pases `credential.helper=...` con `-c` sin el `-c "credential.helper="` previo: por ser multi-valor se añade y `helper-selector` igual intenta abrir popup y se cuelga.
4. **Sin comillas anidadas en `node -e` desde PowerShell:** escribe scripts temporales `.mjs` en `C:\Users\Usuario\AppData\Local\Temp\opencode\` (fuera del repo) y ejecútalos con `node <ruta>`. Tampoco uses globs `*.yml` en PowerShell para binarios nativos (`actionlint` recibe rutas explícitas).
5. **Pasos dependientes EN SECUENCIA, nunca en paralelo:** no ejecutes en paralelo un `push` y la creación del PR (da error `422 head invalid`), ni renders de imágenes y su lectura, ni cambios de rama simultáneos con `edit` de archivos. En `execute` o llamadas separadas, espera a que termine cada paso previo.
6. **Ver pruebas locales de frontend con datos reales sin CORS:** crear `frontend/.env.local` (ignorado por `*.local`) con `VITE_API_BASE_URL=https://api.johanlopezrey1.helioho.st` y correr `cmd /c "npm run dev"` en `http://localhost:5173` (autorizado por CORS). Nota: la integración local completa React↔Laravel local↔WordPress local quedó sin reconfirmar tras restauración del equipo (Fase 8 Sección 8), pero tests backend y staging remoto funcionan.

## 6. Convenciones de UI, código y tests

- **Identidad visual (`frontend/src/styles/tokens.css`):** tipografía Mulish (`--font-family-base`), azul primario `--color-primary` (`#103b70`), azul oscuro `--color-primary-dark` (`#092749`), rojo de acento `--color-accent` (`#c92f3b`), bordes sutiles `--color-border`, sombras `var(--shadow-sm/md/lg)`. Azul corporativo usado también en barra: `#002d72`.
- **Estética preferida por el usuario:** limpia, moderna y sobria ("menos IA" — el usuario ya pidió explícitamente evitar etiquetas pill decorativas con mayúsculas, glassmorphism/blur recargado, animaciones tipo rebote y textos pequeños de relleno en avisos). Revisa siempre en preview antes de publicar.
- **Accesibilidad y rendimiento:** `prefers-reduced-motion` respetado en animaciones, `aria-label` descriptivo en botones de icono o enlaces externos, foco visible con teclado, `rel="noopener noreferrer"` en enlaces `target="_blank"`, imágenes con `object-fit: contain` para logos y `loading="lazy"` / `decoding="async"` cuando corresponda.
- **Tests existentes:** frontend actualmente **22 tests** (`tests/fetchApiJson.test.mjs`, `tests/whatsapp.test.mjs`, `tests/developmentNotice.test.mjs`); backend **54 tests / 177 assertions**. Al agregar lógica pura nueva agrega tests siguiendo ese estilo `.mjs` sin dependencias extra.

## 7. Estado actual y datos de prueba vigentes en staging (al 28 de diciembre de 2026)

Lo que ya está desplegado en `https://corporacion-azul-platform.pages.dev`:

1. **Hero:** título `"Materiales para la construcción cerca de ti"` (`frontend/src/features/corporate/HomeHero.tsx`, última frase en `<span>` con color primario).
2. **Botón flotante de WhatsApp** (`WhatsAppFloat.tsx`, en `MainLayout`): esquina inferior derecha fija, etiqueta `"Escríbenos"` en desktop y solo icono en móvil.
   - **Número de PRUEBA actual:** `525500000000` y mensaje de prueba — se configuran en constantes al inicio de `frontend/src/features/contact/whatsapp.ts`. Pendiente reemplazar por número real cuando el usuario lo dé.
3. **Logos HD en `"Marcas que acompañan cada proyecto."`** (`frontend/src/features/brands/FeaturedBrands.tsx`, en página de Inicio):
   - 6 logos locales en `frontend/public/images/brands/` (`cruz-azul.webp`, `cemix.webp`, `sika.svg`, `rotoplas.svg`, `deacero.svg`, `crest.svg`) — 4 SVG vectoriales y 2 WebP transparentes optimizados (~50 KB en total), tarjeta blanca con logo grande + nombre pequeño + "Sitio oficial ↗", clic a web oficial en pestaña nueva.
   - Enlaces usados: Cruz Azul `https://cementocruzazul.com.mx/`, Cemix `https://saint-gobain.com.mx/cemix` (porque `cemix.com` presenta falla TLS), Sika `https://mex.sika.com/`, Rotoplas `https://rotoplas.com/` (**sin `www`**, que tiene SSL desalineado), Deacero `https://www.deacero.com/`, Crest `https://crest.com.mx/`.
   - **Pendiente decisión del usuario (no cambiar sin preguntar):** el sitio web real viejo usa **Castel** en esa lista mientras el código original traía **Crest** (5 de 6 marcas coinciden).
4. **Barra superior de contacto** (`TopContactBar.tsx` montada en `Header.tsx` dentro de wrapper `.site-header-sticky`):
   - Marquesina suave lenta (`90s`), fondo `#002d72`, sin borde inferior rojo, hover con brillo blanco suave en letras (sin subrayado), todas las copias visibles clicables, siempre fija pegada arriba del menú sticky.
   - **Datos de PRUEBA actuales:** teléfono `443322110101` y correo `staging@corporacionazul.com` — constantes `CONTACT_PHONE` y `CONTACT_EMAIL` al inicio de `TopContactBar.tsx`. Pendiente datos oficiales si el usuario los da.
5. **Aviso `"Sitio en desarrollo"`** (`DevelopmentNotice.tsx` + `developmentNotice.ts`):
   - Modal simple en sesión (`sessionStorage` clave `caz-dev-notice-dismissed-v1` — sale 1 vez por sesión, vuelve a salir en nueva sesión) + etiqueta pequeña abajo a la izquierda `"En desarrollo"` que reabre el aviso al clic.
6. **Backend en `staging` (código servidor):**
   - La rama `staging` ya incluye `composer.lock` con remediaciones de seguridad (`egulias/email-validator` 4.0.7, `league/commonmark` 2.12.0, `nesbot/carbon` 3.17.0, `nette/utils` 4.1.7), **pero los últimos deploys a `staging` fueron solo frontend** (`deploy_backend: false`) — por tanto el `vendor/` PHP en el servidor HelioHost todavía tiene versiones anteriores hasta el próximo deploy de backend autorizado por el usuario.
   - Hallazgos abiertos de seguridad Fase 8 (`SEC-*`: p. ej. timeouts intermitentes WP `SEC-04`, HSTS `SEC-09`, etc. en `08-security-and-testing.md`) y pendientes de producción real: **producción no está aprobada para salir en vivo todavía**.

## 8. Documentación de referencia (léela con la herramienta `read` cuando corresponda al tema)

- **Runbook completo CI/CD, Plesk, FTPS, Cloudflare, rollback, validación y plan futuro a Hostinger:** `docs/deployment/09-ci-cd.md` (secciones 5–8).
- **Manuales para principiantes (usuario / onboarding):**
  - Español: `docs/guides/manual-principiante.md`
  - Inglés: `docs/guides/beginner-guide.md`
- **Fases de despliegue e infraestructura (1–8):** `docs/deployment/01-pre-deployment-audit.md` hasta `08-security-and-testing.md`.
- **Riesgos de seguridad abiertos documentados:** tabla `SEC-01`..`SEC-11` en `docs/deployment/08-security-and-testing.md` y hallazgos `SI-*` en `docs/deployment/07-service-integration.md`.
- **Si trabajas en `backend/`:** OpenCode también carga `backend/AGENTS.md` con reglas específicas de Laravel (ya limpio, sin boilerplate de instalación automática).
