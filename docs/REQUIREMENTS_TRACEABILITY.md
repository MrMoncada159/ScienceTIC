# Matriz de trazabilidad de requisitos

Basada en el informe técnico (§2, §7, §9, §16). "Estado impl." se actualiza solo cuando exista una prueba repetible.

> El prototipo heredado contiene versiones parciales de F-01, F-03, F-05, F-07, F-08, F-09 y un sintetizador, pero **no cuentan como aceptadas**: ver [AUDIT_EXISTING_PROTOTYPE.md](AUDIT_EXISTING_PROTOTYPE.md).

## Funciones de laboratorio
| ID | Función | Evidencia (según informe) | Fase prevista (§16) | Estado impl. |
|---|---|---|---|---|
| F-01 | Laboratorio de mezcla | CONFIRMADO-PÚBLICO (§2.1) | 1 | No iniciado |
| F-02 | Cantidad y concentración | CONFIRMADO-PÚBLICO (§2.2) | 2 | No iniciado |
| F-03 | Temperatura de reacción | CONFIRMADO-PÚBLICO (§2.3) | 3 | No iniciado |
| F-04 | Control de tiempo (pausa/velocidad) | CONFIRMADO-PÚBLICO (§2.4) | 3 | No iniciado |
| F-05 | pH e indicadores | CONFIRMADO-PÚBLICO (§2.5) | 3 | No iniciado |
| F-06 | Precipitación y solubilidad vs. temperatura | CONFIRMADO-PÚBLICO (§2.6) | 2–4 | No iniciado |
| F-07 | Ignición de gases inflamables (efecto seguro) | CONFIRMADO-PÚBLICO (§2.7) | 3 | No iniciado |
| F-08 | Ensayo de llama / calentamiento de elementos | CONFIRMADO-PÚBLICO (§2.8) | 3 | No iniciado |
| F-09 | Tabla periódica 3D (órbitas, cristales, espectros) | CONFIRMADO-PÚBLICO solo en promoción (§2.9) | 5 | No iniciado |
| F-10 | Juegos: titulación, análisis de sales | CONFIRMADO-PÚBLICO solo en promoción; flujo PENDIENTE-VERIFICAR (§2.10, §9) | 5 | No iniciado |
| F-11 | Solucionador químico | Promoción; alcance PENDIENTE-VERIFICAR (§9) | 5 | No iniciado |
| F-12 | Balanceador de ecuaciones | PROPUESTO (§9) | 2/5 | No iniciado |
| F-13 | Modo libre y retos | PROPUESTO (§9) | 5 | No iniciado |
| F-14 | Guardar / reabrir experimento con versión de reglas | PROPUESTO (§11) | 2+ | No iniciado |
| F-15 | Localización ES/EN | PROPUESTO (§10) | transversal | No iniciado |

## Utensilios e instrumentos
| Elemento | Evidencia |
|---|---|
| Recipiente principal de reacción | CONFIRMADO-PÚBLICO (implícito en mezcla); nº de recipientes y transferencias PENDIENTE-VERIFICAR |
| Mortero, espátula, pipeta, bureta, soporte, pinzas, mechero, varios vasos | PROPUESTO (§7: no confirmados en el original) |

## Datos del juego original que NO se conocen (no inventar)
- Inventario exacto de sustancias y reacciones (cifras públicas "170+ / 800+" son promocionales y varían por ficha).
- Reglas internas del motor, animaciones, textos y ecuaciones mostradas.
- Disposición exacta de pantallas y controles.

Los ejemplos químicos del informe (§3, §13) son una **batería de pruebas propia**, no contenido confirmado del original.

## Biblia visual: aplicabilidad
| Sección | Decisión | Etiqueta |
|---|---|---|
| Paletas "Papel de cómic" y "Gabinete Arcade 1984" (hex) | Aplicar como tokens de diseño | PROPUESTO |
| Línea con jitter, achurado, halftone, off-register, rim light | Aplicar a objetos del laboratorio (vasos, utensilios) | PROPUESTO |
| 4 planos parallax, grid synthwave | Adaptar al fondo del laboratorio (base del "2.5D") | PROPUESTO |
| Animación a 12 FPS / line boil | Solo personajes/objetos ilustrados; los indicadores científicos (pH, temperatura) deben ser legibles y fluidos | PROPUESTO |
| Scanlines 5 %, curvatura 2 %, bloom | Opcionales y desactivables (accesibilidad, rendimiento móvil) | PROPUESTO |
| HUD de vida, daño, jefes, proyectiles | No aplica directamente a un simulador; posible adaptación (p. ej. retrato de asistente que reacciona al resultado) | PENDIENTE-DECISIÓN |
| Referencias a Peanuts / Charles Schulz / Snoopy / Charlie Brown | Solo como inspiración de principios generales de estilo; **prohibido** reproducir personajes, nombres, diseños o trazos calcados | Regla IP |
