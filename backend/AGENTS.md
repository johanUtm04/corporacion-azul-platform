# Instrucciones para el backend Laravel — Corporación Azul Platform

> Alcance: aplica a archivos dentro de `backend/`. Estas reglas se combinan con el `AGENTS.md` de la raíz del proyecto (regla #1: pedir confirmación explícita antes de editar archivos, crear ramas, hacer commit/push o desplegar). Las conversaciones con el usuario van en español; ramas y commits en inglés.

## Prohibiciones de setup

- **NO instales Laravel Boost ni agregues dependencias por iniciativa propia.** No ejecutes `composer require ...` (ni `composer require laravel/boost`), ni `php artisan boost:install`, ni cambies políticas de PowerShell. Este proyecto **no usa Laravel Boost** y sus dependencias están congeladas en `composer.lock`.
- Nunca ejecutes `composer update` general sin autorización: solo actualizaciones mínimas específicas de paquetes autorizadas previamente por el usuario y siempre verificadas con tests.

## Arquitectura real de este backend

- Laravel 13 (PHP `^8.3`), API JSON en `routes/api.php` bajo prefijo `/v1`:
  - `GET /api/v1/ping`, `GET /api/v1/products`, `GET /api/v1/products/{id}` (numérico), `GET /api/v1/product-filters`, `POST /api/v1/contact`.
  - Health check nativo de Laravel: `GET /up`.
- **Sin base de datos propia (decisión Fase 5):** WordPress + MySQL guardan contenido y contactos; Laravel se comunica con WordPress por HTTP, no por SQL.
  - Staging y tests son **database-independent** (`DB_CONNECTION=none` en staging; en tests usa `phpunit.xml` y overrides `CACHE_STORE=array`, `SESSION_DRIVER=array`, `QUEUE_CONNECTION=sync`).
  - No ejecutes `php artisan migrate` ni crees migraciones salvo que el usuario lo pida y lo confirme explícitamente.
- Clases principales:
  - `app/Http/Controllers/Api/V1/ProductController.php` y `app/Http/Controllers/Api/ContactController.php`
  - `app/Services/WordPress/WordPressClient.php` (cliente HTTP, Basic Auth en staging, paginación multi-página de taxonomías) y `app/Services/WordPress/ProductNormalizer.php` (normalización de productos y decodificación de entidades HTML).
  - `app/Services/WordPressContactClient.php` (cliente al Contact Bridge con header de token).
  - `app/Http/Requests/StoreContactRequest.php` (validación server-side de contacto; contrato sincronizado con `frontend/src/features/contact/contactSchema.ts` y el plugin `ca-contact-bridge`).
  - `app/Http/Middleware/SecurityHeaders.php` y `config/cors.php` (CORS explícito con credenciales; nunca comodín `*` cuando `supports_credentials` es true).
  - `app/Providers/AppServiceProvider.php` (rate limiter `public-submissions`: 5 envíos por minuto por IP).
- Variables de entorno sensibles solo en `.env` (ignorado por Git y excluido de deploys): `WORDPRESS_BASE_URL`, `WORDPRESS_BASIC_AUTH_USERNAME`, `WORDPRESS_BASIC_AUTH_PASSWORD`, `WP_CONTACT_BRIDGE_URL`, `WP_CONTACT_BRIDGE_TOKEN`, `APP_KEY`. Nunca imprimas su valor en logs o respuestas.

## Verificación local (Windows / Laragon)

- **Tests (54+ tests, sin necesidad de MySQL):**
  ```powershell
  cd backend
  php artisan test
  ```
  Con reporte JUnit: `php artisan test --log-junit="<ruta-temporal>/junit.xml"`.
- **Estilo Laravel Pint (bloqueante en CI):**
  - Verificar: `vendor/bin/pint --test`
  - Formatear **solo archivos que tocaste** (no reformatees archivos ajenos sin razón): `vendor/bin/pint app/Ruta/AlArchivo.php`
- **Seguridad y manifiesto Composer (bloqueantes en CI):**
  ```powershell
  composer validate --no-check-publish
  composer audit
  ```
- **Si autorizan actualizar paquetes vulnerables de Composer:** en esta PC Laragon la extensión `zip` no está habilitada por defecto en `php.ini` CLI; usa la DLL explícita y actualización mínima:
  ```powershell
  php -d extension=zip C:\laragon\bin\composer\composer.phar update <paquetes> --with-dependencies --minimal-changes --no-interaction --no-progress
  ```
  Luego verifica `composer audit` (0 advisories), `vendor/bin/pint --test` y `php artisan test`.
- Recuerda en PowerShell que `npm` se ejecuta como `cmd /c "npm ..."` si trabajas también en frontend.

## Restricciones de HelioHost Tommy (staging del API)

- Hosting PHP nativo en Plesk, document root `backend/public` (`public/index.php`). Las carpetas/archivos sensibles (`.env`, `composer.json`, `artisan`) están fuera del docroot y protegidos (`HTTP 403` verificado).
- **Sin SSH shell** y con `proc_open`, `exec`, `popen` deshabilitados en PHP:
  - Nunca ejecutes comandos remotos con `ssh`, `rsync` o `scp` al puerto 22.
  - Nunca ejecutes `composer install` en el servidor (sus scripts fallan bajo hosting restringido; `SEC-03` documentado).
  - En `scripts/deploy/plesk_runner.php` (o cualquier script PHP que corra en Plesk) está prohibido usar `exec`, `shell_exec`, `system`, `passthru`, `popen`, `proc_open`. Los comandos Artisan post-deploy se corren en proceso con el Console Kernel (`$kernel->call('config:clear')`, `$kernel->call('cache:clear')`) después de copiar archivos.
- El runner en producción vive en `<app-root>/deploy-runner.php` (raíz junto a `artisan`, **fuera de `public/`**) y recibe `release.zip` construido en el CI runner. `.env` y `storage/` son intocables en los deploys. Más detalles en `docs/deployment/09-ci-cd.md`.
