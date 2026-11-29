# Arquitectura Técnica — ScienceTIC 2.5D (v1.2.0-ScienceTIC)

## 1. Principios Arquitectónicos
1. **Separación estricta de capas:** La lógica química y motor estequiométrico (`src/chemistry/`), el catálogo maestro (`src/chemistry/masterCatalogData.js`), los 118 elementos (`src/chemistry/elementsData.js`), el sintetizador molecular (`src/chemistry/synthesizerEngine.js`), el registro formal de instrumentos (`src/lab/instrumentRegistry.js`), el estado de aplicación (`src/state/store.js`), el reloj virtual (`src/state/virtualClock.js`), la persistencia híbrida PostgreSQL / IndexedDB (`src/api/client.js`), el renderizado 2.5D (`src/visuals/stage25d.js`), los modales especializados (`src/ui/modals.js`) y las vistas principales (`src/ui/views.js`) residen en módulos ES independientes.
2. **Cero variables globales e inmutabilidad profunda:** Toda mutación ocurre a través de `createAppStore()` (`src/state/store.js`). Las lecturas de `getState()` devuelven instantáneas congeladas (`deepFreeze`), impidiendo que el DOM o las vistas alteren directamente las estructuras internas.
3. **Química determinista basada en datos y balances:** Las reacciones se evalúan mediante reglas declarativas validadas, con cálculo estequiométrico exacto de reactivo limitante, avance de reacción ($\xi$), productos, reactivo en exceso y balance de masa/átomos/carga. El sintetizador molecular genera compuestos válidos con propiedades químicas calculadas (masa molar, reactividad, color y familia).
4. **Persistencia Híbrida y Resiliencia Offline:** El cliente `ScienceTICApiClient` (`src/api/client.js`) opera con estrategia dual: intenta sincronizar con el backend PostgreSQL (`server/`) y, ante fallos de conexión o modo standalone/PWA, conmuta sin latencia a IndexedDB (`ScienceTIC_OfflineDB_v1`) y `localStorage`, garantizando 100% de disponibilidad sin conectividad.
5. **Estética Canónica Neo-Vintage Arcade Ink:** Interfaz construida rigurosamente con los 12 colores canónicos de la paleta (`#1C1B18`, `#F4EFE6`, `#F5D033`, `#E03C31`, `#8AB8CE`, `#74B743`, `#12092B`, `#1F1147`, `#FF1E8E`, `#00F0FF`, `#FF6B00`, `#FFEE00`), bordes entintados estilo cómic, tramas mecánicas y tipografía monospace accesible.
6. **100 % Estándares Web Nativos:** Basado en ES Modules (`<script type="module">`), Web Components / CSS Custom Properties, IndexedDB, Service Worker (`sw.js`) y Web App Manifest, sin `node_modules` requeridos para la ejecución cliente.

## 2. Estructura de Directorios
```text
Lab/
├── index.html                      # Punto de entrada de la aplicación web ScienceTIC
├── tests.html                      # Runner de pruebas en navegador (105 pruebas automatizadas, T01–T105)
├── manifest.webmanifest            # Manifiesto PWA para instalación de escritorio y móvil
├── sw.js                           # Service Worker con caché determinista v1.2.0-ScienceTIC
├── styles/
│   ├── tokens.css                  # Tokens Neo-Vintage Arcade Ink (12 colores canónicos)
│   ├── base.css                    # Reset, accesibilidad, áreas táctiles >=44px, foco WCAG AAA
│   ├── layout.css                  # Shell responsive escritorio (1280x800) y móvil (390x844), layout 4-5-3
│   └── components.css              # Tarjetas de tinta, modales especializados, escenario 2.5D y telemetría
├── src/
│   ├── main.js                     # Bootstrap DOMContentLoaded
│   ├── app.js                      # Controlador principal, delegación de eventos y atajos Alt+1..7
│   ├── api/
│   │   └── client.js               # Cliente API REST y Fallback Offline IndexedDB (ScienceTIC_OfflineDB_v1)
│   ├── config/
│   │   └── defaults.js             # Metadatos (v1.2.0-ScienceTIC), paleta canónica y configuración
│   ├── i18n/
│   │   └── messages.js             # Diccionarios completos Español (es) e Inglés (en)
│   ├── persistence/
│   │   └── storage.js              # Envoltorio seguro de localStorage con esquema versionado v1
│   ├── errors/
│   │   └── errorBoundary.js        # Normalización de errores y escuchadores globales
│   ├── state/
│   │   ├── labModel.js             # Modelo inmutable de experimento, recipientes, metrología y termodinámica
│   │   ├── virtualClock.js         # Reloj virtual desacoplado del DOM (0x..4x, acumulador temporal)
│   │   ├── beakerRestore.js        # Sistema de auto-restauración del vaso tras explosiones
│   │   └── store.js                # Store reactivo encapsulado (modales, catálogo, vaso, termostato, reloj)
│   ├── visuals/
│   │   ├── stage25d.js             # Escenario 2.5D interactivo, nivel de líquidos, sólidos, llama y vaso de precipitados
│   │   ├── reactionVisuals.js      # Descriptores visuales deterministas, partículas, precipitados y explosiones
│   │   └── inkArt.js               # Ilustraciones SVG de trabajo en estética Neo-Vintage
│   ├── chemistry/
│   │   ├── elementsData.js         # Catálogo completo de 118 elementos químicos IUPAC 2021
│   │   ├── masterCatalogData.js    # Catálogo maestro de 200 sustancias (8 familias) + biomoléculas (ATP, ADP, Pi)
│   │   ├── synthesizerEngine.js    # Motor de síntesis molecular estequiométrica a partir de elementos
│   │   ├── guidedExperimentsData.js# 6 Experimentos guiados paso a paso con validación química
│   │   ├── reactionEngine.js       # Motor estequiométrico en 3 capas (estándar, síntesis, auto-restauración)
│   │   ├── reactionData.js         # Reglas declarativas verificadas (neutralizaciones, precipitaciones, redox)
│   │   ├── reactionSchema.js       # Validador de reglas de reacción y balances masa/átomos/carga
│   │   ├── formulaUtils.js         # Parser determinista de fórmulas y masas molares
│   │   ├── temperatureModel.js     # Modelo térmico (-40 °C a 800 °C, sensor PT100 y transiciones)
│   │   ├── phEngine.js             # Cálculo estricto de pH ([H+]/[OH-] molar, neutralización)
│   │   ├── indicatorData.js        # Perfiles de indicadores y virajes continuos
│   │   ├── solubilityEngine.js     # Curvas S(T), balance disuelto/sedimento y saturación
│   │   └── unitSystem.js           # Subsistema de metrología, conversiones dimensionales y moles
│   ├── lab/
│   │   ├── index.js                # API pública de recipientes activos, ciclo de instrumentos y termostato
│   │   └── instrumentRegistry.js   # Registro formal y contratos de los instrumentos modulares
│   ├── tools/
│   │   ├── periodicTableData.js    # Búsqueda y comparador de elementos
│   │   ├── equationSolver.js       # Balanceador algebraico determinista por Gauss-Jordan racional
│   │   ├── titrationEngine.js      # Modelo de titulación cuantitativa y curva teórica
│   │   └── saltAnalysisEngine.js   # Marcha analítica sistemática y modo incógnito
│   ├── plugins/
│   │   ├── pluginManager.js        # Gestor de plugins, ResourceTracker y Error Boundary
│   │   └── equationBalancerPlugin.js# Minijuego arcade de balanceo de ecuaciones
│   ├── storage/
│   │   ├── preferencesStorage.js   # Preferencias de usuario
│   │   ├── experimentSchema.js     # Esquema canónico v1 y validación
│   │   └── experimentStorage.js    # Repositorio CRUD estructurado y bitácora
│   ├── ui/
│   │   ├── components.js           # Cabecera HUD, navegación, telemetría y pie
│   │   ├── modals.js               # 3 Modales especializados (Tabla Periódica 118, Sintetizador, Guiados)
│   │   └── views.js                # Vistas principales (Home, Lab 4-5-3, Catálogo, Herramientas, Guardados, Ayuda, Ajustes)
│   └── tests/
│       └── testSuites.js           # Suite de 105 pruebas automatizadas (T01..T105)
├── server/
│   ├── app.js                      # API REST Express con compresión y seguridad
│   ├── package.json                # Dependencias backend (express, pg, cors)
│   ├── db/
│   │   ├── connection.js           # Pool de conexiones PostgreSQL
│   │   └── migrations/
│   │       └── 001_init_sciencetic_schema.sql # DDL estricto PostgreSQL (10 tablas normalizadas)
│   └── routes/
│       └── api.js                  # Endpoints REST (/elementos, /sustancias, /reacciones, /health)
├── scripts/
│   ├── check_build.py              # Auditor estático de arquitectura (75 archivos, 58 módulos, 12 colores)
│   ├── dev_server.py               # Servidor HTTP de desarrollo para pruebas locales
│   ├── run_browser_tests.py        # Ejecutor headless en Microsoft Edge (Desktop 1280x800 y Mobile 390x844)
│   └── seed-database.js            # Sembrador de base de datos PostgreSQL con 118 elementos y 200 sustancias
└── docs/                           # Documentación técnica integral del sistema
```

## 3. Flujo de Datos y Estado
```mermaid
flowchart TD
  User["Usuario (Click / Teclado / Alt+1..7 / Termostato / Reloj / Modales)"] --> App["src/app.js (Delegación Global de Eventos)"]
  App --> Store["src/state/store.js (createAppStore - Estado Central Inmutable)"]
  
  subgraph ModalesEspecializados ["Modales Especializados Neo-Vintage"]
    PeriodicModal["Tabla Periódica 118 Elementos (Filtros, Selector, Enlace a Síntesis)"]
    SynthModal["Sintetizador Molecular (3 Slots, Presets, Cálculo Estequiométrico)"]
    GuidedModal["Experimentos Guiados (6 Prácticas Didácticas Paso a Paso)"]
  end

  Store --> ModalesEspecializados
  ModalesEspecializados --> ModalsUI["src/ui/modals.js"]

  subgraph Laboratorio25D ["Laboratorio 2.5D (#lab - Layout 4-5-3)"]
    ColIzquierda["Panel Izquierdo (Selector de Dosis, Pestañas Sustancias/Personalizados, Estado)"]
    ColCentral["Mesa de Trabajo 2.5D (Termostato -40..800 °C, Reloj 0..4x, Vaso, Limpiar, Juntar)"]
    ColDerecha["Panel Derecho (Telemetría pH/T/V, Bitácora de Reacciones, Balance Químico)"]
  end

  Store --> Laboratorio25D
  Laboratorio25D --> ViewsUI["src/ui/views.js + src/visuals/stage25d.js"]

  subgraph MotoresQuimicos ["Motores Químicos y Físicos"]
    ReactionEngine["src/chemistry/reactionEngine.js (Balance Estequiométrico y Detección de Explosión)"]
    SynthEngine["src/chemistry/synthesizerEngine.js (Evaluación de Compuestos Sintetizados)"]
    BeakerRestore["src/state/beakerRestore.js (Auto-Restauración Determinista del Vaso)"]
    VirtualClock["src/state/virtualClock.js (Reloj Virtual Desacoplado 0x..4x)"]
    TempModel["src/chemistry/temperatureModel.js (Inercia Térmica Newtoniana)"]
  end

  Store --> MotoresQuimicos
  MotoresQuimicos --> Store

  subgraph CapaPersistencia ["Persistencia Híbrida y Resiliencia"]
    ApiClient["src/api/client.js (ScienceTICApiClient)"]
    PostgresBackend["Backend PostgreSQL (server/ - REST API)"]
    IndexedDBFallback["IndexedDB Offline Fallback (ScienceTIC_OfflineDB_v1)"]
    LocalStorageRepo["LocalStorage (Experimentos y Preferencias)"]
  end

  Store --> CapaPersistencia
  ApiClient --> PostgresBackend
  ApiClient -.->|Offline / Fallback| IndexedDBFallback
  Store --> LocalStorageRepo
```

## 4. Subsistema de Metrología y Principios Cuantitativos (Fase 7)
1. **Magnitudes y Unidades Soportadas:** Masa (`mg`, `g`, `kg`), Volumen (`mL`, `L`, `drops`), Moles (`mmol`, `mol`) y Concentración (`M`, `mol/L`).
2. **Incompatibilidad Dimensional Estricta:** Conversiones cruzadas inválidas se rechazan con `INCOMPATIBLE_DIMENSIONS`.
3. **Precisión Interna vs. Formateo de Presentación:** Cálculos en precisión IEEE-754 completa ($\Delta m < 10^{-12}\text{ g}$); formateo en DOM mediante `formatQuantityForDisplay`.
4. **Prohibición de Propiedades Inventadas:** Sustancias no verificadas no asumen densidades arbitrarias.
5. **Trazabilidad de Procedencia (`provenance`):** Clasificación en `input`, `calculated` o `approximated`.
6. **Desglose Didáctico Paso a Paso:** Panel `#lab-quantitative-breakdown` documenta cada paso estequiométrico.

## 5. Subsistemas Térmico, Reloj, pH e Indicadores, y Solubilidad (Fase 8)
1. **Modelo Térmico y Sensor PT100 (`temperatureModel.js`):** Rango seguro 0.0 °C a 100.0 °C; rango simulador -20.0 °C a 150.0 °C; precisión simulada $\pm 0.1\text{ }^\circ\text{C}$; detección de congelación/ebullición del disolvente; historial térmico inmutable.
2. **Reloj Virtual Desacoplado (`virtualClock.js`):** Multiplicadores 0× (pausa), 0.5×, 1×, 2× y 4× sin alterar transiciones CSS ni re-ignitar reacciones estáticas.
3. **Cálculo Científico de pH (`phEngine.js`):** Deducción estricta $[\text{H}^+]$ y $[\text{OH}^-]$ con neutralización previa. **Prohibición total de medias aritméticas de pH.**
4. **Viraje Cromático de Indicadores (`indicatorData.js`):** Fenolftaleína e indicador universal de Yamada con interpolación espectral RGB pura.
5. **Dinámica de Solubilidad $S(T)$ (`solubilityEngine.js`):** Curvas tabuladas para sales, cálculo de sedimento y redisolución térmica por calor o adición de agua.

## 6. Subsistema de Instrumentos, Ensayo de Llama y Reconocimiento de Gases (Fase 9)
1. **Contrato Común Formal de Instrumentos (`src/lab/instrumentRegistry.js`):**
   - Interfaz común: `id`, `nameEs/En`, `descriptionEs/En`, `category`, `usageConditions`, `availableActions`, `initialState`, `validate()`, `execute()`, `cancel()`, `visualAssets`, `educationalNotes`, `testSpec`.
   - Validador estricto `validateInstrumentContract` asegurando que ningún instrumento mal formado acceda al simulador.
   - Operaciones con garantía de invarianza de masa en los recipientes ($\Delta m < 10^{-12}\text{ g}$).
2. **Los 5 Instrumentos Modulares:**
   - `ph_meter`: sensor electroquímico con PT100 para lectura directa de pH en disolución acuosa.
   - `indicator_dropper`: microdosificación (1 gota ≈ 0.05 mL) de fenolftaleína o indicador universal.
   - `bunsen_burner`: quemador con control de aire distinguiendo llama azul oxidante (~950 °C) de amarilla (~450 °C), emitiendo efectos `set_temperature`.
   - `flame_tester`: asa de ensayo con impregnación, calcinación y excitación cuántica en zona azul no luminosa.
   - `gas_collector_tester`: trampa de captación para gases desprendidos con ensayo de astilla/llama e ignición controlada.
3. **Física Cuántica vs. Combustión en Ensayo de Llama (`flameEmissionData.js`):**
   - Perfiles de emisión atómica verificados: $\text{Na}^+$ (amarillo `#FFEE00`, 589.0 nm), $\text{Cu}^{2+}$ (verde `#00E676`, 510.5 nm), $\text{K}^+$ (violeta `#B388FF`, 766.5 nm) y cationes no diagnósticos en el visible ($\text{Zn}^{2+}$, incoloro).
   - Descargo cuántico explícito: la coloración se debe a la desexcitación electrónica radiativa ($\Delta E = h\nu = \frac{hc}{\lambda}$), **no a combustión de la sustancia**.
4. **Reconocimiento Virtual de Gases y Seguridad Pedagógica (`gasTestingData.js`):**
   - Distinción entre gas combustible ($\text{H}_2$) y gas extintor/incombustible ($\text{CO}_2$).
   - Astilla incandescente: produce "pop" característico con $\text{H}_2$ y extinción instantánea con $\text{CO}_2$.
   - Advertencia estricta de seguridad contra ensayos no homologados en el mundo real.

## 7. Arquitectura de Plugins Internos, Sandbox y Ciclo de Vida (Fase 10)
1. **Contrato Declarativo de Plugins (`src/plugins/pluginManager.js`):**
   - Cada plugin/módulo declara formalmente: `id`, `name`, `version`, `category` (`minigame`, `diagnostic`, `tool`), `description`, `dependencies` (array de IDs) y `lifecycle: { init, mount, pause, resume, reset, unmount }`.
   - Validador estricto `validatePluginContract(plugin)` que comprueba estructura, tipos, ciclo de vida e idoneidad antes de permitir el registro.
   - Prevención de colisiones: rechazo de IDs duplicados (`DUPLICATE_PLUGIN_ID`) y rechazo por dependencias no satisfechas (`MISSING_DEPENDENCIES`).
2. **Sandbox, Contexto Seguro y Resource Tracker Auditable:**
   - La inyección de dependencias a cada plugin se realiza mediante `createPluginContext(plugin)` que provee acceso al store, despacho de acciones, bus de eventos desacoplado (`PluginEventBus`) y un `ResourceTracker` transparente.
   - El `ResourceTracker` intercepta llamadas a `addEventListener`, `setTimeout`, `setInterval` y `requestAnimationFrame`. Al invocar `unmount()`, limpia obligatoriamente todos los registros, garantizando **0 listeners huérfanos, 0 timers residuales y 0 animaciones activas**.
3. **Error Boundary por Módulo y Aislamiento de Fallos:**
   - Cada invocación al ciclo de vida del plugin (`mount`, `pause`, `resume`, `reset`, `unmount`) está protegida por un bloque de contención de excepciones.
   - Si un plugin arroja un error síncrono o durante su montado, el gestor marca el módulo como `errored`, emite un aviso comprensible en la UI y permite desmontarlo con seguridad sin comprometer la estabilidad del sistema ni la sesión activa del usuario.
4. **Preservación Sagrada del Estado del Laboratorio:**
   - El espacio de nombres del laboratorio (`labModel.js`) permanece estrictamente desacoplado del gestor de plugins.
   - Entrar a un minijuego, interactuar con él, puntuar, pausar, reiniciar, salir o sufrir un error controlado jamás muta los recipientes, masas ($\Delta m = 0\text{ g}$, $\Delta m < 10^{-12}\text{ g}$), volúmenes ($\Delta V = 0\text{ mL}$), temperaturas, pH, reactivos o historial de acciones del laboratorio `#lab`.
5. **Minijuego Arcade de Balanceo de Ecuaciones Químicas (`equationBalancerPlugin.js`):**
   - 5 retos químicos declarativos con estequiometría verificada.
   - Verificador atómico en tiempo real elemento por elemento (`evaluateEquationCoefficients`).
   - HUD arcade retro con puntuación, racha, steppers accesibles ($\ge 44\times 44\text{ px}$), controles de pausa/reanudación/reinicio y salida limpia con desmontaje total.

## 8. Dominio de Herramientas Educativas Desacopladas (Fase 11)
1. **Desacoplamiento Total del Núcleo:**
   - La lógica matemática, química y algorítmica de las 4 herramientas reside en `src/tools/` en módulos ES puros, completamente independientes del DOM y de `src/state/labModel.js`.
   - Cada herramienta se encapsula como un plugin registrado bajo la categoría `educational_tool` mediante `src/plugins/`, permitiendo montarse, interactuar y desmontarse con auditoría estricta de recursos.
2. **Tabla Periódica IUPAC 2021 (`src/tools/periodicTableData.js`):**
   - Estructuración inmutable de los 118 elementos químicos ($Z=1\dots118$).
   - Pesos atómicos estándar IUPAC/CIAAW 2021 sin redondeos prematuros.
   - Motor de consulta `queryElements` con soporte para búsqueda textual libre y filtrado cruzado por categoría, bloque orbital ($s, p, d, f$), estado de agregación a 20 °C y nivel de verificación científica.
   - Prohibición de ceros silenciosos: propiedades no determinadas mantienen `value: null` estricto con unidades documentadas.
3. **Balanceador Analítico Determinista (`src/tools/equationSolver.js`):**
   - Parser algorítmico de fórmulas complejas con soporte para subíndices, paréntesis anidados y cargas iónicas ($\text{Cu}^{2+}$, $\text{Zn}^{2+}$, $\text{SO}_4^{2-}$).
   - Conteo atómico exacto elemento por elemento y verificación de conservación de carga neta.
   - Algoritmo de eliminación de Gauss-Jordan sobre fracciones racionales exactas ($\mathbb{Q}$), garantizando los coeficientes enteros positivos mínimos sin métodos estocásticos ni bucles de tanteo.
   - Validación estricta con rechazo y diagnóstico claro de sintaxis errónea (`MALFORMED_FORMULA`), ecuaciones incompletas (`EMPTY_MEMBERS`) y elementos no conservados (`UNCONSERVED_ELEMENTS`).
4. **Simulador Cuantitativo de Titulación Ácido-Base (`src/tools/titrationEngine.js`):**
   - Modelado analítico riguroso de valoración: ácido fuerte + base fuerte ($\text{HCl} + \text{NaOH}$) y ácido débil + base fuerte ($\text{CH}_3\text{COOH} + \text{NaOH}, K_a = 1.8\times 10^{-5}, \text{p}K_a = 4.74$).
   - Deducción analítica exacta del volumen de equivalencia ($V_{eq} = \frac{C_a V_a \nu_a}{C_b \nu_b}$).
   - Generador procedimental de la curva sigmoidea teórica de pH con coordenadas exactas SVG (`pathD`).
   - Simulación en tiempo real del viraje de indicadores ácido-base (fenolftaleína e indicador universal de Yamada).
   - Declaración explícita de supuestos teóricos (disolución acuosa ideal, coeficientes de actividad unitarios $\gamma_i \approx 1$, temperatura estandarizada a 25.0 °C con $K_w = 1.0\times 10^{-14}$) y limitaciones físico-químicas.
5. **Marcha Analítica Cualitativa de Sales (`src/tools/saltAnalysisEngine.js`):**
   - Marcha sistemática estructurada en 4 ensayos diagnósticos: ensayo a la llama (emisión atómica), precipitación con $\text{AgNO}_3$, desprendimiento de gas con $\text{HCl}$ y precipitación con $\text{NaOH}$.
   - Catálogo verificado de sales inorgánicas con propiedades observables canónicas.
   - Modo de exploración guiada y modo reto con muestras incógnitas anónimas generadas deterministamente.
   - Evaluador de hipótesis y deducciones estudiantiles con retroalimentación formativa.

## 9. Subsistema de Guardado, Recuperación y Versionado (Fase 12)
1. **Desacoplamiento Estricto entre Almacenamiento y UI:**
   - La persistencia reside en `src/storage/` sin dependencias hacia `src/ui/views.js` o elementos DOM.
   - El store interactúa con la persistencia mediante una fachada declarativa (`experimentRepo`, `preferencesStorage`).
2. **Separación de Preferencias y Almacén Estructurado:**
   - Preferencias ligeras de usuario (`labquest_25d_v1_settings`): guardadas atómicamente en `preferencesStorage.js`.
   - Repositorio estructurado de experimentos (`labquest_25d_v1_experiments`): administrado transaccionalmente por `experimentStorage.js`.
3. **Esquema Canónico v1 y Validación Formal (`experimentSchema.js`):**
   - Estructura envelope obligatoria: `id` (prefijo `exp_`), `title`, `createdAt`, `updatedAt`, `schemaVersion` (1), `engineVersion`, `catalogVersion`, `rulesetVersion`, `vesselState: { activeVesselId, vessels }`, `conditions: { temperatureC, virtualTimeSec, timeSpeed, currentPh, activeIndicators }`, `observations`, `result`, `traceability`.
   - Validador puro `validateExperimentRecord(record)` con verificación de campos, tipos, fechas ISO y estructura interna.
4. **Cuarentena de Registros Corruptos (Cero Borrado Silencioso):**
   - Registros JSON no analizables, registros sin ID o corruptos que no superan la validación ni la migración son aislados en el array `quarantined[]`.
   - La bitácora `#saved` alerta al usuario con una caja ámbar interactiva que permite ver el motivo del fallo, inspeccionar los datos crudos y descartar manualmente bajo confirmación.
5. **Trazabilidad Científica Multidimensional:**
   - Cada experimento guarda la versión del motor, versión del catálogo y versión de las reglas químicas con las que fue evaluado.
   - Si la versión de reglas del experimento difiere de la actual, la interfaz muestra una advertencia de discrepancia sin modificar ni recalcular retroactivamente el experimento histórico.
6. **Restauración Pura en el Laboratorio (`labModel.js`):**
   - `applyRestoreExperimentState(currentLabState, savedExperiment)`: reconstruye el estado completo del laboratorio respetando la conservación de masa ($\Delta m = 0\text{ g}$) y volumen ($\Delta V = 0\text{ mL}$), rehidratando los componentes con sus masas y fases originales.
7. **Exportación e Importación JSON:**
   - Descarga de archivo `.json` canónico individual o colección completa con metadata `labquest_export_v1`.
   - Importación con validación exhaustiva de esquemas, detección de duplicados y reporte detallado de errores.

## 10. Ampliación de Contenido Dirigida por Datos y Validación Científica (Fase 13)
1. **Arquitectura Extensible sin Alteración del Núcleo:**
   - La expansión del catálogo químico a 37 sustancias verificadas y del motor estequiométrico a 12 reglas de reacción se realiza exclusivamente sobre las estructuras declarativas de datos (`catalogData.js`, `reactionData.js`, `solubilityEngine.js`, `flameEmissionData.js`, `indicatorData.js`), preservando intacta la lógica de evaluación en `reactionEngine.js` y `mixtureEvaluator.js`.
2. **Rigor Bibliográfico Primario y Cero Ceros Silenciosos:**
   - Cada sustancia incorpora su objeto `sourceRecord` referenciando fuentes científicas estándar (NIST Chemistry WebBook, CRC Handbook of Chemistry and Physics 104ª Ed., PubChem CID, IUPAC/CIAAW 2021).
   - Prohibición estricta de valores 0 por defecto: toda propiedad no determinada o en revisión emplea `value: null`, reservando el 0 exclusivamente para magnitudes termodinámicas reales (como el punto de fusión del agua pura a 0.0 °C).
3. **Conservación Rigurosa de Masa y Carga:**
   - Las 8 nuevas reacciones balanceadas cubren neutralizaciones ($\text{HNO}_3 + \text{KOH}$, $\text{HCl} + \text{NH}_3$, $\text{HCl} + \text{Ca(OH)}_2$), precipitaciones con cambios cromáticos y morfológicos notorios ($\text{BaSO}_4\downarrow$, $\text{PbI}_2\downarrow$, $\text{Cu(OH)}_2\downarrow$, $\text{Fe(OH)}_3\downarrow$) y descomposición ácido-carbonato ($\text{CaCO}_3 + 2\text{HCl} \to \text{CaCl}_2 + \text{H}_2\text{O} + \text{CO}_2\uparrow$). Todas cumplen $\Delta m < 10^{-12}\text{ g}$.
4. **Expansión Espectroscópica y Cromática:**
   - Perfiles atómicos de emisión a la llama con descargo cuántico explícito ($\lambda$ nm, sRGB) para litio, bario, calcio, potasio, sodio y cobre.
   - Perfiles continuos de indicadores con viraje sigmoideo e interpolación espectral para azul de bromotimol (pH 6.0–7.6) y naranja de metilo (pH 3.1–4.4).
   - Constantes de producto de solubilidad ($K_{sp}$) y curvas de saturación térmica a 0 °C, 20 °C, 50 °C y 100 °C.

## 11. Rendimiento, Accesibilidad, Responsive y Modo Offline (Fase 14)
1. **Accesibilidad Semántica Universal (WCAG AA/AAA):**
   - Enlace accesible directo `.skip-link` insertado en la cabecera HUD para omitir navegación repetitiva y saltar directo al bloque principal `<main id="main-content">`.
   - Regiones vivas dinámicas `aria-live="polite"` y roles semánticos (`role="status"`, `role="region"`) en contadores dinámicos de catálogo (`#catalog-results-count`), resúmenes estequiométricos (`#lab-result-summary`), paneles de instrumental activo (`#lab-active-instrument-panel`) y contenedor de cuarentena (`#saved-quarantine-container`).
   - Todos los botones iconográficos sin texto visible (ej. botón `✕` de cierre de instrumentos o descartar avisos) incorporan `aria-label` descriptivo y obligatorio.
   - Soporte nativo para modo de contraste forzado del sistema operativo (`@media (forced-colors: active)`), enlazando tokens de color a palabras clave de sistema (`Highlight`, `Canvas`, `LinkText`, `ButtonText`).

2. **Navegación Unificada por Teclado y Control de Foco:**
   - Indicador de foco dual de alto contraste `:focus-visible`: contorno de 3 px en amarillo neón (`#FFEE00`) sobre el fondo abisal arcade (`#12092B`), e indicador negro carbón (`#1C1B18`) sobre tarjetas de papel cómic (`#F4EFE6`), garantizando ratios de contraste superiores a 12:1 en toda la interfaz.
   - Atajos globales `Alt+1..7` para conmutación inmediata de vistas principales.
   - Despacho unificado de la tecla `Escape`: cierra en cascada errores activos, módulos arcade en `#tools`, instrumentos en `#lab` y selecciones técnicas en `#catalog`.
   - Cero fugas de eventos de teclado: el listener global de ventana `onKeydown` se almacena como referencia nombrada y se desvincula limpiamente en `app.unmount()`.

3. **Modo Offline Autónomo y PWA (`manifest.webmanifest`, `sw.js`):**
   - Manifiesto de aplicación web (`manifest.webmanifest`) con metadatos descriptivos, pantalla `standalone`, orientación libre, colores temáticos (`#12092B`, `#1C1B18`) e iconos vectoriales SVG escalables (64×64, 192×192, 512×512 con propósito `any maskable`).
   - Service Worker modular (`sw.js`) con versión determinista de caché (`labquest-25d-cache-v14`), precaché estático completo de la suite de archivos fuente, estrategia *stale-while-revalidate* y fallback de navegación offline a `./index.html`.
   - Función helper `registerServiceWorker()` exportada en `src/app.js` con registro condicional en contextos seguros (`https:`, `localhost`, `127.0.0.1`), asegurando inmunidad contra interferencias en entornos de pruebas automatizadas.

4. **Presupuesto Ligero de Recursos y Conmutación Determinista de Calidad:**
   - Presupuesto de recursos optimizado: el peso total de todos los archivos de la aplicación no supera 1.3 MB sin empaquetar, garantizando tiempos de carga casi instantáneos incluso en conexiones restringidas.
   - Modo de calidad visual reducida (`visualQuality="low"`) configurable por el usuario o por el sistema: neutraliza scanlines CRT (`--scanline-opacity: 0`), sombras de aberración cromática RGB (`--aberration-shadow: none`) y tramas de semitono Ben-Day (`--halftone-pattern: none`), maximizando los fotogramas por segundo sin degradar la precisión de los cálculos químicos.

5. **Auditoría Multi-Viewport y Cero Fugas de Recursos:**
   - Bucle de estrés auditado con 21 transiciones rápidas y montaje/desmontaje secuencial de herramientas: el Resource Tracker verifica que al cerrar o desmontar módulos se alcanzan exactamente 0 listeners, 0 timers y 0 animaciones huérfanas (`activeResources.total === 0`).
   - Adaptabilidad fluida certificada en 5 viewports canónicos (`360×640`, `390×844`, `768×1024`, `1280×800`, `1920×1080`): 0 px de desbordamiento horizontal (`scrollWidth <= clientWidth + 1`) y todas las áreas táctiles interactivas $\ge 44\times 44\text{ px}$.

## 12. Cierre del Proyecto, Demostración de la Triple Extensibilidad y Congelación de Versión (Fase 15)

1. **Principio de Congelación Arquitectónica (Code Freeze):**
   - La arquitectura del proyecto queda formalmente congelada en la versión canónica `1.0.0-phase15`.
   - No se incorporan capas ad-hoc, pantallas no previstas ni bibliotecas externas. Las 15 fases del Plan Maestro se encuentran concluidas y auditadas.

2. **Demostración Verificada de la Triple Extensibilidad:**
   - La arquitectura modular de LAB QUEST 2.5D demuestra su madurez y desacoplamiento permitiendo ampliar el sistema en sus tres dimensiones clave sin modificar los archivos centrales (`src/state/store.js`, `src/chemistry/reactionEngine.js`, `src/plugins/pluginManager.js`, `src/ui/views.js`):
     - **Extensibilidad de Catálogo (Sustancia Nueva):** Cualquier sustancia química que satisfaga el esquema declarativo (`catalogSchema.js`) puede ser inyectada al vuelo en un `CatalogRepository`, indexada en el buscador y agregada a recipientes con cálculo determinista de masa y moles.
     - **Extensibilidad de Reacciones (Regla Nueva):** Nuevas reglas declarativas de reacción que superen la validación atómica y de carga en `reactionSchema.js` se evalúan inmediatamente en `ReactionEngine` deduciendo reactivos limitantes, productos y conservación de masa ($\Delta m < 10^{-12}\text{ g}$).
     - **Extensibilidad de Plugins / Minijuegos (Módulo Nuevo):** Nuevos módulos educativos o minijuegos arcade que implementen el contrato común de ciclo de vida (`init`, `mount`, `pause`, `resume`, `reset`, `unmount`) se registran en `PluginManager`, interactúan con el DOM y se desmontan garantizando cero fugas de listeners o timers (`ResourceTracker.total === 0`).

3. **Invarianza de Memoria e Higiene de Ejecución:**
   - Cero contaminación del objeto global `window`: la aplicación se encapsula por completo en el ámbito de módulo ES (`mountLabQuestApp`), dejando `window.store`, `window.app` y `window.engine` como `undefined`.
   - Limpieza determinista de timers, escuchadores de teclado y listeners de mutación al invocar `unmount()`.
