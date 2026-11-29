# ScienceTIC 2.5D — Biblia de Game Feel (`GAME_FEEL.md`)

Este documento centraliza la calibración de respuesta táctil (3C), cámara física, hitstop, simulación de fluidos, síntesis/variación sonora, capa de *juice* DOM y accesibilidad de **ScienceTIC 2.5D** (`v1.3.0-GameFeel`).

---

## 1. Tabla Maestra de Calibración (`FEEL_TUNING` en `src/visuals/gameFeel.js`)

| Subsistema | Parámetro | Valor Canónico | Propósito |
| :--- | :--- | :--- | :--- |
| **Hitstop** | `maxMs` | `120 ms` | Tope duro anti-congelamiento (jamás detiene `requestAnimationFrame` ni la telemetría). |
| **Hitstop / Slow-mo** | `slowmoScale` / `slowmoMs` | `0.35×` / `220 ms` | Salida orgánica tras el impacto mediante curva *easeOutCubic*. |
| **Cámara (Trauma)** | `decayPerSec` / `maxOffsetPx` / `maxAngleRad` / `frequencyHz` | `1.6 /s` · `14 px` · `0.035 rad` · `22 Hz` | Sacudida cuadrática ($\text{trauma}^2$) por ruido de valor determinista 1D (con *overscan* de 24 px). |
| **Destello** | `decayPerSec` / `reducedMotionCap` | `12 /s` · `0.25` | Flash breve sobre espacio de vista, acotado en `reducedMotion`. |
| **Zoom de Impacto** | `stiffness` / `damping` | `260` / `16` | Resorte subamortiguado de recuperación de encuadre. |
| **Nivel de Líquido** | `liquidSpring.stiffness` / `damping` | `140` / `14` | Llenado y drenaje elástico con leve sobreimpulso y chapoteo. |
| **Squash & Stretch** | `beakerSpring.stiffness` / `damping` | `320` / `18` | Deformación vertical/horizontal del recipiente al recibir gotas, detonaciones o restaurarse. |
| **Superficie 1D** | `columns` / `tension` / `damping` / `spread` / `maxHeightPx` | `40` · `0.025` · `0.025` · `0.25` · `14 px` | Simulación acoplada de ondas superficiales sobre el menisco (60 Hz fijos). |
| **Búfer de Entrada** | `windowMs` | `180 ms` | Encola pulsaciones ocurridas durante hitstop y las drena al instante al terminar. |
| **Partículas** | `maxHigh` / `maxLow` | `600` / `260` | Tope estricto FIFO según calidad visual (`data-visual-quality`). |

### Perfiles por Nivel de Intensidad

| Nivel | Trauma | Hitstop | Flash | Zoom | Háptica (`navigator.vibrate`) |
| :--- | :---: | :---: | :---: | :---: | :--- |
| `explosion` | `0.85` | `90 ms` | `0.85` | `+6%` | `[40, 30, 90]` ms |
| `violent` | `0.45` | `50 ms` | `0.35` | `+3%` | `[25, 20, 40]` ms |
| `exothermic` | `0.22` | `0 ms` | `0.12` | `+1.2%` | `[15]` ms |
| `endothermic` | `0.08` | `0 ms` | `0` | `0` | `[8]` ms |
| `mild` | `0.05` | `0 ms` | `0` | `0` | `[8]` ms |

---

## 2. Línea Temporal de una Explosión (`K + H₂O` / Detonaciones)

1. **$t = 0\text{ ms}$ (Impacto):**
   - `triggerCanvasExplosion` activa trauma `0.85`, hitstop `90 ms`, flash `0.85`, zoom `+0.06` y aplastamiento del vaso (`beakerSpring.v = -3`).
   - Se generan 2 ondas de choque (amarilla inmediata y magenta con retraso de 4 ticks), 40 chispas con estela aditiva, 10 fragmentos de vidrio con rebote (en calidad alta), humo denso y 12 brasas lentas.
   - En paralelo: texto flotante `¡BOOM!` + $\Delta H$, destello radial en `#juice-layer`, patrón háptico `[40, 30, 90]`, `duckBgm()` (-10 dB), `muffleSfx()` (lowpass 700 Hz con recuperación en 450 ms) y zumbido sutil `playEarRing()`. El guard anti-retrigger (250 ms) evita la doble detonación sonora.
2. **$t = 0\text{–}90\text{ ms}$ (Hitstop Activo):**
   - `simDtSec = 0`: partículas y ondas quedan congeladas en pose de impacto mientras la cámara sigue vibrando en tiempo real y se dibuja aberración cromática RGB en el contorno del vidrio (`#FF1E8E` / `#00F0FF`).
   - El reloj virtual y la temperatura siguen avanzando normalmente (sin congelar la simulación científica).
   - Cualquier clic en acciones del laboratorio dentro de `180 ms` se guarda en `actionInputBuffer`.
3. **$t = 90\text{–}310\text{ ms}$ (Rampa Slow-Mo):**
   - `hitstopEnded` dispara el drenado de `actionInputBuffer`.
   - `timeScale` sube suavemente de `0.35×` a `1.0×` (*easeOutCubic*) mientras los fragmentos de vidrio y chispas se despliegan.
4. **$t \approx 530\text{ ms}$ (Estabilización):**
   - El trauma alcanza `0` (`0.85 / 1.6 s ≈ 0.53 s`), la cámara vuelve al reposo.
5. **$t = 1800\text{ ms}$ (Auto-Restauración):**
   - `scheduleBeakerRestore` reemplaza el vaso fracturado con sobreimpulso elástico (`beakerSpring.x = 0.55 -> 1.0`), sonido `restore`, texto `Vaso nuevo ✓` y háptica `[10, 40, 10]`.

---

## 3. Controles 3C: Búfer de Entrada, Retención y Detents

- **Búfer de Entrada (`BUFFERABLE_ACTIONS`):** `quick-add-chem`, `quick-water`, `run-reaction`, `quick-ignite`, `set-dose`, `toggle-burner`, `toggle-stirrer`. Captura atributos en clic durante hitstop y ejecuta en orden al liberar el hitstop.
- **Dispensador Hold-to-Pour (`#btn-hold-water-tap`):**
  - El bucle continuo `startLoop('pour')` modula su tono en tiempo real de `0.92×` a `1.17×` según el porcentaje de llenado del recipiente.
  - La clase `.is-held` se reaplica tras cada `render()` mientras el botón siga pulsado; además se detiene de forma segura ante `mouseup`, `touchend`, `pointercancel`, `blur` y `visibilitychange` (pestaña oculta).
- **Termostato con Detents (`#heaterSlider`):**
  - Imán táctil (*snap* ±1.5 °C) en **0 °C**, **25 °C** y **100 °C** con clic de cristal (`clink` suavizado) y pulso háptico `detent`; pasos cada 10 °C disparan `dial` y `tick`. Valores intermedios como `75 °C` permanecen exactos.
- **Pre-calentamiento de Audio en `pointerdown`:** `initAudio()` despierta `AudioContext` antes del evento `click` para latencia cero en el primer toque.

---

## 4. Accesibilidad (`prefers-reduced-motion` / `data-reduced-motion="true"`)

- Anula sacudidas de cámara (`shakeX = shakeY = shakeAngle = 0`), fija `zoom = 1` y desactiva `hitstop` (`timeScale = 1`).
- Acota el destello en lienzo a `<= 0.25`, omite `flashViewport`, omite la vibración háptica y presenta los textos flotantes estáticos sin desplazamiento ni escala antes de retirarlos a los 700 ms.

---

## 5. Checklist de Verificación QA Manual

1. Iniciar servidor (`python scripts/dev_server.py 8080`) y abrir `http://127.0.0.1:8080/index.html`.
2. **Dosificación Rápida:** Pulsar una sustancia líquida y una sólida; verificar chorro escalonado con *smear*, impacto en el menisco con salpicadura/onda superficial (o polvo en fondo seco), rebote del nivel y texto flotante (`+10 mL` / `+10 g`).
3. **Dispensador Continuo:** Mantener pulsado `#btn-hold-water-tap`; verificar que el botón conserva el estado hundido/pulsante (`.is-held`), el tono del agua sube conforme se llena y al cambiar de pestaña o soltar fuera del botón el flujo se detiene.
4. **Explosión Guiada:** Ejecutar *Explosión de Potasio* desde Experimentos Guiados; verificar impacto breve (90 ms sin congelar la pantalla), flash, doble onda, fragmentos, `¡BOOM!` + $\Delta H$, atenuación de música/SFX y entrada elástica del nuevo vaso a los 1.8 s.
5. **Termostato:** Arrastrar `#heaterSlider` sobre `0`, `25` y `100 °C` comprobando el enganche suave y ticks cada 10 °C.
6. **Movimiento Reducido:** Activar *Movimiento reducido* en Ajustes y repetir la explosión comprobando cero sacudida y destello suavizado.
