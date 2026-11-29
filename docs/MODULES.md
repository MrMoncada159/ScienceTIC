# LAB QUEST 2.5D — Catálogo de Módulos (`MODULES.md`)

## 1. Resumen de Módulos (Arquitectura ES Modules Nativos)

Todos los módulos residen bajo `src/` y `styles/`, sin dependencias externas ni bundlers.

| Módulo | Ruta | Capa | Responsabilidad Principal | Estado |
| :--- | :--- | :--- | :--- | :--- |
| **Bootstrap** | `src/main.js` | Entrada | Punto de entrada del navegador (`DOMContentLoaded`), monta la app en `#app`. | Activo (F1–F9) |
| **App Controller** | `src/app.js` | Coordinación UI | Conecta store, router hash, atributos visuales de `<html>`, delegación de eventos de catálogo, dosificación, termostato, reloj virtual, instrumentos modulares (`select`, `action`, `cancel`, `close`), evaluación de reacción, atajos `Alt+1..7`, tecla `Escape` y registro seguro de Service Worker. | Activo (F1–F14) |
| **Config & Defaults** | `src/config/defaults.js` | Configuración | Define `APP_META` (`v1.0.0-phase15`), `ROUTES`, `CANONICAL_PALETTE` (12 colores exactos), `DEFAULT_SETTINGS` y `PHASE_ROADMAP` (F0–F15, completado al 100 %). | Activo (F1–F15) |
| **i18n Dictionary** | `src/i18n/messages.js` | Internacionalización | Diccionarios completos `es` y `en` para las 7 vistas, 15 fases, catálogo, metrología, dosificación, termostato, reloj, pH/indicadores, solubilidad, instrumentos, llama cuántica, gases, accesibilidad (`skipToContent`) y errores. | Activo (F1–F14) |
| **Storage Wrapper** | `src/persistence/storage.js` | Persistencia | Lectura/escritura JSON segura en `localStorage` con degradación controlada en memoria. | Activo (F1–F13) |
| **Error Boundary** | `src/errors/errorBoundary.js` | Resiliencia | Captura errores globales y de validación, emitiendo avisos comprensibles en el banner de UI. | Activo (F1–F13) |
| **Lab & Vessel Model** | `src/state/labModel.js` | Estado Laboratorio | Modelo inmutable (`deepFreeze`) del experimento activo, recipientes, adiciones con validación dimensional y procedencia, termodinámica de mesa, cálculo de pH, solubilidad S(T), ciclo de vida de instrumentos y máquina de reproducción. | Activo (F4–F13) |
| **Virtual Clock** | `src/state/virtualClock.js` | Estado Laboratorio | Reloj virtual desacoplado de la UI: factores de velocidad (0× a 4×), acumulador de segundos virtuales y formateo estándar `mm:ss.s` sin alterar animaciones ni re-ignitar reacciones. | Activo (F8–F13) |
| **App Store** | `src/state/store.js` | Estado | Store inmutable (`deepFreeze`) con acciones de navegación, configuración, catálogo, recipientes, termostato, reloj, instrumentos, reacciones, persistencia y subsistema de plugins. | Activo (F1–F13) |
| **Plugin Manager** | `src/plugins/pluginManager.js` | Plugins & Modularidad | Gestor de plugins desacoplado: validación estricta de contrato (`validatePluginContract`), bus de eventos aislado (`PluginEventBus`), sandbox con `ResourceTracker` (0 listeners, 0 timers, 0 animaciones huérfanas) y Error Boundary por módulo. | Activo (F10–F13) |
| **Equation Balancer Plugin** | `src/plugins/equationBalancerPlugin.js` | Minijuegos / Didáctica | Minijuego arcade retro completo de balanceo de ecuaciones químicas: 5 retos con estequiometría verificada, evaluador atómico en tiempo real, HUD arcade y controles accesibles. | Activo (F10) |
| **Periodic Table Plugin** | `src/plugins/periodicTablePlugin.js` | Herramientas Educativas | Explorador interactivo de los 118 elementos químicos IUPAC 2021, búsqueda, filtros combinados, ficha técnica sin ceros silenciosos y comparador lado a lado. | Activo (F11) |
| **Analytical Balancer Plugin** | `src/plugins/equationBalancerToolPlugin.js` | Herramientas Educativas | Herramienta analítica de balanceo de ecuaciones químicas arbitrarias mediante álgebra lineal exacta (Gauss-Jordan) y explicación didáctica paso a paso. | Activo (F11) |
| **Titration Simulator Plugin** | `src/plugins/titrationPlugin.js` | Herramientas Educativas | Simulador cuantitativo de valoración ácido-base con bureta de precisión, curva sigmoidea de pH en tiempo real, viraje cromático y supuestos declarados. | Activo (F11) |
| **Qualitative Salt Analyzer Plugin** | `src/plugins/saltAnalysisPlugin.js` | Herramientas Educativas | Marcha analítica sistemática (llama, AgNO3, HCl, NaOH), modo de exploración guiada y modo reto de muestra incógnita. | Activo (F11) |
| **Diagnostic Plugins** | `src/plugins/diagnosticPlugin.js` | Diagnóstico & QA | Plugins de prueba y casos límite: sonda de telemetría (`diagnostic_probe`), módulo con fallo inducido (`faulty_mount_plugin`) y módulo con dependencias ausentes. | Activo (F10) |
| **Plugins Index** | `src/plugins/index.js` | Plugins / Barril | Exportación pública de plugins, contrato declarativo y factoría del gestor con plugins por defecto pre-registrados. | Activo (F10–F13) |
| **Periodic Table Data Engine** | `src/tools/periodicTableData.js` | Dominio Herramientas | Catálogo exhaustivo de 118 elementos estructurados IUPAC 2021, motor de consulta multicriterio y metadatos sin ceros silenciosos. | Activo (F11) |
| **Equation Solver Engine** | `src/tools/equationSolver.js` | Dominio Herramientas | Parser algebraico, conteo atómico por elemento, balance de carga y algoritmo exacto de Gauss-Jordan sobre números racionales. | Activo (F11) |
| **Titration Engine** | `src/tools/titrationEngine.js` | Dominio Herramientas | Modelos de valoración analítica, deducción de Veq, cálculo de pH en tiempo real, trazado de curva sigmoidea SVG y supuestos teóricos. | Activo (F11) |
| **Salt Analysis Engine** | `src/tools/saltAnalysisEngine.js` | Dominio Herramientas | Marcha analítica sistemática de 4 pruebas diagnósticas, generador de muestras incógnitas deterministas y evaluador de deducciones. | Activo (F11) |
| **Tools Index** | `src/tools/index.js` | Dominio Herramientas | Barril público y exportación centralizada de motores de herramientas educativas. | Activo (F11) |
| **Stage 2.5D** | `src/visuals/stage25d.js` | Visualización 2.5D | Renderiza los 4 planos de profundidad, actualiza dinámicamente el nivel visual de los recipientes, superposiciones SVG de instrumentos activos, llama Bunsen regulable (`#svg-bunsen-flame`) e inyección de SVG de reacción (`renderVesselReactionSvg`). | Activo (F1–F13) |
| **Game Feel Engine** | `src/visuals/gameFeel.js` | Visuales / 3C Puro | Motor determinista sin DOM para resortes sub-paso, cámara con trauma² y ruido 1D, hitstop acotado (`<= 120 ms`) con slow-mo, simulación superficial de 40 columnas, búfer de entrada (`180 ms`), variación sonora y clasificación térmica de reacciones. | Activo (v1.3.0) |
| **Lab Canvas Renderer** | `src/visuals/labCanvasRenderer.js` | Visualización 2.5D Canvas | Lienzo interactivo 2.5D con independencia de tasa de refresco, `ResizeObserver`, cámara física, *squash & stretch* del recipiente, gotas con *smear* e impacto en menisco, chispas aditivas, doble onda de choque y fragmentos de vidrio. | Activo (Fase C–v1.3.0) |
| **Reaction Visuals** | `src/visuals/reactionVisuals.js` | Visuales de Reacción | Traduce puramente el resultado químico a eventos visuales deterministas: turbidez, sedimento en fondo, copos en suspensión, burbujas procedimentales SVG, sensores arcade HUD y explicaciones pedagógicas de ausencia de cambio visible. | Activo (F6–F13) |
| **Ink Art Vector Assets** | `src/visuals/inkArt.js` | Ilustración SVG | Recursos vectoriales SVG de trabajo coherentes con la estética Neo-Vintage Arcade Ink para `home`, `catalog`, `tools` y `saved`. | Activo (F2–F13) |
| **UI Components** | `src/ui/components.js` | Presentación | Cabecera HUD con título `.arcade-glitch-title`, barra de navegación accesible, insignias de fase/evidencia, banner de error y pie de página. | Activo (F1–F13) |
| **UI Juice & Haptics** | `src/ui/juice.js` | Presentación / Juice | Capa `#juice-layer` sobre `document.body` (inmune a re-renderizados de `#app`) para textos flotantes (`floatText`), destellos de pantalla (`flashViewport`) y patrones hápticos (`haptic`), respetando `reduced-motion`. | Activo (v1.3.0) |
| **Route Views** | `src/ui/views.js` | Presentación | Renderizadores puros de las 7 vistas (`home`, `lab`, `catalog`, `tools`, `saved`, `help`, `settings`). | Activo (F1–F13) |
| **Instrument Registry** | `src/lab/instrumentRegistry.js` | Dominio Laboratorio | Registro formal y contrato común de instrumentos (`validateInstrumentContract`). Define los 5 instrumentos modulares: sonda digital de pH, cuentagotas de indicadores, mechero Bunsen, asa de ensayo a la llama y campana colectora de gases. | Activo (F9) |
| **Flame Emission Data** | `src/chemistry/flameEmissionData.js` | Dominio Químico / Espectroscopia | Perfiles verificados de emisión atómica cuántica ($\text{Li}^+$, $\text{Ca}^{2+}$, $\text{Ba}^{2+}$, $\text{K}^+$, $\text{Na}^+$, $\text{Cu}^{2+}$, no diagnóstica), resolución determinista en recipientes y descargo cuántico explícito contra combustión. | Activo (F9, F13) |
| **Gas Testing Data** | `src/chemistry/gasTestingData.js` | Dominio Químico / Análisis Cualitativo | Perfiles de gases ($\text{H}_2$ vs $\text{CO}_2$), detección de gases desprendidos en recipientes, prueba virtual con astilla incandescente (pop vs extinción) y avisos pedagógicos de seguridad. | Activo (F9) |
| **Temperature Model** | `src/chemistry/temperatureModel.js` | Dominio Químico / Físico | Rango seguro operativo (0-100 °C), límites absolutos (-20 a 150 °C), sensor simulado PT100, detección de cambios de fase (congelación/ebullición) e historial térmico inmutable. | Activo (F8–F13) |
| **pH Engine** | `src/chemistry/phEngine.js` | Dominio Químico | Cálculo científico estricto de pH a partir de [H+] y [OH-] molares con neutralización previa, prohibición absoluta de medias aritméticas, manejo de medios secos e historial de transiciones. | Activo (F8–F13) |
| **Indicator Data** | `src/chemistry/indicatorData.js` | Datos / Colorimetría | Perfiles espectrales continuos de fenolftaleína, indicador universal, azul de bromotimol y naranja de metilo con interpolación cromática RGB y gradientes CSS. | Activo (F8, F13) |
| **Solubility Engine** | `src/chemistry/solubilityEngine.js` | Dominio Químico | Curvas térmicas de saturación S(T) y constantes de producto de solubilidad ($K_{sp}$ a 25 °C) para sales y precipitados clásicos. | Activo (F8, F13) |
| **Unit System** | `src/chemistry/unitSystem.js` | Dominio Químico / Metrología | Magnitudes y unidades científicas (masa, volumen, moles, concentración), conversiones dimensionales exactas, derivación estricta de moles sin inventar propiedades, trazabilidad de procedencia (`input`, `calculated`, `approximated`), formateo de presentación y generador de desglose didáctico. | Activo (F7–F13) |
| **Catalog Schema** | `src/chemistry/catalogSchema.js` | Dominio Químico | Esquema formal y validador de sustancias (`validateSubstanceRecord`, `validateCatalogCollection`, `validatePropertyDescriptor`) con prohibición de ceros silenciosos. | Activo (F3–F13) |
| **Catalog Data** | `src/chemistry/catalogData.js` | Datos Químicos | Catálogo expandido de 37 sustancias verificadas con fuentes bibliográficas primarias (IUPAC, NIST, CRC, PubChem) y sin ceros silenciosos. | Activo (F3, F13) |
| **Catalog Service** | `src/chemistry/catalogService.js` | Dominio Químico | Repositorio reactivo (`createCatalogRepository`), buscador multicriterio (`querySubstances`) e inyección dinámica (`registerDataRecords`). | Activo (F3–F13) |
| **Formula Utils** | `src/chemistry/formulaUtils.js` | Dominio Químico | Parser determinista de fórmulas (`parseFormula`), tabla de pesos atómicos IUPAC 2021 (`ATOMIC_WEIGHTS`), cálculo de masa molar y formateadores visuales. | Activo (F5–F13) |
| **Reaction Schema** | `src/chemistry/reactionSchema.js` | Dominio Químico | Esquema declarativo de reglas de reacción, validador de balance atómico, de carga y conservación estricta de masa (`checkEquationBalance`) y formateador de ecuaciones. | Activo (F5–F13) |
| **Reaction Data** | `src/chemistry/reactionData.js` | Datos Químicos | Reglas declarativas verificadas (`INITIAL_REACTION_RULES` v1.1.0-phase13, 12 reglas estequiométricas completas con 8 nuevas reacciones balanceadas). | Activo (F5, F9, F13) |
| **Reaction Engine** | `src/chemistry/reactionEngine.js` | Dominio Químico | Motor estequiométrico determinista (`createReactionEngine`): normalización de inventario, verificación de condiciones, reactivo limitante, avance ($\xi$), productos, conservación de masa sin redondeo prematuro ($\Delta m < 10^{-12}\text{ g}$), prevención de bucles (`already_evaluated`) y clasificación de mezclas. | Activo (F5–F13) |
| **Chemistry Index** | `src/chemistry/index.js` | Dominio Químico | API pública de la capa química: exporta catálogo, fórmulas, balance, reglas, motor de reacciones, metrología, termodinámica, pH, indicadores, solubilidad, llama y gases. | Activo (F1–F13) |
| **Lab Index** | `src/lab/index.js` | Dominio Laboratorio | Re-exporta el modelo de recipientes activos, ciclo de instrumentos modulares, termostato y reproducción. | Activo (F4–F13) |
| **Preferences Storage** | `src/storage/preferencesStorage.js` | Persistencia | Gestión atómica y aislada de preferencias de usuario (`labquest_25d_v1_settings`) con fallback seguro en memoria. | Activo (F12) |
| **Experiment Schema** | `src/storage/experimentSchema.js` | Persistencia / Esquema | Esquema v1, validación formal (`validateExperimentRecord`), envelopes congelados, detector de formatos legacy y migrador a v1 (`migrateExperimentRecord`). | Activo (F12) |
| **Experiment Storage Repository** | `src/storage/experimentStorage.js` | Persistencia / Repositorio | Repositorio estructurado CRUD (`createExperimentRepository`), transacciones, métricas de cuota, cuarentena de corruptos y exportación/importación JSON. | Activo (F12) |
| **Storage Index Facade** | `src/storage/index.js` | Persistencia / Fachada | Barril y exportación pública unificada de la capa de persistencia para el store y la aplicación. | Activo (F12) |
| **Web App Manifest** | `manifest.webmanifest` | PWA / Offline | Manifiesto estándar PWA con iconos vectoriales (64x64, 192x192, 512x512), visualización standalone y colores temáticos canónicos. | Activo (F14) |
| **Service Worker** | `sw.js` | PWA / Caché Offline | Service Worker con precaché determinista (`labquest-25d-cache-v14`), estrategia stale-while-revalidate y fallback offline a `./index.html`. | Activo (F14) |
| **Test Suites** | `src/tests/testSuites.js` | Calidad (QA) | Suite automatizada en navegador (`T01` a `T85`) para Fases 1 a 15 (85/85 PASS, 100 %). | Activo (F1–F15) |
| **Project Readme** | `README.md` | Documentación | Guía técnica y de inicio rápido en la raíz del proyecto. | Activo (F15) |

## 2. Hojas de Estilo Modulares (`styles/`)

- `styles/tokens.css`: Variables CSS de los 12 colores canónicos, tipografía segura offline, sombras Off-Register y selectores de calidad/efectos (`data-visual-quality`, `data-crt`, `data-aberration`, `data-halftone`).
- `styles/base.css`: Reset, tipografía fluida, filtro CRT scanlines en `body::after`, foco accesible `:focus-visible`, áreas táctiles mínimas de `44×44 px` y soporte para `prefers-reduced-motion`.
- `styles/layout.css`: Maquetación fluida CSS Grid/Flexbox adaptable a escritorio (`1280×800`) y móvil (`390×844`) sin desbordamiento horizontal.
- `styles/components.css`: Estilos de tarjetas `.ink-card` y `.arcade-card`, estados de botones (`default`, `:hover`, `:focus-visible`, `:active`, `:disabled`), gabinete arcade `.arcade-game-cabinet`, controles steppers `.arcade-stepper-btn`, escenario `.stage-25d`, telemetría `.telemetry-grid`, controles térmicos, escala continua de pH, panel de solubilidad, panel interactivo de instrumentos `.instrument-panel-box`, catálogo `.catalog-layout`, bloque de reacciones `.reaction-result-box`, muestrario `.palette-swatch-grid` y galería de plugins.

## 3. Guía de Creación, Registro y Pruebas de Plugins / Módulos Internos

Esta guía detalla los pasos para agregar un nuevo minijuego, herramienta o módulo de diagnóstico en LAB QUEST 2.5D **sin tocar el núcleo** (`src/app.js`, `src/state/labModel.js` ni `src/chemistry/`).

### Paso 1: Declarar el Contrato del Plugin
Crea un archivo ES Module (por ejemplo, `src/plugins/miNuevoPlugin.js`). Debe exportar un objeto que cumpla con el contrato `PLUGIN_LAYER_CONTRACT`:

```javascript
export const miNuevoPlugin = Object.freeze({
  id: 'mi_nuevo_plugin',             // Identificador único (alfanumérico y guiones bajos)
  name: 'Mi Nuevo Minijuego',         // Nombre descriptivo
  version: '1.0.0',                  // Versión semántica
  category: 'minigame',              // 'minigame' | 'diagnostic' | 'tool'
  description: 'Descripción breve del módulo didáctico.',
  dependencies: Object.freeze([]),    // Array de IDs de otros plugins requeridos (si aplica)
  lifecycle: Object.freeze({
    init(context) {
      // Inicialización única al registrarse en el sistema
      // context.store, context.eventBus, context.resources
    },
    mount(containerElement, context) {
      // Montado en el contenedor DOM provisto (#plugin-mount-container)
      containerElement.innerHTML = `
        <div class="arcade-card">
          <h3>Mi Nuevo Minijuego</h3>
          <button id="btn-mi-accion" class="btn btn-primary">Pulsar</button>
        </div>
      `;
      // Usar SIEMPRE context.resources para listeners y timers:
      const btn = containerElement.querySelector('#btn-mi-accion');
      context.resources.addEventListener(btn, 'click', () => {
        console.log('Botón pulsado');
      });
    },
    pause(context) {
      // Pausar animaciones o contadores internos
    },
    resume(context) {
      // Reanudar timers o animaciones
    },
    reset(context) {
      // Restablecer el estado interno del juego
    },
    unmount(context) {
      // Desmontar vistas. El context.resources limpiará automáticamente
      // todos los listeners, timers y requestAnimationFrame registrados.
    }
  })
});
```

### Paso 2: Uso Obligatorio del `ResourceTracker` (`context.resources`)
Para evitar fugas de memoria y asegurar que las pruebas de auditoría de recursos pasen:
- **Event Listeners:** Usa `context.resources.addEventListener(elemento, 'evento', callback)`.
- **Timers:** Usa `context.resources.setTimeout(fn, delay)` y `context.resources.setInterval(fn, delay)`.
- **Animaciones:** Usa `context.resources.requestAnimationFrame(callback)`.
Al invocar `pluginManager.unmount()`, el gestor invocará `context.resources.cleanupAll()`, garantizando exactamente **0 listeners activos, 0 timers huérfanos y 0 animaciones pendientes**.

### Paso 3: Registrar el Plugin en el Gestor
Importa el nuevo plugin y regístralo mediante `register(plugin)`:
```javascript
import { createDefaultPluginManager } from '../plugins/pluginManager.js';
import { miNuevoPlugin } from '../plugins/miNuevoPlugin.js';

const manager = createDefaultPluginManager();
const result = manager.register(miNuevoPlugin);
if (!result.ok) {
  console.error('Error al registrar plugin:', result.errors);
}
```

### Paso 4: Probar Aislamiento y Preservación del Laboratorio
En `src/tests/testSuites.js`, agrega una prueba que verifique:
1. `validatePluginContract(miNuevoPlugin).valid === true`.
2. El registro detecta IDs duplicados si se intenta re-registrar.
3. El ciclo completo (`mount` -> `pause` -> `resume` -> `reset` -> `unmount`) ejecuta sin errores.
4. Tras `unmount()`, `context.resources.getActiveCount()` es exactamente `{ listeners: 0, timers: 0, animationFrames: 0 }`.
5. El estado del laboratorio en `#lab` (`beaker_250`, masa, volumen, temperatura, pH e historial de acciones) permanece estrictamente idéntico ($\Delta m = 0\text{ g}$).

## 4. Arquitectura y Uso de la Capa de Persistencia (`src/storage/`) (Fase 12)

La capa de almacenamiento garantiza el desacoplamiento total entre las operaciones de persistencia y la interfaz visual.

### Módulos Componentes:
- **`preferencesStorage.js`**: Operaciones atómicas (`loadUserPreferences`, `saveUserPreferences`, `clearUserPreferences`) sobre la clave `labquest_25d_v1_settings`.
- **`experimentSchema.js`**: Esquema envelope `v1`, validación pura (`validateExperimentRecord`), detector legacy (`isLegacyRecord`), migrador (`migrateExperimentRecord`) y constructor (`createExperimentEnvelope`).
- **`experimentStorage.js`**: Repositorio estructurado (`createExperimentRepository({ storageKey })`) que expone:
  - `save(envelope)`: Guarda o actualiza un experimento validado.
  - `getById(id)`: Recupera un experimento específico.
  - `list()`: Devuelve `{ experiments, quarantined }`.
  - `deleteById(id)`: Elimina un registro por ID.
  - `duplicate(id, newTitle)`: Clona con nuevo ID y trazabilidad `duplicatedFromId`.
  - `createFromLabState(labState, title, meta)`: Genera y persiste un sobre desde `#lab`.
  - `getStorageMetrics()`: Retorna conteo de registros, bytes y porcentaje de cuota.
  - `exportAsJson(id)` / `exportAllAsJson()`: Serializa en formato JSON estructurado.
  - `importFromJson(jsonString)`: Deserializa, valida e incorpora experimentos con reporte de errores.
  - `discardQuarantined(quarantineId)`: Permite descarte manual de registros dañados.
- **`index.js`**: Re-exporta la API unificada para su consumo en `src/state/store.js`.
