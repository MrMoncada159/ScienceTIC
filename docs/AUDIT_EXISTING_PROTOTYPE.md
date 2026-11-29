# Auditoría del prototipo existente

Archivo: `unreal_chemist_web_simulador_de_laboratorio_qu_mico.html` (2.866 líneas, 169 KB, fecha 2026-10-16).
Auditado el 2026-10-18 mediante **revisión de código + prueba de humo de renderizado** (Edge headless, 1440×900). **No se ha modificado.**

> Alcance real de la verificación: se confirmó que la página carga y dibuja la interfaz. **No** se ha probado interactivamente ningún botón; las observaciones de comportamiento proceden de la lectura del código y deben confirmarse con pruebas.

## Inventario
| Elemento | Cantidad / ubicación |
|---|---|
| Elementos (`RAW_ELEMENTS`) | 118 entradas (L558) — fuente de datos no citada |
| Compuestos predefinidos (`PREDEFINED_COMPOUNDS`) | 33 (L710) |
| Reglas de reacción (`REACTION_DATABASE`) | 28 (L773) |
| Motor procedimental | `evaluateProceduralReactions` (L1531) |
| Experimentos guiados (`FAMOUS_EXPERIMENTS`) | L1085 |
| UI | catálogo por categorías, dosis, vaso en canvas, mechero/slider, agitador, prueba de llama, chispa, tabla periódica (modal), sintetizador (modal), experimentos guiados, registro, audio |
| Dependencias en tiempo de ejecución | Tailwind Play CDN, Font Awesome CDN, Google Fonts (no funciona sin red) |
| Persistencia | Ninguna (0 usos de `localStorage`) |

## Lo aprovechable
- Estructura de pantalla de 3 columnas (catálogo · vaso · contenido/registro) coherente con el informe §10.
- Química determinista en lo esencial: `Math.random` (44 usos) aparece solo en partículas y audio, no en la selección de reacciones.
- Datos de partida (elementos, compuestos, ecuaciones de las 28 reglas) reutilizables **tras revisión científica**.
- Ideas de render en canvas (vaso, partículas, precipitado, llama).

## Hallazgos (incumplimientos de las reglas del proyecto)
| # | Hallazgo | Evidencia | Prioridad |
|---|---|---|---|
| A-1 | Usa la marca del juego de referencia ("UNREAL CHEMIST") en el título, la cabecera y el nombre del archivo | `<title>`, L119, captura | **Alta** (IP) |
| A-2 | El pH se calcula como media ponderada de valores de pH, no a partir de [H⁺]/[OH⁻]; metales e indicadores aportan un "pH" propio | `recalculateBeakerState` L1723-1745 | **Alta** |
| A-3 | Sin estequiometría: cada regla deja el 35 % de cada reactivo y añade 10×coef. de producto; sin moles ni reactivo limitante; la masa no se conserva | `executeReactionRule` L1447-1463 | **Alta** |
| A-4 | Unidades ambiguas: una única dosis "g / mL" para sólidos y líquidos; sin concentración | `setDose`, UI de dosis | **Alta** |
| A-5 | El motor procedimental genera ecuaciones no balanceadas o genéricas (`2M + 2HX → 2M⁺ + H₂`, `→ Sal(ac) + H₂O`, `2M + X₂ → 2MX` para cualquier valencia) | L1559, L1569, L1585 | **Alta** |
| A-6 | Lógica química, estado, render y UI mezclados en un solo archivo con funciones globales y `onclick` | archivo completo | **Alta** (regla 6) |
| A-7 | Las reglas pueden volver a dispararse cada vez que se añade de nuevo un reactivo; precipitado con masa fija (+12/+14) | L1432, L1476-1481 | Media |
| A-8 | Efectos térmicos ligados al reloj real (`performance.now()`), no a un reloj simulado; no hay control de velocidad del tiempo (F-04 ausente) | L1595-1597 | Media |
| A-9 | Indicadores con umbrales discretos sin interpolación; el indicador se trata como sustancia que diluye el pH | L1748-1765 | Media |
| A-10 | Temperatura = ΔH × 0,42 sin masa ni capacidad calorífica; no se etiqueta como aproximación | L1468 | Media |
| A-11 | Sin guardado/reapertura de experimentos | — | Media |
| A-12 | Dependencias CDN en tiempo de ejecución (Tailwind Play CDN no está pensado para producción) | `<head>` | Media |
| A-13 | Alturas fijas (`h-[620px]`, `h-[640px]`); adaptación a móvil sin verificar | L151, L212, L334 | Media |
| A-14 | Estilo visual genérico oscuro/"glass", no sigue la biblia Neo-Vintage Arcade Ink | captura | Media |
| A-15 | Sin etiquetas de evidencia/confianza en datos; sin fuentes; algunos textos requieren revisión científica (p. ej. "superácido", llamas atribuidas a metales sólidos) | catálogo | Media |
| A-16 | Escenas de explosión sin aviso de seguridad ni separación "simulación vs. realidad" | reglas con `explosion` | Baja |
| A-17 | Resultado explícito "sin reacción observable" no localizado en la revisión | `evaluateReactions` | Media (pendiente de verificar) |

## Recomendación (pendiente de aprobación)
No reemplazar de golpe. Estrategia incremental:
1. Mantener el archivo actual **intacto** como referencia/legado hasta alcanzar paridad.
2. Construir el núcleo nuevo por capas (datos JSON validados · motor químico puro con pruebas · estado · presentación · persistencia).
3. Migrar piezas del prototipo (datos revisados, ideas de render, disposición de UI) una a una, cada una con su prueba.

La sustitución del núcleo químico está justificada por A-2…A-6 (no corregibles con parches pequeños sin violar la regla de separación de capas).

## Evidencia
- Captura de la prueba de humo: `prototipo_existente.png` (guardada en el directorio de artefactos de la sesión, no en el proyecto).
