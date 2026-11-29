# Manual de Usuario — ScienceTIC 2.5D

**Versión documentada:** `1.0.0-phase15` (`1.6.0-VisualPolishAndBook` + Trazabilidad Pedagógica Corte 3)  
**Estética:** Neo-Vintage Arcade Ink  
**Acceso local:** `http://127.0.0.1:8080/index.html`

---

## 1. Acceso al Sistema y Roles de Usuario

Al ingresar a la aplicación se presenta el **Menú de Inicio Obligatorio (`#auth-gate-screen`)**, el cual protege la persistencia de experimentos, la bitácora y el progreso evaluativo en la base de datos.

### Roles disponibles
1. **Estudiante (`estudiante`):** Acceso completo al Laboratorio 2.5D, Catálogo Químico, Libro de 18 Experimentos, Tutor IA **Newt-ON**, Herramientas Educativas, Ruta Pedagógica (3 niveles), Evaluaciones con retroalimentación inmediata, consulta de **Mi Progreso** y guardado personal en `#saved`.
2. **Docente (`profesor`):** Incluye todas las capacidades anteriores más el **Panel Docente** dentro del Módulo Pedagógico, donde puede consultar los intentos, porcentajes, calificaciones en escala `0.0–5.0`, estados (`APROBADO` / `POR REFORZAR`) y retroalimentación registrada de los estudiantes.

### Credenciales de Prueba (Listas para Sustentación)

En la parte inferior del formulario de inicio de sesión existen dos botones rápidos (**`🎓 Usar Estudiante Demo`** y **`👩‍🏫 Usar Docente Demo`**) que rellenan automáticamente usuario y contraseña:

| Rol | Usuario | Contraseña | Acceso habilitado |
| :--- | :--- | :--- | :--- |
| **Estudiante** | `estudiante_demo` | `Estudio2026!` | Simulador, evaluaciones, bitácora y progreso propio |
| **Docente** | `docente_demo` | `Docente2026!` | Simulador, evaluaciones y **Panel Docente** del curso |

*(También puedes crear cuentas nuevas con nombre de usuario, contraseña mínima de 6 caracteres y perfil en la pestaña **Registrarse**.)*

---

## 2. Navegación y Módulos Principales

Una vez autenticado se habilitan las **7 rutas principales** en la barra superior (también accesibles con atajos `Alt+1` a `Alt+7` y cierre de paneles con `Escape`):

1. **`#home` (Menú Principal · `Alt+1`):** Resumen general del proyecto, emblemas y tarjetas de acceso rápido al simulador y arquitectura.
2. **`#lab` (Laboratorio 2.5D · `Alt+2`):** Mesa experimental interactiva distribuida en 3 columnas y consola analítica integrada:
   - **Barra de iconos expandibles:** Cuatro accesos rápidos compactos que revelan su etiqueta al pasar el cursor: **Tabla Periódica 118**, **Sintetizador Molecular**, **Libro Ilustrado de Experimentos (18 prácticas en 3 folios)** y **Bitácora Máquina de Escribir Retro**.
   - **Columna Izquierda:** Selector de dosis (`1 Gota`, `5 g/mL`, `10 g/mL`, `25 g/mL`, `50 g/mL`), 8 pestañas de categorías (Ácidos, Bases, Metales, Sales, Óxidos/Ind., Orgánicos, 118 Elem., Creados) y buscador en tiempo real.
   - **Columna Central:** Lectores HUD en vivo (`TEMP. / PT100`, `ACIDEZ / PH`, `CONTENIDO`, `INDICADOR RÁPIDO`), carrusel y selector de mesa rotatoria (`Matraz 150 mL`, `Vaso 250 mL`, `Tubo 50 mL`), lienzo Canvas 2.5D con física de fluidos y daño en vidrio por severidad (fisura en reacciones intensas / estallido en explosiones con restauración automática), dispensador *Hold-to-Pour* de agua destilada, mechero Bunsen (`-40 °C` a `800 °C`) y botón **`EVALUAR REACCIÓN / EJECUTAR MEZCLA`**.
   - **Columna Derecha:** Tarjeta del tutor IA **Newt-ON** (con sprites animados alineados al estado del experimento y preguntas abiertas), contenido actual del recipiente, instrumentos modulares (`Bunsen`, `Llama`, `Peachímetro`, `Gotero`, `Gases`, `Minijuegos`) y registro de reacciones.
   - **Consola Analítica Integrada (Debajo de la mesa):** Panel unificado de reacción química, sensor de pH, dinámica de solubilidad $S(T)$ y desglose cuantitativo estequiométrico paso a paso.
3. **`#catalog` (Catálogo Químico · `Alt+3`):** Búsqueda multicriterio de las 203 sustancias por nombre, fórmula o categoría y ficha técnica verificada.
4. **`#tools` (Herramientas Educativas y Minijuegos · `Alt+4`):**
   - **Módulo Pedagógico: Ruta de Aprendizaje y Evaluación (`pedagogical_path_module`)** con seguimiento en BD.
   - **Reto Arcade: Balanceo Químico** (5 rondas contrarreloj).
   - **Tabla Periódica Interactiva (118 Elementos IUPAC)**.
   - **Balanceador Analítico por Álgebra Lineal (Gauss-Jordan)**.
   - **Simulador de Titulación Ácido-Base** (curva sigmoidea en tiempo real y viraje de fenolftaleína).
   - **Análisis Sistemático de Sales** (modo exploración y modo Reto Incógnita).
5. **`#saved` (Experimentos Guardados · `Alt+5`):** Gestión de ensayos guardados, exportación/importación JSON, sincronización con SQLite/PostgreSQL y cuarentena de registros dañados.
6. **`#help` (Ayuda y Paleta · `Alt+6`):** Controles, normas de seguridad GHS, atlas visual y auditoría de la paleta Neo-Vintage Arcade Ink.
7. **`#settings` (Ajustes · `Alt+7`):** Título del entorno, idioma (`ES`/`EN`), calidad gráfica (`high`/`medium`/`low`), controles CRT/aberración/movimiento reducido y deslizadores independientes de volumen **SFX** y **BGM**.

---

## 3. Cómo Desarrollar una Unidad en el Módulo Pedagógico

1. Entra a **Herramientas (`#tools`)** y pulsa **`🚀 Iniciar Módulo Pedagógico`**.
2. Selecciona una de las 3 unidades progresivas:
   - **Nivel 1 (Básico):** Estructura de la Materia, Tabla Periódica y Estados S/L/G.
   - **Nivel 2 (Intermedio):** Estequiometría, Balanceo Atómico y Reactivo Limitante.
   - **Nivel 3 (Avanzado):** Equilibrio Ácido-Base, Titulación y Marcha Analítica Cualitativa.
3. Sigue el flujo de 4 pasos en pantalla:
   - **Paso 1 (Objetivos y Contenidos):** Lee los objetivos de aprendizaje y conceptos clave.
   - **Paso 2 (Actividad Práctica):** Pulsa **`🚀 Abrir Práctica Recomendada`** o **`🧪 Ir al Laboratorio 2.5D y Libro Guiado`** para ejecutar la experiencia en el simulador.
   - **Paso 3 (Evaluación):** Responde las 4 preguntas conceptuales y aplicadas y pulsa **`✅ Calificar y Guardar Intento en BD`**.
   - **Paso 4 (Retroalimentación Inmediata):** Visualiza al instante tu calificación (`0.0–5.0` y `%`), estado (`APROBADO` / `POR REFORZAR`), explicación científica ítem por ítem y confirmación de guardado en la base de datos.
4. Consulta la pestaña **`📊 Mi Progreso y Notas`** (y **`👩‍🏫 Panel Docente`** si iniciaste sesión como `docente_demo`) para revisar el historial completo guardado en SQLite/PostgreSQL.

---

## 4. Solución de Problemas Frecuentes

- **No escucho música ni efectos de sonido:** Verifica en la barra superior de `#lab` que **`Sonido: ON`** y **`Música: ON`** estén activos, y en **Ajustes (`#settings`)** comprueba que los deslizadores de SFX y Música no estén en `0`. Los navegadores modernos requieren un primer clic en la página para desbloquear el audio.
- **Al intentar guardar un experimento pide iniciar sesión:** Asegúrate de haber ingresado con `estudiante_demo`, `docente_demo` o una cuenta registrada; la sesión se sincroniza vía token seguro contra la API REST.
- **Ejecución sin servidor activo (`offline`):** Si abres el proyecto sin iniciar `scripts/dev_server.py` o `server/app.js`, la aplicación conmuta silenciosamente a almacenamiento local (`IndexedDB` y `localStorage`) conservando simulaciones, credenciales demo y progreso pedagógico.
- **No aparece la reacción esperada en el vaso:** Comprueba si la reacción requiere **medio acuoso** (agrega agua con el grifo *Hold-to-Pour* o `+50 mL H₂O`) o **energía de activación térmica** (enciende el mechero y ajusta la temperatura objetivo en °C).
