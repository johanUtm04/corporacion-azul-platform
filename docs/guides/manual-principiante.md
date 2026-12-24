# Manual para principiantes — Corporación Azul Platform

> 🌐 **Idioma:** Español | **[🌎 Read in English](beginner-guide.md)**
>
> **¿Para quién es esta guía?** Para cualquier persona que empieza en el proyecto sin experiencia previa (o con poca experiencia) en Git, React, Laravel o CI/CD, y también para stakeholders o quien supervise cambios.
>
> **¿Qué vas a lograr con ella?** Entender cómo está armado el proyecto, saber qué archivo tocar para tareas comunes, hacer cambios sin romper nada y publicarlos en **staging** con seguridad (con o sin ayuda de un agente de IA).

**Repositorio:** `johanUtm04/corporacion-azul-platform`  
**Rama donde vive esta guía:** `staging` (cuando `staging` se fusione a `main`, también estará disponible ahí)  
**Idioma:** Español (con los términos técnicos en inglés que verás en pantallas reales, explicados en palabras simples)  
**Versión de esta guía:** Diciembre 2026 — incluye el CI/CD de la Fase 9 ya validado en vivo.

> 🔒 **Regla de seguridad #1 del repositorio:** el repositorio en GitHub es **público** (cualquier persona en internet puede leer su código y su documentación). Por eso **nunca** escribas contraseñas, tokens, claves `.env`, datos personales ni archivos de respaldo con credenciales dentro de `docs/` ni en ningún archivo del proyecto.

---

## Contenido

1. El proyecto explicado en 5 minutos (qué hace y cómo se conecta)
2. Entornos: local vs. staging vs. producción (qué link es cuál)
3. Conceptos de Git en palabras simples
4. Mapa del repositorio (qué hay en cada carpeta)
5. Preparación de tu computadora (solo una vez)
6. Cómo ver cambios antes de publicarlos (3 formas, de más fácil a más completa)
7. Recetas concretas: "¿qué archivo edito para cambiar...?"
8. Flujo diario completo para publicar en staging (con IA o manual)
9. Qué hace el CI/CD automáticamente y qué revisar tú
10. Cómo revertir un cambio si algo salió mal (rollback)
11. Reglas de seguridad que nadie debe romper
12. Problemas frecuentes y cómo resolverlos rápido
13. Dónde encontrar el resto de la documentación técnica
14. Chuleta de una página (resumen para tener junto al monitor)

---

## 1. El proyecto explicado en 5 minutos

Corporación Azul Platform es una **plataforma web corporativa** con catálogo de productos, marcas, sucursales, casos de éxito y formulario de contacto. Está construida como un **monorepo** (una sola carpeta de Git que guarda varios programas separados que trabajan juntos).

### Arquitectura en una imagen

```text
Persona en su navegador
        |
        v
+-------------------------------+
| FRONTEND — React + TypeScript |
| Cloudflare Pages              |   Muestra la página, botones, catálogo y formulario.
| (lo que ve la gente)          |   NO tiene credenciales secretas.
+-------------------------------+
        |  Peticiones HTTP (JSON)
        v
+-------------------------------+
| BACKEND API — Laravel (PHP)   |
| HelioHost (subdominio api.*)  |   Valida datos, aplica seguridad (CORS, rate limit),
|                               |   normaliza productos y habla con WordPress.
+-------------------------------+
        |  Peticiones HTTP autenticadas
        v
+-------------------------------+
| CMS — WordPress Headless      |
| HelioHost (subdominio cms.*)  |   Aquí editan los productos, marcas y categorías.
| + MySQL + Fluent Forms        |   Aquí se guardan los mensajes de contacto.
+-------------------------------+
```

### ¿Por qué está separado así?

- **React (`frontend/`)** se encarga solo de lo visual e interactivo. Se compila a archivos estáticos (HTML/CSS/JS) que Cloudflare Pages distribuye rapidísimo.
- **Laravel (`backend/`)** es una **API REST intermedia**: nunca dejamos que el navegador hable directo con WordPress. Laravel filtra entradas, protege el formulario con límite de envíos, esconde credenciales de WordPress y entrega JSON limpio y predecible.
- **WordPress (CMS)** es la fuente de verdad para el contenido (productos, marcas, categorías). Los cambios de contenido que hace el administrador en WordPress **se ven al instante sin volver a publicar código**.
- **Base de datos MySQL:** solo pertenece a WordPress. **Laravel NO tiene base de datos propia** (decisión formal de la Fase 5): el catálogo vive en WordPress, las sucursales son un arreglo estático en TypeScript (`branches.ts`), las sesiones/caché de Laravel usan archivos y la cola es `sync`. Por eso el backend es muy ligero y fácil de desplegar.

---

## 2. Entornos: local vs. staging vs. producción (qué link es cuál)

Un **entorno** es el lugar donde corre una versión del proyecto. Nunca mezcles uno con otro:

| Entorno | Frontend (React) | Backend API (Laravel) | WordPress CMS | Rama Git que lo alimenta |
|---|---|---|---|---|
| **Local (tu PC)** | `http://localhost:5173` (o el puerto que use Vite) | Local (`php artisan serve`, normalmente `:8000` o `:8080`) | Local en Laragon (`http://corporacion-azul-wp.test`) | La rama en la que estés parado |
| **Staging (pruebas / revisión de stakeholders)** | `https://corporacion-azul-platform.pages.dev` | `https://api.johanlopezrey1.helioho.st` | `https://cms.johanlopezrey1.helioho.st` (protegido con HTTP Basic Auth) | **`staging`** (vía CI/CD con aprobación manual) |
| **Preview de un PR** | URL temporal tipo `https://<hash>.corporacion-azul-platform.pages.dev` | Apunta a la API configurada de staging (ver nota CORS abajo) | Staging | La rama del PR (`feat/*`, `fix/*`) |
| **Producción real** | `corporacionazul.com.mx` (sitio actual **no gestionado por este pipeline todavía**) | Producción futura (planeada en Hostinger) | Producción | **`main` / futura fase de producción — NO conectar aún** |

**Puntos clave para no perderse:**
- **`staging` es nuestro campo de pruebas compartido.** Todo lo que publicamos con este CI/CD va a staging (`*.pages.dev`, `api.*.helioho.st`, `cms.*.helioho.st`).
- **Producción (`corporacionazul.com.mx`) está intacta y separada.** Ni un push ni un PR de este repo cambia el sitio de producción real.
- **CORS en previews:** Laravel tiene una lista blanca de orígenes permitidos (`CORS_ALLOWED_ORIGINS`) que incluye `http://localhost:5173` y `https://corporacion-azul-platform.pages.dev`. Las URLs temporales de preview de un PR **no están en esa lista**, así que en un preview puedes ver perfectamente **textos, colores, layout y páginas estáticas**, pero el catálogo dinámico o el formulario pueden fallar por CORS. Para revisar cambios de UI con datos reales del catálogo sin CORS, usa la **Forma 2 de la Sección 6** (frontend local apuntando a la API de staging).
- **Formulario de contacto de staging es real:** crear entradas verdaderas en **Fluent Forms** de WordPress staging y el endpoint tiene límite de **5 envíos por minuto por IP**. No hagas pruebas masivas automatizadas al formulario.

---

## 3. Conceptos de Git en palabras simples

Piensa en Git como el historial de fotos y cambios de una carpeta de proyecto compartida en internet.

| Término | Qué es en español simple | Ejemplo real en este proyecto |
|---|---|---|
| **Repositorio (repo)** | La carpeta del proyecto con todo su historial, conectada a GitHub. | `corporacion-azul-platform` |
| **Rama (branch)** | Una línea paralela de trabajo para hacer cambios sin tocar lo estable. | `staging`, `feat/color-boton` |
| **`main`** | Rama principal del código estable. **No la tocamos para pruebas.** | Reservada para producción a futuro |
| **`staging`** | Rama de pruebas con stakeholders. Es la que publica en staging tras aprobar. | Donde hicimos la prueba del texto del hero |
| **`feat/...` o `fix/...`** | Ramas temporales para una función (`feat`) o corrección (`fix`) concreta. | `feat/hero-cerca-de-ti` |
| **Commit** | Una "foto" guardada localmente con tus cambios y un mensaje que dice qué hiciste. | `style(frontend): update hero heading...` |
| **Push (`git push`)** | Subir tus commits desde tu PC a GitHub. **Solo subir no publica en staging si es otra rama.** | `git push -u origin feat/color-boton` |
| **Pull / Fetch** | Traer a tu PC lo más nuevo de GitHub. | `git pull` en `staging` |
| **Pull Request (PR)** | Petición de fusión en la web de GitHub: muestra qué líneas cambiaron y corre las pruebas automáticas (CI). | PR #18 y PR #19 hacia `staging` |
| **Merge** | Aceptar e integrar los commits de un PR dentro de la rama destino (`staging`). | Mergear PR a `staging` |

### Reglas de ramas de este proyecto (Fase 2)

- **`main`** = código estable. No recibe pushes directos de pruebas.
- **`staging`** = rama de integración y revisión de stakeholders. Solo se publica en staging tras pasar CI y la aprobación manual en GitHub.
- **`feat/nombre-corto`** = nueva funcionalidad o cambio visual.
- **`fix/nombre-corto`** = corrección de error.

---

## 4. Mapa del repositorio (qué hay en cada carpeta)

```text
corporacion-azul-platform/
├── frontend/               # Aplicación React + TypeScript + Vite
├── backend/                # API Laravel (PHP)
├── wordpress/
│   └── plugins/            # Plugins personalizados de WordPress (PHP)
├── scripts/                # Herramientas de CI/CD (deploy y smoke checks)
├── .github/
│   └── workflows/          # Definiciones de CI/CD en GitHub Actions
├── docs/                   # Toda la documentación del proyecto (segura para Git)
├── .gitattributes          # Normaliza finales de línea LF entre Windows y Linux
├── .gitignore              # Qué archivos NO sube Git
└── README.md               # Portada del repositorio
```

### Dentro de `frontend/` (React)

| Ruta | Qué contiene | Ejemplo de qué editar aquí |
|---|---|---|
| `frontend/src/pages/` | Páginas completas por ruta: `Home`, `Products`, `Brands`, `Branches`, `SuccessStories`, `AboutUs`, `Contact`, `NotFound` | Cambiar estructura general de la página Nosotros (`AboutUs/AboutUsPage.tsx`) |
| `frontend/src/features/` | Componentes y lógica agrupada por tema: `corporate`, `products`, `brands`, `branches`, `contact` | Hero principal en `corporate/HomeHero.tsx`, sucursales en `branches/branches.ts`, schema de contacto en `contact/contactSchema.ts` |
| `frontend/src/components/layout/` | Piezas que se ven en todas las páginas | `Header.tsx` (menú/logo arriba), `Footer.tsx` (pie de página) |
| `frontend/src/styles/` | Variables de diseño y estilos globales | **`tokens.css`** → colores corporativos (`--color-primary`), fuentes, tokens |
| `frontend/src/services/api/` | Llamadas HTTP al backend Laravel y validación Zod de respuestas | `products.ts`, `contact.ts`, `fetchApiJson.ts`, `productSchemas.ts` |
| `frontend/public/` | Imágenes, íconos y archivos estáticos que se copian tal cual a `dist` | Imágenes en `public/images/`, `favicon.svg` |
| `frontend/tests/` | Pruebas automatizadas de Node (`npm test`) | `fetchApiJson.test.mjs` |
| `frontend/package.json` | Dependencias y scripts (`dev`, `build`, `lint`, `test`) | Normalmente NO lo editas a mano salvo agregar librería nueva |

### Dentro de `backend/` (Laravel)

| Ruta | Qué contiene | Cuándo tocarlo |
|---|---|---|
| `backend/routes/api.php` | Lista de endpoints (`/api/v1/ping`, `/products`, `/products/{id}`, `/product-filters`, `/contact`) | Agregar una nueva ruta o endpoint |
| `backend/app/Http/Controllers/` | Controladores: `Api/V1/ProductController.php`, `Api/ContactController.php` | Lógica de qué devuelve cada endpoint o códigos HTTP |
| `backend/app/Http/Requests/StoreContactRequest.php` | Reglas de validación del formulario de contacto | Cambiar longitud máxima o campos obligatorios (¡sincronizar con React!) |
| `backend/app/Services/WordPress/` | Cliente HTTP a WordPress (`WordPressClient.php`) y normalización (`ProductNormalizer.php`) | Cómo Laravel pide datos a WP y cómo transforma nombres/categorías/HTML entities |
| `backend/app/Services/WordPressContactClient.php` | Cliente hacia el puente de contacto de WordPress | Comunicación del envío de formulario con WP |
| `backend/app/Http/Middleware/SecurityHeaders.php` | Headers de seguridad (`X-Content-Type-Options`, etc.) | Ajustes de cabeceras de seguridad |
| `backend/app/Providers/AppServiceProvider.php` | Configuración de servicios y rate limiter `public-submissions` (5 envíos/minuto) | Ajustar límite de contacto (con cuidado) |
| `backend/tests/Feature/` y `backend/tests/Unit/` | Pruebas PHPUnit / Artisan | Agregar tests cuando agregues lógica |
| `backend/composer.json` / `composer.lock` | Paquetes PHP | Actualizar con Composer, nunca editando `vendor/` a mano |

> **Nunca edites `backend/vendor/` ni `frontend/node_modules/`:** son carpetas de librerías generadas automáticamente y **están ignoradas por Git**. Tus cambios ahí se borran en el próximo `composer install` o `npm ci`.

### Plugins de WordPress (`wordpress/plugins/`)

- `ca-contact-bridge/ca-contact-bridge.php`: recibe `POST /wp-json/ca/v1/contact` con token y guarda en Fluent Forms (Form ID `3`).
- `ca-content-model/ca-content-model.php`: registra el tipo de contenido `ca_product` y taxonomías `ca_brand` y `ca_product_category`.

**Importante:** estos plugins en el repo sirven de respaldo y referencia versionada, pero el despliegue de WordPress (plugins, temas, subidas) **sigue siendo manual en el servidor**, no automático por CI/CD. Esto protege la biblioteca de medios y los formularios.

---

## 5. Preparación de tu computadora (solo una vez)

En la computadora de desarrollo (Windows con Laragon) ya está instalado. Si configuras otra máquina:

1. **Git para Windows** (incluye Git Credential Manager para guardar tu inicio de sesión de GitHub).
2. **Node.js 22** (versión usada por el proyecto: `22.23.4`, cualquier 22 reciente funciona).
3. **PHP 8.3 + Composer 2** (Laragon los trae: `C:\laragon\bin\php\...` y `C:\laragon\bin\composer\...`).
4. **VS Code** (recomendado; `Ctrl+Shift+F` busca texto en todo el proyecto).

Verifica en PowerShell que responden:

```powershell
git --version
php -v
node -v
composer -V
cmd /c "npm -v"
```

### Truco importante en Windows PowerShell (nos pasó en esta PC)

Algunas instalaciones de Laragon tienen PowerShell con ejecución de scripts bloqueada, así que `npm run build` da el error:

```text
npm.ps1 no se puede cargar porque la ejecución de scripts está deshabilitada...
```

**Solución rápida sin cambiar políticas del sistema:** llama `npm` a través de `cmd /c`:

```powershell
cmd /c "npm ci"
cmd /c "npm test"
cmd /c "npm run lint"
cmd /c "npm run build"
```

### Instalar dependencias (solo la primera vez o cuando cambie `package-lock.json` / `composer.lock`)

Desde la raíz del proyecto:

```powershell
# Dependencias del frontend (limpia e idéntica al lock file)
cmd /c "cd frontend && npm ci"

# Dependencias del backend
cd backend
composer install
cd ..
```

---

## 6. Cómo ver cambios antes de publicarlos (3 formas)

### Forma 1 — Preview automático de Cloudflare en el PR ⭐ (la más fácil para compartir)

- **Cómo se usa:** abres tu rama con un Pull Request hacia `staging`. Cloudflare Pages compila un preview automáticamente y deja un comentario en el PR con el **Preview URL** (tarda ~20–40 segundos).
- **Ideal para:** revisar textos, títulos, colores, imágenes, diseño responsive y compartir un link a tu jefa por WhatsApp.
- **Limitación:** por CORS, las llamadas a la API desde ese subdominio temporal pueden ser bloqueadas (catálogo dinámico). Para revisar con datos reales usa la Forma 2.

### Forma 2 — Frontend en tu PC conectado a la API de staging real ⭐ (ideal para desarrollar con datos)

Puedes ver tu frontend local con **datos reales de productos de staging** sin levantar Laravel ni WordPress local, y sin errores de CORS porque `http://localhost:5173` **ya está autorizado en CORS** del backend de staging.

1. Crea el archivo `frontend/.env.local` (está protegido por `.gitignore` con la regla `*.local` — **nunca se sube a GitHub**):

```ini
VITE_API_BASE_URL=https://api.johanlopezrey1.helioho.st
```

2. En PowerShell, desde `frontend/`:

```powershell
cd C:\laragon\www\corporacion-azul-platform\frontend
cmd /c "npm run dev"
```

3. Abre en Chrome: **http://localhost:5173**
   - Todo cambio que guardes en `frontend/src/...` se ve **al instante sin recargar** (Vite Hot Reload).
   - Al terminar, apaga el servidor con `Ctrl + C`.
   - **Si luego haces `npm run build` en tu PC local** con `.env.local` existente, tu `dist/` local incluirá esa URL — `dist/` está ignorado por Git y CI/CD siempre compila con su propia variable de entorno limpia, así que no afecta al deploy remoto.

### Forma 3 — Stack local completo (React + Laravel local + WordPress local)

Solo la necesitas si vas a probar cambios del **backend Laravel o del plugin de WordPress** en tu PC sin tocar staging:

- Backend Laravel local: desde `backend/`, asegúrate de tener `.env` local (`copy .env.example .env` y `php artisan key:generate` si aún no existe) y arranca con `php artisan serve` (puerto por defecto `8000`). Para probar frontend contra ese backend local, en `frontend/.env.local` pon `VITE_API_BASE_URL=http://127.0.0.1:8000`.
- WordPress local en Laragon: `http://corporacion-azul-wp.test`.
- **Nota honesta del estado del entorno local (documentado en Fase 8, Sección 8):** tras un cambio/restauración de equipo, se recuperaron los archivos y BD de WordPress local, pero la integración local completa React↔Laravel↔WordPress y el login al admin local de WP no quedaron reconfirmados. En cambio, **la suite automatizada de Laravel sí pasa sin base de datos** (`php artisan test` → 54 tests). Para cambios visuales, las Formas 1 y 2 son las más confiables.

---

## 7. Recetas concretas: "¿qué archivo edito para cambiar...?"

Truco universal: en VS Code presiona **`Ctrl + Shift + F`** y pega una frase visible de la página. Te lleva al archivo exacto en segundos.

| Tarea | Archivo principal (ruta real) | Detalles / precauciones | ¿Requiere deploy? |
|---|---|---|---|
| Cambiar el texto principal del inicio (hero) | `frontend/src/features/corporate/HomeHero.tsx` | El `<h1>` tiene texto y un `<span>` con color de acento. Ejemplo ya aplicado: `Materiales para la construcción` + `<span> cerca de ti</span>` | Sí (frontend) |
| Cambiar el color corporativo principal (botones, acentos, enlaces de marca) | `frontend/src/styles/tokens.css` | Variable `--color-primary` (hoy `#103b70`, azul corporativo). Cambiarla afecta a **todo el sitio**. Revisa contraste con textos claros. | Sí (frontend) |
| Cambiar solo el estilo del botón del hero | `frontend/src/features/corporate/HomeHero.css` (clases como `.btn-primary` / `home-hero-secondary`) | Busca `.btn-primary` para ver qué otras secciones comparten esa clase; si quieres solo un botón, añade una clase específica en `HomeHero.css`. | Sí (frontend) |
| Editar menú superior o logo | `frontend/src/components/layout/Header.tsx` (y `MobileMenu.tsx` para menú móvil) | Revisa ambos menús desktop y móvil | Sí (frontend) |
| Editar pie de página / datos de contacto estáticos | `frontend/src/components/layout/Footer.tsx` | — | Sí (frontend) |
| Editar sucursales (direcciones, horarios, mapas) | `frontend/src/features/branches/branches.ts` | Son datos estáticos TypeScript (no vienen de WordPress) | Sí (frontend) |
| Textos de "Nosotros" / Casos de éxito | `frontend/src/pages/AboutUs/AboutUsPage.tsx` o `frontend/src/pages/SuccessStories/SuccessStoriesPage.tsx` | — | Sí (frontend) |
| **Agregar/editar productos, marcas o categorías** | **NO se toca código** → Administrador de WordPress de staging (o producción cuando exista) | En `wp-admin` de WordPress. Por eso Fase 7 demostró que cambiar un producto **no requiere rebuild ni deploy** | **NO** (se ve al instante) |
| Cambiar validaciones del formulario de contacto | React: `frontend/src/features/contact/contactSchema.ts`<br>Backend: `backend/app/Http/Requests/StoreContactRequest.php`<br>WP bridge: `wordpress/plugins/ca-contact-bridge/ca-contact-bridge.php` | **Sincroniza las 3 capas** si cambias reglas (ej. longitud de mensaje o asuntos permitidos) y agrega/ajusta tests en ambos lados | Sí (frontend + backend) |
| Cambiar respuesta o filtros de la API de productos | `backend/app/Http/Controllers/Api/V1/ProductController.php`, `backend/app/Services/WordPress/ProductNormalizer.php` | Añade tests en `backend/tests/Feature/WordPressProductTest.php`. Mantén contrato compatible con Zod (`productSchemas.ts`) o actualízalo junto | Sí (backend) |
| Cambiar origen permitido de CORS | Archivo `.env` del servidor Laravel (`CORS_ALLOWED_ORIGINS`) — nunca `.env` en Git | Aplicar con `config:clear` en el servidor (lo hace el deploy-runner tras desplegar) | Solo ajuste de entorno del server |

---

## 8. Flujo diario completo para publicar en staging

### Camino A — Pidiéndoselo a un agente de IA (el más rápido y sin escribir comandos)

Puedes pedirle cambios directamente a OpenCode / un agente de IA conectado a este proyecto. Cuanto más claro seas sobre **qué quieres** y **hasta dónde llegar**, menos vueltas das.

#### Frases mágicas según qué tan lejos quieres llegar

| Si quieres... | Dile al agente |
|---|---|
| Solo revisar antes de publicar | *"Cambia [texto/estilo] a [nuevo valor]. **Primero solo preview**, no lo pases a staging todavía."* |
| Verlo ya en el link de staging | *"Cambia [texto/estilo] a [nuevo valor]. **Súbelo directo a staging** (merge + aprobación) y avísame cuando esté en vivo."* |
| Solo cambio visual del frontend rápido (sin backend) | *"Súbelo directo a staging **solo desplegando frontend** (no backend) para que tarde ~1 minuto."* *(El workflow ya soporta `workflow_dispatch` con `deploy_backend: false`; el agente puede lanzarlo tras dejar el código en `staging`.)* |

#### Qué debe hacer el agente por ti (y tú verificar que hizo)

1. Crear una rama nueva (`feat/...` o `fix/...`) desde `staging` actualizado.
2. Hacer el cambio y **probar localmente** (`npm test`, `npm run lint`, `npm run build` o `php artisan test` según el tipo de cambio).
3. Subir la rama y abrir un **Pull Request hacia `staging`**.
4. Esperar a que pasen los checks y **darte el link de Preview** si pediste revisión previa.
5. Si pediste publicar en staging: hacer **merge a `staging`** y aprobar Environment `staging`, luego **verificar en la URL en vivo** que el cambio está sirviéndose (no conformarse solo con "el pipeline terminó").
6. Sincronizar tu rama local `staging` en tu PC.

#### Qué revisas tú en 2 minutos (control humano sencillo)

- **En el PR (pestaña `Files changed`):** ¿solo cambiaron los archivos esperados? ¿No hay ningún archivo llamado `.env`, `.env.local`, contraseñas o carpetas `node_modules`?
- **En el preview:** ¿se ve lo que pediste? ¿Se ve bien en móvil (F12 → modo responsive en Chrome)?
- **En el link principal después de aprobar:** recarga con **`Ctrl + F5`** (recarga forzada sin caché) para confirmar.

---

### Camino B — Manual por terminal (para aprender a hacerlo tú mismo)

Sigue estos pasos en orden, desde la carpeta raíz del proyecto (`C:\laragon\www\corporacion-azul-platform`).

#### Paso 1 — Parte siempre de `staging` limpio y actualizado

```powershell
git checkout staging
git pull
git status
```

`git status` debe decir *"working tree clean"* (o *"nothing to commit, working tree clean"*). Si tienes cambios viejos sin commit de otra tarea, no los mezcles.

> *Nota sobre `git pull` en Laragon:* si tu Git intenta abrir el selector interactivo `helper-selector` en una terminal no interactiva, puedes usar Git Bash normal de Windows (abre su ventana interactiva para autenticar) o hacer `git fetch origin` + `git merge --ff-only origin/staging`.

#### Paso 2 — Crea tu rama

```powershell
git checkout -b feat/mi-cambio-descriptivo
```

#### Paso 3 — Edita el código

Abre VS Code y edita el/los archivo(s) usando las recetas de la Sección 7. Si trabajas local con Forma 2 (`npm run dev`), ves el cambio al instante en `http://localhost:5173`.

#### Paso 4 — Corre las pruebas locales antes de subir

Si tu cambio fue de **frontend**:

```powershell
cd frontend
cmd /c "npm ci"
cmd /c "npm test"
cmd /c "npm run lint"
cmd /c "npm run build"
cd ..
```

Si tu cambio fue de **backend**:

```powershell
cd backend
composer install
vendor/bin/pint          # formatea estilo automáticamente
vendor/bin/pint --test   # verifica que estilo queda limpio
php artisan test         # corre los 54+ tests
cd ..
```

Si algo falla aquí, **arréglalo antes de subir**. Correrlo local te ahorra un ciclo fallido en GitHub.

#### Paso 5 — Revisa qué vas a guardar y haz commit

```powershell
git status
git diff
```

- `git status` muestra archivos nuevos o modificados.
- `git diff` muestra las líneas exactas cambiadas.
- Confirma que NO aparezcan `.env`, `.env.local`, `vendor/`, `node_modules/`, `dist/`.

Agrega y guarda el commit:

```powershell
git add frontend/src/features/corporate/HomeHero.tsx   # pon la ruta real de tu(s) archivo(s)
git commit -m "style(frontend): descripcion corta del cambio"
```

**Convención de mensajes de commit del repo** (muy usada en este proyecto):

| Prefijo | Cuándo usarlo | Ejemplo |
|---|---|---|
| `feat(...)` | Funcionalidad nueva | `feat(contact): agregar campo de empresa` |
| `fix(...)` | Corrección de bug o seguridad | `fix(api): corregir timeout de taxonomías` |
| `style(...)` | Cambio visual (color, texto, CSS) | `style(frontend): cambiar color de botón principal` |
| `docs(...)` | Solo documentación | `docs(guides): agregar guía de despliegue` |
| `test(...)` / `chore(...)` | Pruebas / mantenimiento de tooling | `chore(ci): actualizar versión de action` |

#### Paso 6 — Sube la rama a GitHub (`push`)

```powershell
git push -u origin feat/mi-cambio-descriptivo
```

**Qué pasa con este `push` (recordatorio clave):**
- **NO cambia el link principal de staging.** `corporacion-azul-platform.pages.dev` sigue igual.
- **NO corre CI todavía** por este push (por diseño, los workflows de CI directos corren en `pull_request`; `Continuous Deployment` corre en push a `staging`). CI se dispara en cuanto abras el PR en el siguiente paso.

#### Paso 7 — Abre el Pull Request en GitHub

Al terminar el `push`, GitHub imprime un link directo en la terminal, algo como:

```text
https://github.com/johanUtm04/corporacion-azul-platform/pull/new/feat/mi-cambio-descriptivo
```

O entra a **https://github.com/johanUtm04/corporacion-azul-platform/pulls** y pulsa **New pull request**:
- **base:** `staging`  ←  **compare:** `feat/mi-cambio-descriptivo`
- Escribe un título claro y haz clic en **Create pull request**.

---

## 9. Qué hace el CI/CD automáticamente y qué revisar tú

### Etapa 1 — En el Pull Request (no despliega a staging principal)

En la parte inferior del PR aparecen los checks:

| Check | Qué significa | Esperado |
|---|---|---|
| **`Backend CI (PHP 8.3)`** | Valida composer, corre `composer audit`, Pint, 54+ tests Laravel y pruebas de los scripts de deploy | ✅ `success` |
| **`Frontend CI (Node 22)`** | Instala con `npm ci`, `npm audit`, corre 13+ tests, ESLint, build de producción y sube artefacto `frontend-dist` | ✅ `success` |
| **`WordPress Plugins PHP Lint`** | Revisa sintaxis PHP de los plugins personalizados | ✅ `success` |
| **`Cloudflare Pages`** | Compila un **preview URL** temporal del frontend del PR (no toca el link principal) | ✅ `success` |

- **Dónde sacar el link de Preview:** en el PR, baja a la conversación y busca el comentario del bot **cloudflare-workers-and-pages[bot]** ("Deploying corporacion-azul-platform ... Deploy successful!"). Te da el `Preview URL` y el `Branch Preview URL` (más fácil de leer).
- **¿Y si un check sale en rojo (`failure`)?** Haz clic en `Details` → en GitHub Actions mira qué paso salió rojo y lee las últimas líneas. Puedes copiar ese error o pedirle a un agente: *"Mira los checks fallidos del PR #XX y arréglalos en la rama."* El agente corrige, hace commit y push a la misma rama, y el PR se actualiza automáticamente.

### Etapa 2 — Merge a `staging` (preparado para publicar, pero protegido)

1. Cuando CI esté verde (y tú hayas revisado el preview), haz clic en **Merge pull request** → **Confirm merge**.
2. Se dispara el workflow **`Continuous Deployment`** (`push` a `staging`):
   - Corre otra vez `Backend CI` y `Frontend CI` sobre el **commit exacto ya fusionado** en `staging` (~40 segundos). Si esto falla, los deploys no corren.
   - Luego **se detiene en amarillo: `Waiting` / `Review deployments`** porque está protegido por el GitHub Environment **`staging`**.
3. Mientras esté en **Waiting**, tus sitios siguen exactamente como estaban (verificado en vivo durante Fase 9: ni un archivo cambia en el server sin aprobación).

### Etapa 3 — Aprobación manual y publicación

1. En la página del run de Actions (`Continuous Deployment`) pulsa **Review deployments** (botón amarillo/gris).
2. Marca la casilla **`staging`** y pulsa el botón verde **Approve and deploy**.
3. Qué se despliega y cuánto tarda (aprox.):
   - **Frontend (Cloudflare Pages):** toma el artefacto `frontend-dist` ya compilado en CI (no lo recompila) y lo publica con Wrangler → **~20 segundos** tras aprobar. Smoke checks verifican automáticamente rutas y CORS.
   - **Backend (HelioHost):** instala `vendor/` de producción en el runner, empaqueta `release.zip` con manifiesto SHA-256, lo sube por FTPS a `.deploy-incoming/` y espera a que el **Scheduled Task de Plesk** ejecute `deploy-runner.php`. La extracción toma **~23 segundos**, pero **la espera total depende del intervalo del cron de Plesk**:
     - Con cron en **cada minuto (`* * * * *`)**: el backend completo tarda normalmente **~2–3 minutos**.
     - Si el cron en Plesk tiene otro intervalo (ej. 15 minutos) o está inactivo: el job del backend seguirá esperando a que Plesk ejecute el script (hasta el límite de 20 min de polling, aunque el job permite hasta 35 min). Si esto pasa, basta con que alguien con acceso a Plesk pulse **Run Now** en esa tarea o ajuste su cron a `* * * * *`.
4. **Si necesitas publicar solo un cambio de frontend sin esperar a Plesk:**
   - Opción simple desde GitHub web (sin tocar código): en **Actions → Continuous Deployment → Run workflow** puedes lanzar manualmente con `ref` = `staging`, `deploy_backend` = `false` y `deploy_frontend` = `true` (si previamente cancelaste o dejaste terminar el run automático que estaba en cola, porque CD usa grupo de concurrencia serializado sin cancelar en curso).
   - Para el agente de IA: pide *"publica solo frontend en staging"* y él lo orquesta usando `workflow_dispatch` (con commit de merge `[skip ci]` o gestionando el run encolado) sin que tú tengas que hacer nada.

### ¿Y si solo edité documentación (`docs/`, `README.md`)?

Si un commit que se sube directo a `staging` es **solo documentación**, incluye **`[skip ci]`** en el mensaje del commit, por ejemplo:

```bash
git commit -m "docs(guides): corregir ejemplo en manual [skip ci]"
```

GitHub Actions respeta `[skip ci]` en el commit head del push y **no lanza workflows**, evitando despliegues innecesarios. *(No uses `[skip ci]` en cambios de código que sí quieres desplegar.)*

---

## 10. Cómo revertir un cambio si algo salió mal (rollback)

Como **Laravel no tiene migraciones de base de datos** (no hay tablas de negocio que revertir) y WordPress no se toca en los deploys, volver atrás es seguro y rápido.

### Método 1 — Botón "Revert" del PR en GitHub (el más limpio para principiantes)

1. Ve a **Pull requests → Closed** y abre el PR que causó el problema (ej. PR #19).
2. Pulsa el botón **Revert** (abajo en el historial del PR). GitHub crea automáticamente un **nuevo PR inverso** que deshace exactamente esos cambios de código.
3. Crea ese PR hacia `staging`, espera CI en verde, haz merge y **Approve and deploy** en Environment `staging`.
4. En pocos minutos `corporacion-azul-platform.pages.dev` vuelve a mostrar el estado anterior.

*¿Por qué `Revert` en vez de borrar commits?* Porque agrega un commit nuevo que corrige sin reescribir la historia compartida — nadie que haya bajado `staging` se rompe el repo.

### Método 2 — Redesplegar un commit anterior conocido (sin pasar por código)

En **Actions → Continuous Deployment → Run workflow**:
- Deja **Use workflow from** en la rama **`staging`** (importante: el Environment `staging` tiene política que solo permite la rama `staging`).
- En el campo `ref` (input del workflow), escribe el **SHA del commit anterior** que funcionaba bien.
- Elige `deploy_frontend = true` y `deploy_backend` según lo que quieras volver atrás.
- Al lanzarse, corre CI en ese SHA, pausa para aprobación en `staging` y publica esa versión anterior tras aprobar.

---

## 11. Reglas de seguridad que nadie debe romper

1. **El repositorio es público.** Todo lo que se suba (código, commits, `docs/`, descripciones de PR, issues) es visible para internet. Si algún día se sube un secreto por error: **no basta con borrarlo en el siguiente commit** — queda en el historial; hay que **rotar (revocar y regenerar) ese secreto inmediatamente**.
2. **Nunca subas `.env` ni `.env.local`.** Están en `.gitignore` por diseño. Revisa `git status` antes de cada commit.
   - En GitHub, el **Secret Scanning** de Cloudflare está integrado: si alguien sube un token `cfut_`/`cfat_` real al repo público, Cloudflare puede **revocarlo automáticamente** por seguridad. Así funcionan los escáneres.
3. **Contraseñas y tokens solo van en GitHub Secrets / Variables, nunca en chat.** GitHub los muestra como `***` en los logs y la API no permite leer sus valores. Nuestros scripts además limpian comillas/prefijos y registran máscaras (`::add-mask::`), pero la regla sigue siendo no compartirlos por chat.
4. **Nunca borres ni reemplaces `.env` o `storage/` del servidor a mano** durante un deploy. El runner automático (`deploy-runner.php`) ya está programado y probado para preservarlos.
5. **`deploy-runner.php` vive fuera de `public/`** (en la raíz de la app junto a `artisan`), es decir en `api.johanlopezrey1.helioho.st/deploy-runner.php`. Si lo pusieras dentro de `public/`, aunque tiene guarda CLI devolvería 403, sería mala práctica exponer scripts de deploy en la web pública. Verificación periódica: `GET https://api.johanlopezrey1.helioho.st/deploy-runner.php` debe dar **HTTP 404**.
6. **No desactives las auditorías en CI.** `composer audit`, `npm audit` y `pint --test` son bloqueantes a propósito. Si falla `composer audit` o `npm audit`, no uses `--force` a ciegas ni borres el paso: corrige versiones de forma controlada y re-corre los tests.
7. **Producción (`corporacionazul.com.mx`) está fuera de este pipeline.** Ni un push a `staging` ni a `main` despliega producción real hoy. Cualquier salto a producción en Hostinger requiere su propia fase, entorno GitHub `production` separado y aprobación.

---

## 12. Problemas frecuentes y cómo resolverlos rápido

| Síntoma | Causa probable | Solución rápida |
|---|---|---|
| PowerShell da error rojo `npm.ps1 ... ejecución de scripts está deshabilitada` | Política de ejecución de PowerShell en Windows | Envuelve el comando: `cmd /c "npm run dev"` (o `npm run build`) |
| `git push` o `git pull` falla con `could not read Username ... terminal prompts disabled` o abre `helper-selector` | Laragon tiene `credential.helper helper-selector` en su config de sistema sin elegir; en terminales no interactivas no puede preguntar | **Opción A (visual):** abre PowerShell o Git Bash *normal* desde tu menú Inicio (no la terminal de un agente), corre `git pull` y en la ventana que salga elige **manager** (queda guardado). **Opción B (forzar GCM de inmediato):** ejecuta `git config --global credential.helper ""` seguido de `git config --global --add credential.helper manager` (la cadena vacía limpia la lista previa, incluyendo `helper-selector`) |
| Publiqué y el link `corporacion-azul-platform.pages.dev` se ve igual | Caché del navegador, o el run sigue en *Waiting for approval*, o mergeó a otra rama | 1) Revisa en GitHub Actions que el deploy del frontend diga `success` (no solo CI). 2) Recarga con `Ctrl + F5` o ventana de incógnito |
| En el preview del PR el título cambió pero los productos no cargan | CORS: el subdominio temporal del preview no está en `CORS_ALLOWED_ORIGINS` del backend | Es esperado. Revisa los textos/estilos en el preview y revisa el catálogo con Forma 2 (`localhost:5173` conectado a API de staging) |
| Hago `Merge` a `staging` y pasa el tiempo pero no cambia nada | El workflow `Continuous Deployment` está en **`Waiting for approval`** | Abre Actions → run `Continuous Deployment` → **Review deployments → Approve and deploy** |
| El job `Deploy Frontend` termina verde en 20s pero `Deploy Backend` se queda colgado tras un cambio de texto | Cambio era solo de React, pero el workflow automático también lanzó deploy de backend y espera el cron de Plesk | Tu frontend ya está publicado (no te preocupes). Para no bloquear futuros pushes en cola: dale **Run Now** a la tarea en Plesk (termina en ~40s) o cancela ese run en GitHub (no borra tu frontend ya publicado) |
| `composer audit` o `npm audit` fallan en CI con una advisory nueva publicada ayer | Se publicó una vulnerabilidad nueva en una dependencia (pasó al inicio de Fase 9 con `commonmark` y `semver`) | Actualiza mínimamente el paquete afectado en `composer.lock` / `package-lock.json` (`composer update <paquete> -W --minimal-changes` o `npm audit fix`), corre tests y sube el commit de remediación |
| CI falla en `pint --test` | Estilo de código PHP (imports orden, espacios, llaves) | Desde `backend/` corre `vendor/bin/pint` (corrige formato solo), verifica `php artisan test`, commit y push |
| Deploy de backend falla con `530 Login incorrect` en FTPS | Contraseña de FTP desincronizada con Plesk en HelioHost (problema conocido de HelioHost) | En Plesk resetea el password del usuario FTP / system user credentials, prueba entrar con FileZilla en puerto 21 FTPS, y actualiza los secrets `FTP_USERNAME` y `FTP_PASSWORD` en Environment `staging` |
| Deploy de backend falla con mensaje que indica que no encuentra `artisan` en la carpeta remota | `FTP_REMOTE_DIR` apunta a una carpeta que no es la raíz de Laravel | El FTP puede estar entrando al home de la cuenta (donde están `api.johanlopezrey1...`, `cms...`, `bin`, `usr`). Ajusta la variable `FTP_REMOTE_DIR` a `api.johanlopezrey1.helioho.st` (o el subdirectorio donde están `artisan` y `public/`) en Environment `staging` |

---

## 13. Dónde encontrar el resto de la documentación técnica

Toda la documentación técnica está versionada en `docs/`:

| Documento | Qué cubre |
|---|---|
| `docs/deployment/01-pre-deployment-audit.md` | Fase 1 — Auditoría inicial: versiones, variables, endpoints, estado local |
| `docs/deployment/02-repository-preparation.md` | Fase 2 — Preparación del repo: estrategia de ramas, Dockerfile de prueba, estructura |
| `docs/deployment/03-wordpress-deployment.md` | Fase 3 — Despliegue de WordPress staging en HelioHost, plugins, Basic Auth, backups |
| `docs/deployment/04-laravel-backend-deployment.md` | Fase 4 — Despliegue de API Laravel en HelioHost (docroot `public/`, `.user.ini`, `.env` 600, Plesk PHP tasks) |
| `docs/deployment/05-database-configuration.md` | Fase 5 — Por qué Laravel NO usa BD propia (`DB_CONNECTION=none`, cache `file`, sesiones `file`, queue `sync`) |
| `docs/deployment/06-frontend-deployment.md` | Fase 6 — Despliegue del frontend en Cloudflare Pages, CORS, SPA routing, pruebas E2E |
| `docs/deployment/07-service-integration.md` | Fase 7 — Integración frontend-backend-WordPress, contratos de contacto, hallazgos SI-01 a SI-11 |
| `docs/deployment/08-security-and-testing.md` | Fase 8 — Seguridad, matriz SEC-01 a SEC-11, contratos API, paginación de taxonomías, retries y tests |
| `docs/deployment/09-ci-cd.md` | Fase 9 — CI/CD completo: workflows, deploy sin SSH en HelioHost, Wrangler, secrets, run IDs reales, validación, rollback y plan futuro de Hostinger |
| `docs/architecture/headless-wordpress-integration.md` | Diseño técnico de la integración con WordPress headless |
| `docs/architecture/headless-contact-integration.md` | Diseño técnico del flujo de contacto con Contact Bridge y Fluent Forms |
| `docs/architecture/data-model/` | Esquema JSON del modelo de contenido (`content-model.schema.json`) y ejemplos válidos/inválidos |
| `README.md` (raíz) | Descripción general, stack y cómo entrar a los docs y CI/CD |

### Links útiles del proyecto (staging y GitHub)

- **Web staging (link principal de revisión):** https://corporacion-azul-platform.pages.dev
- **API staging (health/ping):** https://api.johanlopezrey1.helioho.st/api/v1/ping
- **Repositorio en GitHub:** https://github.com/johanUtm04/corporacion-azul-platform
- **Pull Requests:** https://github.com/johanUtm04/corporacion-azul-platform/pulls
- **GitHub Actions (workflows y runs):** https://github.com/johanUtm04/corporacion-azul-platform/actions
- **Settings → Environments (aprobadores y secrets):** https://github.com/johanUtm04/corporacion-azul-platform/settings/environments
- **Esta guía en GitHub (rama `staging`):** https://github.com/johanUtm04/corporacion-azul-platform/blob/staging/docs/guides/manual-principiante.md

---

## 14. Chuleta de una página (resumen para tener junto al monitor)

1. **Antes de tocar nada:** estoy en `staging` actualizado (`git checkout staging && git pull`) y `git status` limpio.
2. **Cambio en rama nueva:** `git checkout -b feat/lo-que-sea` — nunca trabajes cambios experimentales directo en `main`.
3. **¿Solo texto/color/componente React?** Edita en `frontend/src/...` (colores globales en `styles/tokens.css`; hero en `features/corporate/HomeHero.tsx`).
4. **¿Productos/marcas/categorías?** Edita en **WordPress admin**, no en código — se ven al instante sin deploy.
5. **Prueba local antes de subir:**
   - Frontend: `cmd /c "npm test"`, `cmd /c "npm run lint"`, `cmd /c "npm run build"` (desde `frontend/`).
   - Backend: `vendor/bin/pint` y `php artisan test` (desde `backend/`).
6. **Revisa antes de commit:** `git status` y `git diff` — que no haya `.env` ni secretos.
7. **Sube y abre PR a `staging`:** `git push -u origin feat/...` y crea el PR con base `staging`.
   - Espera **CI en verde** y **abre el Preview URL de Cloudflare** para revisar.
8. **Merge y Approve:** Merge del PR a `staging` → en el run de `Continuous Deployment` espera a *Waiting* → **Review deployments → Approve and deploy**.
9. **Confirma en vivo:** abre `https://corporacion-azul-platform.pages.dev` con **`Ctrl + F5`** y verifica el cambio.
10. **Seguridad siempre:** repo público = cero passwords/tokens en código o docs. Producción `corporacionazul.com.mx` no se toca. Docs-only en push directo llevan `[skip ci]`.

---

**¿Necesitas ayuda para un cambio concreto?** Escríbele al agente de IA en este proyecto: *"Quiero hacer [descripción exacta]. Primero solo preview"* o *"Súbelo directo a staging (solo frontend si aplica)"* y deja que el pipeline haga el resto.
