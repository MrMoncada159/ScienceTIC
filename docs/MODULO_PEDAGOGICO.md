# Módulo Pedagógico — Trazabilidad Educativa (`MODULO_PEDAGOGICO.md`)

Documentación oficial del diseño educativo y su correspondencia exacta en interfaz y base de datos (`src/pedagogy/pedagogyData.js`, `src/plugins/pedagogicalModulePlugin.js`).

---

## 1. Problemática Educativa y Población Objetivo

- **Problemática:** La enseñanza experimental de la química suele verse restringida por falta de reactivos en instituciones, costos de cristalería, riesgos de manipulación de sustancias tóxicas o exotérmicas y ausencia de retroalimentación conceptual inmediata que conecte la estequiometría matemática con la observación visual.
- **Población objetivo:** Estudiantes de educación media (grados 10.° y 11.°) y primeros semestres universitarios de química general, acompañados por docentes del área de ciencias naturales.

---

## 2. Enfoque Pedagógico y Flujo Trazable

El módulo implementa **Aprendizaje por Indagación Experimental Guiada y Constructivismo Asistido por Simulación Determinista**, estructurado en una secuencia obligatoria y trazable de cuatro etapas por unidad:

$$\text{Objetivos y Contenidos} \longrightarrow \text{Actividad Práctica en Simulador} \longrightarrow \text{Evaluación} \longrightarrow \text{Retroalimentación Inmediata + Registro en BD}$$

---

## 3. Secuencia, Niveles de Dificultad y Matriz de Relación

| Orden | Código BD | Nivel de Dificultad | Objetivos de Aprendizaje | Contenidos Organizados | Actividad Práctica Vinculada | Evaluación y Retroalimentación |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **1** | `mod_01_fundamentos` | **Nivel 1 · Básico** | 1) Diferenciar representación física real S/L/G.<br>2) Interpretar $Z$, masa molar y reactividad en la Tabla Periódica 118.<br>3) Relacionar el sensor PT100 (0–100 °C) con cambios de fase y precipitación. | - 8 familias químicas del catálogo.<br>- Unidades compatibles y prohibición de ceros silenciosos (`null`).<br>- Experimento *Lluvia de Oro*. | Exploración en Tabla Periódica 118 + práctica guiada **Lluvia de Oro** ($\text{Pb(NO}_3)_2 + 2\text{KI} \rightarrow \text{PbI}_2\downarrow$) en `#lab`. | **`eval_mod_01`** (4 preguntas, máx. 100 pts / escala 0.0–5.0). Explicación científica inmediata por ítem + registro en `intentos_actividad`. |
| **2** | `mod_02_estequiometria` | **Nivel 2 · Intermedio** | 1) Balancear ecuaciones aplicando conservación de la masa ($\Delta m < 10^{-12}\text{ g}$).<br>2) Identificar reactivo limitante, avance ($\xi$) y exceso.<br>3) Clasificar $\Delta H < 0$ vs. $\Delta H > 0$. | - Conversiones dimensionales estrictas.<br>- Balanceo estequiométrico de 5 ecuaciones reales.<br>- Neutralización y oxidación $\text{Cu} + \text{HNO}_3$. | Minijuego **Reto Arcade de Balanceo Químico** (`act_arcade_balanceo`, auto-registrado en BD al completar 5 rondas) + Consola Cuantitativa en `#lab`. | **`eval_mod_02`** (4 preguntas, máx. 100 pts) + puntaje directo **`act_arcade_balanceo`** (máx. 500 pts). Retroalimentación inmediata guardada por usuario. |
| **3** | `mod_03_acido_base_analisis` | **Nivel 3 · Avanzado** | 1) Determinar $V_{eq}$ y viraje cromático en valoraciones ácido-base.<br>2) Deducir cationes y aniones mediante marcha analítica (llama, $\text{AgNO}_3$, $\text{HCl}$, $\text{NaOH}$).<br>3) Aplicar pH logarítmico tras neutralización molar. | - Curvas sigmoideas de titulación y fenolftaleína.<br>- Espectros de llama y precipitados diagnósticos.<br>- Reto de Muestra Incógnita. | **Simulador de Titulación Ácido-Base** + **Análisis Sistemático de Sales (Reto Incógnita)** (`act_reto_sales`, auto-registrado en BD al validar hipótesis). | **`eval_mod_03`** (4 preguntas, máx. 100 pts) + resultado directo **`act_reto_sales`** (100 / 40 pts). Seguimiento visible en **Mi Progreso** y **Panel Docente**. |

---

## 4. Criterios de Evaluación, Calificación y Retroalimentación

- **Escala cuantitativa:** Puntaje directo (`0–100` en cuestionarios y reto de sales; `0–500` en el minijuego arcade), porcentaje (`0–100 %`) y conversión estándar a escala académica **`0.0 – 5.0`** (`porcentaje / 20`).
- **Umbral de aprobación:** `>= 60 %` (`>= 3.0 / 5.0`), marcado como **`APROBADO`**; valores inferiores se marcan como **`POR REFORZAR`**.
- **Retroalimentación inmediata:** Al enviar la evaluación o validar la deducción de sales, el estudiante recibe en pantalla un resumen global más la justificación química individual de cada respuesta (sin esperar calificación diferida), y cada intento queda almacenado en la tabla relacional `intentos_actividad` junto con `usuario_id`, `actividad_codigo`, `modulo_codigo`, `calificacion_escala_5` y `retroalimentacion`.
- **Seguimiento Docente:** El usuario con rol `profesor` (`docente_demo`) dispone de la pestaña **👩‍🏫 Panel Docente** con consulta consolidada de todos los intentos de los estudiantes registrados.
