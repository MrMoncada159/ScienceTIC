# ScienceTIC 2.5D

> **Simulador Educativo de Laboratorio Químico y Bioquímico**  
> *Estética Neo-Vintage Arcade Ink (Papel de Cómic Antiguo + Gabinete Arcade 1984)*  
> Versión: **1.2.0-ScienceTIC** · Estado: **Entrega Final Aprobada (Fases A a E / 105 de 105 Pruebas Superadas)**

---

## 1. Descripción General

**ScienceTIC 2.5D** es una plataforma educativa interactiva de química general, orgánica y bioquímica experimental, construida con estándares web modernos (**HTML5, CSS3 y ES Modules nativos**) sin necesidad obligatoria de bundlers (`webpack`, `vite`), transpiladores (`babel`) ni dependencias en `node_modules` para su ejecución cliente.

Combina una experiencia visual táctil e inmersiva basada en la **Biblia Neo-Vintage Arcade Ink** (ilustraciones técnicas vectoriales SVG en papel crema cálido `#F4EFE6` y tinta orgánica `#1C1B18` montadas sobre un fondo arcade espacial `#12092B` con telemetría neón) con motores científicos declarativos desacoplados para:
- **Catálogo Maestro:** 118 elementos químicos IUPAC 2021 y 203 sustancias químicas y biomoléculas (ATP, ADP, $\text{P}_i$) con recetas atómicas y metadatos completos.
- **Laboratorio 2.5D (Layout 4-5-3):** Columna izquierda (4 cols) con selector de dosis y 8 categorías; columna central (5 cols) con HUD de 5 tarjetas, lienzo multicapa Canvas 2.5D a 60 FPS, termostato continuo (-40 °C a 800 °C), escala de reloj virtual (0x a 4x) y botones de acción rápida; columna derecha (3 cols) con inventario en vivo del recipiente y bitácora de reacciones con entalpía ($\Delta H^\circ$).
- **Modales Especializados:**
  1. *Tabla Periódica Interactiva de los 118 Elementos* (`#periodicModal`): Grilla 18×10, barra inspectora Z/masa/símbolo, adición al matraz y envío a síntesis.
  2. *Sintetizador Molecular y Creador de Compuestos* (`#synthModal`): Buscador de átomos, 10 presets rápidos, ensamble de subíndices, fórmula Hill y procedencia.
  3. *Colección de 10 Experimentos Guiados* (`#experimentsModal`): Lluvia de Oro, Explosión de Potasio, Cobre + Ácido Nítrico, Genio en la Botella, Titulación HCl + NaOH, Complejo Zafiro, Serpiente Negra, Termita a 800 °C, Luminol y Bioenergética de ATP.
- **Estequiometría determinista de 3 capas:** Motor de reglas canónicas, base de datos relacional y síntesis procedural con conservación estricta de masa ($\Delta m < 10^{-12}\text{ g}$) y balance de cargas.
- **Síntesis de Audio Web Audio API procedural:** Sonidos de vertido (`drop`), efervescencia (`fizz`) y detonaciones (`explosion`) sin archivos de audio externos.
- **Soporte PWA offline determinista:** Service Worker con estrategia stale-while-revalidate (`sw.js`) y manifiesto PWA (`manifest.webmanifest`).

---

## 2. Puesta en Marcha y Modos de Ejecución

ScienceTIC soporta dos modalidades de despliegue:

### Modalidad A: Modo Web / PWA Offline (Recomendado, Cero Dependencias)
No requiere base de datos ni compilación. Solo se requiere Python 3.10+ (o cualquier servidor HTTP estático):

1. **Iniciar el servidor local:**
   ```powershell
   python scripts/dev_server.py 8080
   ```
   *(O alternativamente: `python -m http.server 8080`)*

2. **Abrir en el navegador:**
   - **Simulador:** [http://127.0.0.1:8080/index.html](http://127.0.0.1:8080/index.html)
   - **Suite de Pruebas Automatizadas:** [http://127.0.0.1:8080/tests.html](http://127.0.0.1:8080/tests.html)

En esta modalidad, el cliente unificado (`src/api/client.js`) opera de forma transparente y silenciosa con almacenamiento transaccional en **IndexedDB** (`sciencetic_offline_db`) y fallback local en memoria.

---

### Modalidad B: Modo Full-Stack con Node.js y PostgreSQL

Para entornos con backend centralizado y persistencia en PostgreSQL:

1. **Requisitos:**
   - PostgreSQL 14+ en ejecución en `localhost:5432`.
   - Node.js 18+.

2. **Crear la base de datos:**
   ```bash
   createdb -U postgres -h localhost sciencetic_db
   ```

3. **Aplicar la migración DDL normalizada (17 tablas):**
   ```bash
   psql -U postgres -h localhost -d sciencetic_db -f server/db/migrations/001_init_sciencetic_schema.sql
   ```

4. **Sembrar el Catálogo Maestro (118 elementos + 203 sustancias + reacciones):**
   ```bash
   node scripts/seed-database.js
   ```

5. **Iniciar el servidor API REST:**
   ```bash
   node server/app.js
   ```
   *La API estará escuchando en `http://localhost:3000/api`.*

---

## 3. Comandos de Verificación y Auditoría Automatizada

### Verificación Estática / Equivalente de Compilación
Audita la existencia de los 75 archivos requeridos en codificación UTF-8, 58 módulos ES válidos, ausencia de duplicados en la raíz, los 12 colores canónicos Neo-Vintage Arcade Ink, ausencia de marcas prohibidas y preservación del prototipo en cuarentena:
```powershell
python scripts/check_build.py
```
*Salida esperada:*
```text
CHECK_BUILD: PASS (75 archivos verificados, 58 módulos ES válidos, 12 colores canónicos verificados, sin duplicados en raíz, prototipo en cuarentena intacto)
```

### Ejecución de Pruebas Automatizadas en Navegador (Edge Headless)
Ejecuta la suite completa de 105 pruebas de integración y regresión (`T01` a `T105`) en resoluciones de Escritorio (`1280×800`) y Móvil (`390×844`):
```powershell
python scripts/run_browser_tests.py .test_artifacts
```
*Salida esperada:*
```text
[Desktop 1280x800] Estado: PASS · Pasaron: 105/105 · Fallaron: 0 · Errores runtime: 0
[Mobile 390x844]   Estado: PASS · Pasaron: 105/105 · Fallaron: 0 · Errores runtime: 0
```

---

## 4. Estructura del Proyecto

```text
Lab/
├── index.html                   # Shell principal de ScienceTIC
├── tests.html                   # Arnés visual de pruebas automatizadas (T01 a T105)
├── manifest.webmanifest         # Manifiesto PWA (identidad ScienceTIC, standalone)
├── sw.js                        # Service Worker offline (stale-while-revalidate)
├── README.md                    # Esta guía oficial de inicio y despliegue
├── styles/                      # Sistema de diseño Neo-Vintage Arcade Ink
│   ├── tokens.css               # 12 colores canónicos, tipografías y variables
│   ├── base.css                 # Reset, accesibilidad :focus-visible y contrastes
│   ├── layout.css               # Grilla responsive, 4 planos 2.5D y HUD
│   └── components.css           # Botones táctiles, tarjetas arcade, modales y badges
├── src/                         # Código fuente modular (ES Modules nativos)
│   ├── main.js                  # Punto de entrada y arranque del shell
│   ├── app.js                   # Montaje, router de 7 vistas y atajos de teclado
│   ├── config/                  # Metadatos de ScienceTIC y roadmap de fases
│   ├── i18n/                    # Diccionario bilingüe (ES / EN)
│   ├── api/                     # Cliente unificado con fallback offline a IndexedDB
│   ├── persistence/             # Adaptadores de almacenamiento ligero
│   ├── state/                   # Store inmutable, modelo de laboratorio y reloj virtual
│   ├── chemistry/               # 118 elementos, 203 sustancias, sintetizador y reacciones
│   ├── lab/                     # Registro de instrumentos, sonido y auto-reposición
│   ├── plugins/                 # Gestor de plugins, sandbox y minijuegos
│   ├── tools/                   # Tabla periódica, Gauss-Jordan, titulación y marcha de sales
│   ├── storage/                 # Repositorio estructurado de experimentos y cuarentena
│   ├── visuals/                 # Canvas 2.5D, arte entintado y efectos de reacción
│   ├── ui/                      # Vistas compartidas y modales especializados
│   └── tests/                   # Suite automatizada de pruebas (T01 a T105)
├── server/                      # Infraestructura backend (Node.js + PostgreSQL)
│   ├── app.js                   # Servidor Express y endpoints REST
│   └── db/
│       ├── connection.js        # Pool de conexiones pg
│       └── migrations/          # DDL normalizado (001_init_sciencetic_schema.sql)
├── scripts/                     # Herramientas de automatización en Python y Node.js
│   ├── dev_server.py            # Servidor HTTP local con MIME types correctos
│   ├── check_build.py           # Verificador estático de integridad y compilación
│   ├── run_browser_tests.py     # Runner automatizado en Microsoft Edge Headless
│   └── seed-database.js         # Sembrado de datos científicos en PostgreSQL
└── docs/                        # Gobernanza y documentación técnica exhaustiva
    ├── PROJECT_STATUS.md        # Estado actual y métricas del proyecto (v1.2.0-ScienceTIC)
    ├── ROADMAP.md               # Plan Maestro de 15 fases (F0 a F15)
    ├── REQUIREMENTS.md          # Matriz de requisitos clasificados (R-01 a R-19)
    ├── ARCHITECTURE.md          # Arquitectura de capas, contratos y flujo de datos
    ├── CHANGELOG.md             # Historial formal de versiones
    ├── MODULES.md               # Directorio y responsabilidades de cada módulo
    ├── TESTING.md               # Matriz de pruebas y verificación multi-viewport
    ├── DECISIONS.md             # Registro de decisiones arquitectónicas
    └── database-schema.md       # Esquema relacional de 17 tablas y guía PostgreSQL
```

---

## 5. Gobernanza y Documentación Técnica

Para una consulta detallada de la arquitectura, decisiones de ingeniería y trazabilidad científica, consulta los documentos oficiales en el directorio `docs/`:
- **[PROJECT_STATUS.md](docs/PROJECT_STATUS.md):** Resumen ejecutivo y avance del proyecto.
- **[database-schema.md](docs/database-schema.md):** Esquema relacional de 17 tablas y guía de despliegue PostgreSQL.
- **[ROADMAP.md](docs/ROADMAP.md):** Plan Maestro Oficial con el alcance de cada fase.
- **[REQUIREMENTS.md](docs/REQUIREMENTS.md):** Clasificación formal de requisitos del sistema.
- **[ARCHITECTURE.md](docs/ARCHITECTURE.md):** Diagramas, principios de desacoplamiento y contratos entre capas.
- **[CHANGELOG.md](docs/CHANGELOG.md):** Bitácora formal de cambios y versiones.
- **[MODULES.md](docs/MODULES.md):** Catálogo de módulos, funciones y dependencias.
- **[TESTING.md](docs/TESTING.md):** Detalle de los 105 casos de prueba y matriz de viewports (`360×640` a `1920×1080`).
- **[DECISIONS.md](docs/DECISIONS.md):** Justificación de decisiones técnicas y científicas.

---

## 6. Dictamen de Honestidad Técnica y Limitaciones Didácticas

1. **Termodinámica de Reacción:** El motor calcula entalpías estándar $\Delta H^\circ$ y avances estequiométricos deterministas ($\xi$) con reactivo limitante exacto y conservación de masa atómica ($\Delta m < 10^{-12}\text{ g}$). No modela equilibrio simultáneo continuo multivariante de minimización de energía libre de Gibbs ni cinética de velocidad dependiente de la ley de Arrhenius en tiempo continuo.
2. **Modelo de pH:** El cálculo de $[\text{H}^+]$ y $[\text{OH}^-]$ asume coeficientes de actividad unitarios ($\gamma_i = 1$, disolución ideal diluida a 25 °C con $K_w = 1.0 \times 10^{-14}$). No incluye corrección de fuerza iónica de Debye-Hückel ni constantes ácidas sucesivas de ácidos polipróticos en mezclas complejas.
3. **Representación Visual 2.5D:** El escenario utiliza un lienzo interactivo Canvas 2.5D renderizado a 60 FPS en plano axonométrico con la estética entintada arcade de 1984. No implementa mallas tridimensionales WebGL volumétricas ni fluidodinámica Navier-Stokes continua en tiempo real, priorizando el rendimiento, la accesibilidad en cualquier dispositivo y la coherencia estilística.
