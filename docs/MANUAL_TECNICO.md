# Manual Técnico — ScienceTIC 2.5D

**Versión del sistema:** `1.0.0-phase15` (Entrega Corte 3 · `1.6.0-VisualPolishAndBook`)  
**Arquitectura:** ES Modules Nativos (Frontend) + API REST Python/Node + SQLite 3 Activo / DDL PostgreSQL 14+

---

## 1. Requisitos de Hardware y Software

### Hardware mínimo recomendado
- **Procesador:** x64 o ARM64 de 2 núcleos a 1.6 GHz o superior.
- **Memoria RAM:** 4 GB mínimo (8 GB recomendados al ejecutar pruebas automatizadas en navegador headless).
- **Almacenamiento:** 250 MB libres en disco (proyecto completo + base de datos SQLite + dependencias opcionales Node).
- **Pantalla:** Resolución mínima compatible con diseño responsive desde `360×640` px (móvil) hasta `1920×1080` px (escritorio).

### Software
- **Navegador Web:** Microsoft Edge, Google Chrome o Firefox moderno con soporte de ES Modules, Canvas 2D, Web Audio API e `IndexedDB`.
- **Entorno Principal de Ejecución (Cero dependencias npm obligatorias):** Python **3.12+** (incluye `http.server` y `sqlite3` en la biblioteca estándar).
- **Entorno Alternativo / Seeder / Backend Express:** Node.js **22+** (incluye `node:sqlite`) y paquetes `express`, `cors`, `dotenv`, `pg` definidos en `server/package.json`.
- **Motor SQL de Respaldo / Producción Opcional:** PostgreSQL **14+** (compatible con `database/schema_y_datos.sql` y `server/db/migrations/`).

---

## 2. Tecnologías Utilizadas

| Capa | Tecnologías reales implementadas | Archivos clave |
| :--- | :--- | :--- |
| **Frontend UI y Estilos** | HTML5 semántico, CSS3 con Custom Properties (`tokens.css`), Grid/Flexbox responsive, PWA (`manifest.webmanifest`, `sw.js`) | `index.html`, `styles/*.css`, `src/ui/*.js` |
| **Lógica Cliente y Estado** | JavaScript ES Modules nativos (sin bundler ni transpiler), Store inmutable con `deepFreeze` | `src/app.js`, `src/state/store.js`, `src/state/labModel.js` |
| **Simulación Científica** | Motores deterministas de estequiometría, pH logarítmico, solubilidad $S(T)$, termodinámica, balanceo Gauss-Jordan y titulación | `src/chemistry/*.js`, `src/tools/*.js` |
| **Gráficos 2.5D y Audio** | Canvas 2D a 60 FPS independientes de tasa de refresco, SVG vectoriales, Game Feel Engine, Web Audio API procedural | `src/visuals/*.js`, `src/lab/soundEffects.js` |
| **Backend Primario Local** | Python 3.12 `ThreadingHTTPServer` + API REST JSON + SQLite 3 (`PRAGMA foreign_keys = ON`, modo WAL) | `scripts/dev_server.py`, `scripts/export_database_sql.py` |
| **Backend Modular Node** | Node.js + Express (`server/app.js`) sobre SQLite 3 nativo con soporte `pg` Pool opcional | `server/app.js`, `scripts/seed-database.js` |
| **Base de Datos Relacional** | SQLite 3 activo (`server/db/sciencetic.sqlite`, 24 tablas) y respaldo/migraciones PostgreSQL 14+ | `database/schema_y_datos.sql`, `server/db/migrations/` |
| **Calidad y QA** | Chequeador estático AST/imports + Runner en Microsoft Edge Headless (`110` pruebas Escritorio + Móvil) | `scripts/check_build.py`, `scripts/run_browser_tests.py`, `tests.html` |

---

## 3. Estructura Real del Proyecto (Punto 8)

```text
Lab/
├── index.html                          # Punto de entrada principal de la aplicación web
├── tests.html                          # Runner de aceptación automatizado en navegador
├── manifest.webmanifest                # Manifiesto PWA
├── sw.js                               # Service Worker (caché determinista sciencetic-cache-v16)
├── README.md                           # Resumen de inicio rápido
├── database/
│   └── schema_y_datos.sql              # Exportación DDL PostgreSQL 14+ + datos semilla reales
├── docs/                               # Manuales, diccionario de datos, diagramas y trazabilidad
│   ├── MANUAL_DE_USUARIO.md
│   ├── MANUAL_TECNICO.md
│   ├── GUIA_DE_INSTALACION.md
│   ├── DICCIONARIO_DE_DATOS.md
│   ├── DIAGRAMAS.md
│   ├── MODULO_PEDAGOGICO.md
│   ├── GUIA_SUSTENTACION_Y_EVIDENCIAS.md
│   ├── ARCHITECTURE.md / MODULES.md / TESTING.md / CHANGELOG.md / PROJECT_STATUS.md
├── styles/                             # Hojas de estilo Neo-Vintage Arcade Ink (12 colores canónicos)
│   ├── tokens.css / base.css / layout.css / components.css
├── src/
│   ├── main.js                         # Arranque DOMContentLoaded
│   ├── app.js                          # Controlador de eventos, rutas, IA Newt-ON, audio y bus pedagógico
│   ├── api/client.js                   # Cliente API híbrido (REST -> IndexedDB/localStorage fallback)
│   ├── config/defaults.js              # APP_META, CANONICAL_PALETTE, ROUTES (7) y PHASE_ROADMAP
│   ├── i18n/messages.js                # Diccionarios ES/EN
│   ├── errors/errorBoundary.js         # Manejo estructurado de errores
│   ├── persistence/storage.js          # Envoltorio seguro localStorage
│   ├── state/                          # labModel.js, store.js, virtualClock.js
│   ├── chemistry/                      # 15 módulos de catálogo (118 elem / 203 sust), reacciones, pH, T, guiados
│   ├── lab/                            # instrumentRegistry.js, beakerRestore.js, soundEffects.js
│   ├── pedagogy/                       # pedagogyData.js (3 unidades progresivas y evaluador determinista)
│   ├── plugins/                        # Gestor sandboxed (pluginManager.js) + 7 módulos/minijuegos
│   ├── storage/                        # Esquema y repositorio de experimentos guardados y bitácora
│   ├── tools/                          # periodicTableData, equationSolver, titrationEngine, saltAnalysisEngine
│   ├── ui/                             # components.js, views.js, modals.js, juice.js
│   ├── visuals/                        # labCanvasRenderer.js, gameFeel.js, stage25d.js, reactionVisuals.js, inkArt.js
│   └── tests/testSuites.js             # Suite integral automatizada (T01..T110)
├── server/
│   ├── app.js                          # Servidor REST Express
│   ├── package.json                    # Manifiesto npm backend
│   └── db/
│       ├── sciencetic.sqlite           # Base de datos SQLite relacional activa
│       └── migrations/
│           ├── 001_init_sciencetic_schema.sql
│           ├── 002_auth_bitacora.sql
│           ├── 003_modulo_pedagogico.sql
│           └── sqlite/001_sciencetic_schema.sql
├── scripts/
│   ├── dev_server.py                   # Servidor HTTP + API REST SQLite + Gemini /api/ai-chat
│   ├── seed-database.js                # Sembrador idempotente (catálogo, usuarios demo y pedagogía)
│   ├── export_database_sql.py          # Generador automático de database/schema_y_datos.sql
│   ├── check_build.py                  # Validador estático (archivos, ES imports, paleta, marcas, cuarentena)
│   └── run_browser_tests.py            # Ejecutor headless Desktop (1280x800) y Mobile (390x844)
└── assets/                             # Recursos gráficos SVG, iconos PWA/UI y efectos de audio MP3
    ├── audio/ / fonts/ / icons/ / images/
```

---

## 4. Seguridad, Autenticación y Control de Roles

- **Almacenamiento de contraseñas:** Algoritmo `PBKDF2-HMAC-SHA256` con salt aleatorio criptográfico de 16 bytes e `100,000` iteraciones (`pbkdf2_sha256$100000$<salt>$<hash>`), verificado con comparación de tiempo constante (`hmac.compare_digest` / `crypto.timingSafeEqual`).
- **Gestión de sesiones:** Los tokens Bearer emitidos por `/api/auth/login` y `/api/auth/register` tienen 32 bytes aleatorios; en base de datos únicamente se almacena su resumen `SHA-256` en la tabla `sesiones` con caducidad de 30 días.
- **Aislamiento por rol:**
  - Los experimentos guardados (`GET/POST/DELETE /api/experimentos`) e historial personal (`GET /api/pedagogia/intentos`) se filtran estrictamente por `usuario_id` del token autenticado.
  - La consulta consolidada del curso (`GET /api/pedagogia/intentos?scope=all`) valida en servidor que `user.rol IN ('profesor', 'admin')`, ocultando los registros de otros usuarios a cuentas `estudiante`.
- **Sandbox de Plugins:** Todos los módulos interactivos bajo `#tools` corren aislados mediante `createPluginContext` (`ResourceTracker`), impidiendo fugas de listeners/timers al desmontar y bloqueando el uso de `eval` o `new Function`.

---

## 5. Catálogo de Endpoints REST (`/api/*`)

Implementados con paridad en `scripts/dev_server.py` (puerto `8080`) y `server/app.js` (puerto `3000`):

| Método | Ruta | Autenticación | Descripción |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Pública | Estado del servicio y conteos reales de tablas en SQLite. |
| `POST` | `/api/auth/register` | Pública | Crea usuario con hash PBKDF2, asigna rol (`estudiante`, `profesor`, `investigador`) y abre sesión. |
| `POST` | `/api/auth/login` | Pública | Valida usuario/contraseña, emite token Bearer y actualiza `ultimo_acceso_en`. |
| `POST` | `/api/auth/logout` | Bearer | Revoca el token activo en la tabla `sesiones`. |
| `GET` | `/api/auth/me` | Bearer | Retorna perfil activo y total de experimentos guardados. |
| `GET` | `/api/elementos` / `/api/elementos/:simbolo` | Pública | Consulta los 118 elementos químicos IUPAC desde BD. |
| `GET` | `/api/sustancias` / `/api/sustancias/:codigo` | Pública | Consulta las 203 sustancias del catálogo maestro desde BD. |
| `GET` | `/api/reacciones` | Pública | Lista reglas químicas ordenadas por prioridad. |
| `GET` / `POST` | `/api/experimentos` | Bearer | Lista o guarda/actualiza experimento completo + sustancias + reacciones + bitácora transaccionalmente. |
| `DELETE` | `/api/experimentos/:uuid` | Bearer | Elimina un experimento propiedad del usuario autenticado. |
| `POST` | `/api/ai-chat` | Pública | Tutor IA **Newt-ON** (cascada Gemini API cuando hay clave configurada o analizador dinámico local con contexto del vaso). |
| `GET` | `/api/pedagogia/modulos` | Opcional Bearer | Devuelve módulos pedagógicos, actividades y avance del usuario si hay sesión. |
| `GET` | `/api/pedagogia/intentos` | Bearer | Retorna historial y promedio propio; con `?scope=all` y rol `profesor`/`admin` incluye `courseAttempts`. |
| `POST` | `/api/pedagogia/intentos` | Bearer | Valida, calcula `%`, nota en escala `0.0–5.0`, estado `aprobado` y persiste intento + retroalimentación en `intentos_actividad`. |

---

## 6. Mantenimiento y Cuarentena

- Para modificar o ampliar módulos químicos/pedagógicos, edita `src/chemistry/reactionData.js`, `src/chemistry/masterCatalogData.js` o `src/pedagogy/pedagogyData.js`, sincroniza SQLite ejecutando `python scripts/export_database_sql.py` y valida con `python scripts/check_build.py`.
- Los archivos heredados `simulador.html` y `unreal_chemist_web_simulador_de_laboratorio_qu_mico.html` permanecen en cuarentena verificada por SHA-256 en `check_build.py` y no deben modificarse.
