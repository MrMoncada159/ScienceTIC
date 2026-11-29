# Especificación y Matriz de Requisitos (REQUIREMENTS)

Basada en el Informe Técnico y en la Biblia Visual "Neo-Vintage Arcade Ink", alineada con el Plan Maestro Oficial de 15 fases (ver [ROADMAP.md](ROADMAP.md)).

## 1. Clasificación de Evidencia y Estados Oficiales
- **Evidencia:**
  - **CONFIRMADO-PÚBLICO:** Descrito en las fichas públicas oficiales citadas en el informe técnico.
  - **PROPUESTO:** Requisito propio de LAB QUEST 2.5D para garantizar rigor científico, accesibilidad o arquitectura limpia.
  - **PENDIENTE-VERIFICAR:** Mencionado en material promocional pero cuyo flujo detallado requiere verificación.
- **Estados Oficiales de Auditoría:**
  - **`aprobado`:** Implementado, validado por pruebas automatizadas sin errores de ejecución ni regresiones.
  - **`parcial`:** Implementado con limitaciones funcionales o pruebas pendientes.
  - **`fallido`:** La funcionalidad no cumple las especificaciones o produce errores.
  - **`no verificado`:** No ha sido sometido al arnés de pruebas automatizado.

---

## 2. Matriz de Requisitos Funcionales y No Funcionales (F0–F15)

| ID | Requisito | Categoría / Evidencia | Fase Objetivo | Estado Oficial | Casos de Prueba y Evidencia |
|---|---|---|---|---|---|
| **R-01** | Base web ejecutable con navegación entre Menú, Laboratorio, Catálogo, Herramientas, Guardados, Ayuda y Ajustes | PROPUESTO (§10) | Fase 1 | **`aprobado`** | `T01`, `T02`, `T84`. Shell con ES Modules nativos y router reactivo sin bundler. |
| **R-02** | Store de estado encapsulado sin variables globales y con preservación de estado al navegar | PROPUESTO (§11) | Fase 1 | **`aprobado`** | `T01`, `T03`, `T85`. Estado inmutable con `Object.freeze`, 0 variables en `window`. |
| **R-03** | Configuración persistente (nombre del juego, idioma ES/EN, calidad visual, efectos selectivos, accesibilidad) | PROPUESTO (§10) | Fase 1–2 | **`aprobado`** | `T04`, `T08`, `T79`. Clave dedicada en `localStorage`, actualización reactiva. |
| **R-04** | Manejo de errores con mensajes comprensibles en ES/EN y protección de estado | PROPUESTO (§10) | Fase 1 | **`aprobado`** | `T05`, `T54`. Error Boundary funcional, mensajes bilingües descriptivos. |
| **R-05** | Layout 100 % responsive en escritorio (`1280×800`) y móvil (`390×844`) con áreas táctiles ≥ `44×44 px` | PROPUESTO (§10) | Fase 1–14 | **`aprobado`** | `T07`, `T38`, `T44`, `T50`, `T56`, `T62`, `T68`, `T74`, `T78`. 0 px overflow en 5 viewports. |
| **R-06** | Sistema Visual Neo-Vintage Arcade Ink completo: paleta exacta de 12 colores, 4 planos 2.5D, ilustraciones SVG de trabajo, estados interactivos y contraste WCAG AA | PROPUESTO (Biblia Visual) | Fase 2 | **`aprobado`** | `T08`, `T09`, `T10`, `T75`. Ratios WCAG AAA (>12:1 y >14:1) y estados `:focus-visible`. |
| **R-07** | Modelo de datos del catálogo químico extensible con validación de esquema, búsqueda, filtros y trazabilidad | CONFIRMADO-PÚBLICO (§2.1, §3, §4) | Fase 3 | **`aprobado`** | `T11`–`T15`, `T81`. Esquema declarativo estricto, 0 ceros silenciosos, búsqueda multilingüe. |
| **R-08** | Estado del laboratorio y recipientes interactivos (vaso 250 mL, Erlenmeyer 150 mL, tubo 50 mL, adición validada, límite de capacidad, vaciado, limpieza y reinicio) | CONFIRMADO-PÚBLICO (§2.1, §7) | Fase 4 | **`aprobado`** | `T16`–`T20`. Modelo de recipientes inmutable, límites físicos respetados y vaciado parcial/total. |
| **R-09** | Motor determinista de reacciones basado en datos, balance atómico/carga/masa, estequiometría con reactivo limitante exacto, avance ($\xi$), reactivo en exceso, prevención de bucles y clasificación explícita | CONFIRMADO-PÚBLICO (§5) | Fase 5 | **`aprobado`** | `T21`–`T26`, `T70`, `T71`, `T82`. Conservación estricta CIAAW 2021 ($\Delta m < 10^{-12}\text{ g}$). |
| **R-10** | Eventos visuales 2.5D y presentación de resultados (precipitados, efervescencia, cambios de color, máquina de reproducción y bitácora de ecuaciones) | CONFIRMADO-PÚBLICO (§2.6, §6) | Fase 6 | **`aprobado`** | `T27`–`T32`. Capas procedimentales SVG, sensores arcade en HUD y reproducción reversible sin mutaciones. |
| **R-11** | Sistema cuantitativo de cantidades, unidades y concentraciones (`mg`, `g`, `kg`, `mL`, `L`, `drops`, `mmol`, `mol`, `M`), conversiones dimensionales estrictas, cálculo determinista de moles y desglose didáctico | CONFIRMADO-PÚBLICO (§2.2, §4) | Fase 7 | **`aprobado`** | `T33`–`T38`. Metrología rigurosa, etiquetado de procedencia y panel `#lab-quantitative-breakdown`. |
| **R-12** | Temperatura (rango seguro 0–100 °C, sensor PT100), reloj virtual desacoplado (0×, 0.5×, 1×, 2×, 4×), cálculo científico de pH (`[H⁺]`/`[OH⁻]` efectivos, neutralización estequiométrica, cero medias aritméticas), viraje cromático continuo de indicadores y dinámica de solubilidad $S(T)$ | CONFIRMADO-PÚBLICO (§2.3–2.6) | Fase 8 | **`aprobado`** | `T39`–`T44`. Dinámica térmica, curvas $S(T)$ con redisolución, virajes continuos Yamada/fenolftaleína. |
| **R-13** | Instrumentos de laboratorio modulares (sonda digital de pH, gotero calibrado de indicadores, mechero Bunsen regulable azul/amarillo, asa de platino para ensayo a la llama con espectros cuánticos y campana colectora de gases con prueba virtual de astilla/llama) | CONFIRMADO-PÚBLICO (§2.7–2.8) | Fase 9 | **`aprobado`** | `T45`–`T50`, `T72`. Contrato común de instrumentos, emisión atómica cuántica ($\Delta E = hc/\lambda$) y prueba $\text{H}_2$ vs $\text{CO}_2$. |
| **R-14** | Sistema de plugins internos y minijuegos (balanceador de ecuaciones químicas verificado, ciclo de vida desacoplado, sandbox con Resource Tracker y Error Boundary) | CONFIRMADO-PÚBLICO (§2.10, §9) | Fase 10 | **`aprobado`** | `T51`–`T56`, `T83`. Sandbox desacoplado, Resource Tracker auditando 0 fugas (`total: 0`) e invarianza de masa. |
| **R-15** | Tabla periódica interactiva (118 elementos IUPAC 2021) y herramientas educativas desacopladas (balanceador analítico determinista por Gauss-Jordan, simulador de titulación ácido-base con curva teórica de pH y marcha sistemática cualitativa de sales) | CONFIRMADO-PÚBLICO (§2.9, §8) | Fase 11 | **`aprobado`** | `T57`–`T62`. Catálogo completo $Z=1..118$, álgebra matricial sobre $\mathbb{Q}$, curva teórica sigmoidea y reto de incógnita. |
| **R-16** | Guardado, recuperación, exportación/importación JSON y versionado de experimentos con repositorio estructurado, cuarentena de corruptos y trazabilidad de reglas/catálogo | PROPUESTO (§11) | Fase 12 | **`aprobado`** | `T63`–`T68`. Separación física de preferencias, repositorio transaccional, migración v0 $\to$ v1 y cuarentena visible. |
| **R-17** | Ampliación de contenido químico dirigida por datos (37 sustancias, 12 reglas balanceadas, perfiles de llama y solubilidad) sin modificar el núcleo | CONFIRMADO-PÚBLICO (§2.1, §5) | Fase 13 | **`aprobado`** | `T69`–`T74`. Trazabilidad `1.1.0`, 8 nuevas reacciones balanceadas ($\Delta m < 10^{-12}\text{ g}$), indicadores bromotimol/metilo. |
| **R-18** | Rendimiento, optimización de FPS, auditoría exhaustiva de teclado/ARIA, diseño responsive multi-viewport y modo offline autónomo | PROPUESTO (§10–12) | Fase 14 | **`aprobado`** | `T75`–`T80`. Doble foco WCAG AAA, escape jerárquico, live regions polite, PWA/Service Worker offline v14. |
| **R-19** | Auditoría final integral de extremo a extremo (F0–F15), demostración de la triple extensibilidad, cierre de documentación y congelación de versión definitiva | PROPUESTO (§13) | Fase 15 | **`aprobado`** | `T81`–`T85`. Demostración de extensibilidad triple (sustancia, reacción, minijuego), E2E completo y 85/85 pruebas PASS (100 %). |

---

## 3. Resumen de Cumplimiento
- **Total Requisitos Auditados:** 19 (R-01 a R-19).
- **`aprobado`:** 19 (100 %).
- **`parcial`:** 0 (0 %).
- **`fallido`:** 0 (0 %).
- **`no verificado`:** 0 (0 %).
- **Pruebas Automatizadas Totales:** 85/85 superadas con cero fallos en Microsoft Edge Headless (1280×800 y 390×844).
