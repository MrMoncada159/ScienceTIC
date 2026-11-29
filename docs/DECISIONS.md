# Registro de Decisiones de Arquitectura y Producto (`DECISIONS.md`)

Fecha de última actualización: 2026-10-19

## DEC-01 · Stack Tecnológico: HTML5 + CSS3 + ES Modules Nativos (Sin Node/Bundlers)
- **Estado:** Aprobada (Cierre de Fase 0).
- **Decisión:** Utilizar HTML5, CSS3 con tokens CSS (`styles/`) y JavaScript modular nativo (`<script type="module">` en `src/`) sin bundlers ni `node_modules`.
- **Motivo:** El directorio de trabajo reside en una carpeta sincronizada con OneDrive; la creación de miles de archivos en `node_modules` provoca bloqueos y latencia de sincronización. Python 3.12 (`http.server` / `scripts/dev_server.py`) sirve los módulos ES localmente y `tests.html` ejecuta las pruebas en el navegador real sin dependencias externas.

## DEC-02 · Control de Versiones: No inicializar repositorio Git y Documentación Única en `docs/`
- **Estado:** Aprobada (Cierre de Fase 0 / Corrección de Fase 2).
- **Decisión:** No ejecutar `git init` sobre la carpeta sincronizada en OneDrive para evitar bloqueos de archivos. Todos los documentos de gobernanza (`PROJECT_STATUS.md`, `ARCHITECTURE.md`, `REQUIREMENTS.md`, `ROADMAP.md`, `CHANGELOG.md`, `MODULES.md`, `TESTING.md`, `DECISIONS.md`) residen exclusivamente en `docs/`, sin archivos duplicados sueltos en la raíz.

## DEC-03 · Diseño 100 % Responsive desde la Fase 1
- **Estado:** Aprobada (Obligatoria en todas las fases).
- **Decisión:** Layout fluido basado en CSS Grid, Flexbox, `clamp()` y `@media` queries que opera sin desbordamiento horizontal tanto en escritorio (`1280×800`+) como en móvil (`390×844`), asegurando áreas táctiles mínimas de `44×44 px`.

## DEC-04 · Enfoque "2.5D": Composición 2D Multicapa con Parallax (Sin WebGL/3D)
- **Estado:** Aprobada (Cierre de Fase 0).
- **Decisión:** Descartar motores 3D/WebGL pesados. El efecto 2.5D se construye mediante 4 planos de profundidad (Skybox Arcade `#12092B`, Rejilla Synthwave en perspectiva, Mesa y Cristalería en Papel `#F4EFE6` y Tinta Orgánica `#1C1B18` con achurado y luz de borde, y Viñeta óptica).
- **Regla de Propiedad Intelectual:** De la Biblia Visual se adoptan únicamente principios generales de línea expresiva, contraste papel/neón y semitono, con **0 % de referencias a personajes, nombres o marcas registradas de terceros**.

## DEC-05 · Cuarentena Estricta del Prototipo Heredado
- **Estado:** Aprobada (Cierre de Fase 0).
- **Decisión:** El archivo `unreal_chemist_web_simulador_de_laboratorio_qu_mico.html` permanece intacto (verificado por hash SHA-256 en `scripts/check_build.py`) únicamente como referencia pasiva. Queda prohibido reutilizar su cálculo erróneo de pH, su estequiometría fija o el nombre comercial ajeno. El nombre oficial del proyecto es **LAB QUEST 2.5D**.

## DEC-06 · Alineación Estricta al Plan Maestro de 15 Fases (F0–F15)
- **Estado:** Aprobada (Corrección ejecutiva de inicio de Fase 2).
- **Decisión:** Mantener de forma inalterable la secuencia oficial de 15 fases en `docs/ROADMAP.md` y `src/config/defaults.js`:
  - **F0:** Gobernanza e Inspección · **F1:** Base Ejecutable y Arquitectura · **F2:** Sistema Visual Neo-Vintage Arcade Ink · **F3:** Modelo de Datos del Catálogo Químico · **F4:** Estado del Laboratorio y Recipientes · **F5:** Motor de Reacciones Basado en Datos · **F6:** Eventos Visuales y Presentación de Resultados · **F7:** Cantidades, Unidades y Concentraciones · **F8:** Temperatura, Tiempo, pH, Indicadores y Solubilidad · **F9:** Instrumentos, Ensayo de Llama y Gases · **F10:** Sistema de Plugins Internos y Minijuegos · **F11:** Tabla Periódica y Herramientas Educativas · **F12:** Guardado, Recuperación y Versionado · **F13:** Ampliación de Contenido y Validación Científica · **F14:** Rendimiento, Accesibilidad, Responsive y Modo Offline · **F15:** Auditoría Final y Entrega.

## DEC-07 · Ilustraciones Vectoriales SVG como Recursos de Trabajo y Efectos Selectivos Desactivables (Fase 2)
- **Estado:** Aprobada (Fase 2).
- **Decisión:**
  1. Todas las ilustraciones vectoriales creadas en `src/visuals/inkArt.js` y `src/visuals/stage25d.js` se etiquetan explícitamente en UI y código como *recursos vectoriales SVG de trabajo coherentes con la estética Neo-Vintage Arcade Ink, no como arte definitivo*.
  2. La aberración cromática RGB (`.arcade-glitch-title`) se aplica exclusivamente a titulares de gabinete arcade y jamás a textos de lectura, fórmulas químicas o unidades científicas, pudiendo desactivarse junto con las scanlines CRT (`data-crt="off"`) y las tramas Ben-Day (`data-halftone="off"`) desde Configuración o mediante el perfil de Calidad Baja (`data-visual-quality="low"`).

## DEC-08 · Modelo de Datos del Catálogo Químico, Separación Conceptual y Prohibición de Ceros Silenciosos (Fase 3)
- **Estado:** Aprobada (Fase 3).
- **Decisión:**
  1. **Desacoplamiento estricto Datos/UI:** Los registros de sustancias viven en `src/chemistry/catalogData.js`, se validan en `src/chemistry/catalogSchema.js` y se consultan/inyectan mediante `src/chemistry/catalogService.js` (`createCatalogRepository`). Añadir una sustancia al dataset o vía `registerDataRecords()` actualiza automáticamente la vista `#catalog` sin tocar `src/ui/views.js`.
  2. **Prohibición de ceros silenciosos:** En química, `0` es un valor físico real (ej. $0\text{ }^\circ\text{C}$ de fusión del agua). Toda propiedad desconocida, no aplicable o pendiente de verificación mantiene `value: null` con `status: 'unknown' | 'not_applicable' | 'pending_review'` y jamás se convierte en `0` (`SILENT_DEFAULT_OR_NON_NULL_UNKNOWN`). Además, las propiedades no verificadas o en `pending_review` llevan `usableForCriticalCalculations: false`.
  3. **Separación conceptual:** `entityKind` distingue `element`, `compound`, `mixture`, `solution` e `indicator`, rechazando instrumentos (`FORBIDDEN_INSTRUMENT_IN_CATALOG`), y separa la identidad química pura de sus presentaciones o disoluciones de laboratorio (`presentations[]`).

## DEC-09 · Estado Inmutable del Laboratorio y Recipientes sin Reacciones Adelantadas (Fase 4)
- **Estado:** Aprobada (Fase 4).
- **Decisión:**
  1. **Única fuente de verdad inmutable (`src/state/labModel.js`):** El estado del experimento activo y de los 3 recipientes (`beaker_250` [250 mL], `erlenmeyer_150` [150 mL], `test_tube_1` [50 mL]) se congela recursivamente mediante `deepFreeze()`. Ni la vista ni el DOM pueden mutar las estructuras internas fuera de las acciones validadas del store (`addSubstanceToVessel`, `partialDrainVessel`, `clearVessel`, `resetExperiment`).
  2. **Validación física de unidades y capacidad:** Cada presentación declara sus unidades compatibles (`g` para sólidos, `mL` para líquidos y disoluciones acuosas, `drops`/`mL` para indicadores, `mol`/`mL` para gases). Se rechazan entradas vacías, negativas, cero, alfanuméricas y adiciones que superen `maxCapacityMl`.
  3. **Sin simulación prematura de reacciones:** En la Fase 4 las adiciones actualizan volúmenes, masas estimadas, fases y proporciones físicas estáticas sin ejecutar cálculos estequiométricos de productos (reservados para el motor de la Fase 5).

## DEC-10 · Motor de Reacciones Químicas Declarativo, Determinismo Estequiométrico y Prevención de Bucles (Fase 5)
- **Estado:** Aprobada (Fase 5).
- **Decisión:**
  1. **Reglas declarativas estructuradas y trazables (`src/chemistry/reactionData.js` y `reactionSchema.js`):** Cada regla define ID, versión, reactivos y productos con coeficientes, condiciones (temperatura, presión, medio acuoso, pH, catalizador), tipo, ecuación iónica neta, observables, requisitos cuantitativos (`minimumMolesPerReactant`), fuente bibliográfica y supuestos. Las ecuaciones no se almacenan como cadenas fijas, sino que se generan deterministamente (`formatEquation`).
  2. **Derivación estricta de masas con pesos atómicos IUPAC (`src/chemistry/formulaUtils.js`):** Para garantizar conservación exacta de masa ($\sum \nu_i M_i = 0$), las masas molares de reactivos y productos se calculan a partir de la tabla estándar de pesos atómicos IUPAC 2021 mediante `computeMolarMass(formula)`, logrando balances de masa con $\Delta m < 10^{-6}\text{ g}$.
  3. **Determinismo, reactivo limitante y clasificación de mezclas (`src/chemistry/reactionEngine.js`):** Priorización determinista (prioridad DESC, número de reactivos DESC, ID alfabético ASC sin aleatoriedad). Cálculo exacto de avance de reacción ($\xi$), reactivo limitante, reactivo en exceso y productos. Prevención de bucles o re-ignición estática idéntica mediante firmas post-reacción (`already_evaluated`). Distinción explícita de transformaciones: reacción química (`chemical_reaction`), disolución física en agua (`physical_dissolution`), mezcla inerte (`inert_mixture`), condiciones insatisfechas (`conditions_not_met`), reactivos insuficientes (`insufficient_reagents`), ya evaluado (`already_evaluated`) y recipiente vacío (`empty_vessel`).
  4. **Desacoplamiento total de la UI:** El motor químico es una función/fábrica pura sin referencias a DOM, CSS ni eventos de navegador.

## DEC-11 · Eventos Visuales 2.5D, Máquina de Reproducción Pura y Desacoplamiento Animación/Estado (Fase 6)
- **Estado:** Aprobada (Fase 6).
- **Decisión:**
  1. **Desacoplamiento absoluto Animación/Estado Químico:** La capa visual (`src/visuals/reactionVisuals.js`) únicamente traduce el resultado estructurado devuelto por el motor químico a eventos observables y capas SVG (`stage25d.js`). Pausar, saltar al final o cancelar la reproducción mediante la máquina de estados (`idle`, `running`, `paused`, `completed`, `cancelled`) no altera ni corrompe jamás las cantidades de moles, masas o volúmenes del recipiente.
  2. **Generación procedimental determinista:** Todas las partículas de precipitado en suspensión y burbujas de gas utilizan semillas fijas e inmutables (`DETERMINISTIC_PRECIPITATE_SEEDS`, `DETERMINISTIC_BUBBLE_SEEDS`), garantizando que la reproducción sea 100 % idéntica y reproducible sin números aleatorios impredecibles.
  3. **Estética Neo-Vintage Arcade Ink sin oclusión:** La turbidez, el sedimento en fondo y las burbujas respetan la paleta canónica (#1C1B18, #F4EFE6, #00F0FF, #FF1E8E, #FFEE00) y se recortan dentro del área líquida de los recipientes. Las fórmulas químicas y números del panel de resultados jamás reciben aberración cromática degradante ni quedan tapados por elementos flotantes.
  4. **Honestidad pedagógica y mezclas sin cambio observable:** Cuando una mezcla no produce transformación química o física macroscópica (`inert_mixture`, `physical_dissolution`), se prohíbe taxativamente renderizar burbujas o sedimentos falsos. Se emite en su lugar el sensor arcade `#hud-sensor-nochange` y la nota explicativa `#lab-no-visible-change-note` con descargo didáctico explícito.
  5. **Modo de Calidad Baja y Accesibilidad:** Con `visualQuality="low"` o preferencia de movimiento reducido, la reproducción salta inmediatamente a `completed` sin bucles continuos de `requestAnimationFrame`, preservando con idéntico rigor la química determinista y el balance de masa.

## DEC-12 · Subsistema de Metrología, Precisión Interna No Redondeada, Separación Moles/Concentración y Trazabilidad de Procedencia (Fase 7)
- **Estado:** Aprobada (Fase 7).
- **Decisión:**
  1. **Separación estricta de magnitudes y dimensiones (`src/chemistry/unitSystem.js`):**
     - Magnitudes soportadas: Masa (`mg`, `g`, `kg`), Volumen (`mL`, `L`, `drops`), Cantidad de sustancia (`mmol`, `mol`) y Concentración molar (`M`, `mol/L`).
     - Las conversiones intra-magnitud se ejecutan con factores numéricos exactos (`convertUnit`).
     - Quedan prohibidas las conversiones cruzadas automáticas entre dimensiones incompatibles; cualquier intento arroja el error estandarizado `INCOMPATIBLE_DIMENSIONS`.
  2. **Prohibición de redondeo prematuro interno vs. Formateo de presentación:**
     - En el estado (`labModel.js`) y en el motor de reacciones (`reactionEngine.js`), todos los cálculos de masa, volumen y moles se mantienen en precisión completa IEEE-754 de coma flotante, eliminando redondeos intermedios (`round4`, `round8`, `round6`).
     - Esto garantiza la conservación estricta de masa en reacciones ($\Delta m < 10^{-12}\text{ g}$, superando holgadamente $\Delta m < 10^{-6}\text{ g}$), aun combinando reactivos sólidos en miligramos con disoluciones en mililitros.
     - Las cifras significativas y redondeos se delegan de forma exclusiva a la capa de formateo para presentación en pantalla (`formatQuantityForDisplay` en `views.js`).
  3. **Separación conceptual entre Cantidad de Sustancia y Concentración:**
     - Moles ($\text{mol}$, $\text{mmol}$) y Concentración ($\text{M} = \text{mol/L}$) nunca se confunden ni se usan indistintamente.
     - En disoluciones, los moles se calculan exclusivamente mediante $n = C \times V_{\text{L}}$ cuando ambos parámetros están debidamente definidos y validados.
  4. **Prohibición taxativa de propiedades inventadas:**
     - Si una sustancia carece de densidad o masa molar validada (`pending_review`, `unknown` o `not_applicable`, como en `universal_indicator`), el sistema no asume valores arbitrarios por defecto (como $\rho = 1.0\text{ g/mL}$) y registra la propiedad como desconocida con estado no disponible para cálculos críticos (`usableForCriticalCalculations: false`).
  5. **Trazabilidad de procedencia (`provenance`):**
     - Todo valor cuantitativo expone su origen (`input`, `calculated` o `approximated`), permitiendo auditar con exactitud si un dato proviene de la entrada del usuario, de un cálculo analítico validado o de una aproximación física (ej. tamaño medio de gota en indicadores).
  6. **Desglose didáctico transparente (`#lab-quantitative-breakdown`):**
     - La interfaz de usuario no oculta los cálculos intermedios: expone paso a paso la deducción de moles y masa con fórmulas explícitas ($n = m / M$, $n = C \times V$), fomentando el aprendizaje significativo de la estequiometría y la química analítica.

## DEC-13 · Modelo Desacoplado de Temperatura, Tiempo, pH e Indicadores, y Dinámica de Solubilidad S(T) (Fase 8)
- **Estado:** Aprobada (Fase 8).
- **Decisión:**
  1. **Separación de responsabilidades por submódulo puro (`src/chemistry/`, `src/state/`):**
     - La termodinámica (`temperatureModel.js`), el reloj virtual (`virtualClock.js`), los datos de colorimetría de indicadores (`indicatorData.js`), el motor de pH (`phEngine.js`) y el motor de solubilidad (`solubilityEngine.js`) se diseñan en submódulos desacoplados y testeables de manera unitaria antes de su agregación en `labModel.js`.
  2. **Submódulo térmico y sensor PT100:**
     - Rango operativo seguro documentado: 0.0 °C a 100.0 °C; rango de simulación: -20.0 °C a 150.0 °C.
     - Distinción física entre temperatura simulada (objetivo) y medición experimental (sensor PT100 con precisión $\pm 0.1\text{ }^\circ\text{C}$).
     - Detección determinista de cambios de estado del agua a 1 atm (congelación y ebullición) e historial térmico inmutable (`createThermalHistoryEntry`).
     - Los recipientes vacíos conservan su temperatura sin restablecerse a temperatura ambiente al recomputarse.
  3. **Reloj virtual desacoplado del DOM:**
     - Multiplicadores de velocidad soportados: 0× (pausa), 0.5×, 1×, 2×, 4×.
     - Gobierna exclusivamente el tiempo virtual de simulación (`virtualTimeSeconds`). Cambiar la velocidad temporal no altera las animaciones CSS, no muta la composición de los recipientes ni re-ignita reacciones sobre firmas de estado estáticas.
  4. **Cálculo científico de pH y prohibición estricta de medias aritméticas:**
     - El pH en medio acuoso se deduce rigurosamente a partir de las concentraciones molares efectivas de $[\text{H}^+]$ y $[\text{OH}^-]$ resultantes tras la neutralización estequiométrica ($K_w = 1.0 \times 10^{-14}$).
     - **Queda terminantemente prohibido promediar aritméticamente valores de pH** ($\text{pH} = -\log_{10}[\text{H}^+]$).
     - Medios no acuosos o recipientes secos se clasifican honestamente como `status: "not_applicable"`, `value: null`. El agua pura neutra se evalúa a $\text{pH } 7.00$.
     - Se registra un historial inmutable de transiciones de pH (`recordPhTransition`) preservando el estado antes/después y su causalidad.
  5. **Viraje cromático continuo de indicadores:**
     - Fenolftaleína (incoloro a fucsia `#FF1E8E` en $\text{pH } 8.2\text{--}10.0$) e indicador universal (escala continua 1–14 de Yamada).
     - La coloración del líquido en los recipientes SVG 2.5D se deriva dinámicamente mediante interpolación espectral RGB pura en función del pH y de las sustancias indicadoras presentes.
  6. **Dinámica de solubilidad $S(T)$ y precipitación/redisolución:**
     - Modelado con curvas empíricas tabuladas de solubilidad en $\text{g}/100\text{ mL }\text{H}_2\text{O}$ en función de la temperatura para $\text{NaCl}$, $\text{NaHCO}_3$, $\text{CuSO}_4$, $\text{NaOH}$ y sales insolubles ($\text{AgCl}$, $K_{sp} = 1.8 \times 10^{-10}$).
     - El agua disolvente actúa como fase continua y se excluye de los solutos disueltos.
     - Se modela la saturación, la sedimentación en fondo por exceso de soluto y la redisolución térmica al aumentar la temperatura o al añadir disolvente.
  7. **Frontera estricta con Fase 9:**
     - El mechero Bunsen interactivo y el ensayo de llama permanecen funcionalmente bloqueados (`disabled=true`) con insignias de fase visible hasta la Fase 9.

## DEC-14 · Arquitectura Común de Instrumentos Desacoplados, Espectroscopia Cuántica y Reconocimiento Seguro de Gases (Fase 9)
- **Estado:** Aprobada (Fase 9).
- **Decisión:**
  1. **Contrato común desacoplado de instrumentos (`validateInstrumentContract`):**
     - Se define una interfaz declarativa uniforme en `src/lab/instrumentRegistry.js` (`id`, `nameEs`, `category`, `lifecycle: { onSelect, onExecuteAction, onCancel, onClose }`, `allowedActions`).
     - Se valida formalmente cada módulo mediante `validateInstrumentContract` retornando `{ valid, errors }`, desacoplando la capa de presentación y evitando condicionales dispersos en `views.js`.
  2. **Ciclo de vida inmutable en el estado (`labModel.js` & `store.js`):**
     - Se introducen funciones de transición puras (`applySelectInstrument`, `applyExecuteInstrumentAction`, `applyCancelInstrument`, `applyCloseInstrument`) que garantizan inmutabilidad y predictibilidad en la selección y ejecución de instrumentos de laboratorio.
  3. **Espectroscopía de emisión atómica verificada frente a combustión química:**
     - En el ensayo de llama (`flame_tester`), las coloraciones se extraen de perfiles espectrales atómicos tabulados y verificados (`src/chemistry/flameEmissionData.js`): $\text{Na}^+$ amarillo intenso (589.0 nm, `#FFEE00`), $\text{Cu}^{2+}$ verde-azulado (510.5 nm, `#00E676`), $\text{K}^+$ violeta pálido (766.5 nm, `#B388FF`), y cationes no diagnósticos en el espectro visible modelado como $\text{Zn}^{2+}$.
     - Se incorpora una advertencia didáctica explícita sobre la naturaleza cuántica de la excitación y relajación electrónica ($\Delta E = h\nu = \frac{hc}{\lambda}$), distinguiéndola taxativamente de una reacción redox macroscópica o combustión química.
  4. **Generación e identificación segura de gases con descargo de laboratorio:**
     - Se incorpora al catálogo y motor de reacciones la reacción redox estequiométrica de metal activo con ácido ($\text{Zn(s)} + 2\text{HCl(aq)} \rightarrow \text{ZnCl}_2\text{(aq)} + \text{H}_2\text{(g)}\uparrow$), respetando rigurosamente el esquema estricto de reacciones químicas (`rxn_metal_acid_zn_hcl`).
     - Se implementa el módulo de prueba de gases (`src/chemistry/gasTestingData.js`) con ensayo virtual de astilla incandescente (`evaluateVirtualSplintTest`): reconocimiento de $\text{H}_2\text{(g)}$ (gas inflamable, combustión súbita sonora "pop") frente a $\text{CO}_2\text{(g)}$ (gas incombustible/extintor, sofocación inmediata de la llama).
     - Se añade un descargo obligatorio de seguridad educativa de laboratorio (`GAS_SAFETY_DISCLAIMER`) para concientizar sobre el manejo seguro de reactivos y gases inflamables.
  5. **Integración ergonómica y responsive en la vista `#lab`:**
     - Se desbloquean los 5 instrumentos modulares (`#btn-tool-ph-meter`, `#btn-tool-indicator-dropper`, `#btn-bunsen-burner`, `#btn-flame-test`, `#btn-tool-gas-test`) con área táctil accesible $\ge 44\times 44\text{ px}$.
     - Se renderiza el panel interactivo `#lab-active-instrument-panel` y la visualización de llama regulable en SVG 2.5D (`#svg-bunsen-flame` con modos azul no luminoso y amarillo luminoso).
     - Se preserva la frontera con la Fase 10 manteniendo bloqueado el acceso a minijuegos y plugins (`#btn-plugins-locked`, `disabled=true`).

## DEC-15 · Arquitectura de Plugins Internos, Error Boundary por Módulo, Resource Tracker y Preservación de Estado de Laboratorio (Fase 10)
- **Estado:** Aprobada (Fase 10).
- **Decisión:**
  1. **Contrato declarativo y validación estricta de módulos (`src/plugins/pluginManager.js`):**
     - Cada módulo debe cumplir con la interfaz declarativa formal `PLUGIN_LAYER_CONTRACT`: `id`, `name`, `version`, `category` (`minigame`, `diagnostic`, `tool`), `description`, `dependencies` y `lifecycle: { init, mount, pause, resume, reset, unmount }`.
     - Se valida exhaustivamente cada módulo mediante `validatePluginContract` antes del registro.
     - Se rechazan identificadores duplicados (`DUPLICATE_PLUGIN_ID`) y dependencias no satisfechas (`MISSING_DEPENDENCIES`).
  2. **Sandbox y Resource Tracker con Cero Fugas de Memoria:**
     - A cada plugin se le inyecta un contexto aislado creado con `createPluginContext(plugin)`.
     - Este contexto contiene un `ResourceTracker` que envuelve y audita llamadas a `addEventListener`, `setTimeout`, `setInterval` y `requestAnimationFrame`.
     - Al invocar `unmount()`, el gestor invoca automáticamente `cleanupAll()`, garantizando de forma auditable exactamente **0 listeners activos, 0 timers residuales y 0 animaciones huérfanas**.
  3. **Aislamiento de Fallos y Error Boundary por Módulo:**
     - Las llamadas al ciclo de vida del módulo están blindadas contra excepciones.
     - Si un plugin arroja un error síncrono o durante el montado, no tumba la aplicación principal ni corrompe el store global. El gestor marca el módulo como `errored`, expone un mensaje descriptivo y permite desmontarlo con seguridad.
  4. **Preservación Sagrada del Estado del Laboratorio:**
     - El subsistema de plugins y minijuegos está completamente desacoplado del estado del laboratorio (`#lab`).
     - Entrar a un minijuego, interactuar con él, puntuar, pausar, reiniciar, salir o sufrir un error controlado jamás muta o reinicia los recipientes, su masa ($\Delta m = 0\text{ g}$, $\Delta m < 10^{-12}\text{ g}$), su volumen ($\Delta V = 0\text{ mL}$), temperatura, pH ni el historial de acciones del laboratorio.
  5. **Minijuego Arcade de Balanceo Químico (`arcade_equation_balancer`):**
     - Se implementa un minijuego completo con 5 ecuaciones químicas verificadas, evaluador atómico en tiempo real, interfaz arcade retro con steppers accesibles ($\ge 44\times 44\text{ px}$), racha de aciertos y controles completos de ciclo de vida.
  6. **Frontera con Fase 11:**
     - La tabla periódica interactiva, la herramienta libre de balanceador analítico y el simulador de titulación/análisis de sales se reservan para la Fase 11, manteniendo las tarjetas en la galería marcadas pedagógicamente como "Fase 11".

## DEC-16 · Herramientas Educativas Desacopladas, Tabla Periódica IUPAC 2021, Balanceador Analítico Determinista y Modelos de Titulación y Sales (Fase 11)
- **Estado:** Aprobada (Fase 11).
- **Decisión:**
  1. **Arquitectura Desacoplada de Herramientas Educativas (`src/tools/` y `src/plugins/`):**
     - Se segregan los motores de cálculo e interfaces de datos puros (`src/tools/`) de la capa visual e interactiva (`src/plugins/`).
     - Todas las herramientas educativas (`periodic_table_tool`, `equation_balancer_tool`, `titration_tool`, `salt_analysis_tool`) se registran como plugins con categoría `educational_tool` (o `tool`) bajo el gestor formal `PluginManager`.
     - Se garantiza el aislamiento de contexto con `ResourceTracker`, comprobando de forma auditable la liberación total de listeners, timers e intervals al desmontar (`total: 0`).
  2. **Tabla Periódica Completa con Rigor IUPAC/CIAAW 2021 (`src/tools/periodicTableData.js`):**
     - Se integran los 118 elementos químicos ($Z=1$ a $118$) con masas atómicas estándar IUPAC/CIAAW 2021, configuración electrónica, electronegatividad de Pauling, radios atómicos y de Van der Waals, y estados de oxidación.
     - Prohibición estricta de ceros silenciosos: toda propiedad no determinada experimentalmente o no aplicable (ej. radio atómico en gases nobles sintéticos) se modela como `null` estricto y se expone con aviso visual de dato no determinado.
     - Búsqueda multivariable reactiva y filtros ortogonales por categoría/familia química, bloque electrónico ($s, p, d, f$), estado de agregación a 20 °C y estado de verificación.
  3. **Balanceador Analítico Determinista por Eliminación Gaussiana (`src/tools/equationSolver.js`):**
     - Se descarta cualquier algoritmo de aproximación estocástica o fuerza bruta por tanteo.
     - Parseador algebraico riguroso capaz de interpretar paréntesis anidados (ej. $\text{Ca(NO}_3\text{)}_2$) y especies iónicas con cargas explícitas (ej. $\text{Fe}^{3+}$, $\text{SO}_4^{2-}$).
     - Resolución matricial en el cuerpo de los números racionales $\mathbb{Q}$ mediante eliminación de Gauss-Jordan con aritmética fraccionaria exacta (numerador y denominador enteros), normalizando a los coeficientes enteros positivos mínimos coprimos mediante el mínimo común múltiplo.
     - Verificación simultánea de balance de masa por elemento y balance de carga eléctrica neta.
  4. **Simulador de Titulación Ácido-Base Verificable (`src/tools/titrationEngine.js`):**
     - Deducción analítica rigurosa del volumen de equivalencia $V_{eq} = \frac{C_a V_a \nu_b}{C_b \nu_a}$.
     - Ecuación sigmoidea continua de pH en función del volumen de valorante para sistemas ácido fuerte-base fuerte ($\text{HCl} + \text{NaOH}$) y ácido débil-base fuerte ($\text{CH}_3\text{COOH} + \text{NaOH}$, considerando el equilibrio del tampón de Henderson-Hasselbalch y la hidrólisis básica en el punto de equivalencia).
     - Representación gráfica de la curva de titulación en SVG vectorial continuo con interpolación cromática real para fenolftaleína e indicador universal.
     - Declaración explícita de supuestos fisicoquímicos y limitaciones del modelo (dilución ideal, temperatura de 25 °C, $\text{p}K_w = 14.0$, coeficientes de actividad unitarios).
  5. **Análisis Cualitativo de Sales y Marcha Sistemática (`src/tools/saltAnalysisEngine.js`):**
     - Catálogo estructurado de sales patrón con identificación inequívoca de cationes ($\text{Na}^+, \text{K}^+, \text{Cu}^{2+}, \text{Ca}^{2+}, \text{Ba}^{2+}, \text{Fe}^{3+}, \text{NH}_4^+$) y aniones ($\text{Cl}^-, \text{SO}_4^{2-}, \text{CO}_3^{2-}, \text{NO}_3^-$).
     - Pruebas analíticas sistemáticas modeladas: ensayo de llama con coloración de emisión atómica, adición de $\text{AgNO}_3$ (precipitación de haluros), adición de $\text{HCl}$ (efervescencia de carbonatos) y adición de $\text{NaOH}$ (precipitación de hidróxidos metálicos).
     - Generador determinista de muestras incógnita para desafíos didácticos con evaluador analítico de hipótesis y descargo explícito de limitaciones pedagógicas (`SALT_ANALYSIS_DISCLAIMER`).
  6. **Preservación Sagrada del Laboratorio e Integración en Vista `#tools`:**
     - Abrir, interactuar, experimentar y cerrar cualquiera de las herramientas educativas no muta ni reinicia el estado de los recipientes en `#lab`, manteniendo $\Delta m < 10^{-12}\text{ g}$ y $\Delta V = 0\text{ mL}$.
     - Se desbloquea honestamente la vista `#tools` como portal interactivo con selector de herramientas, fichas comparativas y controles táctiles $\ge 44\times 44\text{ px}$ sin desbordamiento horizontal en 1280×800 ni en 390×844.
  7. **Cierre de Fase 11 y Traspaso a Fase 12:**
     - La persistencia completa de experimentos, exportación/importación en formato JSON y gestión de sesiones guardadas en la vista `#saved` se transfieren exitosamente a la Fase 12.

## DEC-17 · Persistencia Local Desacoplada, Repositorio Estructurado con Cuarentena, Trazabilidad de Versiones y Restauración Inmutable (Fase 12)
- **Estado:** Aprobada (Fase 12).
- **Decisión:**
  1. **Desacoplamiento Estricto Persistencia/UI (`src/storage/`):**
     - La lógica de serialización, deserialización, migración de esquemas y cuota de almacenamiento reside exclusivamente en `src/storage/` (`preferencesStorage.js`, `experimentSchema.js`, `experimentStorage.js`, `index.js`), sin interactuar directamente con el DOM ni acoplarse a `src/ui/views.js`.
  2. **Separación Física de Preferencias y Repositorio de Experimentos:**
     - Las preferencias ligeras de usuario residen en una clave atómica (`labquest_25d_v1_settings`) y la bitácora estructurada de experimentos en (`labquest_25d_v1_experiments`). Borrar o limpiar las preferencias no altera los experimentos guardados, y viceversa.
  3. **Cuarentena de Registros Corruptos (Prohibición Total de Borrado Silencioso):**
     - Si durante la carga se detecta un registro JSON no parseable, dañado o con campos esenciales ausentes que no pueden migrarse, el sistema jamás lo elimina de forma silenciosa.
     - Dichos registros se trasladan a una lista de cuarentena (`quarantined[]`), desplegando en `#saved` un contenedor visual arcade de advertencia en color ámbar/neón que muestra el error, permite inspeccionar la carga útil cruda y ofrece un botón de descarte manual asistido con diálogo de confirmación.
  4. **Trazabilidad Científica Multidimensional:**
     - Cada experimento guardado almacena 4 dimensiones explícitas de versionado: `schemaVersion` (1), `engineVersion` (`0.12.0-phase12`), `catalogVersion` (`1.0.0`) y `rulesetVersion` (`1.0.0`).
     - Si las reglas químicas cambian en el futuro, los resultados históricos guardados no se re-evalúan retroactivamente de forma silenciosa: la interfaz de `#saved` despliega un badge de advertencia didáctico avisando que las reglas actuales difieren de las usadas en el cálculo original.
  5. **Migrador Automático de Esquemas Heredados (`migrateExperimentRecord`):**
     - Registros antiguos (v0 / legacy) sin `vesselState` o con esquemas planos son transformados al sobre canónico `v1`, conservando metadatos de migración (`traceability.isMigrated = true`, `originalEngineVersion`).
  6. **Restauración Sagrada del Laboratorio (`applyRestoreExperimentState`):**
     - La función de restauración en `src/state/labModel.js` es pura y determinista: rehidrata exactamente los recipientes, masas ($\Delta m = 0\text{ g}$), volúmenes ($\Delta V = 0\text{ mL}$), componentes, temperaturas, tiempo virtual y lecturas de pH, devolviendo un estado inmutable (`deepFreeze`).
  7. **Exportación e Importación JSON Estructurada:**
     - El repositorio soporta exportación de experimentos a formato `.json` descargable y carga de archivos externos con validación exhaustiva de esquemas, detección de duplicados y reporte estructurado de errores.
  8. **Bitácora Neo-Vintage Arcade Ink (`#saved`) y Responsividad:**
     - Vista `#saved` completamente interactiva con telemetría de almacenamiento (experimentos, cuarentena, KB usados), buscador en tiempo real, filtros por estado, controles de restauración, duplicación y eliminación con confirmación accesible ($\ge 44\times 44\text{ px}$) y 0 px de desbordamiento horizontal en 1280×800 y 390×844.

## DEC-18 · Ampliación de Contenido Químico Dirigida por Datos, Trazabilidad de Versiones (1.1.0) y Conservación de Masa Estricta (Fase 13)
- **Estado:** Aprobada (Fase 13).
- **Decisión:**
  1. **Expansión Modular Dirigida por Datos (Sin Modificación del Motor):**
     - La ampliación del catálogo (37 sustancias en total) y del sistema de transformaciones (12 reglas estequiométricas completas) se efectúa de forma puramente declarativa sobre los módulos de datos (`src/chemistry/catalogData.js`, `src/chemistry/reactionData.js`, `src/chemistry/solubilityEngine.js`, `src/chemistry/flameEmissionData.js`, `src/chemistry/indicatorData.js`), demostrando la total madurez y desacoplamiento del motor químico (`reactionEngine.js`, `solubilityEngine.js`, `mixtureEvaluator.js`).
  2. **Trazabilidad Científica y Versionado Multi-Esquema:**
     - Se actualizan las versiones de datos a `catalogVersion: '1.1.0'` y `rulesetVersion: '1.1.0-phase13'`, con versión de motor `0.13.0-phase13`. Se preserva la retrocompatibilidad y la trazabilidad de 4 dimensiones definida en la Fase 12: los experimentos antiguos guardados con catálogo `1.0.0` y reglas `1.0.0` se detectan y notifican sin alterar retroactivamente sus observaciones.
  3. **Rigor Bibliográfico Primario (Cero Invención, Cero Duplicados):**
     - Cada entidad química incluye su `sourceRecord` completo referenciando fuentes primarias estándar (NIST Chemistry WebBook, CRC Handbook of Chemistry and Physics 104ª Ed., PubChem CID, IUPAC/CIAAW 2021).
     - No existen duplicados de entidades químicas: las nomenclaturas alternativas, comunes, comerciales o históricas se manejan estrictamente mediante el vector `synonyms` (es/en).
  4. **Prohibición Total de Ceros Silenciosos (`silent zeros`):**
     - Toda propiedad física y química cuenta con un estado de verificación explícito (`verified`, `calculated`, `didactic_approximation`, `pending_review`, `unknown`, `not_applicable`).
     - Los valores no determinados, no aplicables o pendientes de revisión utilizan explícitamente `value: null` (o texto explicativo en campos de perfil), prohibiendo el uso del número `0` como marcador de posición silencioso, reservándolo únicamente para magnitudes termodinámicas reales (como el punto de fusión del agua pura a 0.0 °C).
  5. **Conservación Rigurosa de Masa y Carga en 8 Nuevas Reacciones ($\Delta m < 10^{-12}\text{ g}$):**
     - Se incorporan 8 nuevas reacciones balanceadas que cubren neutralizaciones ácido-base adicionales ($\text{HNO}_3 + \text{KOH}$, $\text{HCl} + \text{NH}_3$, $\text{HCl} + \text{Ca(OH)}_2$), precipitaciones coloreadas/blancas de alta relevancia diagnóstica ($\text{BaCl}_2 + \text{Na}_2\text{SO}_4 \to \text{BaSO}_4\downarrow$, $\text{Pb(NO}_3)_2 + 2\text{KI} \to \text{PbI}_2\downarrow$, $\text{CuSO}_4 + 2\text{NaOH} \to \text{Cu(OH)}_2\downarrow$, $\text{FeCl}_3 + 3\text{NaOH} \to \text{Fe(OH)}_3\downarrow$) y efervescencia/descomposición ácida ($\text{CaCO}_3 + 2\text{HCl} \to \text{CaCl}_2 + \text{H}_2\text{O} + \text{CO}_2\uparrow$).
     - Cada reacción satisface estrictamente la conservación de masa atómica CIAAW 2021 ($\Delta m < 10^{-12}\text{ g}$) y el balance de carga.
  6. **Expansión de Diagnóstico Físico-Químico:**
     - **Espectrometría de Emisión a la Llama:** Perfiles analíticos con longitud de onda pico (nm) y coordenadas sRGB canónicas para Litio (670.8 nm, carmín brillante), Bario (524.2 nm, verde manzana), Calcio (622.0 nm, rojo anaranjado ladrillo), Potasio (766.5 nm, violeta suave lila), Sodio (589.3 nm, amarillo-naranja intenso) y Cobre (510.5 nm, verde azulado).
     - **Indicadores Ácido-Base:** Incorporación de perfiles continuos e interpolación RGB precisa para azul de bromotimol (6.0–7.6, amarillo → azul) y naranja de metilo (3.1–4.4, rojo rosáceo → amarillo anaranjado).
     - **Solubilidad Térmica y $K_{sp}$:** Puntos de solubilidad a 0 °C, 20 °C, 50 °C y 100 °C con constantes de producto de solubilidad $K_{sp}$ a 25 °C para todas las sales y precipitados clásicos añadidos.

## DEC-19 · Arquitectura de Rendimiento, Accesibilidad WCAG AA/AAA, Navegación Unificada por Teclado y Modo Offline PWA (Fase 14)
- **Estado:** Aprobada (Fase 14).
- **Decisión:**
  1. **Enfoque de Correcciones Quirúrgicas y Localizadas (Sin Reescrituras Masivas):**
     - Todas las mejoras de accesibilidad, rendimiento, teclado y responsividad se implementaron sin alterar la arquitectura reactiva desacoplada existente en `src/state/`, `src/chemistry/` ni la suite de pruebas `T01`–`T74`.
  2. **Doble Contraste de Foco Visible (`:focus-visible`) WCAG AAA:**
     - En fondos oscuros (vacío arcade `#12092B`), el contorno es amarillo neón canónico (`#FFEE00`, ratio de contraste > 12:1).
     - En tarjetas de papel claro (`.ink-card`, `#F4EFE6`), el foco conmuta automáticamente a tinta negra pura (`#1C1B18`, ratio > 14:1) con `outline-offset: 2px` para evitar que el amarillo se diluya sobre fondo claro.
     - Se añade compatibilidad explícita con el modo de contraste forzado del sistema operativo (`@media (forced-colors: active)`).
  3. **Navegación Unificada por Teclado y Despacho Jerárquico de `Escape`:**
     - Se implementa un despachador global de teclado en `src/app.js` con soporte para conmutación de vistas por `Alt+1..7` (y compatibilidad `Alt+Shift+1..7` para teclados internacionales con teclas numéricas mapeadas).
     - La tecla `Escape` sigue un orden jerárquico de prioridad determinista: (a) Desactiva el instrumento activo del laboratorio (`selectInstrument(null)`), (b) Desmonta el plugin activo de minijuegos/herramientas educativas (`closeActivePlugin()`), (c) Descarta banners de error globales (`dismissError()`), y (d) Cierra ventanas modales/confirmaciones si existieran.
     - El listener de teclado de ventana se registra en `mount()` y se desvincula limpiamente en `unmount()`, garantizando 0 fugas de eventos.
  4. **Semántica Accesible y Regiones en Vivo (`aria-live="polite"`):**
     - Se incorpora un enlace de salto `.skip-link` a `#main-content` accesible al primer tabulador.
     - Los paneles con datos cambiantes dinámicamente (`#catalog-results-count`, `#lab-result-summary`, `#lab-active-instrument-panel`, `#saved-quarantine-container`) implementan `role="status"` o `role="region"` y `aria-live="polite"`, permitiendo que lectores de pantalla anuncien actualizaciones sin interrumpir la dicción activa.
     - Todos los botones de descarte y cierre cuentan con atributos `aria-label` descriptivos.
  5. **Modo Offline PWA Determinista (Sin Dependencias Externas):**
     - Se crea `manifest.webmanifest` con iconos vectoriales SVG limpios escalables a cualquier resolución (`64×64`, `192×192`, `512×512`), `display: "standalone"` y paleta arcade oficial.
     - Se implementa `sw.js` con versión de caché estática `labquest-25d-cache-v14` que precachea de forma determinista todos los archivos estáticos requeridos (código, estilos, manifest, iconos y vistas). Emplea estrategia stale-while-revalidate con fallback a `index.html` para navegación offline.
     - Registro defensivo del Service Worker condicionado a `location.protocol.startsWith('http')` para no fallar en entornos de prueba o protocolos locales no soportados.
  6. **Auditoría Multi-Viewport Ampliada y Resistencia de Recursos:**
     - Se amplió la verificación de 0 px de desbordamiento horizontal y controles ergonómicos $\ge 44\times 44\text{ px}$ a 5 factores de forma: `360×640`, `390×844`, `768×1024`, `1280×800` y `1920×1080`.
     - Se verificó que conmutar rápidamente entre las 7 vistas y montar/desmontar herramientas interactivas bajo carga conserva exactamente 0 listeners huérfanos, 0 timers residuales y 0 animaciones activas (`total: 0` en `ResourceTracker`).

## DEC-20 · Cierre del Proyecto, Auditoría Integral, Congelación Arquitectónica y Demostración de la Triple Extensibilidad (Fase 15)
- **Estado:** Aprobada (Fase 15).
- **Decisión:**
  1. **Congelación Arquitectónica del Sistema (Code Freeze):**
     - Al completar los objetivos del Plan Maestro Oficial (F0 a F15), se declara formalmente la congelación de código en la versión `1.0.0-phase15`.
     - Queda prohibida la adición de nuevas dependencias, frameworks externos o pantallas no previstas que comprometan la ligereza o la estabilidad del sistema.
  2. **Demostración Práctica de la Triple Extensibilidad (Sin Modificación del Núcleo):**
     - La arquitectura modular demuestra su capacidad de extensión en sus 3 dimensiones clave mediante contratos desacoplados:
       - *Catálogo:* Incorporación de nuevas sustancias mediante especificaciones conformes a `catalogSchema.js` directamente sobre instancias de `CatalogRepository`, con búsqueda inmediata por sinónimos y dosificación volumétrica/másica exacta en el laboratorio.
       - *Reacciones:* Incorporación de nuevas reglas estequiométricas conformes a `reactionSchema.js` evaluadas directamente por `ReactionEngine` sin alterar el motor algorítmico, respetando la conservación de masa CIAAW 2021 ($\Delta m < 10^{-12}\text{ g}$).
       - *Plugins y Minijuegos:* Registro y montaje dinámico de módulos interactivos que implementan el contrato de ciclo de vida (`init`, `mount`, `pause`, `resume`, `reset`, `unmount`), garantizando que al desmontarse no dejan listeners, timers ni animaciones huérfanas (`ResourceTracker.total === 0`).
  3. **Honestidad Científica y Didáctica (Límites Declarados):**
     - Se rechaza declarar la simulación como idéntica al 100 % de una herramienta comercial o de investigación avanzada. Se documentan con honestidad las simplificaciones del modelo pedagógico:
       - Entalpías estándar $\Delta H^\circ$ y avances $\xi$ sin cálculo continuo de minimización de energía libre de Gibbs en equilibrio simultáneo multifásico.
       - Cálculo de pH en disolución ideal diluida ($\gamma_i = 1$) sin corrección de fuerza iónica de Debye-Hückel ni constantes ácidas sucesivas de polipróticos complejos.
       - Escenario visual 2.5D en capas vectoriales SVG con estética arcade de 1984, optimizado para accesibilidad y rendimiento sin mallas volumétricas 3D WebGL pesadas.
  4. **Clasificación Exhaustiva de Requisitos:**
     - El 100 % de los requisitos de `docs/REQUIREMENTS.md` (R-01 a R-19) fueron auditados y clasificados formalmente con el estado `aprobado`, respaldados por 85 pruebas automatizadas superadas con cero fallos en Microsoft Edge Headless (1280×800 y 390×844).
