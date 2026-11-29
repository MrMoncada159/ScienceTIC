# ScienceTIC 2.5D — Estado del Proyecto (`PROJECT_STATUS.md`)

- **Versión actual:** `1.0.0-phase15` · Entrega Final Corte 3 (`1.7.0-Corte3EntregaFinal`)
- **Hito reciente:** **Entrega Final Corte 3 (Credenciales Demo por Rol, Trazabilidad del Módulo Pedagógico en 3 Niveles con Evaluación + Retroalimentación Inmediata, Panel Docente, Respaldo SQL `database/schema_y_datos.sql`, Manuales, Diccionario de Datos y Diagramas Mermaid)** — Verificado con `check_build.py` (`PASS`, 77 archivos / 62 módulos ES), API REST SQLite en vivo (`HTTP 200/201`) y `110/110 PASS` en Escritorio (`1280×800`) y Móvil (`390×844`) con `0` errores runtime
- **Hito anterior (`1.6.0-VisualPolishAndBook`):** **Consolidación Visual Neo-Vintage Arcade Ink (Consola Analítica Integrada, Botones Uniformes, Iconos Expandibles, Tubo Único de 50 mL, Mechero + Daño 2 Niveles, Mesa Rotatoria Animada y Libro Abierto 3D con SFX de Página)**
- **Hito anterior:** **Controles de Volumen SFX/BGM, Tutor Robot IA Autónomo Animado (Newt-ON con 50 sprites sincronizados) y Endpoint `POST /api/ai-chat` con Gemini en Vivo + Contexto Completo del Recipiente**
- **Hito visual 2.5D previo:** **Rediseño Integral UX/UI 2.5D (Auth por usuario, Tabla Periódica con estados S/L/G, mesa interactiva rotativa, termostato 0 °C, Libro de Química 18 experimentos y T109)**
- **Pase anterior:** **Pase AAA de Game Feel (3C, Cámara Física, Fluidos 1D, Audio Dinámico, Juice UI y T108)** (`docs/GAME_FEEL.md`)
- **Fase base completada:** **Fase E — Auditoría Integral E2E, Suite de Regresión (T101–T105), Documentación PostgreSQL y Entrega Final**
- **Ubicación única de documentación:** `docs/` más `README.md` en raíz
- **Prototipos en cuarentena:**
  - `unreal_chemist_web_simulador_de_laboratorio_qu_mico.html` (intacto, SHA-256 `3F6A03D60D2B5FA8...`)
  - `simulador.html` (intacto, SHA-256 `9B8463CD0946C874...`)

## Resumen de Ciclo de Evolución Modular (Fases A a E)

| Fase | Nombre Oficial | Estado |
| :--- | :--- | :--- |
| **Fase A** | **Rebranding "ScienceTIC" y Arquitectura PostgreSQL + Fallback Offline** | **Completada y Verificada** |
| **Fase B** | **Catálogo Maestro de 118 Elementos + 203 Sustancias, Sintetizador y Motor en 3 Capas** | **Completada y Verificada** |
| **Fase C** | **Rediseño Quirúrgico de Laboratorio 2.5D (3 Columnas 4-5-3)** | **Completada y Verificada** |
| **Fase D** | **Modales Especializados (Tabla 118, Sintetizador y Guías)** | **Completada y Verificada** |
| **Fase E** | **Control de Calidad, Auditoría E2E y Suite de Pruebas Ampliada** | **Completada y Verificada** |

## Resumen de Fases Históricas (Plan Maestro F0–F15)

| Fase | Nombre Oficial | Estado |
| :--- | :--- | :--- |
| **F0** | Gobernanza e Inspección | Completada y Aprobada |
| **F1** | Base Ejecutable y Arquitectura | Completada y Aprobada |
| **F2** | Sistema Visual Neo-Vintage Arcade Ink | Completada y Aprobada |
| **F3** | Modelo de Datos del Catálogo Químico | Completada y Aprobada |
| **F4** | Estado del Laboratorio y Recipientes | Completada y Aprobada |
| **F5** | Motor de Reacciones Basado en Datos | Completada y Aprobada |
| **F6** | Eventos Visuales y Presentación de Resultados | Completada y Aprobada |
| **F7** | Cantidades, Unidades y Concentraciones | Completada y Aprobada |
| **F8** | Temperatura, Tiempo, pH, Indicadores y Solubilidad | Completada y Aprobada |
| **F9** | Instrumentos, Ensayo de Llama y Gases | Completada y Aprobada |
| **F10** | Sistema de Plugins Internos y Minijuegos | Completada y Aprobada |
| **F11** | Tabla Periódica y Herramientas Educativas | Completada y Aprobada |
| **F12** | Guardado, Recuperación y Versionado | Completada y Aprobada |
| **F13** | Ampliación de Contenido y Validación Científica | Completada y Aprobada |
| **F14** | Rendimiento, Accesibilidad, Responsive y Modo Offline | Completada y Aprobada |
| **F15** | Auditoría Final y Entrega | Completada y Aprobada |

## Entregables Verificados en Fase E

1. **Suite de Regresión e Integración Transversal E2E (`T101`–`T105` en `src/tests/testSuites.js`):**
   - **T101 (Flujo Transversal Completo):** Apertura de `#periodicModal`, envío de elemento a `#synthModal`, síntesis y persistencia en `customCompoundsStore`, dosificación en matraz 2.5D, explosión reactiva y auto-restauración del matraz limpio conservando intactos `customCompoundsStore` y la bitácora `#reactionLogContainer`.
   - **T102 (Determinismo Termodinámico y Cinético):** Verificación de reloj en pausa (`0x`) sin congelamiento de UI, escala acelerada a `4x` proporcional, termostato continuo en rango operativo de -40 °C a 800 °C con rechazo estricto de temperaturas fuera de rango, y conservación de masa atómica ($\Delta m < 10^{-12}	ext{ g}$).
   - **T103 (Persistencia Híbrida PostgreSQL / Fallback Offline):** Verificación del contrato JSON compatible con las 17 tablas del esquema relacional (`001_init_sciencetic_schema.sql`), ejecución de `apiClient.saveExperimento` en modo offline (IndexedDB `sciencetic_offline_db` / memoria) y persistencia en `#saved`.
   - **T104 (No-Regresión de Vistas Hermanas y Persistencia en Navegación):** Recorrido secuencial por `#home`, `#catalog`, `#tools`, `#saved`, `#help` y `#settings`, confirmando renderizado íntegro y retorno a `#lab` con preservación exacta de solutos, disolvente, temperatura (42.5 °C) y telemetría.
   - **T105 (Auditoría Multiviewport, Accesibilidad WCAG y Cero Overflow):** Verificación de 0 px de desbordamiento horizontal en las 7 vistas, controles táctiles $\ge 44	imes 44	ext{ px}$, atributos semánticos ARIA en modales y despacho unificado con la tecla `Escape`.

2. **Consolidación Documental y Guía de Despliegue PostgreSQL:**
   - Creación de [`docs/database-schema.md`](docs/database-schema.md) con diagrama relacional de las 17 tablas, detalles de integridad referencial y comandos de despliegue `createdb`, migración DDL, sembrado de datos (`node scripts/seed-database.js`) y arranque de servidor REST (`node server/app.js`).
   - Actualización integral de [`README.md`](../README.md), [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md), [`docs/TESTING.md`](docs/TESTING.md) y [`docs/CHANGELOG.md`](docs/CHANGELOG.md).

3. **Certificación de Build y Pruebas Automatizadas (105/105 PASS):**
   - Verificación estática `python scripts/check_build.py` $	o$ **PASS** (75 archivos verificados, 58 módulos ES válidos, 12 colores canónicos, sin marcas prohibidas y cuarentena intacta).
   - Verificación en navegador Microsoft Edge Headless `python scripts/run_browser_tests.py` $	o$ **105/105 pruebas aprobadas al 100 %** en Escritorio (`1280×800`) y Móvil (`390×844`) con 0 errores runtime y código de salida 0.

## Entregables Verificados en Fase D

1. **Modal 1: Tabla Periódica Interactiva de los 118 Elementos (`#periodicModal`):**
   - Invocable desde la cabecera del laboratorio (`#btn-open-modal-periodic-table`) y desde el selector del sintetizador (`#btn-synth-open-ptable`).
   - Grilla periódica completa de 18 columnas $\times$ 10 filas (con series de lantánidos y actínidos en filas 9 y 10) con 118 celdas interactivas (`.ptable-cell`), distintivo de ensayo a la llama (`🔥`) y realce en fucsia/mostaza al seleccionar.
   - Barra inspectora `#ptInspectorBar`: recuadro insignia `#ptInspectBox` (Z en `#ptInspectNum`, símbolo en `#ptInspectSym`, masa molar en `#ptInspectMass`), nombre `#ptInspectName`, categoría `#ptInspectCat`, estado físico `#ptInspectState` y descripción técnica `#ptInspectDesc`.
   - Botón `#ptAddBeakerBtn` para adición dosificada directa al matraz activo (con sonido procedural `drop`).
   - Botón `#ptSendSynthBtn` para enviar el átomo seleccionado a la cámara del sintetizador molecular y conmutar a `#synthModal`.
   - Cierre con botón `✕` (`#btn-close-periodic-modal`), clic en backdrop o despacho jerárquico con tecla `Escape`.

2. **Modal 2: Sintetizador Molecular y Creador de Compuestos (`#synthModal`):**
   - Invocable desde la barra de acciones (`#btn-open-modal-synthesizer`) y desde el botón de mesa `#btn-open-synthesizer` ("Juntar Elem.").
   - Columna izquierda: buscador en tiempo real de átomos `#synthElemSearch`, selector visual `#synthElementPicker` con los 118 elementos, y 10 fórmulas rápidas de ejemplo (presets: $\text{H}_2\text{O}$, $\text{H}_2\text{SO}_4$, $\text{NaCl}$, $\text{NaOH}$, $\text{Fe}_2\text{O}_3$, $\text{CuSO}_4$, $\text{KMnO}_4$, $\text{AgNO}_3$, $\text{C}_{12}\text{H}_{22}\text{O}_{11}$, $\text{NH}_3$).
   - Columna derecha: cámara de ensamble `#synthSlotsContainer` con ajuste interactivo de subíndices `+` / `-`, eliminación individual y vaciado total (`#btn-clear-synth-slots`).
   - Tarjeta de previsualización `#synthPreviewBox`: fórmula estequiométrica Hill `#synthResultFormula`, nombre del compuesto `#synthResultName`, propiedades derivadas (masa molar, estado físico, pH estimado) y procedencia (Catálogo Maestro vs. Síntesis Procedural).
   - Botón `#btn-synth-and-add` para sintetizar y dosificar inmediatamente al matraz (reproduciendo audio `fizz`).
   - Botón `#btn-synth-save-only` para persistir en `customCompoundsStore`, activar la pestaña `#tab-sintetizados` en la columna izquierda del laboratorio y cerrar el modal.

3. **Modal 3: Experimentos Químicos Guiados (`#experimentsModal`):**
   - Invocable desde la barra de acciones rápidas (`#btn-open-modal-guided-experiments`).
   - Contenedor `#experimentsListContainer` con 10 tarjetas curadas de experimentos clásicos y espectaculares:
     1. Lluvia de Oro (Precipitación cristalina de $\text{PbI}_2\downarrow$).
     2. Explosión Alcalina de Potasio en Agua (con viraje de fenolftaleína).
     3. Nube Tóxica: Cobre y Ácido Nítrico (emisión de $\text{NO}_2\uparrow$).
     4. Genio en la Botella (Descomposición catalítica de $\text{H}_2\text{O}_2$ con $\text{MnO}_2$).
     5. Titulación Ácido-Base con Fenolftaleína (punto de equivalencia estequiométrico).
     6. Complejo Zafiro de Cobre y Amoníaco ($[\text{Cu}(\text{NH}_3)_4]\text{SO}_4$).
     7. Serpiente Negra del Faraón (Deshidratación de sacarosa con $\text{H}_2\text{SO}_4$).
     8. Reacción Termita Aluminotérmica (ignición a 800 °C de $\text{Fe}_2\text{O}_3 + \text{Al}$).
     9. Quimioluminiscencia Forense de Luminol (emisión fría a $\sim 425\text{ nm}$).
     10. Bioenergética Celular (Hidrólisis metabólica de ATP $\to$ ADP + $\text{P}_i$).
   - Botón de carga con un clic `[data-action="load-guided-experiment"]`: limpia el recipiente, fija la temperatura requerida, dosifica secuencialmente reactivos e indicadores, evalúa la reacción estequiométrica, registra en la bitácora `#reactionLogContainer` y reproduce el audio correspondiente.

4. **Verificación Automatizada E2E (100/100 PASS):**
   - Suite ampliada con las pruebas `T96` a `T100` en `src/tests/testSuites.js`.
   - 100 de 100 pruebas unitarias y de integración superadas con 0 errores en Microsoft Edge Headless (1280×800 y 390×844).
   - Auditoría de build `python scripts/check_build.py` $\to$ **PASS** (75 archivos verificados, 58 módulos ES válidos, 12 colores canónicos, prototipo en cuarentena intacto).

## Entregables Verificados en Fase C

1. **Rediseño Quirúrgico de la Vista Laboratorio 2.5D (`#lab`, Layout 4-5-3):**
   - Distribución de 3 columnas en escritorio (4-5-3): Columna izquierda (4 cols) para catálogo y dosificación, columna central (5 cols) para telemetría, canvas interactivo y equipos de mesa, columna derecha (3 cols) para contenido del recipiente y bitácora de reacciones.
   - Preservación estricta de las vistas restantes (`#home`, `#catalog`, `#tools`, `#saved`, `#help`, `#settings`) sin alteración alguna.
   - Adaptación responsiva fluida a columna única en móvil (390×844) con 0 px de desbordamiento horizontal y áreas táctiles $\ge 44\times 44\text{ px}$.

2. **Barra de Acciones Rápidas del Laboratorio 2.5D:**
   - Disparadores para modales especializados: `#btn-open-modal-periodic-table` (Tabla 118), `#btn-open-modal-synthesizer` (Sintetizador) y `#btn-open-modal-guided-experiments` (Guías).
   - Control `#soundToggleBtn` conectado al sintetizador Web Audio API procedural (`drop`, `fizz`, `explosion`) con indicador `aria-pressed`.

3. **Columna Izquierda (4 cols) — Catálogo Químico y Dosificador Rápido:**
   - Selector de dosis inmediato con badge `#doseDisplayBadge` y 5 botones rápidos (1 gota / 0.5 mL, 5 g/mL, 10 g/mL, 25 g/mL, 50 g/mL).
   - Pestañas de 8 familias canónicas (`acidos`, `bases`, `metales`, `sales`, `otros`, `organicos`, `elementos`, `sintetizados`).
   - Buscador en tiempo real (`#chemSearchInput`, `#btn-clear-chem-search`) y tarjetas químicas interactivas (`.chem-card`) para adición inmediata al matraz.

4. **Columna Central (5 cols) — HUD de Telemetría, Canvas 2.5D y Controles de Mesa:**
   - HUD de 5 tarjetas: temperatura (`#tempCard`, alertas `.temp-alert-hot` $\ge 65\text{ }^\circ\text{C}$ y `.temp-alert-cold` $\le 5\text{ }^\circ\text{C}$), pH (`#phCard`), volumen/masa (`#volCard`), reloj virtual (`#clockCard`) y selector de indicador rápido (`#quickIndicatorSelect`).
   - Lienzo Canvas 2.5D (`#labCanvas`, `src/visuals/labCanvasRenderer.js`) con soporte de trípode, mechero Bunsen, menisco líquido oscilante, vórtice de agitador, sedimentos, burbujas y botones flotantes (`+50 mL H2O`, `Encender / Chispa`).
   - Termostato continuo analógico (-40 °C a 800 °C, `#heaterSlider`) y control de velocidad de reloj virtual (`0x` a `4x` y reset).
   - Herramientas interactivas: Agitador magnético (`#stirrerBtn`), Ensayo de Llama (`#flameTestBtn`), Vaciar vaso (`#btn-clear-beaker`) y Evaluar Reacción (`#btn-run-reaction`).

5. **Columna Derecha (3 cols) — Contenido del Vaso y Registro de Reacciones:**
   - Contenido del vaso en tiempo real (`#speciesCountBadge`, `#beakerContentsList`, `.beaker-item`).
   - Bitácora cronológica de reacciones (`#reactionLogContainer`, `.rxn-log-item`, `#btn-clear-reaction-log`) con entalpía formativa ($\Delta H$), ecuación química y outcome.

6. **Verificación Automatizada Completa:**
   - `python scripts/check_build.py` $\to$ **PASS** (73 archivos verificados, 56 módulos ES válidos, 12 colores canónicos, 0 duplicados en raíz).
   - **95/95 pruebas automatizadas (`T01`–`T95`) aprobadas al 100 %** en Microsoft Edge Headless (Escritorio `1280×800` y Móvil `390×844`) con 0 errores runtime y código de salida 0.

## Entregables Verificados en Fase B

1. **Catálogo Maestro de 118 Elementos Químicos (`src/chemistry/elementsData.js`):**
   - Incorporación integral de los 118 elementos de la Tabla Periódica (Z = 1 Hidrógeno a Z = 118 Oganesón) según CIAAW 2021.
   - Cada elemento incluye: `z`, `id` (símbolo), `name`, `mass`, `category`, `state`, `color`, `reactivity` (0–5), `flameColor`, `flameName`, `col` (1–18), `row` (1–10) y `pH` base estimado.
   - Mapeo bidireccional y utilidades de consulta inmediata `findElementBySymbol(sym)` y `findElementByZ(z)`.

2. **Catálogo Maestro de 203 Sustancias Químicas y Especies Bioquímicas (`src/chemistry/masterCatalogData.js`):**
   - Catálogo completo de 200 compuestos químicos divididos en las 8 familias canónicas de la especificación técnica más 3 especies celulares (`ATP`, `ADP`, `Pi` en grupo `bioquimica`).
   - Cada registro define de forma rigurosa: `id`, `catalogId`, `formula` (con subíndices Unicode), `nameEs`, `nameEn`, `group`, `state`, `color`, `aqColor`, `pH`, `mass` (molar mass exacta), `recetaSintesis` (mapa atómico estricto), `flameColor`, `flameName`, `etiquetas` y `desc`.

3. **Sintetizador Molecular y Motor Procedural (`src/chemistry/synthesizerEngine.js`):**
   - Algoritmo estequiométrico con ordenamiento Hill ($C \to H \to \text{alfabético}$) y ordenamiento por electropositividad ($M \to H \to NM \to O \to X$).
   - Búsqueda determinista exacta en el Catálogo Maestro de 203 sustancias por receta atómica (`areRecipesEqual`) y por fórmula.
   - Clasificación procedural automática para compuestos teóricos inéditos (Ácido, Hidróxido, Óxido o Sal) con estimación de masa, pH y color.
   - Almacén reactivo `customCompoundsStore` preservado a través de limpiezas, explosiones y reinicios de laboratorio.

4. **Motor Estequiométrico en 3 Capas y Conservación Estricta de Masa (`src/chemistry/reactionEngine.js`):**
   - **Capa 1:** Reglas Canónicas y Reacciones Especiales (Termita, Serpiente Negra, Quimioluminiscencia de Luminol, Lluvia de Oro, Sangre Artificial, Azul de Prusia, Botella Azul, Agua Regia, Ataque al Vidrio, Magnetita, Descomposiciones térmicas y Fusión de Galio).
   - **Capa 2:** Motor Procedimental basado en las 5 Leyes de Etiquetas reactivas (`metal_alcalino + agua/acido`, `carbonato + acido`, `metal_reactivo + acido_fuerte`, `cruce_ionico_insoluble`, `combustible/H2 + chispa/T > 300 °C`).
   - **Capa 3:** Sintetizador Molecular procedimental.
   - Conservación estricta de masa garantizada: $\Delta m < 10^{-12}\text{ g}$ ($0.000000\text{ g/mol}$) comprobada en todas las reacciones.
   - Auto-reposición de vasos con `scheduleBeakerRestore(1800)` y blindaje de radios de partículas en SVG ($\ge 0.2\text{ px}$).

5. **Sincronización con Backend PostgreSQL y Cliente Offline (`src/api/client.js`, `scripts/seed-database.js`):**
   - Sembrado en PostgreSQL para `elementos_quimicos`, `sustancias`, `composicion_sustancias` (M:N), `moleculas_biologicas` y `reacciones`.
   - `apiClient` con fallback transparente 100 % offline para 118 elementos y 203 sustancias en memoria e IndexedDB.

6. **Verificación Automatizada Completa:**
   - `python scripts/check_build.py` $\to$ **PASS** (71 archivos obligatorios, 54 módulos ES verificados, 12 colores canónicos, sin archivos duplicados).
   - **90/90 pruebas automatizadas (`T01`–`T90`) aprobadas al 100 %** en Microsoft Edge Headless tanto en Escritorio (`1280×800`) como en Móvil (`390×844`) con 0 errores runtime y código de salida 0.

## Entregables Verificados en Fase A

1. **Rebranding Quirúrgico Global a `ScienceTIC`:**
   - Nombre de marca unificado a `ScienceTIC` (sin "s" intermedia) en `index.html` (`<title>`, HUD header, emblema SVG `ST`), `manifest.webmanifest`, `src/config/defaults.js` (`gameTitle: 'ScienceTIC'`, `appId: 'sciencetic-25d'`, storage keys `sciencetic_v1_*`), `src/i18n/messages.js`, `src/ui/components.js`, `sw.js` (caché `sciencetic-cache-v14`) y `tests.html`.

2. **Infraestructura Backend y Esquema PostgreSQL (`server/`):**
   - DDL estricto en PostgreSQL (`server/db/migrations/001_init_sciencetic_schema.sql`) con 17 tablas normalizadas (`usuarios`, `elementos_quimicos`, `sustancias`, `composicion_sustancias`, `reacciones`, `reactivos_reaccion`, `productos_reaccion`, `moleculas_biologicas`, `estructuras_biologicas`, `componentes_estructura`, `procesos_biologicos`, `procesos_reacciones`, `experimentos`, `experimento_sustancias`, `eventos_simulacion`, `assets`, `asset_vinculos`).
   - Claves foráneas con integridad referencial, restricciones `CHECK`, `BIGINT GENERATED ALWAYS AS IDENTITY` e índices B-tree optimizados.
   - API REST modular con Node.js + Express (`server/app.js`), endpoints `/api/health`, `/api/elementos`, `/api/sustancias`, `/api/reacciones`, `/api/experimentos`, `/api/assets`, y `.env.example`.
   - Script de sembrado de base de datos (`scripts/seed-database.js`) con los 118 elementos de la tabla periódica IUPAC 2021.

3. **Capa de Abstracción y Fallback 100 % Offline (`src/api/client.js`):**
   - Cliente unificado de acceso a datos con detección automática y silenciosa de backend online/offline (`apiClient.isOnline()`, `apiClient.getElementos()`, `apiClient.getSustancias()`, `apiClient.getReacciones()`, `apiClient.guardarExperimento()`).
   - AbortController con timeout de 900 ms para comprobación no bloqueante sin ruido en consola ni errores no capturados.
   - Almacenamiento local mediante IndexedDB (`sciencetic_offline_db`) con fallback estático transparente a los catálogos en memoria.

4. **Verificación Automatizada Completa:**
   - `python scripts/check_build.py` $\to$ **PASS** (67 archivos verificados, 50 módulos ES nativos válidos, 12 colores canónicos, sin archivos duplicados).
   - **85/85 pruebas automatizadas (`T01`–`T85`) aprobadas al 100 %** en Microsoft Edge Headless tanto en Escritorio (`1280×800`) como en Móvil (`390×844`) con 0 errores de consola y 0 px de desbordamiento horizontal.

## Entregables Verificados en Fase 15

1. **Demostración Práctica de la Triple Extensibilidad (`T81`–`T83`):**
   - **Extensibilidad de Catálogo (`T81`):** Inyección dinámica de Sulfato de Magnesio ($\text{MgSO}_4$, Sal de Epsom) validada por esquema declarativo, indexada en repositorio de búsqueda y dosificada en un vaso de precipitados del laboratorio sin modificar ni una sola línea del núcleo (`store.js`, `views.js`, `catalogSchema.js`).
   - **Extensibilidad de Reacciones (`T82`):** Inyección de nueva regla declarativa balanceada de precipitación de hidróxido de magnesio ($\text{MgSO}_4 + 2\text{NaOH} \to \text{Mg(OH)}_2\downarrow + \text{Na}_2\text{SO}_4$) con validación estequiométrica rigurosa, deducción de reactivo limitante, avance ($\xi$) y conservación de masa CIAAW 2021 ($\Delta m < 10^{-12}\text{ g}$) sin tocar `reactionEngine.js`.
   - **Extensibilidad de Plugins / Minijuegos (`T83`):** Registro dinámico, montaje en DOM, interacción basada en eventos y desmontaje con auditoría de Resource Tracker certificando cero recursos huérfanos (`total: 0`) para un nuevo minijuego arcade (`arcade_speed_trivia`) sin modificar `pluginManager.js`.

2. **Auditoría E2E de Flujos Críticos de Usuario (`T84`):**
   - Recorrido completo de extremo a extremo: Inicio en Menú $\to$ Exploración y filtrado en Catálogo $\to$ Dosificación y ejecución estequiométrica en Laboratorio $\to$ Sensores HUD y mechero Bunsen con tecla Escape $\to$ Herramientas educativas $\to$ Guardado en `#saved` $\to$ Vaciado de recipiente y restauración íntegra sin pérdidas ($\Delta m = 0\text{ g}$) $\to$ Panel de Ajustes, con 0 errores de consola y cero excepciones en tiempo de ejecución.

3. **Auditoría Final de Requisitos, Integridad y Cierre (`T85`):**
   - Clasificación formal del 100 % de los requisitos en `docs/REQUIREMENTS.md` con los estados oficiales: 19/19 `aprobado`.
   - Congelación de versiones a `1.0.0-phase15` y 16/16 fases de `PHASE_ROADMAP` marcadas como `completed`.
   - Verificación de ausencia de variables globales residuales en `window` (`store`, `app`, `engine`, `catalog` estrictamente `undefined`).
   - Hash SHA-256 del prototipo en cuarentena verificado intacto (`3F6A03D60D2B5FA8...`).

4. **Verificación Automatizada Completa:**
   - `python scripts/check_build.py` $\to$ **PASS** (66 archivos verificados, 49 módulos ES nativos válidos, 12 colores canónicos, sin duplicados en raíz).
   - `python scripts/run_browser_tests.py .test_artifacts` $\to$ **85/85 pruebas automatizadas (`T01`–`T85`) aprobadas al 100 %** en Microsoft Edge Headless tanto en Escritorio (`1280×800`) como en Móvil (`390×844`) con 0 errores de ejecución.

## Entregables Verificados en Fase 14

1. **Accesibilidad Semántica Completa (WCAG AA/AAA):**
   - Enlace directo accesible `.skip-link` en la cabecera HUD para saltar inmediatamente a `<main id="main-content">`.
   - Regiones vivas accesibles `aria-live="polite"` y roles semánticos (`role="status"`, `role="region"`) en contadores dinámicos (`#catalog-results-count`), resúmenes reactivos de laboratorio (`#lab-result-summary`), paneles de instrumental activo (`#lab-active-instrument-panel`) y contenedor de cuarentena de experimentos (`#saved-quarantine-container`).
   - Etiquetas accesibles `aria-label` en todos los controles de cierre e iconos de acción (`✕`).
   - Soporte nativo para modo de contraste forzado del sistema operativo (`@media (forced-colors: active)`).

2. **Navegación por Teclado Unificada y Limpieza de Listeners:**
   - Atajos globales `Alt+1..7` para conmutación fluida entre las 7 rutas principales del laboratorio.
   - Manejo unificado de la tecla `Escape` para cerrar en cascada errores activos, plugins arcade en `#tools`, instrumentos en `#lab` y selección de sustancias en `#catalog`.
   - Limpieza determinista del listener de ventana `onKeydown` al invocar `app.unmount()`, garantizando cero listeners globales residuales.

3. **Contraste Dual `:focus-visible`:**
   - Sistema de foco de alta visibilidad adaptativo: amarillo neón (`#FFEE00`, ratio > 12:1) sobre el fondo abisal arcade (`#12092B`), e indicador negro carbón (`#1C1B18`, ratio > 14:1) sobre tarjetas físicas y papel cómic (`#F4EFE6`), superando con holgura los criterios WCAG AAA.

4. **Modo Offline y Soporte PWA (`manifest.webmanifest` y `sw.js`):**
   - Creación y verificación de `manifest.webmanifest` con iconos vectoriales (64x64, 192x192 y 512x512), visualización `standalone`, color de fondo `#12092B` y tema `#1C1B18`.
   - Service Worker modular `sw.js` con precaché determinista (`labquest-25d-cache-v14`), estrategia stale-while-revalidate y fallback de navegación offline.
   - Función helper `registerServiceWorker()` con registro seguro y condicional para evitar interferencias en entornos de pruebas automatizadas locales.

5. **Auditoría de Rendimiento y Cero Fugas de Recursos en Conmutación Rápida:**
   - Bucle de estrés con 21 transiciones rápidas entre las 7 rutas bajo carga química (reacciones exotérmicas, viraje y mechero Bunsen).
   - Montaje y desmontaje secuencial de plugins y herramientas, verificando con el Resource Tracker exactamente 0 listeners, 0 timers y 0 frames huérfanos (`activeResources.total === 0`).
   - Presupuesto de recursos verificado (< 1.3 MB no comprimido total) y modo de calidad visual reducida (`visualQuality="low"`) que neutraliza scanlines, aberración cromática y tramas sin degradar cálculos estequiométricos.

6. **Verificación Multi-Viewport y Ergonomía Táctil:**
   - Verificación en 5 viewports canónicos (`360×640`, `390×844`, `768×1024`, `1280×800`, `1920×1080`): 0 px de desbordamiento horizontal (`scrollWidth <= clientWidth + 1`).
   - Todas las áreas táctiles de controles interactivos (botones nav, acciones de dosificación, reactores, filtros) cumplen $\ge 44\times 44\text{ px}$.

7. **Verificación Automatizada Completa:**
   - `python scripts/check_build.py` exited with 0 (65 archivos verificados, 49 módulos ES válidos, 12 colores canónicos).
   - **80/80 pruebas automatizadas (`T01`–`T80`) aprobadas al 100%** en Microsoft Edge Headless tanto en Escritorio (`1280×800`) como en Móvil (`390×844`) con 0 errores de ejecución y 0 px de desbordamiento horizontal.

## Entregables Verificados en Fase 13

1. **Catálogo Químico Expandido a 37 Sustancias sin Ceros Silenciosos (`src/chemistry/catalogData.js`):**
   - Expansión estratégica cubriendo familias químicas fundamentales:
     - **Ácidos y Bases adicionales:** Ácido nítrico ($\text{HNO}_3$), hidróxido de potasio ($\text{KOH}$), amoníaco acuoso ($\text{NH}_3\text{(aq)}$ / $\text{NH}_4\text{OH}$) e hidróxido de calcio ($\text{Ca(OH)}_2$).
     - **Sales solubles e insolubles y precipitados clásicos:** Cloruro de potasio ($\text{KCl}$), nitrato de potasio ($\text{KNO}_3$), yoduro de potasio ($\text{KI}$), nitrato de plomo(II) ($\text{Pb(NO}_3)_2$), yoduro de plomo(II) ($\text{PbI}_2\downarrow$), cloruro de bario ($\text{BaCl}_2$), sulfato de sodio ($\text{Na}_2\text{SO}_4$), sulfato de bario ($\text{BaSO}_4\downarrow$), carbonato de calcio ($\text{CaCO}_3\downarrow$), cloruro de calcio ($\text{CaCl}_2$), hidróxido de cobre(II) ($\text{Cu(OH)}_2\downarrow$), cloruro de hierro(III) ($\text{FeCl}_3$), hidróxido de hierro(III) ($\text{Fe(OH)}_3\downarrow$), cloruro de amonio ($\text{NH}_4\text{Cl}$) y cloruro de litio ($\text{LiCl}$).
     - **Indicadores ácido-base de precisión:** Azul de bromotimol y naranja de metilo.
   - Cada sustancia cuenta con trazabilidad primaria de fuentes (`sourceRecord`) referenciando IUPAC, NIST Chemistry WebBook, CRC Handbook 104ª Ed. y PubChem. Cero duplicados mediante sinónimos (`synonyms`), cero invención de datos y cero ceros silenciosos (`value: null` para propiedades `pending_review` o `unknown`).

2. **Conjunto de Reglas de Reacción Ampliado (`src/chemistry/reactionData.js`):**
   - Incremento a 12 reglas estequiométricas completas (`rulesetVersion: 1.1.0-phase13`), incorporando 8 nuevas reacciones balanceadas verificadas con $\Delta m < 10^{-12}\text{ g}$:
     - `rxn_neutralization_hno3_koh`: $\text{HNO}_3 + \text{KOH} \to \text{KNO}_3 + \text{H}_2\text{O}$
     - `rxn_neutralization_hcl_nh3`: $\text{HCl} + \text{NH}_3 \to \text{NH}_4\text{Cl}$
     - `rxn_neutralization_hcl_caoh2`: $2\text{HCl} + \text{Ca(OH)}_2 \to \text{CaCl}_2 + 2\text{H}_2\text{O}$
     - `rxn_precipitation_pb_no3_2_ki`: $\text{Pb(NO}_3)_2 + 2\text{KI} \to \text{PbI}_2\downarrow + 2\text{KNO}_3$ (lluvia de oro amarillo brillante)
     - `rxn_precipitation_bacl2_na2so4`: $\text{BaCl}_2 + \text{Na}_2\text{SO}_4 \to \text{BaSO}_4\downarrow + 2\text{NaCl}$ (precipitado blanco lechoso)
     - `rxn_precipitation_cuso4_naoh`: $\text{CuSO}_4 + 2\text{NaOH} \to \text{Cu(OH)}_2\downarrow + \text{Na}_2\text{SO}_4$ (precipitado azul gelatinoso)
     - `rxn_precipitation_fecl3_naoh`: $\text{FeCl}_3 + 3\text{NaOH} \to \text{Fe(OH)}_3\downarrow + 3\text{NaCl}$ (precipitado pardo rojizo herrumbroso)
     - `rxn_acid_carbonate_hcl_caco3`: $2\text{HCl} + \text{CaCO}_3 \to \text{CaCl}_2 + \text{H}_2\text{O} + \text{CO}_2\uparrow$ (efervescencia vigorosa)

3. **Diagnóstico Espectroscópico a la Llama Expandido (`src/chemistry/flameEmissionData.js`):**
   - Incorporación de perfiles espectroscópicos atómicos con emisión cuántica ($\lambda\text{ nm}$) y coordenadas canónicas sRGB para Litio (670.8 nm, `#FF1744`), Calcio (622.0 nm, `#FF6E1E`), Bario (524.2 nm, `#76FF03`), Potasio (766.5 nm, `#B388FF`), manteniendo descargo cuántico explícito contra interpretaciones de combustión ordinaria.

4. **Indicadores Ácido-Base Ampliados (`src/chemistry/indicatorData.js`):**
   - Incorporación de perfiles cromáticos continuos e interpolación RGB precisa para:
     - **Azul de Bromotimol:** rango 6.0–7.6 (amarillo ácido `#FFEE00` $\to$ verde transición $\to$ azul alcalino `#2979FF`).
     - **Naranja de Metilo:** rango 3.1–4.4 (rojo ácido `#E03E3E` $\to$ naranja transición $\to$ amarillo alcalino `#FFEE00`).

5. **Termodinámica de Solubilidad Térmica y $K_{sp}$ (`src/chemistry/solubilityEngine.js`):**
   - Puntos de saturación térmica a 0 °C, 20 °C, 50 °C y 100 °C con constantes de producto de solubilidad a 25 °C ($K_{sp}$) para sales y precipitados.

6. **Trazabilidad de 4 Dimensiones con Experimentos de Fase 12:**
   - Actualización sincronizada de `CURRENT_ENGINE_VERSION = '0.13.0-phase13'`, `CURRENT_CATALOG_VERSION = '1.1.0'`, `CURRENT_RULESET_VERSION = '1.1.0'`. Detección automática en `#saved` de experimentos históricos calculados con versiones anteriores.

7. **Verificación Automatizada Completa:**
   - `python scripts/check_build.py` exited with 0 (63 archivos verificados, 49 módulos ES válidos, 12 colores canónicos).
   - **74/74 pruebas automatizadas (`T01`–`T74`) aprobadas al 100%** en Microsoft Edge Headless tanto en Escritorio (`1280×800`) como en Móvil (`390×844`) con 0 errores de ejecución y 0 px de desbordamiento horizontal.

## Entregables Verificados en Fase 12

1. **Módulos Dedicados de Persistencia Desacoplada (`src/storage/`):**
   - Arquitectura de capas 100 % desacoplada de la interfaz gráfica y de componentes visuales.
   - `src/storage/preferencesStorage.js`: gestión ligera y atómica de preferencias de usuario (idioma, calidad visual, efectos CRT/trama, accesibilidad) en clave dedicada `labquest_25d_v1_settings`.
   - `src/storage/experimentSchema.js`: definición del esquema canónico `v1` para experimentos, validación declarativa de envelopes (`validateExperimentRecord`), detector de versiones heredadas (`isLegacyRecord`), migrador de versiones anteriores a `v1` (`migrateExperimentRecord`) y generador canónico de sobre (`createExperimentEnvelope`).
   - `src/storage/experimentStorage.js`: repositorio estructurado (`createExperimentRepository`) con operaciones CRUD transaccionales, auditoría de cuota/métricas de almacenamiento (`getStorageMetrics`), aislamiento en cuarentena de registros corruptos (`quarantined[]`), exportación/importación JSON (`exportAsJson`, `importFromJson`).
   - `src/storage/index.js`: barril público que consolida la API de almacenamiento para el resto del sistema.

2. **Separación Estricta entre Preferencias y Repositorio de Experimentos:**
   - Aislamiento en claves dedicadas de `localStorage`: las preferencias de usuario jamás contaminan ni son sobrescritas por el repositorio de experimentos, y la limpieza de una no altera a la otra.
   - Eliminación total de claves de almacenamiento acopladas dentro de `src/ui/views.js`.

3. **Cuarentena de Registros Corruptos (Cero Borrado Silencioso):**
   - Registros JSON mal formados, con esquemas incompletos o datos incompatibles que no pueden migrarse son aislados inmediatamente en la lista de cuarentena del repositorio.
   - El sistema jamás borra silenciosamente datos del usuario; en `#saved` se muestra un contenedor de advertencia visual arcade en tono ámbar/neón con la lista de registros en cuarentena, motivo del error, opción de inspección de carga cruda y botón de descarte manual asistido.

4. **Trazabilidad Científica de Versiones y Detección de Discrepancias:**
   - Cada experimento guardado almacena formalmente 4 dimensiones de versionado: `schemaVersion` (v1), `engineVersion` (`0.12.0-phase12`), `catalogVersion` (`1.0.0`) y `rulesetVersion` (`1.0.0`).
   - Si un experimento guardado fue calculado con una versión previa de reglas o sustancias, la interfaz de `#saved` despliega un badge de advertencia didáctico (*"Calculado con reglas vX.X; reglas actuales vY.Y"*), preservando la reproducibilidad científica sin falsear resultados pasados.

5. **Flujo Integral CRUD y Restauración Sagrada en el Laboratorio:**
   - **Guardar:** Creación de instantáneas inmutables a partir del estado de `#lab` con nombre personalizado, fecha ISO, composición de recipientes, masa, volumen, condiciones térmicas ($T\text{ }^\circ\text{C}$), tiempo virtual ($t\text{ s}$), pH, observaciones y resultado de reacción.
   - **Restaurar:** Función pura `applyRestoreExperimentState(currentLabState, savedExperiment)` en `src/state/labModel.js` que hidrata con precisión matemática los recipientes, masas ($\Delta m = 0$), volúmenes, componentes y condiciones en `#lab`.
   - **Duplicar:** Clonación atómica con nuevo ID estable, sufijo `(Copia)` y trazabilidad de origen (`duplicatedFromId`).
   - **Eliminar:** Diálogo accesible de confirmación para prevenir pérdidas accidentales de datos.
   - **Exportar / Importar:** Generación y descarga de archivo `.json` canónico y carga con validación de esquema, reporte de conflictos y detección de duplicados.

6. **Interfaz Bitácora Neo-Vintage Arcade Ink (`#saved`):**
   - Panel de telemetría de almacenamiento: número de experimentos guardados, conteo de registros en cuarentena y uso de cuota en KB.
   - Buscador en tiempo real por título, ID y observaciones.
   - Filtros por estado (todos, con reacción, sin reacción).
   - Acciones directas por tarjeta (Restaurar en laboratorio, Duplicar, Exportar, Eliminar) con áreas táctiles $\ge 44\times 44\text{ px}$.
   - 0 px de desbordamiento horizontal en escritorio (`1280×800`) y móvil (`390×844`).

7. **Verificación Automatizada Completa:**
   - `python scripts/check_build.py` exited with 0 (63 archivos verificados, 49 módulos ES válidos, 12 colores canónicos, 0 duplicados en raíz).
   - **68/68 pruebas automatizadas (`T01`–`T68`) aprobadas al 100%** en Microsoft Edge Headless tanto en Escritorio (`1280×800`) como en Móvil (`390×844`) con 0 errores de ejecución.

## Entregables Verificados en Fase 11

1. **Tabla Periódica Interactiva de los 118 Elementos Químicos (`src/tools/periodicTableData.js` y `src/plugins/periodicTablePlugin.js`):**
   - Catálogo exhaustivo de los 118 elementos ordenados rigurosamente por número atómico ($Z = 1\dots 118$).
   - Pesos atómicos estándar basados en IUPAC/CIAAW 2021 sin redondeos prematuros.
   - Búsqueda en tiempo real por símbolo químico, nombre (español e inglés) y número atómico $Z$.
   - Filtros combinados multi-criterio: por categoría química (metales alcalinos, alcalinotérreos, halógenos, gases nobles, etc.), bloque orbital ($s, p, d, f$), estado de agregación a 20 °C (sólido, líquido, gas) y estado de verificación científica.
   - Ficha técnica completa con unidades científicas y estricta prohibición de ceros silenciosos (`value: null` para propiedades no determinadas como electronegatividad de gases nobles o puntos de fusión en elementos superpesados).
   - Comparador interactivo lado a lado de dos elementos químicos cualesquiera con métricas de contraste.

2. **Balanceador Analítico de Ecuaciones Químicas (`src/tools/equationSolver.js` y `src/plugins/equationBalancerToolPlugin.js`):**
   - Parser algorítmico de ecuaciones químicas arbitrarias con soporte para grupos entre paréntesis y cargas iónicas.
   - Conteo atómico exacto elemento por elemento y verificación de conservación de carga neta.
   - Resolución matemática determinista mediante eliminación de Gauss-Jordan sobre fracciones racionales exactas (mínimos coeficientes enteros positivos sin tanteo aleatorio).
   - Rechazo riguroso de fórmulas mal formadas (`MALFORMED_FORMULA`), ecuaciones sin miembros (`EMPTY_MEMBERS`) y elementos no conservados (`UNCONSERVED_ELEMENTS`).
   - Explicación didáctica paso a paso del procedimiento matricial y tabla de auditoría átomo por átomo.

3. **Simulador de Titulación Ácido-Base Cuantitativa (`src/tools/titrationEngine.js` y `src/plugins/titrationPlugin.js`):**
   - Modelos analíticos de valoración: ácido fuerte con base fuerte ($\text{HCl} + \text{NaOH}$) y ácido débil con base fuerte ($\text{CH}_3\text{COOH} + \text{NaOH}, K_a = 1.8\times 10^{-5}$).
   - Cálculo analítico del volumen de equivalencia ($V_{eq} = \frac{C_a V_a \nu_a}{C_b \nu_b}$).
   - Generación de curva teórica sigmoidea de pH en SVG con escala continua y cursor dinámico.
   - Viraje cromático continuo en el matraz (fenolftaleína e indicador universal de Yamada).
   - Declaración explícita de supuestos teóricos (disolución acuosa ideal, coeficientes de actividad unitarios, temperatura estandarizada a 25 °C con $K_w = 1.0\times 10^{-14}$) y limitaciones del modelo.

4. **Marcha Analítica Sistemática y Retos de Sales (`src/tools/saltAnalysisEngine.js` y `src/plugins/saltAnalysisPlugin.js`):**
   - Marcha cualitativa sistemática con 4 ensayos diagnósticos: ensayo a la llama, precipitación con $\text{AgNO}_3$, desprendimiento gaseoso con ácido $\text{HCl}$ y precipitación con $\text{NaOH}$.
   - Catálogo verificado de sales inorgánicas ($\text{NaCl}$, $\text{CuSO}_4$, $\text{NaHCO}_3$, $\text{KCl}$, $\text{ZnCl}_2$, $\text{AgNO}_3$, etc.).
   - Modo de exploración guiada y modo reto con muestras incógnitas deterministas.
   - Evaluador de deducciones estudiantiles con retroalimentación formativa de cationes y aniones.
   - Declaración explícita de supuestos y limitaciones de la marcha analítica cualitativa.

5. **Invarianza Sagrada del Laboratorio y Desacoplamiento de Plugins:**
   - Montar, utilizar, pausar, reiniciar o desmontar cualquiera de las herramientas educativas no altera jamás el estado químico de `#lab`: masa inalterada ($\Delta m = 0\text{ g}$, $\Delta m < 10^{-12}\text{ g}$), volumen idéntico ($\Delta V = 0\text{ mL}$), temperatura, pH, reactivos e historial intactos.
   - Limpieza exhaustiva de recursos: 0 listeners, 0 timeouts, 0 intervalos y 0 animaciones huérfanas tras desmontar (`total: 0`).

6. **Integración en UI, Galería de Herramientas y Responsividad:**
   - Vista `#tools` con acceso directo y botones de lanzamiento para las 4 herramientas educativas.
   - Diseño 100 % adaptable en escritorio (`1280×800`) y móvil (`390×844`), con 0 px de desbordamiento horizontal y áreas táctiles $\ge 44\times 44\text{ px}$.

7. **Verificación Automatizada Completa:**
   - `python scripts/check_build.py` exited with 0 (59 archivos verificados, 45 módulos ES válidos, 12 colores canónicos, 0 duplicados en raíz).
   - **62/62 pruebas automatizadas (`T01`–`T62`) aprobadas al 100%** en Microsoft Edge Headless tanto en Escritorio (`1280×800`) como en Móvil (`390×844`) con 0 errores de ejecución.

## Entregables Verificados en Fase 10

1. **Gestor y Contrato Declarativo de Plugins (`src/plugins/pluginManager.js`):**
   - Interfaz uniforme obligatoria: `id`, `name`, `version`, `category`, `description`, `dependencies`, `lifecycle: { init, mount, pause, resume, reset, unmount }`.
   - Validador estricto `validatePluginContract` con reporte de errores estructurado.
   - Detección rigurosa de identificadores duplicados (`DUPLICATE_PLUGIN_ID`) y rechazo de módulos con dependencias no satisfechas (`MISSING_DEPENDENCIES`).
   - Gestión de estado de plugins en el store: `installed`, `enabled`, `active`, `paused`, `errored`.

2. **Sandbox, Contexto y Resource Tracker con Cero Fugas de Memoria:**
   - Creación de contexto aislado `createPluginContext(plugin)` que inyecta un rastreador auditable de recursos (`ResourceTracker`).
   - Envoltura de `addEventListener`, `setTimeout`, `setInterval` y `requestAnimationFrame`: al invocar `unmount()`, el gestor limpia automáticamente todos los recursos, garantizando **0 listeners huérfanos, 0 timers activos y 0 animaciones residuales**.
   - Aislamiento de eventos entre módulos mediante bus desacoplado (`PluginEventBus`).

3. **Error Boundary y Aislamiento de Fallos por Módulo:**
   - La ejecución del ciclo de vida de un plugin está envuelta en un contenedor de contención de fallos.
   - Excepciones controladas o no capturadas dentro de un plugin no tumban la aplicación principal ni corrompen el estado global: el plugin pasa a estado `errored` y muestra una notificación amigable con opción de desmonte seguro.

4. **Preservación Sagrada del Estado del Laboratorio:**
   - Abrir la galería de minijuegos, ejecutar un plugin, pausarlo, reanudarlo, reiniciarlo, desmontarlo o provocar un fallo en él mantiene rigurosamente intacto el estado de los recipientes en `#lab`: masa idéntica ($\Delta m = 0\text{ g}$, $\Delta m < 10^{-12}\text{ g}$), volumen inalterado ($\Delta V = 0\text{ mL}$), temperatura exacta, componentes químicos conservados e historial de acciones del laboratorio intacto.

5. **Minijuego Arcade de Balanceo Químico (`arcade_equation_balancer`):**
   - 5 ecuaciones químicas verificadas con retos estequiométricos deterministas.
   - Evaluador atómico en tiempo real `evaluateEquationCoefficients(challenge, coefficients)` verificando balance elemento por elemento.
   - Controles interactivos accesibles con steppers (+ / -) táctiles ($\ge 44\times 44\text{ px}$).
   - Gabinete arcade con estética retro sobre papel/tinta (`#F4EFE6` / `#1C1B18`) con acentos neón (`#00F0FF`, `#FF1E8E`, `#FFEE00`), puntuación retro con multiplicador de racha, avance por rondas, pausa/reanudación, reinicio y salida limpia a la galería.

6. **Módulos de Diagnóstico y Casos Límite (`src/plugins/diagnosticPlugin.js`):**
   - `diagnostic_probe`: plugin de telemetría y diagnóstico para auditar la salud del gestor de plugins.
   - `faulty_mount_plugin`: módulo con fallo inducido en `mount()` para validar el Error Boundary.
   - `missingDependencySamplePlugin`: módulo con dependencia ausente para validar el bloqueo de instalación.

7. **Integración en UI, Navegación y Responsividad:**
   - Vista `#tools` enriquecida con galería arcade de plugins interactivos, filtros por categoría y visor de estado.
   - Botón `#btn-open-minigames` en la barra de herramientas del laboratorio `#lab` activo y con enlace directo a la galería.
   - Diseño 100 % adaptable en escritorio (`1280×800`) y móvil (`390×844`) con 0 px de desbordamiento horizontal y áreas táctiles $\ge 44\times 44\text{ px}$.

8. **Verificación Automatizada Completa:**
   - `python scripts/check_build.py` exited with 0 (50 archivos verificados, 36 módulos ES válidos, 12 colores canónicos, 0 duplicados en raíz).
   - **56/56 pruebas automatizadas (`T01`–`T56`) aprobadas al 100%** en Microsoft Edge Headless tanto en Escritorio (`1280×800`) como en Móvil (`390×844`) con 0 errores de ejecución.

## Entregables Verificados en Fase 9

1. **Contrato Común Desacoplado de Instrumentos (`src/lab/instrumentRegistry.js`):**
   - Interfaz uniforme obligatoria: `id`, `nameEs/En`, `descriptionEs/En`, `category`, `usageConditions`, `availableActions`, `initialState`, `validate()`, `execute()`, `cancel()`, `visualAssets`, `educationalNotes`, `testSpec`.
   - Validador formal de esquema `validateInstrumentContract(inst)` devolviendo reporte estructurado `{ valid, errors }`.
   - Ciclo de vida completo: selección (`selectInstrument`), validación previa de condiciones contextuales, ejecución de acciones (`executeInstrumentAction`), cancelación (`cancelInstrument`) y cierre (`closeInstrument`).
   - Invarianza estricta de conservación de masa: las operaciones de instrumentos jamás alteran ni corrompen la masa ni la composición química de los recipientes ($\Delta m < 10^{-12}\text{ g}$).

2. **Los 5 Instrumentos Modulares de la Fase 9 Implementados:**
   - **Sonda Digital de pH (`ph_meter`):** sensor electroquímico sumergible con compensación térmica PT100; validación de medio acuoso no vacío y acciones `immerse`, `read_telemetry` y `remove`.
   - **Cuentagotas Calibrado de Indicadores (`indicator_dropper`):** pipeta dosificadora de microvolúmenes (1 gota ≈ 0.05 mL) para fenolftaleína o indicador universal de Yamada con acciones `select_indicator`, `dose_drops` y `rinse`.
   - **Mechero Bunsen Regulable (`bunsen_burner`):** quemador con entrada de aire regulable distinguiendo llama azul no luminosa/oxidante (~950 °C) de llama amarilla luminosa con hollín (~450 °C); efecto colateral `set_temperature` para calentar recipientes en incrementos controlados; acciones `ignite`, `set_flame_mode`, `heat_vessel` y `extinguish`.
   - **Asa de Ensayo a la Llama con Espectro Cuántico (`flame_tester`):** asa de platino/nicrom con impregnación de muestra (`dip_loop`), calcinación (`clean_loop`) y quemado en llama azul no luminosa (`burn_sample`).
   - **Campana Colectora y Prueba de Gases (`gas_collector_tester`):** dispositivo de captación de gases desprendidos con campana invertida (`trap_gas`), prueba virtual de la astilla/llama (`virtual_splint_test`) y evacuación segura (`vent_gas`).

3. **Espectroscopia de Emisión Atómica vs. Combustión (`src/chemistry/flameEmissionData.js`):**
   - Perfiles estructurados de emisión en neón arcade: Sodio ($\text{Na}^+$, doblete D 589.0 nm, amarillo `#FFEE00`), Cobre ($\text{Cu}^{2+}$, bandas verdes 510.5 nm, verde esmeralda `#00E676`), Potasio ($\text{K}^+$, 766.5 nm, violeta `#B388FF`) y especies no emisoras en el visible ($\text{Zn}^{2+}$, agua pura, `diagnostic: false`, `colorHex: null`).
   - Resolución determinista `resolveVesselFlameEmission(vessel)` basada en los iones presentes en disolución.
   - **Descargo pedagógico cuántico ineludible (`FLAME_TEST_EDUCATIONAL_DISCLAIMER`):** aclara explícitamente que la coloración es una desexcitación radiativa cuántica ($\Delta E = h\nu = \frac{hc}{\lambda}$) y **NO una reacción de combustión**.

4. **Reconocimiento Virtual de Gases y Avisos de Seguridad (`src/chemistry/gasTestingData.js`):**
   - Distinción categórica entre gas combustible ($\text{H}_2\uparrow$) y gas incombustible/extintor ($\text{CO}_2\uparrow$).
   - Detección de gases desprendidos en el recipiente `resolveAvailableVesselGases(vessel)`.
   - Prueba virtual con astilla incandescente/llama `evaluateVirtualSplintTest(gasId)`: para $\text{H}_2$ documenta el pop audible característico de detonación (`gas_flammable_pop`); para $\text{CO}_2$ documenta la extinción inmediata de la llama (`gas_flame_extinguished`).
   - **Advertencia estricta de seguridad didáctica (`GAS_SAFETY_DISCLAIMER`):** prohíbe taxativamente la manipulación real de mezclas inflamables o reactivas fuera de laboratorios profesionales con campana de extracción certificada.

5. **Regla Redox de Desplazamiento Metal Activo + Ácido en el Catálogo:**
   - Incorporada y verificada la regla declarativa $\text{Zn(s)} + 2\text{HCl(aq)} \rightarrow \text{ZnCl}_2\text{(aq)} + \text{H}_2\text{(g)}\uparrow$ (`rxn_metal_acid_zn_hcl`) con balance atómico, de carga y masa rigurosamente verificado.
   - Sustancias trazables agregadas al catálogo químico: $\text{H}_2$ (gas) y $\text{ZnCl}_2$ (sal con presentaciones sólida y disolución acuosa 0.50 M).

6. **Integración en UI, Escenario 2.5D y Responsividad:**
   - Desbloqueo interactivo en la vista `#lab` de los 5 botones de instrumentos (`#btn-bunsen-burner`, `#btn-flame-test`, `#btn-tool-ph-meter`, `#btn-tool-indicator-dropper`, `#btn-tool-gas-test`), manteniendo honestamente bloqueado `#btn-plugins-locked` (Fase 10).
   - Panel de control contextual interactivo `#lab-active-instrument-panel` con botones táctiles $\ge 44\times 44\text{ px}$.
   - Renderizado en el escenario 2.5D SVG de la llama azul/amarilla del mechero (`#svg-bunsen-flame`), superposiciones del instrumental activo e indicador pill en el HUD arcade.
   - Diseño 100 % adaptable en `1280×800` y `390×844` con 0 px de desbordamiento horizontal.

7. **Verificación Automatizada Completa:**
   - `python scripts/check_build.py` exited with 0 (46 archivos verificados, 32 módulos ES válidos, 12 colores canónicos).
   - **50/50 pruebas automatizadas (`T01`–`T50`) aprobadas al 100%** en Microsoft Edge Headless tanto en Escritorio (`1280×800`) como en Móvil (`390×844`) con 0 errores de ejecución.
