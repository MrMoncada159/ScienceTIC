# ScienceTIC 2.5D — Registro de Cambios (`CHANGELOG.md`)

## [1.8.0-PhysicsAndStability] — 2026-11-29 (Estabilidad de Botones/Scroll, Responsividad Integral, Recipiente Nuevo Post-Explosión y Física Química 2.5D)

- **Estabilidad de Scroll, Foco y Botonera (`styles/base.css`, `styles/layout.css`, `styles/components.css`, `src/ui/views.js`, `src/app.js`):** Preservación de posición de desplazamiento de ventana y contenedores internos al re-renderizar, uso estricto de `focus({ preventScroll: true })`, `overflow-anchor: none`, eliminación de desplazamientos verticales en `:active`/`hover`, altura reservada estable en `#labNotificationDock` y en la barra superior de acciones rápidas (`#lab-quick-actions-bar`) y corrección de tarjetas `.beaker-item` en `#beakerContentsList`.
- **Responsividad Integral (`styles/layout.css`, `styles/components.css`, `src/ui/modals.js`, `src/ui/views.js`):** Ajustes específicos para escritorio (`>= 1180 px`), tablet (`768–1179 px`), móvil (`<= 767 px` con lienzo prioritario `order: -1`) y clases responsive en modales (`.synth-modal-grid`, `.exp-card-body-grid`, `.typewriter-modal-grid`, `.ptable-scroll-wrap`, `.ai-question-row`, `#auth-gate-screen`) con `0 px` de desbordamiento horizontal en `1280×800`, `820×1024` y `390×844`.
- **Reemplazo Literal de Recipiente Nuevo Post-Explosión (`src/state/labModel.js`, `src/state/store.js`, `src/visuals/labCanvasRenderer.js`, `src/ui/views.js`):** Implementado `applyReplaceExplodedVessel` / `store.replaceExplodedVessel` tras explosiones destructivas para colocar una instancia nueva y vacía (`instanceNumber` incrementado, `0 mL`, `0 g`, `20.0 °C`, sin residuos físicos ni visuales y herramientas apagadas), conservando `reactionLog` y `customCompoundsStore`.
- **Motor Puro de Física Química y Llenado Sólido/Líquido (`src/chemistry/vesselPhysics.js`, `src/chemistry/index.js`, `src/chemistry/reactionData.js`, `src/chemistry/reactionEngine.js`, `src/visuals/labCanvasRenderer.js`, `sw.js`):** Añadidos perfiles reales de densidad, viscosidad, miscibilidad, flotabilidad, magnetismo y sensibilidad mecánica/térmica; estratificación de líquidos por densidad, vórtice con agitador magnético, lecho sólido proporcional, modo `#btn-dose-fill` (`Llenar 75%`) y vertido continuo al mantener presionado un reactivo; detonación realista de Nitroglicerina (`C₃H₅N₃O₉`) con chispa, agitador o calor $\ge 50\text{ }^\circ\text{C}$, más reacciones físicas adicionales (`NI₃`, Pólvora Negra, `H₂+O₂`, `NaN₃`, `NH₄NO₃`, `CaC₂+H₂O`, `NaH+H₂O`, `KMnO₄+Glicerina`, `P₄`, `Al+Br₂`, `Al+I₂`, Llama Verde, Reloj Almidón-Yodo y Ácido Cítrico + Bicarbonato endotérmica).
- **Verificación (`src/tests/testSuites.js`):** Añadida prueba `T111`; ejecutado `check_build.py` (`CHECK_BUILD: PASS`, `77 archivos verificados, 63 módulos ES válidos`) y `run_browser_tests.py` (`111/111 PASS` en Desktop `1280×800` y Mobile `390×844`, `0` errores runtime).

## [1.7.0-Corte3EntregaFinal] — 2026-11-28 (Trazabilidad Pedagógica en BD, Credenciales Demo por Rol, Exportación SQL y Documentación Corte 3)

- **Acceso Demo por Rol (`src/pedagogy/pedagogyData.js`, `src/ui/modals.js`, `src/app.js`, `src/api/client.js`, `scripts/seed-database.js`):** Añadidas credenciales de prueba pre-sembradas (`estudiante_demo` / `Estudio2026!` rol `estudiante` y `docente_demo` / `Docente2026!` rol `profesor`) con botones de autocompletado rápido `#btn-fill-demo-student` y `#btn-fill-demo-teacher` en `#auth-gate-screen`, sin datos personales.
- **Esquema Relacional Pedagógico y Respaldo `.sql` (`server/db/migrations/sqlite/001_sciencetic_schema.sql`, `server/db/migrations/003_modulo_pedagogico.sql`, `scripts/export_database_sql.py`, `database/schema_y_datos.sql`):** Incorporadas las tablas `modulos_pedagogicos`, `actividades_evaluativas` e `intentos_actividad` (PK, FK, `CHECK`, índices) en SQLite vivo y migración PostgreSQL `003`; exportado archivo completo `database/schema_y_datos.sql`.
- **Módulo Pedagógico, Retroalimentación Inmediata y Panel Docente (`src/plugins/pedagogicalModulePlugin.js`, `src/plugins/pluginManager.js`, `src/plugins/saltAnalysisPlugin.js`, `src/state/store.js`, `src/ui/views.js`, `scripts/dev_server.py`, `server/app.js`):** Flujo explícito de 4 etapas en 3 niveles de dificultad (`Objetivos y Contenidos → Práctica Guiada → Evaluación → Retroalimentación Inmediata + Registro en BD`) conectado a los endpoints `GET /api/pedagogia/modulos` y `GET/POST /api/pedagogia/intentos` (con vista consolidada `?scope=all` exclusiva para rol docente) y captura automática desde Balanceo Arcade y Reto Incógnita de Sales.
- **Documentación Integral y Verificación (`docs/`, `src/tests/testSuites.js`):** Creados `MANUAL_DE_USUARIO.md`, `MANUAL_TECNICO.md`, `GUIA_DE_INSTALACION.md`, `DICCIONARIO_DE_DATOS.md`, `DIAGRAMAS.md`, `MODULO_PEDAGOGICO.md` y `GUIA_SUSTENTACION_Y_EVIDENCIAS.md`; añadida prueba `T110`. Verificado con `check_build.py` (`PASS`, 62 módulos ES) y `run_browser_tests.py` (`110/110 PASS` Desktop y Mobile).

## [1.6.0-VisualPolishAndBook] — 2026-11-27 (Consola Analítica Integrada, Botonería Uniforme, Tubo 50 mL Único, Daño en 2 Niveles y Libro Abierto 3D)

- **Consola Analítica Integrada y Contraste de Tinta (`styles/layout.css`, `styles/components.css`, `src/ui/views.js`):** Reemplazado el contenedor inferior suelto por `.ink-card.lab-analysis-console` (`#lab-analysis-deck`) directamente unido al banco de trabajo (`#lab-workbench`) con tinta `#1C1B18` legible sobre fondo crema en los 4 paneles de diagnóstico (reacción, pH, solubilidad y estequiometría) y columnas alineadas (`align-items: stretch`).
- **Uniformidad de Botonera, Insignias Horizontales e Iconos Expandibles (`styles/components.css`, `src/ui/views.js`, `src/app.js`):**
  - Estandarizada altura uniforme de `46 px` en `.nav-btn` y `44 px` en controles de dosis, pestañas, termostato y herramientas; insignias `.badge-phase-tag` y `#lab-temp-phase-badge` fijadas en una sola línea horizontal (`white-space: nowrap; flex-shrink: 0`), preservando ajuste de línea en `.badge` largos sobre móvil (`390×844`).
  - Los 4 accesos rápidos de `#lab-quick-actions-bar` (Tabla Periódica, Sintetizador, Libro Guiado y Bitácora) ahora se muestran como iconos compactos `.lab-expand-icon-btn` que despliegan su etiqueta al pasar el cursor o enfocar, además de auto-limpieza de montaje en `mountLabQuestApp` (`WeakMap`) y sincronización continua de `ensureLoginBgm`.
- **Tubo 50 mL Único, Mesa Rotatoria, Mechero Mejorado y Daño por Severidad (`src/visuals/labCanvasRenderer.js`, `src/lab/soundEffects.js`, `src/app.js`):**
  - `test_tube` renderiza ahora 1 tubo de ensayo centrado de `50 mL` en su gradilla amarilla con diseño Neo-Vintage Arcade Ink.
  - Animación de giro en mesa rotatoria con estelas curvas y rebote físico, mechero Bunsen enriquecido (collar de bronce, válvula de gas, llama tricapa animada, chispas térmicas y cristales criogénicos) y sistema de daño en 2 niveles (`vesselDamageLevel = 1` fisura reversible con `'glass_crack'` vs. `vesselDamageLevel = 2` destrucción/estallido completo en explosiones).
- **Libro Abierto 3D de Experimentos Guiados y Audio (`src/ui/modals.js`, `styles/components.css`, `src/lab/soundEffects.js`, `src/app.js`, `src/tests/testSuites.js`):** `#experimentsModal` rediseñado como libro de tapa dura abierto a doble página (`.exp-hardcover-book`, folios izquierdo/derecho, lomo cosido `.exp-book-spine`, marcapáginas, animación `rotateY` de paso de hoja y SFX procedural `'page_flip'`). Verificado con `python scripts/check_build.py` (`CHECK_BUILD: PASS`) y `python scripts/run_browser_tests.py .test_artifacts` (`109/109 PASS` en Escritorio `1280×800` y Móvil `390×844`, `0` errores runtime, `0 px` desbordamiento).

## [1.5.0-AudioAndAiTutor] — 2026-11-26 (Controles de Volumen SFX/BGM, Sprites IA Autónomos y Respuestas Gemini en Vivo)

- **Volumen Independiente para Efectos y Música (`src/config/defaults.js`, `src/lab/soundEffects.js`, `src/state/store.js`, `src/ui/views.js`, `src/i18n/messages.js`, `src/app.js`):** Añadidas preferencias persistentes `sfxVolume` (predeterminado `80`) y `bgmVolume` (predeterminado `50`) con deslizadores `#cfg-sfx-volume` y `#cfg-bgm-volume` en Ajustes, control en vivo en Web Audio / `<audio>` y restauración con valores de fábrica.
- **Tutor Robot IA Autónomo y Animado (`src/ui/modals.js`, `src/ui/views.js`, `styles/components.css`, `src/app.js`):** Eliminado el cambio manual de poses; la hoja de 50 sprites (`ela/Gemini_Generated_Image_n7kf30n7kf30n7kf.jpg`) se sincroniza automáticamente con la conducta del estudiante en mesa (`resolveTutorSpriteForState`), pasa por poses de análisis (`.is-thinking` `[8, 23, 47, 24, 35]`) durante la consulta y anima palabra por palabra (`.is-speaking` + `resolveSpriteForAiSpeech`) hasta concluir en la pose `#50`.
- **Análisis Real de Pregunta + Contexto Experimental (`scripts/dev_server.py`, `src/api/client.js`, `server/app.js`, `src/app.js`):** Implementado endpoint `POST /api/ai-chat` en el servidor Python con cascada Gemini (`gemini-flash-lite-latest` → `gemini-flash-latest`) y analizador dinámico local cuando no hay conexión. Envía el estado vivo del recipiente (`vesselComponents`, temperatura `°C`, `pH`, ecuación molecular/iónica, `ΔH`, reactivo limitante, exceso y productos) junto con la pregunta exacta del usuario. Verificado con `check_build.py` (`PASS`), `run_browser_tests.py` (`109/109 PASS` Desktop y Mobile) y prueba en vivo sobre `http://127.0.0.1:8080/api/ai-chat`.

## [1.4.0-Lab25D] — 2026-11-26 (Auth por Usuario, Estados Físicos Reales, Mesa Giratoria 2.5D, Termostato 0 °C y Libro de Química Paginado)

- **Autenticación por Nombre de Usuario (`src/ui/modals.js`, `src/app.js`, `src/api/client.js`, `scripts/dev_server.py`, `server/app.js`):** Sustituido el requerimiento de correo electrónico por `Nombre de Usuario` en Login y Registro manteniendo compatibilidad de esquema interno en SQLite/PostgreSQL.
- **Tabla Periódica Unificada y Estados Físicos Reales (`src/ui/modals.js`, `src/chemistry/catalogService.js`, `src/visuals/labCanvasRenderer.js`, `src/app.js`):** Estilo unificado con la herramienta Tabla Periódica, filtros de estado físico (`S`/`L`/`G`) y familia química, y renderizado fiel en lienzo (los sólidos y gases puros ya no dibujan líquido azul falso cuando el volumen líquido es `0`).
- **Mesa 2.5D Interactiva, Recipientes y Notificaciones Despejadas (`src/visuals/labCanvasRenderer.js`, `src/ui/views.js`, `src/ui/juice.js`):** Mesa de madera 2.5D con recipientes laterales clickeables que rotan suavemente (`carouselSpring` + `#lab-table-vessel-dock`), cristalería mejorada, banners `#reactionBanner` / `#beakerReplaceBanner` movidos debajo del lienzo (`#labNotificationDock`), columna derecha compacta + `#lab-analysis-deck` inferior y limpieza de etiquetas heredadas de fases.
- **Termostato Ergonómico y Bug `0 °C` Corregido (`src/state/store.js`, `src/ui/views.js`, `src/app.js`):** Corregido el bug falsy en `0 °C` (`Number.isFinite`), unificados deslizador, entrada numérica (`#heaterNumberInput`), pasos finos/gruesos (`±5`/`±10`), preajustes rápidos (`-20 °C` a `800 °C`) y aura criogénica bajo `20 °C`.
- **Libro de Experimentos Paginado e Ilustrado (`src/chemistry/guidedExperimentsData.js`, `src/ui/modals.js`, `src/chemistry/reactionEngine.js`):** Ampliado a 18 reacciones guiadas distribuidas en 3 páginas de 6 experimentos con ilustraciones SVG interactivas, protocolo desplegable paso a paso y carga directa. Verificado con `T100` actualizado y nueva prueba `T109` (`109/109 PASS` en Desktop y Mobile).

## [1.3.0-GameFeel] — 2026-11-26 (Pase AAA de Game Feel: 3C, Cámara Física, Fluidos 1D, Audio Dinámico y Juice UI)

### Arquitectura y Nuevos Módulos
- **Motor Puro de Game Feel (`src/visuals/gameFeel.js`):** Nuevo módulo determinista sin dependencias DOM que centraliza `FEEL_TUNING`, ruido de valor 1D (`smoothNoise1D`), resortes sub-paso Euler (`createSpring`/`stepSpring`), gestor de trauma cuadrático/hitstop acotado (`<= 120 ms`)/slow-mo/destello (`stepFeel`), superficie líquida acoplada 1D de 40 columnas (`createSurface`, `disturbSurface`, `stepSurface`, `sampleSurface`), búfer de entrada de 180 ms (`createInputBuffer`), variación sonora cíclica (`getSoundVariation`) y clasificador térmico de intensidad (`classifyReactionIntensity`).
- **Capa DOM de Juice y Háptica (`src/ui/juice.js` + `styles/components.css`):** Capa `#juice-layer` montada sobre `document.body` (inmune a re-renderizados de `#app`) con textos flotantes WAAPI (`floatText`), destello radial (`flashViewport`) y patrones `navigator.vibrate` (`haptic`), más estilo de retención `.btn.is-held`.

### Audio Dinámico (`src/lab/soundEffects.js`)
- **Bus Maestro Web Audio:** Encadenamiento `Muffle Lowpass (20 kHz) -> Master Gain (0.9) -> DynamicsCompressor -> destination` con pre-decodificación asíncrona de buffers (`preloadLabSounds`).
- **Anti-Retrigger y Variación:** Enfriamiento por tipo (`MIN_RETRIGGER_MS`, p. ej. 250 ms en `explosion` para eliminar el doble disparo) y modulación cíclica de tono/ganancia.
- **Efectos Cinemáticos y Loops:** Añadidos `duckBgm()`, `muffleSfx()`, `playEarRing()`, `startLoop()`, `setLoopRate()` y `stopLoop()` para modulación continua de vertido según llenado.

### Renderizado 2.5D y Controles 3C (`src/visuals/labCanvasRenderer.js`, `src/app.js`, `sw.js`)
- **Independencia de FPS y Redimensionado:** Todos los pasos de física/partículas escalados por `dt` (inmune a pantallas de 120 Hz) y `ResizeObserver` con guarda `> 1 px`.
- **Cámara, Fluidos y Coreografía:** Sacudida con *overscan* de 24 px, *squash & stretch* del vaso, nivel líquido por resorte, impacto de gotas en el menisco con salpicaduras y *smear*, chispas aditivas con estela, doble onda de choque, fragmentos de vidrio y aberración cromática durante hitstop.
- **Controles 3C:** Búfer de entrada durante hitstop, retención visual estable y apagado seguro de `#btn-hold-water-tap` (`pointercancel`, `blur`, `visibilitychange`), pre-desbloqueo de audio en `pointerdown`, detents en `#heaterSlider` (`0/25/100 °C`) y precaché actualizado en `sw.js` (`sciencetic-cache-v15`).
- **Verificación (`T108`):** Añadida prueba unitaria/integración `T108` en `src/tests/testSuites.js` y documentación en [`docs/GAME_FEEL.md`](GAME_FEEL.md).

## [1.2.0-ScienceTIC] — 2026-10-23 (Fase E: Auditoría Integral E2E, Suite de Regresión T101–T105, Documentación PostgreSQL y Entrega Final)

### Suite de Integración Transversal y Regresión (`src/tests/testSuites.js`)
- **T101 — Flujo Transversal Completo:**
  - Apertura de `#periodicModal`, selección de elemento reactivo, transferencia directa a cámara de síntesis `#synthModal`, síntesis de compuesto y guardado en `customCompoundsStore`, dosificación en el matraz 2.5D, detonación controlada de $	ext{K} + 	ext{H}_2	ext{O}$ y verificación del temporizador de restauración automática `scheduleBeakerRestore(1800)`. Comprobado que el matraz se restaura limpio mientras que `customCompoundsStore` y la bitácora `#reactionLogContainer` conservan su contenido intacto.
- **T102 — Determinismo Termodinámico y Cinético:**
  - Verificación del comportamiento del reloj virtual con velocidad `0x` (`isPaused: true`), garantizando que `advanceVirtualTime` no altere el acumulador temporal `virtualTimeSeconds` y que la interfaz de usuario no sufra bloqueos.
  - Verificación a velocidad `4x`, comprobando aceleración cuádruple proporcional exacta (+4 s virtuales por cada 1 s real transcurrido).
  - Termostato analógico de mesa: verificación del rango operativo continuo de -40 °C a 800 °C, rechazo de valores espurios fuera de rango (-50 °C y 900 °C) y conservación estricta de la masa atómica ($\Delta m < 10^{-12}	ext{ g}$).
- **T103 — Persistencia Híbrida PostgreSQL / Fallback Offline:**
  - Validación del contrato JSON normalizado conforme a las 17 tablas del esquema PostgreSQL (`server/db/migrations/001_init_sciencetic_schema.sql`).
  - Verificación de `apiClient.saveExperimento` en modo offline con persistencia en `IndexedDB` (`sciencetic_offline_db`) y fallback transparente en memoria.
  - Guardado en almacén de laboratorio y confirmación de renderizado visual en la vista `#saved`.
- **T104 — No-Regresión de Vistas Hermanas y Persistencia en Navegación:**
  - Recorrido completo y secuencial por las 6 vistas hermanas (`#home`, `#catalog`, `#tools`, `#saved`, `#help`, `#settings`) confirmando renderizado íntegro.
  - Retorno al Laboratorio 2.5D (`#lab`) verificando la persistencia exacta de solutos ($	ext{NaCl}$), disolvente ($	ext{H}_2	ext{O}$), temperatura (42.5 °C) y componentes de telemetría.
- **T105 — Auditoría Multiviewport, Accesibilidad WCAG y Cero Overflow:**
  - Verificación en viewports de Escritorio (`1280×800`) y Móvil (`390×844`) de 0 px de desbordamiento horizontal en las 7 vistas del sistema.
  - Validación de áreas táctiles interactivas $\ge 44	imes 44	ext{ px}$.
  - Atributos semánticos ARIA en modales (`role="dialog"`, `aria-modal="true"`, `aria-labelledby`, `aria-label`).
  - Despacho jerárquico unificado con la tecla `Escape` (cierra modales, luego instrumentos, luego plugins).

### Infraestructura y Documentación
- Creado documento oficial de base de datos [`docs/database-schema.md`](database-schema.md) con diagrama relacional y comandos de despliegue para PostgreSQL 14+, migración DDL, sembrado con 118 elementos y 203 sustancias, y servidor REST.
- Actualizados [`README.md`](../README.md), [`docs/PROJECT_STATUS.md`](PROJECT_STATUS.md), [`docs/ARCHITECTURE.md`](ARCHITECTURE.md) y [`docs/TESTING.md`](TESTING.md) a versión final `1.2.0-ScienceTIC`.
- Verificación estática `python scripts/check_build.py` $	o$ **PASS** (75 archivos verificados, 58 módulos ES válidos, 12 colores canónicos, sin marcas prohibidas y cuarentena intacta).
- Verificación automatizada en Microsoft Edge Headless `python scripts/run_browser_tests.py` $	o$ **105/105 pruebas aprobadas al 100 %** con 0 errores runtime.

## [1.1.0-phaseD] — 2026-10-23 (Fase D: Modales Especializados Neo-Vintage — Tabla Periódica 118, Sintetizador Molecular y Experimentos Guiados)

### Modal 1: Tabla Periódica Interactiva de los 118 Elementos (`#periodicModal`, `src/ui/modals.js`)
- **Estructura y Navegación:** Modal accesible (`role="dialog"`, `aria-modal="true"`) invocable desde `#btn-open-modal-periodic-table` (cabecera del laboratorio) y `#btn-synth-open-ptable` (sintetizador molecular).
- **Grilla Periódica 18×10:** Grilla interactiva `#periodicGrid` (`.ptable-grid`) que ubica con rigor químico y visual los 118 elementos de la IUPAC, incluyendo filas 9 y 10 para series de lantánidos y actínidos, distintivos de emisión a la llama (`🔥`) y realce en fucsia/mostaza al seleccionar.
- **Barra Inspectora (`#ptInspectorBar`):** Muestra el elemento activo en el recuadro insignia `#ptInspectBox` con número atómico Z (`#ptInspectNum`), símbolo químico (`#ptInspectSym`), masa atómica canónica (`#ptInspectMass`), nombre (`#ptInspectName`), categoría (`#ptInspectCat`), estado físico (`#ptInspectState`) y descripción técnica con reactividad (`#ptInspectDesc`).
- **Acciones Directas:**
  - `#ptAddBeakerBtn`: Dosifica de inmediato el elemento seleccionado en el matraz activo (con sonido `drop`).
  - `#ptSendSynthBtn`: Transfiere el átomo seleccionado como slot a la cámara del sintetizador molecular y abre `#synthModal`.
- **Cierre y Accesibilidad:** Botón ✕ (`#btn-close-periodic-modal`), clic en backdrop exterior o tecla `Escape`.

### Modal 2: Sintetizador Molecular y Creador de Compuestos (`#synthModal`, `src/ui/modals.js`)
- **Estructura de 2 Columnas:**
  - Invocable desde `#btn-open-modal-synthesizer` y desde el botón de mesa `#btn-open-synthesizer` ("Juntar Elem.").
  - **Columna Izquierda (Selector y Presets):** Buscador `#synthElemSearch` en tiempo real (por símbolo, nombre o Z), selector visual rápido de átomos `#synthElementPicker` (con los 118 elementos) y 10 fórmulas de ejemplo precargadas (presets: H₂O, H₂SO₄, NaCl, NaOH, Fe₂O₃, CuSO₄, KMnO₄, AgNO₃, Sacarosa C₁₂H₂₂O₁₁, NH₃).
  - **Columna Derecha (Cámara de Ensamble y Síntesis):** Lista reactiva `#synthSlotsContainer` con slots atómicos, botones `+` / `-` para subíndices, botón ✕ de eliminación y botón de vaciado `#btn-clear-synth-slots`.
- **Tarjeta de Compuesto Resultante (`#synthPreviewBox`):** Previsualización en vivo con fórmula Hill (`#synthResultFormula`), nombre del compuesto (`#synthResultName`), masa molar, fase física, pH estimado (`#synthResultProps`) e insignia de procedencia (Catálogo Maestro vs. Síntesis Procedural).
- **Acciones de Síntesis:**
  - `#btn-synth-and-add`: Sintetiza el compuesto, lo dosifica al matraz activo (reproduciendo audio procedimental `fizz`) y cierra el modal.
  - `#btn-synth-save-only`: Persiste el compuesto en `customCompoundsStore`, conmuta la categoría activa a `#tab-sintetizados` en la columna izquierda y cierra el modal.

### Modal 3: Colección de Experimentos Químicos Guiados (`#experimentsModal`, `src/chemistry/guidedExperimentsData.js`, `src/ui/modals.js`)
- **10 Experimentos Curados Clásicos y Espectaculares:**
  1. *Lluvia de Oro (Precipitación cristalina):* Pb(NO₃)₂ + 2KI → PbI₂(s)↓ + 2KNO₃.
  2. *Explosión Alcalina de Potasio en Agua:* 2K(s) + 2H₂O(l) → 2KOH(ac) + H₂(g)↑ con viraje de fenolftaleína.
  3. *Nube Tóxica: Cobre y Ácido Nítrico:* Cu + 4HNO₃ → Cu(NO₃)₂ + 2NO₂(g)↑ + 2H₂O.
  4. *Genio en la Botella (Catálisis de H₂O₂):* 2H₂O₂ → 2H₂O + O₂(g)↑ con MnO₂ como catalizador heterogéneo.
  5. *Titulación Ácido-Base con Fenolftaleína:* HCl(ac) + NaOH(ac) → NaCl(ac) + H₂O(l).
  6. *Complejo Zafiro de Cobre y Amoníaco:* CuSO₄ + 4NH₃ → [Cu(NH₃)₄]SO₄.
  7. *Serpiente Negra del Faraón (Deshidratación):* C₁₂H₂₂O₁₁ + H₂SO₄ → 12C(s) + 11H₂O(g)↑ + H₂SO₄.
  8. *Reacción Termita Aluminotérmica:* Fe₂O₃ + 2Al → Al₂O₃ + 2Fe(l) a 800 °C con ignición pirotécnica.
  9. *Quimioluminiscencia Forense de Luminol:* Luminol + H₂O₂ + Fe³⁺ → Luz azul fría (425 nm).
  10. *Bioenergética Celular (Hidrólisis de ATP):* ATP + H₂O → ADP + Pᵢ + Energía metabólica.
- **Ejecución Automática con un Clic (`loadGuidedExperiment`):**
  - Limpia el matraz (`clearVessel`), fija la temperatura requerida (`thermalTarget`), dosifica secuencialmente reactivos e indicadores, evalúa la reacción estequiométrica, actualiza el registro `#reactionLogContainer` y reproduce el audio correspondiente (`fizz` o `explosion`).

### Verificación y Calidad de la Fase D
- **Nuevas Pruebas Automatizadas (`T96` a `T100` en `src/tests/testSuites.js`):**
  - `T96`: Modal 1 (Tabla Periódica 118) — apertura desde cabecera, inspección IUPAC y cierre con botón/Escape.
  - `T97`: Modal 1 → Laboratorio y Sintetizador — adición directa al vaso y envío a cámara de ensamble.
  - `T98`: Modal 2 (Sintetizador Molecular) — apertura de mesa, buscador atómico, presets y control de subíndices.
  - `T99`: Modal 2 → Síntesis y Catálogo — previsualización estequiométrica, adición al vaso y persistencia en creados.
  - `T100`: Modal 3 (Experimentos Guiados) — 10 tarjetas curadas y ejecución integral determinista (Lluvia de Oro / K + H₂O).
- **Resultados:**
  - `python scripts/check_build.py` → **PASS** (75 archivos verificados, 58 módulos ES válidos, 12 colores canónicos, sin desbordamiento ni marcas prohibidas).
  - `python scripts/run_browser_tests.py .test_artifacts` → **100/100 pruebas (`T01`–`T100`) superadas al 100 %** en Microsoft Edge Headless (Escritorio `1280×800` y Móvil `390×844`) con 0 errores de runtime y código de salida 0.

## [1.1.0-phaseC] — 2026-10-23 (Fase C: Rediseño Quirúrgico de Laboratorio 2.5D #lab en 3 Columnas 4-5-3 con Termostato Continuo y Reloj Virtual)

### Rediseño de la Vista Laboratorio 2.5D (`#lab`)
- **Layout de 3 Columnas (4-5-3 en escritorio):**
  - Estructurado `#lab-workbench` con rejilla CSS responsiva: Columna izquierda 4 cols (`#col-catalog-left`), Columna central 5 cols (`#col-canvas-center`) y Columna derecha 3 cols (`#col-vessel-right`), colapsable de forma fluida a columna única en viewport móvil (390×844) con 0 px de desbordamiento horizontal.
- **Barra de Acciones Rápidas (`#lab-quick-actions-bar`):**
  - Incorporados accesos directos a los 3 modales especializados: `Tabla Periódica (118)` (`#btn-open-modal-periodic-table`), `Sintetizador` (`#btn-open-modal-synthesizer`) y `Experimentos Guiados` (`#btn-open-modal-guided-experiments`).
  - Integrado botón de sonido procedimental de laboratorio (`#soundToggleBtn`) con indicador `aria-pressed`.

### Síntesis de Sonido Web Audio API Procedural (`src/lab/soundEffects.js`)
- Sintetizador de audio procedural sin archivos de audio externos (cero dependencias):
  - `drop`: Tono amortiguado con oscilador senoidal modulado para goteo/vertido.
  - `fizz`: Ruido blanco filtrado paso-banda con envolvente exponencial para efervescencia.
  - `explosion`: Ruido de baja frecuencia combinado con modulación de frecuencia y ráfaga para detonaciones/shockwaves.
- Control global `toggleAudio()`, `isAudioEnabled()`, `setAudioEnabled()`.

### Columna Izquierda (4 cols): Catálogo y Dosificación Inmediata
- **Selector de Dosis:** Badge reactivo `#doseDisplayBadge` y 5 botones de dosificación inmediata (1 gota / 0.5 mL, 5 g/mL, 10 g/mL, 25 g/mL, 50 g/mL).
- **Selector de 8 Categorías:** Pestañas estilo cómic `#tab-acidos`, `#tab-bases`, `#tab-metales`, `#tab-sales`, `#tab-otros`, `#tab-organicos`, `#tab-elementos` y `#tab-sintetizados`.
- **Buscador en Tiempo Real:** Campo `#chemSearchInput` con botón de limpieza `#btn-clear-chem-search` para filtrar instantáneamente entre las 203 sustancias del catálogo maestro, los 118 elementos químicos y los compuestos sintetizados.
- **Tarjetas Químicas Rápidas (`.chem-card`):** Adición con un solo clic de cualquier sustancia o elemento al matraz activo, respetando la dosis y unidad física.

### Columna Central (5 cols): HUD de Telemetría, Canvas 2.5D y Controles de Mesa
- **HUD de 5 Tarjetas:** `#tempCard` (con alertas cromáticas `.temp-alert-hot` para $T \ge 65	ext{ }^\circ	ext{C}$ y `.temp-alert-cold` para $T \le 5	ext{ }^\circ	ext{C}$), `#phCard` (con viraje reactivo), `#volCard` (volumen y masa total), `#clockCard` (velocidad y tiempo virtual transcurrido) y `#quickIndicatorSelect` (gotero de indicador rápido).
- **Lienzo Interactivo Canvas 2.5D (`src/visuals/labCanvasRenderer.js`):**
  - Renderizado multicapa a 60 FPS: Plano 1 (Skybox Arcade + Estrellas centelleantes + Malla synthwave), Plano 3 (Soporte de trípode metálico + Mechero Bunsen con llama viva), Matraz graduado (50 a 300 mL con menisco curvo oscilante), mezcla de color reactiva, vórtice de agitador, capa de sedimentos/precipitados, partículas alcalinas de superficie, burbujas de efervescencia/ebullición y onda expansiva de explosión.
  - Botones flotantes interactivos sobre el matraz: `#btn-quick-water` (+50 mL $	ext{H}_2	ext{O}$) y `#btn-quick-ignite` (Encender / Chispa).
- **Termostato Continuo de Mesa (-40 °C a 800 °C):** Control deslizante analógico `#heaterSlider` sincronizado con la temperatura del recipiente y selector ON/OFF del mechero `#burnerToggleBtn`.
- **Reloj Virtual con Escala Extendida:** Botones de velocidad `0x` (pausa), `0.25x`, `0.5x`, `1x`, `2x`, `4x` y botón de reinicio a cero `#btn-clock-reset`.
- **Herramientas de Mesa:** Agitador magnético `#stirrerBtn`, Ensayo de Llama `#flameTestBtn`, vaciado rápido `#btn-clear-beaker` y evaluación manual de reacción `#btn-run-reaction`.

### Columna Derecha (3 cols): Contenido del Vaso y Registro de Reacciones
- **Contenido del Vaso:** Contador reactivo `#speciesCountBadge` y lista detallada `.beaker-item` con fórmula, nombre, masa, moles y fase física.
- **Bitácora de Reacciones:** Contenedor `#reactionLogContainer` con registro cronológico de reacciones ejecutadas, ecuación molecular/iónica, estado endotérmico/exotérmico, entalpía formal ($\Delta H$) y botón `#btn-clear-reaction-log`.

### Verificación y Calidad de la Fase C
- Integradas pruebas automatizadas `T91` a `T95` en `src/tests/testSuites.js`.
- Ejecutado `python scripts/check_build.py` $	o$ **PASS** (73 archivos, 56 módulos ES válidos, 12 colores canónicos, 0 duplicados en raíz).
- Ejecutado arnés automatizado `python scripts/run_browser_tests.py` $	o$ **95/95 pruebas (`T01`–`T95`) aprobadas al 100 %** en Microsoft Edge Headless (Escritorio `1280×800` y Móvil `390×844`) con 0 errores runtime y código de salida 0.

## [1.1.0-phaseB] — 2026-10-23 (Fase B: Catálogo Maestro de 118 Elementos + 200 Sustancias, Sintetizador y Motor Estequiométrico en 3 Capas)

### Catálogo Químico y Bioquímico Ampliado
- **118 Elementos Químicos IUPAC 2021 (`src/chemistry/elementsData.js`):**
  - Incorporados los 118 elementos completos con número atómico ($Z=1\dots118$), símbolo, nombre en español, masa atómica canónica (CIAAW 2021), categoría de la tabla periódica, estado a $25\text{ }^\circ\text{C}$, color de representación, reactividad (0 a 5), espectro de emisión a la llama (hex y nombre) y coordenadas de celda periódica (`col`, `row`).
  - Métodos utilitarios `findElementBySymbol`, `findElementByZ` y colecciones indexadas.
- **203 Sustancias y Especies Bioquímicas (`src/chemistry/masterCatalogData.js`):**
  - Catálogo de 200 sustancias distribuidas en las 8 familias químicas de especificación (Disolventes y Gases, Ácidos y Superácidos, Bases e Hidróxidos, Metales, Sales Haluras, Sales Complejas, Óxidos y Catalizadores, Orgánicos e Indicadores).
  - Integradas 3 especies bioenergéticas clave: $\text{ATP}$ (Trifosfato de adenosina), $\text{ADP}$ (Difosfato de adenosina) y $\text{P}_i$ (Fosfato inorgánico, $\text{HPO}_4^{2-}$).
  - Definición completa de cada sustancia: fórmula con subíndices Unicode, masa molar, receta de síntesis atómica, colores en fase pura y acuosa, pH, etiquetas de comportamiento reactivo y color a la llama.

### Sintetizador Molecular Procedural (`src/chemistry/synthesizerEngine.js`)
- Motor de síntesis atómica con formateo de fórmulas Hill ($C \to H \to \text{alfabético}$) y por orden de electronegatividad.
- Resolución de sustancias en catálogo maestro por conteo estequiométrico exacto.
- Generador procedural determinista de nuevos compuestos (Ácidos, Hidróxidos, Óxidos y Sales binarias/oxisales) con cálculo de masa molecular y color reactivo.
- Almacenamiento desacoplado en memoria de compuestos sintetizados por el usuario (`customCompoundsStore`).

### Motor de Reacciones Determinista en 3 Capas (`src/chemistry/reactionEngine.js` y `reactionData.js`)
- **Capa 1 (Reglas Canónicas y Reacciones Espectaculares):**
  - Incorporadas 11 reacciones icónicas: Termita, Serpiente Negra (Azúcar + $\text{H}_2\text{SO}_4$), Serpiente del Faraón ($\text{Hg(SCN)}_2$), Quimioluminiscencia (Luminol), Lluvia de Oro ($\text{PbI}_2$), Sangre Artificial ($\text{Fe(SCN)}_3$), Azul de Prusia ($\text{Fe}_4[\text{Fe(CN)}_6]_3$), Botella Azul, Ataque de Agua Regia sobre Oro, Ataque a Vidrio con $\text{HF}$ e Hidrólisis Bioquímica de $\text{ATP}$.
- **Capa 2 (Motor Procedural de Leyes Fundamentales):**
  - Implementadas las 5 Leyes universales por etiquetas reactivas: Neutralización ácido-base, Efervescencia ácido-carbonato ($\text{CO}_2\uparrow$), Desplazamiento simple metal-ácido ($\text{H}_2\uparrow$), Precipitación de haluros ($\text{Ag}^+$, $\text{Pb}^{2+}$) y Combustión oxidativa completa.
- **Capa 3 (Integración de Compuestos Sintetizados):**
  - Evaluación y reactividad cruzada para compuestos generados en el Sintetizador Molecular.
- **Invariante Termodinámico Estricto:**
  - Conservación estricta de masa garantizada con $\Delta m < 10^{-12}\text{ g}$ en cada transformación química (`evaluateVesselReaction` y `evaluateReaction`).

### Restauración de Recipiente y Telemetría Visual
- Implementado sistema desacoplado `src/lab/beakerRestore.js` con temporizador determinista de 1800 ms y cancelación inmediata ante interacción del usuario.
- Salvaguardas visuales en `src/visuals/reactionVisuals.js` contra radios de partículas o burbujas nulos/negativos (`Math.max(0.2, ...)`).
- Cliente offline (`src/api/client.js`) sincronizado con los 118 elementos y 203 sustancias sin fallos de red.
- Script de sembrado de base de datos (`scripts/seed-database.js`) adaptado para persistir la totalidad del catálogo maestro y relaciones M:N.

### Verificación y Calidad de la Fase B
- Implementadas pruebas unitarias y de integración `T86` a `T90` en `src/tests/testSuites.js`.
- Ejecutado `python scripts/check_build.py` $\to$ **PASS** (71 archivos verificados, 54 módulos ES conformes, cero variables globales filtradas).
- Ejecutado arnés automatizado `python scripts/run_browser_tests.py` $\to$ **90/90 pruebas (`T01`–`T90`) aprobadas al 100 %** en Microsoft Edge Headless (Escritorio `1280×800` y Móvil `390×844`) con 0 errores de consola y 0 px de desbordamiento horizontal.

## [1.1.0-phaseA] — 2026-10-23 (Fase A: Rebranding "ScienceTIC" y Arquitectura PostgreSQL + Fallback Offline)

### Rebranding Quirúrgico Global a `ScienceTIC`
- Actualizado el nombre comercial de "SciencesTIC" / "LAB QUEST" a **`ScienceTIC`** (sin "s" intermedia).
- Renombrado en `<title>`, HUD header y metadatos de `index.html`.
- Emblema SVG canónico actualizado de `LQ` a `ST` en favicon y barra superior.
- Metadatos PWA actualizados en `manifest.webmanifest` (`ScienceTIC — Simulador de Laboratorio Químico`, icono `ST`).
- Diccionario de cadenas y comentarios en `src/i18n/messages.js` adaptados a la nueva identidad.
- Espacios de nombres de almacenamiento persistente unificados a `sciencetic_v1_*` en `src/config/defaults.js`.
- Versión de caché del Service Worker actualizada a `sciencetic-cache-v14` en `sw.js`.
- Suite de pruebas de aceptación `tests.html` y `testSuites.js` sincronizadas con la marca `ScienceTIC`.

### Infraestructura Backend y Esquema PostgreSQL (`server/`)
- Creado script DDL relacional formal `server/db/migrations/001_init_sciencetic_schema.sql` conforme a la guía de base de datos técnica para 17 tablas:
  - Catálogo químico: `elementos_quimicos`, `sustancias`, `composicion_sustancias`.
  - Motor de reacciones: `reacciones`, `reactivos_reaccion`, `productos_reaccion`.
  - Dominio biológico: `moleculas_biologicas`, `estructuras_biologicas`, `componentes_estructura`, `procesos_biologicos`, `procesos_reacciones`.
  - Bitácora y telemetría: `usuarios`, `experimentos`, `experimento_sustancias`, `eventos_simulacion`.
  - Repositorio multimedia: `assets` y `asset_vinculos` (almacenamiento de URIs, formato y hashes; sin blobs binarios).
- Creado servidor API REST modular en Node.js + Express (`server/app.js`) con endpoints parametrizados y soporte para modo desconectado.
- Configurada plantilla `.env.example` con variables de entorno para PostgreSQL.
- Creado script de inicialización y sembrado de base de datos `scripts/seed-database.js` con los 118 elementos químicos IUPAC 2021.

### Capa de Abstracción y Fallback 100 % Offline (`src/api/client.js`)
- Implementado cliente unificado `src/api/client.js` con verificación de conectividad (`/api/health`) mediante `AbortController` (timeout de 900 ms).
- Sistema de doble capa: consume API REST PostgreSQL si está activa, o conmuta automáticamente y sin errores ruidosos a almacenamiento local IndexedDB (`sciencetic_offline_db`) y catálogos en memoria estáticos.
- Inclusión del nuevo módulo cliente en la precaché de `sw.js`.

### Verificación y Calidad
- Ejecutado `python scripts/check_build.py` $\to$ **PASS** (67 archivos verificados, 50 módulos ES válidos, 12 colores canónicos).
- Ejecutado arnés automatizado `python scripts/run_browser_tests.py .test_artifacts` $\to$ **85/85 pruebas (`T01`–`T85`) aprobadas al 100 %** en Microsoft Edge Headless (Escritorio `1280×800` y Móvil `390×844`) con 0 errores de consola y 0 px de desbordamiento horizontal.

## [1.0.0-phase15] — 2026-10-19 (Fase 15: Cierre del Proyecto, Auditoría Integral y Entrega Definitiva)

### Demostración Práctica de la Triple Extensibilidad (Sin Modificación del Núcleo)
- **Extensibilidad de Catálogo (`T81`):** Inyección dinámica de nueva sustancia química (Sulfato de Magnesio / Sal de Epsom, $\text{MgSO}_4$) validada por esquema declarativo, indexada en el buscador y dosificada en un vaso del laboratorio con cálculo estricto de moles sin alterar el núcleo.
- **Extensibilidad de Reacciones (`T82`):** Inyección de nueva regla declarativa balanceada de precipitación ($\text{MgSO}_4 + 2\text{NaOH} \to \text{Mg(OH)}_2\downarrow + \text{Na}_2\text{SO}_4$) con validación estequiométrica, deducción analítica de reactivo limitante, avance ($\xi$) y conservación de masa CIAAW 2021 ($\Delta m < 10^{-12}\text{ g}$) sin tocar `reactionEngine.js`.
- **Extensibilidad de Plugins / Minijuegos (`T83`):** Registro dinámico, montaje en DOM, interacción basada en eventos y desmontaje con auditoría de Resource Tracker certificando cero recursos huérfanos (`total: 0`) para un nuevo minijuego arcade (`arcade_speed_trivia`) sin modificar `pluginManager.js`.

### Auditoría E2E de Flujos Críticos de Usuario (`T84`)
- Recorrido completo de extremo a extremo verificado de principio a fin: Menú $\to$ Catálogo $\to$ Laboratorio $\to$ Reacción y sensores $\to$ Instrumentos (Bunsen) con tecla Escape $\to$ Herramientas educativas $\to$ Guardado estructurado $\to$ Vaciado de recipiente y restauración íntegra sin pérdidas ($\Delta m = 0\text{ g}$) $\to$ Panel de Ajustes, con cero errores de consola y cero excepciones en tiempo de ejecución.

### Auditoría Final de Requisitos y Cierre de Plan Maestro (`T85`)
- Clasificación formal del 100 % de los requisitos en `docs/REQUIREMENTS.md` con los estados oficiales: 19/19 `aprobado` (R-01 a R-19).
- Plan Maestro Oficial concluido al 100 % (16/16 fases F0–F15 en estado `completed` dentro de `PHASE_ROADMAP`).
- Congelación de versiones a `1.0.0-phase15` y `engineVersion: 1.7.0-phase15`.
- Verificación estricta de higiene de ejecución: cero variables globales residuales en `window` (`store`, `app`, `engine`, `catalog` estrictamente `undefined`).
- Prototipo antiguo en cuarentena verificado intacto con su hash SHA-256 original (`3F6A03D60D2B5FA8...`).

### Verificación y Documentación
- Creada guía de inicio rápido y documentación de arranque [`README.md`](README.md) en la raíz del proyecto.
- `python scripts/check_build.py` $\to$ **PASS** (66 archivos verificados, 49 módulos ES nativos válidos, 12 colores canónicos, sin duplicados en raíz).
- **85/85 pruebas automatizadas (`T01`–`T85`) aprobadas al 100 %** en Microsoft Edge Headless tanto en Escritorio (`1280×800`) como en Móvil (`390×844`) con 0 errores de ejecución.

## [0.14.0-phase14] — 2026-10-19 (Fase 14: Rendimiento, Accesibilidad, Responsive y Modo Offline)

### Accesibilidad Semántica Universal (WCAG AA/AAA)
- Incorporado enlace directo accesible `.skip-link` en la cabecera HUD para saltar al bloque principal `<main id="main-content">`.
- Añadidas regiones vivas dinámicas `aria-live="polite"` y roles semánticos (`role="status"`, `role="region"`) en contadores dinámicos de catálogo (`#catalog-results-count`), resúmenes reactivos de laboratorio (`#lab-result-summary`), paneles de instrumental activo (`#lab-active-instrument-panel`) y contenedor de cuarentena de experimentos (`#saved-quarantine-container`).
- Incorporados atributos `aria-label` descriptivos en todos los controles de cierre e iconos de acción (`✕`).
- Soporte nativo para modo de contraste forzado del sistema operativo (`@media (forced-colors: active)`), enlazando tokens de color a palabras clave del sistema (`Highlight`, `Canvas`, `LinkText`, `ButtonText`).

### Navegación Unificada por Teclado y Control de Foco
- Indicador de foco dual de alto contraste `:focus-visible`: contorno de 3 px en amarillo neón (`#FFEE00`) sobre fondo arcade (`#12092B`), e indicador negro carbón (`#1C1B18`) sobre tarjetas de papel cómic (`#F4EFE6`), garantizando ratios de contraste superiores a 12:1 en toda la interfaz.
- Atajos globales de navegación `Alt+1..7` para conmutación fluida de vistas principales.
- Despacho unificado de la tecla `Escape`: cierra en cascada errores activos, módulos arcade en `#tools`, instrumentos en `#lab` y selección de sustancias en `#catalog`.
- Cero fugas de eventos de teclado: el listener global de ventana `onKeydown` se almacena como referencia nombrada y se desvincula limpiamente en `app.unmount()`.

### Modo Offline Autónomo y PWA (`manifest.webmanifest` y `sw.js`)
- Creado y validado `manifest.webmanifest` con metadatos descriptivos, pantalla `standalone`, orientación libre, colores temáticos canónicos (`#12092B`, `#1C1B18`) e iconos vectoriales SVG escalables (64×64, 192×192, 512×512 con propósito `any maskable`).
- Implementado Service Worker modular `sw.js` con versión determinista de caché (`labquest-25d-cache-v14`), precaché estático completo de la suite de archivos fuente, estrategia *stale-while-revalidate* y fallback de navegación offline a `./index.html`.
- Añadida función helper `registerServiceWorker()` exportada en `src/app.js` con registro condicional en contextos seguros (`https:`, `localhost`, `127.0.0.1`), asegurando inmunidad contra interferencias en entornos de pruebas automatizadas.

### Rendimiento, Calidad Reducida y Cero Fugas de Recursos
- Presupuesto ligero de recursos verificado (< 1.3 MB total no comprimido para todos los activos de la aplicación).
- Modo de calidad visual reducida (`visualQuality="low"`) que neutraliza scanlines CRT (`--scanline-opacity: 0`), aberración cromática RGB (`--aberration-shadow: none`) y tramas de semitono Ben-Day (`--halftone-pattern: none`), maximizando los fotogramas por segundo sin degradar la precisión de los cálculos químicos.
- Bucle de estrés auditado con 21 transiciones rápidas y montaje/desmontaje secuencial de herramientas: el Resource Tracker verifica que al cerrar o desmontar módulos se alcanzan exactamente 0 listeners, 0 timers y 0 animaciones huérfanas (`activeResources.total === 0`).

### Verificación Multi-Viewport y Ergonomía Táctil
- Verificación en 5 viewports canónicos (`360×640`, `390×844`, `768×1024`, `1280×800`, `1920×1080`): 0 px de desbordamiento horizontal (`scrollWidth <= clientWidth + 1`).
- Todas las áreas táctiles de controles interactivos (botones nav, acciones de dosificación, reactores, filtros) cumplen $\ge 44\times 44\text{ px}$.

### Verificación Automatizada Completa
- `python scripts/check_build.py` exited with 0 (65 archivos verificados, 49 módulos ES válidos, 12 colores canónicos).
- **80/80 pruebas automatizadas (`T01`–`T80`) aprobadas al 100%** en Microsoft Edge Headless tanto en Escritorio (`1280×800`) como en Móvil (`390×844`) con 0 errores de ejecución y 0 px de desbordamiento horizontal.

## [0.13.0-phase13] — 2026-10-19 (Fase 13: Ampliación de Contenido y Validación Científica)

### Catálogo Químico Expandido a 37 Sustancias (`src/chemistry/catalogData.js`)
- Ampliación estratégica por familias químicas fundamentales sin modificar el motor central:
  - **Ácidos y bases:** $\text{HNO}_3$, $\text{KOH}$, $\text{NH}_3\text{(aq)}$ / $\text{NH}_4\text{OH}$, $\text{Ca(OH)}_2$.
  - **Sales solubles e insolubles y precipitados:** $\text{KCl}$, $\text{KNO}_3$, $\text{KI}$, $\text{Pb(NO}_3)_2$, $\text{PbI}_2\downarrow$, $\text{BaCl}_2$, $\text{Na}_2\text{SO}_4$, $\text{BaSO}_4\downarrow$, $\text{CaCO}_3\downarrow$, $\text{CaCl}_2$, $\text{Cu(OH)}_2\downarrow$, $\text{FeCl}_3$, $\text{Fe(OH)}_3\downarrow$, $\text{NH}_4\text{Cl}$, $\text{LiCl}$.
  - **Indicadores adicionales de alta precisión:** Azul de bromotimol y naranja de metilo.
- Rigor primario de fuentes científicas (`sourceRecord` referenciando NIST Chemistry WebBook, CRC Handbook 104ª Ed., PubChem y CIAAW 2021).
- Prohibición absoluta de ceros silenciosos (`value: null` para propiedades `pending_review` o `unknown`).
- Cero duplicados mediante sinónimos (`synonyms` en español e inglés).

### Motor de Reacciones y Estequiometría Expandida (`src/chemistry/reactionData.js`)
- Incremento a 12 reglas estequiométricas completas (`rulesetVersion: 1.1.0-phase13`), incorporando 8 nuevas reacciones balanceadas verificadas con $\Delta m < 10^{-12}\text{ g}$:
  - Neutralizaciones: $\text{HNO}_3 + \text{KOH}$, $\text{HCl} + \text{NH}_3$, $\text{HCl} + \text{Ca(OH)}_2$.
  - Precipitaciones con cambio morfológico y cromático: lluvia de oro $\text{PbI}_2\downarrow$, blanco lechoso $\text{BaSO}_4\downarrow$, azul gelatinoso $\text{Cu(OH)}_2\downarrow$, pardo herrumbroso $\text{Fe(OH)}_3\downarrow$.
  - Efervescencia/descomposición ácido-carbonato: $\text{CaCO}_3 + 2\text{HCl} \to \text{CaCl}_2 + \text{H}_2\text{O} + \text{CO}_2\uparrow$.

### Diagnóstico Espectroscópico a la Llama (`src/chemistry/flameEmissionData.js`)
- Nuevos perfiles de emisión atómica cuántica con longitud de onda ($\lambda\text{ nm}$) y coordenadas canónicas sRGB para Litio (670.8 nm, carmín `#FF1744`), Calcio (622.0 nm, rojo ladrillo `#FF6E1E`), Bario (524.2 nm, verde manzana `#76FF03`), Potasio (766.5 nm, lila `#B388FF`), Sodio (589.3 nm, amarillo `#FFEE00`) y Cobre (510.5 nm, verde azulado `#00E676`).
- Preservación del descargo pedagógico ineludible distinguiendo emisión cuántica de desexcitación radiativa frente a combustión ordinaria.

### Indicadores Ácido-Base e Interpolación de Viraje (`src/chemistry/indicatorData.js`)
- Perfiles continuos de pH e interpolación espectral RGB para azul de bromotimol (6.0–7.6, amarillo $\to$ azul) y naranja de metilo (3.1–4.4, rojo $\to$ amarillo).

### Termodinámica de Solubilidad Térmica y $K_{sp}$ (`src/chemistry/solubilityEngine.js`)
- Puntos de saturación térmica a 0 °C, 20 °C, 50 °C y 100 °C con constantes de producto de solubilidad a 25 °C ($K_{sp}$) para sales y precipitados clásicos.

### Trazabilidad y Sincronización de Versiones
- `CURRENT_ENGINE_VERSION = '0.13.0-phase13'`, `CURRENT_CATALOG_VERSION = '1.1.0'`, `CURRENT_RULESET_VERSION = '1.1.0'`.
- Trazabilidad y retrocompatibilidad con experimentos guardados en Fase 12.

### Verificación y Calidad
- `python scripts/check_build.py` exited with 0.
- **74/74 pruebas automatizadas (`T01`–`T74`) superadas al 100%** en Microsoft Edge Headless tanto en Escritorio (`1280×800`) como en Móvil (`390×844`).

## [0.12.0-phase12] — 2026-10-19 (Fase 12: Guardado, Recuperación y Versionado)

### Capa de Persistencia Desacoplada (`src/storage/`)
- Creado `src/storage/preferencesStorage.js` para la gestión aislada, atómica y ligera de preferencias del usuario (`labquest_25d_v1_settings`), desacoplado de las vistas y del estado químico.
- Creado `src/storage/experimentSchema.js` con el esquema canónico `v1` para experimentos, validador exhaustivo `validateExperimentRecord`, detector de registros antiguos `isLegacyRecord`, migrador resiliente `migrateExperimentRecord` y constructor canónico de sobres congelados `createExperimentEnvelope`.
- Creado `src/storage/experimentStorage.js` con el repositorio estructurado `createExperimentRepository`, operaciones CRUD transaccionales, métricas de cuota de almacenamiento, aislamiento en cuarentena de registros corruptos o incompatibles y exportación/importación JSON.
- Creado `src/storage/index.js` como barril y exportación pública de la API de almacenamiento.

### Separación de Preferencias y Cuarentena de Registros Corruptos
- Separación física e inviolable en claves dedicadas de `localStorage`: las preferencias de usuario jamás contaminan ni son sobrescritas por los experimentos guardados.
- Cuarentena estricta de registros corruptos: registros mal formados, dañados o incompletos son aislados automáticamente en `quarantined[]` sin borrado silencioso jamás. En `#saved` se muestra un contenedor arcade de advertencia con motivo del fallo, visor de datos crudos y descarte manual asistido.

### Trazabilidad Científica Multidimensional y Versionado
- Registro de 4 dimensiones de versionado por experimento: versión de motor (`engineVersion`), versión de catálogo de reactivos (`catalogVersion`), versión de reglas de reacción (`rulesetVersion`) y versión de esquema (`schemaVersion`).
- Detección de discrepancias de reglas: insignia de advertencia visual si las reglas químicas han evolucionado desde la fecha en que se evaluó el experimento, preservando la honestidad científica y reproducibilidad histórica.

### Flujo CRUD Completo y Restauración Sagrada en el Laboratorio
- Creación de instantáneas inmutables a partir del estado de `#lab` con nombre personalizado, fecha ISO, composición de recipientes, masa, volumen, condiciones térmicas ($T\text{ }^\circ\text{C}$), tiempo virtual ($t\text{ s}$), pH, observaciones y resultado de reacción.
- Restauración pura e inmutable `applyRestoreExperimentState(currentLabState, savedExperiment)` en `src/state/labModel.js` que hidrata con precisión matemática los recipientes, masas ($\Delta m = 0\text{ g}$), volúmenes, componentes y condiciones en `#lab`.
- Duplicación atómica con nuevo ID estable, sufijo `(Copia)` y trazabilidad de origen (`duplicatedFromId`).
- Eliminación con diálogo de confirmación accesible.
- Exportación e importación JSON canónica de experimentos individuales o colecciones completas.

### Interfaz Bitácora Neo-Vintage Arcade Ink (`#saved`)
- Panel de telemetría de almacenamiento: número de experimentos guardados, conteo de registros en cuarentena y uso de cuota en KB.
- Buscador en tiempo real por título, ID y observaciones.
- Filtros por estado (todos, con reacción, sin reacción).
- Acciones directas por tarjeta (Restaurar en laboratorio, Duplicar, Exportar, Eliminar) con áreas táctiles $\ge 44\times 44\text{ px}$.
- 0 px de desbordamiento horizontal en escritorio (`1280×800`) y móvil (`390×844`).

### Verificación Automatizada Completa
- `python scripts/check_build.py` verificado con código de salida 0 (63 archivos, 49 módulos ES válidos, 12 colores canónicos, sin duplicados en raíz).
- **68/68 pruebas automatizadas (`T01`–`T68`) aprobadas al 100%** en Microsoft Edge Headless tanto en Escritorio (`1280×800`) como en Móvil (`390×844`).

## [0.11.0-phase11] — 2026-10-19 (Fase 11: Tabla Periódica y Herramientas Educativas)

### Tabla Periódica Interactiva de los 118 Elementos Químicos (`src/tools/periodicTableData.js` y `src/plugins/periodicTablePlugin.js`)
- Creado `src/tools/periodicTableData.js` con el catálogo completo de los 118 elementos químicos estructurados conforme al estándar IUPAC/CIAAW 2021.
- Pesos atómicos estándar verificados sin redondeos prematuros y números másicos entre corchetes para elementos sintéticos/radioactivos sin isótopos estables.
- Motor de consulta y filtrado cruzado `queryElements` con búsqueda textual por símbolo químico, nombre (español e inglés) y número atómico $Z$, más filtrado combinado por categoría, bloque orbital ($s, p, d, f$), estado de agregación a 20 °C (sólido, líquido, gas) y estado de verificación.
- Ficha técnica completa con unidades explícitas y rigurosa prohibición de ceros silenciosos (`value: null` estricto en propiedades no determinadas).
- Comparador interactivo lado a lado de dos elementos químicos cualesquiera con métricas de contraste.
- Plugin interactivo `periodic_table_explorer` con diseño 100 % responsive (Escritorio `1280×800` y Móvil `390×844`, 0 px overflow) y áreas táctiles $\ge 44\times 44\text{ px}$.

### Balanceador Analítico de Ecuaciones Químicas (`src/tools/equationSolver.js` y `src/plugins/equationBalancerToolPlugin.js`)
- Creado `src/tools/equationSolver.js` con parser determinista de fórmulas químicas complejas, conteo de átomos por elemento con grupos entre paréntesis y verificación de conservación de carga iónica neta.
- Solucionador algebraico determinista mediante eliminación de Gauss-Jordan sobre fracciones racionales exactas ($\mathbb{Q}$), garantizando los coeficientes enteros positivos mínimos sin métodos estocásticos ni tanteo aleatorio.
- Rechazo y diagnóstico claro de sintaxis errónea (`MALFORMED_FORMULA`), ecuaciones incompletas (`EMPTY_MEMBERS`) y elementos no conservados (`UNCONSERVED_ELEMENTS`).
- Plugin `analytical_equation_balancer` con presets rápidos verificados, entrada libre de ecuaciones, explicación paso a paso y tabla de auditoría átomo por átomo.

### Simulador Cuantitativo de Titulación Ácido-Base (`src/tools/titrationEngine.js` y `src/plugins/titrationPlugin.js`)
- Creado `src/tools/titrationEngine.js` con modelado analítico de valoración ácido-base:
  1. Ácido fuerte + base fuerte: $\text{HCl} + \text{NaOH} \rightarrow \text{NaCl} + \text{H}_2\text{O}$ ($V_{eq} = 25.0\text{ mL}$, $\text{pH}_{eq} = 7.00$).
  2. Ácido débil + base fuerte: $\text{CH}_3\text{COOH} + \text{NaOH} \rightarrow \text{CH}_3\text{COONa} + \text{H}_2\text{O}$ ($K_a = 1.8\times 10^{-5}$, $\text{p}K_a = 4.74$, $\text{pH}_{eq} = 8.72$).
- Cálculo analítico exacto de volumen de equivalencia ($V_{eq} = \frac{C_a V_a \nu_a}{C_b \nu_b}$).
- Generador de curva teórica sigmoidea de pH con trazado SVG dinámico (`pathD`) y cursor dinámico.
- Viraje cromático continuo en el matraz (fenolftaleína e indicador universal de Yamada).
- Declaración explícita de supuestos teóricos (disolución acuosa ideal, coeficientes de actividad unitarios $\gamma_i \approx 1$, temperatura a 25 °C con $K_w = 1.0\times 10^{-14}$) y limitaciones del modelo físico-químico.
- Plugin `acid_base_titration_simulator` con adición de alícuotas graduadas (+0.5 mL, +1.0 mL, +5.0 mL, salto directo a $V_{eq}$ y reset de bureta).

### Marcha Analítica Cualitativa de Sales y Retos (`src/tools/saltAnalysisEngine.js` y `src/plugins/saltAnalysisPlugin.js`)
- Creado `src/tools/saltAnalysisEngine.js` con marcha cualitativa estructurada en 4 ensayos diagnósticos:
  1. Ensayo a la llama (emisión atómica cuántica de $\text{Na}^+$ `#F5D033`, $\text{Cu}^{2+}$ `#00F0FF`, $\text{K}^+$ `#B48EAD`).
  2. Ensayo con $\text{AgNO}_3$ (precipitación de haluros $\text{AgCl}\downarrow$).
  3. Ensayo ácido con $\text{HCl}$ (desprendimiento efervescente de $\text{CO}_2\uparrow$).
  4. Ensayo con $\text{NaOH}$ (precipitación de hidróxidos metálicos $\text{Cu(OH)}_2\downarrow$).
- Catálogo de sales inorgánicas verificadas ($\text{NaCl}$, $\text{CuSO}_4$, $\text{NaHCO}_3$, $\text{KCl}$, $\text{ZnCl}_2$, $\text{AgNO}_3$).
- Generador determinista de muestras incógnitas anónimas y evaluador de hipótesis y deducciones estudiantiles.
- Plugin `qualitative_salt_analyzer` con modos de exploración guiada y modo reto interactivo.

### Preservación Sagrada del Estado del Laboratorio y Auditoría de Recursos
- Montar, utilizar, pausar o cerrar cualquiera de las herramientas educativas preserva de forma inmutable el estado de `#lab`: masa inalterada ($\Delta m = 0\text{ g}$, $\Delta m < 10^{-12}\text{ g}$), volumen exacto ($\Delta V = 0\text{ mL}$), temperatura, pH, componentes e historial de acciones del laboratorio intactos.
- Limpieza estricta de recursos al desmontar cada herramienta: exactamente **0 listeners huérfanos, 0 timers residuales y 0 animaciones activas**.

### Integración en UI, Galería de Herramientas y Pruebas Automatizadas
- Vista `#tools` enriquecida con botones dedicados de lanzamiento para las 4 herramientas educativas.
- Agregadas pruebas `T57` a `T62` en `src/tests/testSuites.js`, alcanzando **62/62 pruebas aprobadas (100 % PASS)** en Microsoft Edge Headless (1280×800 y 390×844) con 0 errores y 0 px overflow.
- Verificador estático `scripts/check_build.py` actualizado a 59 archivos y 45 módulos ES válidos (PASS).

---

## [0.10.0-phase10] — 2026-10-19 (Fase 10: Sistema de Plugins Internos y Minijuegos)

### Gestor y Contrato Declarativo de Plugins (`src/plugins/pluginManager.js`)
- Creado `src/plugins/pluginManager.js` que implementa el gestor de plugins internos desacoplado (`PluginManager`), validación de contrato estricto (`validatePluginContract`) y bus de eventos aislado (`PluginEventBus`).
- Contrato estándar para módulos: `id`, `name`, `version`, `category` (`minigame`, `diagnostic`, `tool`), `description`, `dependencies` y `lifecycle` (`init`, `mount`, `pause`, `resume`, `reset`, `unmount`).
- Detección rigurosa de identificadores duplicados (`DUPLICATE_PLUGIN_ID`) y rechazo de módulos con dependencias ausentes (`MISSING_DEPENDENCIES`).

### Sandbox con Resource Tracker y Cero Fugas de Memoria
- Contexto seguro de plugin (`createPluginContext`) que inyecta un rastreador auditable de recursos (`ResourceTracker`).
- Intercepción y tracking de `addEventListener`, `setTimeout`, `setInterval` y `requestAnimationFrame`.
- Limpieza automática garantizada al desmontar: auditable con **exactamente 0 listeners, 0 timers y 0 animaciones huérfanas**.

### Error Boundary y Aislamiento de Fallos por Módulo
- Protección contra excepciones durante cualquier fase del ciclo de vida de un módulo (`mount`, `pause`, `resume`, `reset`, `unmount`).
- Un fallo o error de ejecución dentro de un plugin no propaga excepciones a la aplicación principal ni corrompe el store: el módulo pasa a estado `errored`, mostrando una advertencia accesible con opción de desmonte seguro.

### Preservación Sagrada del Estado del Laboratorio
- El estado de la mesa de laboratorio (`#lab`) permanece 100 % desacoplado de los minijuegos.
- Abrir un minijuego, jugar, pausar, reiniciar, salir o sufrir un error dentro de él preserva de manera exacta e inmutable la masa ($\Delta m = 0\text{ g}$, $\Delta m < 10^{-12}\text{ g}$), el volumen ($\Delta V = 0\text{ mL}$), la temperatura, el pH, los componentes y el historial de acciones del laboratorio.

### Minijuego Arcade Completo de Balanceo Químico (`src/plugins/equationBalancerPlugin.js`)
- Implementado el minijuego `arcade_equation_balancer` con 5 retos químicos declarativos balanceados:
  1. Síntesis de agua: $2\text{H}_2 + \text{O}_2 \rightarrow 2\text{H}_2\text{O}$
  2. Combustión de metano: $\text{CH}_4 + 2\text{O}_2 \rightarrow \text{CO}_2 + 2\text{H}_2\text{O}$
  3. Síntesis de amoníaco (Haber-Bosch): $\text{N}_2 + 3\text{H}_2 \rightarrow 2\text{NH}_3$
  4. Neutralización ácido-base: $2\text{HCl} + \text{Ca(OH)}_2 \rightarrow \text{CaCl}_2 + 2\text{H}_2\text{O}$
  5. Descomposición de peróxido: $2\text{H}_2\text{O}_2 \rightarrow 2\text{H}_2\text{O} + \text{O}_2$
- Evaluador determinista de coeficientes atómicos `evaluateEquationCoefficients(challenge, coefficients)`.
- Gabinete arcade con estética Neo-Vintage Arcade Ink (`#F4EFE6` / `#1C1B18` con acentos neón `#00F0FF`, `#FF1E8E`, `#FFEE00`), puntuación retro, contador de racha, controles táctiles (+ / -) accesibles ($\ge 44\times 44\text{ px}$), pausa, reanudación, reinicio y salida limpia.

### Módulos de Diagnóstico y Casos Límite (`src/plugins/diagnosticPlugin.js`)
- Creados `diagnostic_probe` (telemetría y health-check), `faulty_mount_plugin` (para validación de Error Boundary) y `missingDependencySamplePlugin` (para validación de bloqueo de dependencias).

### Integración en UI, Galería de Herramientas y Pruebas Automatizadas
- Vista `#tools` enriquecida con galería arcade de plugins, filtro por categorías e invocación interactiva de minijuegos.
- Botón `#btn-open-minigames` en la barra de herramientas de `#lab` activo con navegación directa a la galería.
- Creado `src/plugins/index.js` como punto de entrada de la capa de plugins.
- Agregadas pruebas `T51` a `T56` en `src/tests/testSuites.js`, alcanzando **56/56 pruebas aprobadas (100 % PASS)** en Microsoft Edge Headless (1280×800 y 390×844) con 0 errores y 0 px overflow.
- Verificador estático `scripts/check_build.py` actualizado a 50 archivos y 36 módulos ES válidos (PASS).

---

## [0.9.0-phase9] — 2026-10-19 (Fase 9: Instrumentos, Ensayo de Llama y Gases)

### Registro y Contrato Común de Instrumentos (`src/lab/instrumentRegistry.js`)
- Creado `src/lab/instrumentRegistry.js` definiendo el contrato común formal que todo instrumento debe implementar: `id`, `nameEs/En`, `descriptionEs/En`, `category`, `usageConditions`, `availableActions`, `initialState`, `validate()`, `execute()`, `cancel()`, `visualAssets`, `educationalNotes`, `testSpec`.
- Función de validación de contrato `validateInstrumentContract` con informe detallado `{ valid, errors }`, asegurando que instrumentos incompletos o mal estructurados sean rechazados.
- Implementación de los 5 instrumentos modulares:
  1. `ph_meter`: Sonda electroquímica sumergible con compensación PT100.
  2. `indicator_dropper`: Gotero dosificador calibrado (1 gota ≈ 0.05 mL) para fenolftaleína o indicador universal.
  3. `bunsen_burner`: Mechero Bunsen regulable (llama azul no luminosa ~950 °C vs. amarilla luminosa ~450 °C) con efecto térmico colateral `set_temperature`.
  4. `flame_tester`: Asa de platino para impregnación, calcinación y excitación atómica en zona no luminosa.
  5. `gas_collector_tester`: Campana invertida para captación de gases desprendidos y prueba virtual de la astilla/llama.
- Ciclo de vida desacoplado: selección (`selectInstrument`), ejecución (`executeInstrumentAction`), cancelación (`cancelInstrument`) y cierre (`closeInstrument`).
- Invarianza estricta de masa: las operaciones de instrumentos conservan la masa de los recipientes a nivel IEEE-754 ($\Delta m < 10^{-12}\text{ g}$).

### Espectroscopia Cuántica vs. Combustión en Ensayo de Llama (`src/chemistry/flameEmissionData.js`)
- Creado `src/chemistry/flameEmissionData.js` con perfiles espectrales de emisión verificados: Sodio ($\text{Na}^+$, doblete D 589.0 nm, amarillo `#FFEE00`), Cobre ($\text{Cu}^{2+}$, bandas verdes 510.5 nm, verde esmeralda `#00E676`), Potasio ($\text{K}^+$, 766.5 nm, violeta `#B388FF`) y especies sin emisión visible diagnóstica ($\text{Zn}^{2+}$, incoloro).
- Resolución determinista `resolveVesselFlameEmission(vessel)` basada en la presencia de cationes en la disolución.
- Descargo cuántico explícito (`FLAME_TEST_EDUCATIONAL_DISCLAIMER`): aclara que la coloración es debida a excitación térmica y posterior desexcitación radiativa cuántica ($\Delta E = h\nu = \frac{hc}{\lambda}$), y **NO es una reacción de combustión**.

### Reconocimiento Virtual de Gases y Seguridad Pedagógica (`src/chemistry/gasTestingData.js`)
- Creado `src/chemistry/gasTestingData.js` distinguiendo gases combustibles ($\text{H}_2\uparrow$) de gases incombustibles/extintores ($\text{CO}_2\uparrow$).
- Detección de gases desprendidos en el recipiente activo `resolveAvailableVesselGases(vessel)`.
- Evaluación virtual de la astilla incandescente `evaluateVirtualSplintTest`: ignición rápida con pop detonante audible para $\text{H}_2$ y sofocación instantánea para $\text{CO}_2$.
- Advertencia estricta de seguridad didáctica (`GAS_SAFETY_DISCLAIMER`): prohibición de ensayos no homologados en el mundo real.

### Regla Redox Metal Activo + Ácido en el Catálogo (`src/chemistry/reactionData.js`, `catalogData.js`)
- Incorporada la regla declarativa `rxn_metal_acid_zn_hcl`: $\text{Zn(s)} + 2\text{HCl(aq)} \rightarrow \text{ZnCl}_2\text{(aq)} + \text{H}_2\text{(g)}\uparrow$.
- Añadidas sustancias trazables $\text{H}_2$ (gas) y $\text{ZnCl}_2$ (sal con presentaciones en gránulos y disolución acuosa 0.50 M) validadas contra el esquema.

### Integración en UI, Escenario 2.5D y Pruebas Automatizadas (`src/ui/views.js`, `src/visuals/stage25d.js`, `src/tests/testSuites.js`)
- Desbloqueo interactivo en la vista `#lab` de los botones `#btn-bunsen-burner`, `#btn-flame-test`, `#btn-tool-ph-meter`, `#btn-tool-indicator-dropper`, `#btn-tool-gas-test`, manteniendo bloqueado `#btn-plugins-locked` (Fase 10).
- Panel interactivo `#lab-active-instrument-panel` con controles accesibles ($\ge 44\times 44\text{ px}$).
- Renderizado de llama azul y amarilla (`#svg-bunsen-flame`) en el escenario 2.5D SVG e indicador HUD en tiempo real.
- Incorporadas pruebas `T45` a `T50`, alcanzando **50/50 pruebas superadas (100 % PASS)** en Microsoft Edge Headless (Escritorio `1280×800` y Móvil `390×844`) con 0 errores runtime y 0 px overflow.

---

## [0.8.0-phase8] — 2026-10-19 (Fase 8: Temperatura, Tiempo, pH, Indicadores y Solubilidad)

### Submódulo Térmico y Sensor PT100 (`src/chemistry/temperatureModel.js`)
- Creado `src/chemistry/temperatureModel.js` con rango operativo seguro documentado (0.0 °C a 100.0 °C) y límites absolutos del simulador (-20.0 °C a 150.0 °C, `TEMPERATURE_LIMITS`).
- Distinción física entre temperatura simulada (objetivo) y lectura medida mediante sensor industrial simulado PT100 (`simulateTemperatureMeasurement`, precisión $\pm 0.1\text{ }^\circ\text{C}$).
- Detección de cambios de fase física del disolvente a 1 atm (congelación $T \le 0\text{ }^\circ\text{C}$ y ebullición $T \ge 100\text{ }^\circ\text{C}$).
- Registro estructurado e inmutable del historial térmico (`createThermalHistoryEntry`) con deltas exactos y causa documentada.
- Verificación de condiciones de activación térmica (`isTemperatureInRange`) para futuras reacciones dependientes de temperatura.

### Reloj Virtual Desacoplado de la Interfaz (`src/state/virtualClock.js`)
- Creado `src/state/virtualClock.js` con velocidades soportadas: 0× (pausa), 0.5× (ralentización), 1× (normal), 2× y 4× (aceleración).
- Acumulador determinista de tiempo virtual en segundos y formateo estándar `mm:ss.s` (`formatVirtualTime`).
- Garantía matemática de desacoplamiento: pausar, acelerar o ralentizar el reloj virtual jamás altera las animaciones CSS de la UI ni re-ignita reacciones sobre estados químicos estáticos.

### Cálculo Científico de pH y Prohibición de Medias Aritméticas (`src/chemistry/phEngine.js`)
- Creado `src/chemistry/phEngine.js` deduciendo el pH estricto a partir de la concentración molar efectiva de $[\text{H}^+]$ y $[\text{OH}^-]$ remanente tras neutralización estequiométrica previa ($K_w = 1.0 \times 10^{-14}$).
- **Prohibición absoluta de medias aritméticas de pH:** el pH nunca se promedia aritméticamente; se calcula mediante $\text{pH} = -\log_{10}[\text{H}^+]$ o $\text{pH} = 14 + \log_{10}[\text{OH}^-]$.
- Manejo riguroso de medios no acuosos o anhidros (`status: "not_applicable"`, `value: null`) y agua pura neutra ($\text{pH } 7.00$).
- Historial inmutable de transiciones de pH (`recordPhTransition`) registrando el estado antes/después y la causa.

### Viraje Cromático Continuo de Indicadores (`src/chemistry/indicatorData.js`)
- Creado `src/chemistry/indicatorData.js` con perfiles espectrales para fenolftaleína (incoloro a fucsia `#FF1E8E` en $\text{pH } 8.2\text{--}10.0$) e indicador universal (escala continua 1–14 de Yamada).
- Interpolación cromática RGB pura (`interpolateColorHex`, `getIndicatorColorForPh`) y gradiente espectral canónico `getPhScaleGradientCss()`.
- Determinación dinámica del color dominante del líquido del recipiente (`resolveVesselIndicatorAppearance`) cuando hay sustancias indicadoras presentes.

### Dinámica de Solubilidad y Curvas $S(T)$ (`src/chemistry/solubilityEngine.js`)
- Creado `src/chemistry/solubilityEngine.js` con curvas tabuladas de solubilidad en función de la temperatura para $\text{NaCl}$, $\text{NaHCO}_3$, $\text{CuSO}_4$, $\text{NaOH}$ y sales insolubles ($\text{AgCl}$, $K_{sp} = 1.8 \times 10^{-10}$).
- Cálculo determinista del balance de masa disuelta vs. sedimento en fondo (`evaluateVesselSolubility`), excluyendo al disolvente agua de los solutos disueltos.
- Redisolución térmica determinista al calentar o por dilución al añadir disolvente.

### Integración en UI, Estado y Pruebas Automatizadas (`src/ui/views.js`, `src/state/labModel.js`, `src/tests/testSuites.js`)
- Añadidos en `#lab` los controles de termostato (`#btn-temp-minus`, `#btn-temp-reset`, `#btn-temp-plus`), botones de reloj virtual (`#btn-clock-0x` a `#btn-clock-4x`), panel de escala de pH 0–14 con aguja indicadora (`#lab-ph-scale-track`, `#lab-ph-scale-needle`), panel de solubilidad (`#lab-solubility-panel`) y telemetría en vivo actualizada.
- Mantenido el bloqueo honesto de instrumentos de Fase 9 (mechero Bunsen `#btn-heat-locked` y ensayo de llama `#btn-flame-locked`).
- Añadidas las pruebas `T39` a `T44`, alcanzando **44/44 pruebas aprobadas al 100 %** en Microsoft Edge Headless (`1280×800` y `390×844`) con 0 errores de ejecución.

---

## [0.7.0-phase7] — 2026-10-19 (Fase 7: Cantidades, Unidades y Concentraciones)

### Subsistema de Metrología y Conversión Dimensional (`src/chemistry/unitSystem.js`)
- Creado `src/chemistry/unitSystem.js` con soporte riguroso para magnitudes científicas: Masa (`mg`, `g`, `kg`), Volumen (`mL`, `L`, `drops`), Cantidad de sustancia (`mmol`, `mol`) y Concentración molar (`M`, `mol/L`).
- Implementado conversor de unidades intra-magnitud con factores exactos (`convertUnit`) y rechazo categórico de conversiones cruzadas incompatibles (`areUnitsDimensionallyCompatible`, arrojando error dimensional controlado `INCOMPATIBLE_DIMENSIONS`).
- Separación conceptual estricta entre cantidad de sustancia y concentración molar ($n = C \times V_{\text{L}}$).
- Cálculo determinista de moles a partir de masa ($n = m / M$) y de volumen + concentración molar ($n = C \times V_{\text{L}}$) únicamente cuando las propiedades han sido verificadas en el catálogo (`usableForCriticalCalculations: true`).
- Prohibición taxativa de propiedades inventadas: si una propiedad física (densidad $\rho$, masa molar $M$) es `unknown`, `not_applicable` o `pending_review` (ej. en mezclas complejas o `universal_indicator`), el sistema no inventa densidades fijas de $1.0\text{ g/mL}$ ni masas molares arbitrarias, asignando explícitamente `status: 'unknown'`.
- Trazabilidad explícita del origen de cada magnitud mediante etiquetas de procedencia (`provenance: 'input' | 'calculated' | 'approximated'`).

### Integración Cuantitativa en Modelo de Laboratorio y Motor Químico (`src/state/labModel.js`, `src/chemistry/reactionEngine.js`)
- Ampliado `VALID_DOSING_UNITS` en `src/state/labModel.js` para admitir `mg`, `g`, `kg`, `drops`, `mL`, `L`, `mmol` y `mol` según compatibilidad estricta con la presentación física de la sustancia (`getCompatibleUnitsForPresentation`).
- Eliminación de redondeos prematuros (`round4` / `round8` / `round6`) en cálculos intermedios de volumen ocupado, masa acumulada y proporciones en el estado interno (`labModel.js`) y en el balance estequiométrico del motor (`reactionEngine.js`), manteniendo la precisión nativa de coma flotante IEEE-754.
- La conservación de masa en reacciones químicas alcanza ahora una precisión extrema con $\Delta m < 10^{-12}\text{ g}$ (superando ampliamente el criterio de aceptación $\Delta m < 10^{-6}\text{ g}$), garantizando estabilidad numérica aun dosificando sólidos reactivos en micro/miligramos (`mg`).
- Normalizado el inventario del motor químico (`normalizeVesselInventory`) para consumir directamente moles calculados y admitir reactivos dosificados en `mmol` o `mol`.

### Desglose Cuantitativo Educativo y Formateo en Presentación (`src/ui/views.js`, `src/i18n/messages.js`)
- Creado el panel didáctico interactivo `#lab-quantitative-breakdown` en la vista `#lab`, mostrando un desglose transparente paso a paso de cada adición: fórmula aplicada ($n = m / M$, $n = C \times V$), valores de entrada, propiedades de referencia y moles resultantes, con insignias de procedencia (`data-provenance`).
- Incorporado el desglose estequiométrico de reacción: avance ($\xi$), reactivo limitante, moles consumidos/producidos y confirmación de balance de masa $\Delta m < 10^{-6}\text{ g}$.
- Centralizado el formateo visual con cifras significativas adaptadas (`formatQuantityForDisplay`) exclusivamente en la capa de vista (`#telemetry-volume`, `#telemetry-mass`, lista de componentes e historial), protegiendo el estado interno de truncamientos destructivos.
- Añadidas traducciones completas en español e inglés para todas las unidades y textos explicativos de metrología en `src/i18n/messages.js`.

### Pruebas Automatizadas y Verificación Continua (`src/tests/testSuites.js`)
- Añadidas las pruebas `T33` a `T38` cubriendo conversiones dimensionales, cálculo estricto de moles con procedencia, prohibición de propiedades inventadas en indicadores, integración cuantitativa en motor de reacciones sin redondeo previo, renderizado de desglose didáctico en UI y ergonomía responsive en escritorio y móvil.
- **38/38 pruebas aprobadas al 100 %** en Microsoft Edge Headless (`1280×800` y `390×844`) con 0 errores de ejecución.

---

## [0.6.0-phase6] — 2026-10-19 (Fase 6: Eventos Visuales y Presentación de Resultados)

### Visuales de Reacción Deterministas y Desacoplados (`src/visuals/reactionVisuals.js`, `src/visuals/stage25d.js`)
- Creado `src/visuals/reactionVisuals.js` con derivación pura y determinista de eventos visuales (`deriveVisualReactionEvents`) a partir del resultado estructurado del motor químico (Fase 5), garantizando desacoplamiento estricto sin mutar el estado químico.
- Implementado generador procedimental de burbujas de efervescencia (`CO₂↑`) con estallido de espuma en menisco (`.reaction-bubbles-group`, `.reaction-bubbles-residual`) y semillas deterministas inmutables (`DETERMINISTIC_BUBBLE_SEEDS`).
- Implementado modelado de precipitado insoluble (`AgCl↓`) con enturbiamiento opalescente coloidal (`.reaction-turbidity-layer`), copos en suspensión (`.reaction-precipitate-flakes`) y capa de sedimento en el fondo del recipiente (`.reaction-sediment-group`).
- Implementados sensores e insignias retroiluminadas tipo HUD arcade (`renderStageHudReactionBadges`): `#hud-sensor-thermal` (exotérmica $\Delta\text{H}^\circ < 0$ / endotérmica), `#hud-sensor-ph` (neutralización), `#hud-sensor-precipitate` (sedimento sólido con subíndices formateados), `#hud-sensor-gas` (efervescencia de gas con subíndices) y `#hud-sensor-nochange` (sin cambio visible para mezclas inertes o disoluciones físicas).
- Actualizado `src/visuals/stage25d.js` para inyectar dinámicamente `renderVesselReactionSvg` en los recortes SVG de los recipientes (`beakerClip`, `erlenmeyerClip`, `tube1Clip`) y superponer las insignias de telemetría en el HUD arcade.

### Máquina de Estados de Reproducción Pura en Modelo y Store (`src/state/labModel.js`, `src/state/store.js`, `src/lab/index.js`)
- Creadas funciones de transición de estado inmutables (`deepFreeze`) en `src/state/labModel.js`: `applyStartReactionPlayback`, `applyUpdateReactionProgress`, `applyPauseReactionPlayback`, `applyResumeReactionPlayback`, `applySkipReactionPlayback` y `applyCancelReactionPlayback` con estados formales `idle`, `running`, `paused`, `completed` y `cancelled`.
- Integrada la máquina de estados en `src/state/store.js` con bucle de animación gobernado (`startPlaybackLoop`, `stopPlaybackTimer`) mediante `requestAnimationFrame` determinista.
- Garantía matemática de desacoplamiento: pausar, saltar al final o cancelar la animación mantiene exactamente idénticos los componentes, masa, moles y volúmenes de los recipientes.
- Modo de calidad visual reducida (`visualQuality === 'low'` / `reducedMotion`): salto inmediato a `completed` sin bucle de partículas ni pérdida de precisión química.

### Controles Interactivos de Reproducción y Panel Educativo Enriquecido (`src/ui/views.js`, `src/app.js`, `styles/components.css`)
- Añadida la barra interactiva de reproducción `#lab-reaction-playback` con indicador de progreso `#reaction-progress-fill` y botones de control accesibles ($\ge 44\times 44\text{ px}$): `#btn-reaction-pause`, `#btn-reaction-skip` y `#btn-reaction-cancel`.
- Ampliado el panel educativo `#lab-reaction-details`: visualización estequiométrica, ecuación molecular e iónica neta, reactivo limitante, balance de masa verificado ($\Delta m < 10^{-6}\text{ g}$), notas descriptivas de fenómenos observables y descargo pedagógico honesto (`#lab-reaction-disclaimer`).
- Tratamiento explícito de mezclas inertes o disoluciones físicas sin cambio macroscópico observable (`#lab-no-visible-change-note`), evitando efectos de partículas engañosos.

### Pruebas Automatizadas y Verificación Continua (`src/tests/testSuites.js`)
- Añadidas las pruebas `T27` a `T32` cubriendo: eventos de neutralización (térmico y pH), precipitación (sedimento y turbidez), efervescencia (burbujas SVG y sensor de gas), ausencia honesta de cambio visible en mezclas inertes, controles de reproducción interactivos y modo de calidad baja.
- **32/32 pruebas aprobadas al 100 %** en Microsoft Edge Headless (`1280×800` y `390×844`) con 0 errores de ejecución.

---

## [0.5.0-phase5] — 2026-10-19 (Fase 5: Motor de Reacciones Basado en Datos)

### Núcleo de Fórmulas y Validación de Balance (`src/chemistry/formulaUtils.js`, `src/chemistry/reactionSchema.js`)
- Creado `src/chemistry/formulaUtils.js` con parser determinista de fórmulas químicas (`parseFormula`), tabla periódica de pesos atómicos estándar IUPAC 2021 (`ATOMIC_WEIGHTS`) y calculadora de masa molar (`computeMolarMass`), asegurando conservación estricta de masa ($\Delta m < 10^{-6}\text{ g}$).
- Creado `src/chemistry/reactionSchema.js` con validador declarativo de reglas (`validateReactionRule`, `validateReactionRuleset`), verificador estricto de balance atómico por elemento, balance de carga eléctrica y conservación de masa (`checkEquationBalance`), y formateador determinista de ecuaciones moleculares e iónicas netas (`formatEquation`).

### Catálogo de Reglas y Motor Estequiométrico Determinista (`src/chemistry/reactionData.js`, `src/chemistry/reactionEngine.js`, `src/chemistry/index.js`)
- Creado `src/chemistry/reactionData.js` con 4 reglas declarativas verificadas (`1.0.0-phase5`): neutralización ácido fuerte–base fuerte ($\text{HCl} + \text{NaOH}$), neutralización asimétrica ($\text{H}_2\text{SO}_4 + 2\text{NaOH}$), precipitación insoluble ($\text{AgNO}_3 + \text{NaCl}$) y ácido–carbonato ($\text{HCl} + \text{NaHCO}_3$), con trazabilidad bibliográfica (NBS / Atkins / Vogel) y nivel de confianza `high`.
- Creado `src/chemistry/reactionEngine.js` con normalización de inventario a moles exactos (`normalizeVesselInventory`), ordenación determinista de candidatos (`priority` DESC, especificidad DESC, ID ASC), verificación de condiciones de activación (temperatura, presión, medio acuoso, compatibilidad de fase, umbral mínimo de moles), cálculo exacto de reactivo limitante, avance de reacción ($\xi$), reactivos en exceso, productos formados y auditoría de balance de masa.
- Implementada prevención de re-ignición estática idéntica mediante firmas post-reacción (`already_evaluated`), evitando bucles o consumos repetidos espurios.
- Clasificación rigurosa de transformaciones: `chemical_reaction`, `physical_dissolution` (ej. $\text{H}_2\text{O} + \text{NaCl(s)}$), `inert_mixture`, `conditions_not_met`, `insufficient_reagents`, `already_evaluated` y `empty_vessel`.

### Integración en Estado, UI y Pruebas Automatizadas (`src/state/`, `src/ui/`, `src/app.js`, `src/tests/testSuites.js`)
- Conectado el motor al modelo de estado (`applyReactionEvaluation` en `labModel.js`) y al store (`runVesselReaction`, `setAmbientConditions`).
- Activado el botón `#btn-run-reaction` en `#lab`, manteniendo bloqueados honestamente el mechero (Fase 8–9) y el ensayo de llama (Fase 9).
- Añadido el bloque interactivo `#lab-reaction-details` con badge de clasificación, ecuación molecular e iónica neta, reactivo limitante, auditoría de balance de masa con confirmación `OK` y observables.
- Ampliada la suite `src/tests/testSuites.js` con las pruebas `T21` a `T26`, alcanzando **26/26 pruebas aprobadas al 100 %** en Microsoft Edge Headless (`1280×800` escritorio y `390×844` móvil) con `0` errores de runtime.

---

## [0.4.0-phase4] — 2026-10-18 (Fase 4: Estado del Laboratorio y Recipientes)

### Modelo de Estado del Laboratorio y Recipientes (`src/state/labModel.js`, `src/state/store.js`, `src/lab/index.js`)
- Creado `src/state/labModel.js` con el modelo inmutable (`deepFreeze`) de experimento activo (`experimentId`, `experimentName`, `ambientConditions`, `additions`, `actionHistory`, `result`) y de recipientes de la mesa (`beaker_250` [250 mL], `erlenmeyer_150` [150 mL], `test_tube_1` [50 mL]).
- Implementado `validateAdditionRequest` y `applySubstanceAddition` con validación estricta de campos vacíos (`EMPTY_AMOUNT`), entradas con letras (`INVALID_AMOUNT_VALUE`), cantidades cero o negativas (`NON_POSITIVE_AMOUNT`), unidades incompatibles con la presentación física (`INCOMPATIBLE_UNIT_FOR_SUBSTANCE`) y desbordamiento de capacidad máxima (`VESSEL_CAPACITY_EXCEEDED`).
- Añadidas en `src/state/store.js` las operaciones `selectVessel`, `setExperimentName`, `updateDosingDraft`, `addSubstanceToVessel`, `partialDrainVessel`, `clearVessel` y `resetExperiment`, manteniendo la restricción de alcance de Fase 4 (actualización de composición física estática sin inventar reacciones químicas hasta la Fase 5).

### Interfaz del Laboratorio 2.5D y Pruebas Automatizadas (`src/ui/views.js`, `src/visuals/stage25d.js`, `src/app.js`, `src/tests/testSuites.js`)
- Actualizado `src/visuals/stage25d.js` para representar dinámicamente en SVG el nivel de llenado, menisco en tinta, color dominante y halo de selección de los 3 recipientes de la mesa.
- Actualizados `src/ui/views.js` y `src/app.js` con la estación de dosificación interactiva en `#lab`, el botón de envío de sustancia desde `#catalog` (`#btn-detail-add-vessel`), el panel de composición actual con proporciones porcentuales y el historial cronológico de adiciones y acciones.
- Ampliada la suite `src/tests/testSuites.js` con las pruebas `T16` a `T20` (**20/20 PASS** en escritorio `1280×800` y móvil `390×844` con `0` errores de runtime).

---

## [0.3.0-phase3] — 2026-10-18 (Fase 3: Modelo de Datos del Catálogo Químico)

### Modelo de Datos, Validador de Esquema y Catálogo Inicial (`src/chemistry/`)
- Creado `src/chemistry/catalogSchema.js` con validación formal de registros (`validateSubstanceRecord`, `validateCatalogCollection`, `validatePropertyDescriptor`, `isValidChemicalFormula`), separación conceptual estricta entre `element`, `compound`, `mixture`, `solution` e `indicator`, rechazo de instrumentos dentro del catálogo (`FORBIDDEN_INSTRUMENT_IN_CATALOG`), detección de IDs duplicados (`DUPLICATE_SUBSTANCE_ID`), prohibición de ceros silenciosos (`SILENT_DEFAULT_OR_NON_NULL_UNKNOWN`) y bloqueo de propiedades en `pending_review` para cálculos críticos (`usableForCriticalCalculations: false`).
- Creado `src/chemistry/catalogData.js` con 14 sustancias iniciales trazables (`h2o`, `hcl`, `h2so4`, `ch3cooh`, `naoh`, `nacl`, `nahco3`, `agno3`, `cuso4`, `zn`, `mg`, `co2`, `phenolphthalein`, `universal_indicator`), separando identidad química pura de presentaciones/disoluciones de laboratorio (`presentations[]`) y documentando fuentes científicas (`NIST`, `IUPAC`, `CRC Handbook`, `PubChem`, `Vogel's`).
- Creado `src/chemistry/catalogService.js` (`createCatalogRepository`, `querySubstances`, `registerDataRecords`, `isPropertyUsableForCriticalCalculation`) con búsqueda insensible a tildes y subíndices por nombre (`ES`/`EN`), fórmula, símbolo y sinónimo, filtrado combinado por categoría y estado de verificación, e inyección reactiva de nuevos registros de datos sin tocar la UI.

### Interfaz del Catálogo, Ficha Técnica y Pruebas (`src/ui/`, `src/tests/`)
- Actualizados `src/ui/views.js`, `src/app.js`, `src/state/store.js`, `src/visuals/inkArt.js` (`renderSubstanceVialArt`), `src/i18n/messages.js` y `styles/components.css` para renderizar la vista interactiva `#catalog` y la ficha técnica detallada 100 % adaptables en `1280×800` y `390×844`, manteniendo bloqueado el botón de añadir a recipiente hasta la Fase 4.
- Ampliada la suite `src/tests/testSuites.js` con las pruebas `T11` a `T15` (15/15 PASS en escritorio y móvil).

---

## [0.2.0-phase2] — 2026-10-18 (Fase 2: Sistema Visual Neo-Vintage Arcade Ink + Alineación de Roadmap)

### Corrección de Gobernanza y Documentación (Parte A)
- Eliminados los archivos duplicados sueltos en la raíz (`PROJECT_STATUS.md` y `CHANGELOG.md`); toda la documentación técnica reside exclusivamente dentro de `docs/`.
- Alineado `docs/ROADMAP.md` y `PHASE_ROADMAP` en `src/config/defaults.js` con el orden oficial inalterable de 15 fases (F0–F15), ubicando el modelo de datos del catálogo en la **Fase 3**, recipientes en la **Fase 4**, reacciones en la **Fase 5**, unidades y concentraciones en la **Fase 7**, temperatura/pH/solubilidad en la **Fase 8**, e instrumentos/llama/gases en la **Fase 9**.
- Creado `docs/MODULES.md` y actualizados `docs/PROJECT_STATUS.md`, `docs/ARCHITECTURE.md`, `docs/REQUIREMENTS.md`, `docs/TESTING.md` y `docs/DECISIONS.md`.

### Sistema Visual Neo-Vintage Arcade Ink (Parte B — Fase 2)
- Implementada y auditada la paleta canónica exacta de 12 colores en `styles/tokens.css` y `src/config/defaults.js` (`CANONICAL_PALETTE`): `#1C1B18`, `#F4EFE6`, `#F5D033`, `#E03C31`, `#8AB8CE`, `#74B743`, `#12092B`, `#1F1147`, `#FF1E8E`, `#00F0FF`, `#FF6B00`, `#FFEE00`.
- Creado el módulo `src/visuals/inkArt.js` con ilustraciones vectoriales SVG de trabajo (emblema de inicio, estante de reactivos sellado con `H₂O`, `HCl`, `NaOH` y `CuSO₄`, 4 iconos para herramientas/minijuegos y bitácora vacía), etiquetadas explícitamente como recursos de trabajo coherentes con la estética y no como arte definitivo.
- Ampliado `src/visuals/stage25d.js` con matraz Erlenmeyer de 150 mL, vaso graduado de 250 mL sobre trípode y mechero Bunsen apagado, gradilla con 3 tubos de ensayo, horizonte wireframe y nebulosa de semitono Ben-Day.
- Añadidos efectos selectivos reducibles/desactivables desde Configuración (`#cfg-crt`, `#cfg-aberration`, `#cfg-halftone`, `#cfg-quality`): scanlines CRT (`data-crt`), aberración cromática RGB selectiva en titulares HUD (`.arcade-glitch-title` con `data-aberration`), y trama semitono Ben-Day (`data-halftone`), garantizando que ningún texto, fórmula química (`H₂SO₄`) ni unidad (`°C`, `pH`, `mL`, `mol/L`) pierda nitidez.
- Diferenciados visual y programáticamente los estados `default`, `hover`, `focus`, `active` y `disabled` en botones y controles, e incorporado un panel de auditoría de paleta y estados en la vista de Ayuda (`help`).
- Ampliada la suite automatizada en `src/tests/testSuites.js` (`T01` a `T10`) y el verificador estático `scripts/check_build.py`.

---

## [0.1.0-phase1] — 2026-10-18 (Fase 1: Base Ejecutable y Arquitectura)
- Implementada la arquitectura modular en 13 módulos ES nativos bajo `src/` y 4 hojas de estilo en `styles/`.
- Implementada la navegación accesible entre las 7 vistas (`home`, `lab`, `catalog`, `tools`, `saved`, `help`, `settings`), store inmutable, persistencia en `localStorage`, i18n (`ES`/`EN`), límites de error y diseño 100 % responsive (Escritorio `1280×800` y Móvil `390×844`).

---

## [0.0.1-phase0] — 2026-10-18 (Fase 0: Gobernanza e Inspección)
- Auditoría inicial del proyecto y puesta en cuarentena estricta del prototipo heredado `unreal_chemist_web_simulador_de_laboratorio_qu_mico.html`.
