# LAB QUEST 2.5D — Reglas permanentes del proyecto

Fuente: Prompt 0 del usuario (2026-10-18). Estas reglas aplican a todas las fases.

## Documentos de referencia
| Documento | Original (raíz) | Extracto de texto |
|---|---|---|
| Informe técnico (mecánicas, catálogo, motor, pruebas) | `Informe_tecnico_Unreal_Chemist_y_especificacion_de_clon_funcional.docx` | [informe_tecnico.txt](reference/informe_tecnico.txt) |
| Biblia visual "Neo-Vintage Arcade Ink" | `El concepto visual para este proyecto se define bajo el nombre técnico.docx` | [biblia_visual_neo_vintage_arcade_ink.txt](reference/biblia_visual_neo_vintage_arcade_ink.txt) |

Los `.docx` originales son la fuente de verdad; los `.txt` son extractos de solo texto (sin tablas formateadas ni imágenes) para consulta rápida.

## Etiquetas de evidencia (obligatorias en requisitos)
- **CONFIRMADO-PÚBLICO**: descrito en fuentes públicas oficiales citadas por el informe.
- **PROPUESTO**: requisito de diseño de LAB QUEST, no afirmación sobre el juego original.
- **PENDIENTE-VERIFICAR**: requiere inspección de una versión concreta de la app original.

Etiquetas de datos científicos: **VERIFICADO** (con fuente), **CALCULADO** (derivado por fórmula), **APROXIMACIÓN-DIDÁCTICA**, **EFECTO-VISUAL** (sin valor científico).

## Reglas no negociables
1. Primero inspeccionar; después modificar.
2. Conservar funciones existentes que funcionen; no reemplazar el proyecto sin razón demostrable.
3. No declarar nada completado sin probarlo; nunca afirmar que una prueba pasó si no se ejecutó.
4. Ningún botón decorativo presentado como funcional.
5. Química determinista: nunca resultados aleatorios.
6. Capas separadas: lógica química · estado · presentación · persistencia.
7. Sustancias y reacciones como datos configurables; añadir contenido no debe tocar el núcleo.
8. Cambios pequeños, verificables y compatibles.
9. Sin dependencias innecesarias; sin secretos ni credenciales en el código.
10. Web, adaptable a escritorio y móvil.
11. Implementación independiente: no copiar código, gráficos, textos, modelos ni identidad comercial protegidos (incluye la marca del juego de referencia y personajes de terceros citados en la biblia visual).
12. No convertir el simulador en instrucciones para experimentos físicos peligrosos.

## Método por fase
Leer estado → identificar archivos → implementar solo el alcance autorizado → pruebas/lint/build/navegador → corregir → actualizar `PROJECT_STATUS.md`, `CHANGELOG.md` y docs técnicas → resumen ≤ 12 viñetas.

## Formato de cierre obligatorio
Estado (completada/parcial/bloqueada) · archivos · comportamientos · comandos y pruebas · resultado real · errores pendientes con prioridad · comprobación manual · próximo paso.

No se avanza de fase sin superar los criterios de aceptación, salvo autorización expresa.
