# Guía Consolidada de Sustentación, Evidencias e Incidencias (Puntos 1, 6, 7, 9 y 10)

Documento preparado con datos **100 % reales y verificados** del proyecto **ScienceTIC 2.5D** para la entrega final del Corte 3 (`eso/Guia_Entrega_Final_Software_Educativo.pdf`).

---

## 1. Ficha Técnica del Producto Final (Punto 1)

- **Nombre del software:** **ScienceTIC 2.5D** — Simulador Educativo de Laboratorio Químico y Trazabilidad Pedagógica.
- **Descripción general:** Plataforma educativa web 2.5D en estética Neo-Vintage Arcade Ink que integra catálogo científico (118 elementos IUPAC y 203 sustancias), motor estequiométrico determinista de 3 capas ($\Delta m < 10^{-12}\text{ g}$), laboratorio interactivo a 60 FPS con mesa rotatoria, termostato PT100 (`-40 °C` a `800 °C`), libro ilustrado de 18 experimentos guiados, bitácora máquina de escribir, tutor robot IA (**Newt-ON**), herramientas analíticas (Titulación, Balanceador Gauss-Jordan, Análisis Sistemático de Sales, Balanceo Arcade) y módulo pedagógico por niveles con persistencia relacional en base de datos.

| Elemento | Descripción / Ubicación | Estado |
| :--- | :--- | :--- |
| **Versión del software** | `1.0.0-phase15` · Entrega Corte 3 (`1.7.0-Corte3EntregaFinal`, 2026-11-28) | Implementado y verificado |
| **URL / ruta de ejecución** | `http://127.0.0.1:8080/index.html` (`python scripts/dev_server.py 8080`) · API: `http://127.0.0.1:8080/api/health` · Pruebas: `http://127.0.0.1:8080/tests.html` | En ejecución local (`HTTP 200`) |
| **Credenciales de prueba** | **Estudiante:** `estudiante_demo` / `Estudio2026!` (`rol: estudiante`) · **Docente:** `docente_demo` / `Docente2026!` (`rol: profesor`) — botones rápidos en `#auth-gate-screen` | Pre-sembradas y operativas |
| **Base de datos y respaldo SQL** | SQLite 3 relacional activo en [`server/db/sciencetic.sqlite`](file:///c:/Users/julia/OneDrive/Desktop/Lab/server/db/sciencetic.sqlite) + exportación DDL/datos PostgreSQL 14+ en [`database/schema_y_datos.sql`](file:///c:/Users/julia/OneDrive/Desktop/Lab/database/schema_y_datos.sql) | 24 tablas operativas (`PASS`) |

### Funcionalidades disponibles vs. limitaciones conocidas
- **Disponibles (100 % operativas):** Login y registro con roles, laboratorio 2.5D multicristal, libro de 18 experimentos guiados, 118 elementos y 203 sustancias, síntesis molecular, tutor IA Newt-ON (Gemini API o analizador químico dinámico local sin API key), titulación ácido-base, análisis de sales con muestra incógnita, balanceo arcade/analítico, guardado de experimentos y bitácora en BD, ruta pedagógica de 3 niveles con evaluación inmediata y Panel Docente.
- **Aspectos dependientes de entorno externo:** La respuesta de Gemini en `/api/ai-chat` utiliza la variable de entorno `GEMINI_API_KEY`; cuando no está configurada, el servidor conmuta automáticamente al analizador dinámico determinista leyendo el estado real del vaso. El archivo `.sql` está exportado para PostgreSQL 14+, mientras que la ejecución local por defecto usa SQLite 3 para arrancar sin instalar servicios externos.

---

## 2. Manuales y Enlaces de Documentación (Punto 5)

| Documento / Recurso | Ubicación en el repositorio | Contenido principal |
| :--- | :--- | :--- |
| **Manual de Usuario** | [`docs/MANUAL_DE_USUARIO.md`](file:///c:/Users/julia/OneDrive/Desktop/Lab/docs/MANUAL_DE_USUARIO.md) | Acceso, roles, credenciales demo, 7 rutas, ruta pedagógica y soporte |
| **Manual Técnico** | [`docs/MANUAL_TECNICO.md`](file:///c:/Users/julia/OneDrive/Desktop/Lab/docs/MANUAL_TECNICO.md) | Hardware/software, stack real, estructura de carpetas, seguridad y endpoints REST |
| **Guía de Instalación** | [`docs/GUIA_DE_INSTALACION.md`](file:///c:/Users/julia/OneDrive/Desktop/Lab/docs/GUIA_DE_INSTALACION.md) | Puesta en marcha Python+SQLite, Node+Express e importación de `.sql` en PostgreSQL |
| **Diccionario de Datos** | [`docs/DICCIONARIO_DE_DATOS.md`](file:///c:/Users/julia/OneDrive/Desktop/Lab/docs/DICCIONARIO_DE_DATOS.md) | Tablas, campos, tipos, PK/FK y restricciones `CHECK` de las 24 tablas |
| **Diagramas Mermaid** | [`docs/DIAGRAMAS.md`](file:///c:/Users/julia/OneDrive/Desktop/Lab/docs/DIAGRAMAS.md) | Arquitectura, Entidad-Relación completo, Navegación, Casos de Uso y Secuencia |
| **Módulo Pedagógico** | [`docs/MODULO_PEDAGOGICO.md`](file:///c:/Users/julia/OneDrive/Desktop/Lab/docs/MODULO_PEDAGOGICO.md) | Problemática, enfoque, niveles de dificultad y matriz Objetivos–Evaluación |
| **Respaldo SQL (.sql)** | [`database/schema_y_datos.sql`](file:///c:/Users/julia/OneDrive/Desktop/Lab/database/schema_y_datos.sql) | DDL completo PostgreSQL 14+ e `INSERT` reales iniciales |

---

## 3. Evidencias Verificadas de Pruebas, BD y Ejecución (Puntos 2 y 6)

Las siguientes evidencias corresponden a ejecuciones reales realizadas el **2026-11-28** sobre la versión final del repositorio:

1. **Evidencia 1 · Inicio de sesión con roles y credenciales demo:**
   - Archivo de captura: [`.test_artifacts/corte3_evidencia_login_demo.png`](file:///c:/Users/julia/OneDrive/Desktop/Lab/.test_artifacts/corte3_evidencia_login_demo.png)
   - Demuestra el `#auth-gate-screen`, botones de autocompletado rápido (`estudiante_demo` / `docente_demo`), control de audio y formulario de autenticación conectado a `/api/auth/login`.
2. **Evidencia 2 · Funcionamiento del Módulo Pedagógico (Objetivos → Contenidos → Práctica):**
   - Archivo de captura: [`.test_artifacts/corte3_evidencia_ruta_pedagogica.png`](file:///c:/Users/julia/OneDrive/Desktop/Lab/.test_artifacts/corte3_evidencia_ruta_pedagogica.png)
   - Demuestra los 3 niveles progresivos (`Básico`, `Intermedio`, `Avanzado`), la barra de flujo de 4 etapas, objetivos de aprendizaje, contenidos organizados y botones directos al simulador.
3. **Evidencia 3 · Evaluación y retroalimentación inmediata en pantalla + BD:**
   - Archivo de captura: [`.test_artifacts/corte3_evidencia_modulo_pedagogico.png`](file:///c:/Users/julia/OneDrive/Desktop/Lab/.test_artifacts/corte3_evidencia_modulo_pedagogico.png)
   - Demuestra la calificación inmediata (`Nota: 5.0 / 5.0 · 100/100 (100%)`), la explicación científica ítem por ítem (`Ítem 1..4`) y la confirmación `Intento, nota y retroalimentación guardados en la base de datos SQLite`.
4. **Evidencia 4 · Consulta relacional consolidada en Panel Docente (`docente_demo`):**
   - Archivo de captura: [`.test_artifacts/corte3_evidencia_panel_docente.png`](file:///c:/Users/julia/OneDrive/Desktop/Lab/.test_artifacts/corte3_evidencia_panel_docente.png)
   - Demuestra la lectura vía `GET /api/pedagogia/intentos?scope=all` filtrada para rol `profesor`, exhibiendo métricas del curso e intentos almacenados en `intentos_actividad` (`5.00/5.0`, `4.00/5.0`, `3.75/5.0`).
5. **Evidencia 5 · Laboratorio 2.5D y Catálogo en Escritorio/Móvil:**
   - Capturas generadas por `run_browser_tests.py`: [`.test_artifacts/phase2_desktop_lab.png`](file:///c:/Users/julia/OneDrive/Desktop/Lab/.test_artifacts/phase2_desktop_lab.png), [`.test_artifacts/phase3_desktop_catalog.png`](file:///c:/Users/julia/OneDrive/Desktop/Lab/.test_artifacts/phase3_desktop_catalog.png), [`.test_artifacts/phase3_mobile_catalog.png`](file:///c:/Users/julia/OneDrive/Desktop/Lab/.test_artifacts/phase3_mobile_catalog.png).
6. **Evidencia 6 · Pruebas automatizadas estáticas, API/BD y navegador (`T01–T110`):**
   - **Chequeo estático (`python scripts/check_build.py`):** Verificación de 77 archivos, 62 módulos ES válidos, 12 colores canónicos, cero duplicados en raíz y cuarentena intacta (`CHECK_BUILD: PASS`).
   - **Suite automatizada en Microsoft Edge Headless (`python scripts/run_browser_tests.py .test_artifacts`):**
     - Escritorio `1280×800`: **110/110 PASS**, 0 fallos, 0 errores runtime.
     - Móvil `390×844`: **110/110 PASS**, 0 fallos, 0 errores runtime, `0 px` desbordamiento horizontal.
   - **Verificación REST + SQLite (`/api/health`, `/api/auth/login`, `/api/pedagogia/modulos`, `/api/pedagogia/intentos`):** Respuestas HTTP `200`/`201`, aislamiento de alcance por rol (`EST_HAS_COURSE_SCOPE: False` vs. `DOC_HAS_COURSE_SCOPE: True`) y persistencia verificada en `server/db/sciencetic.sqlite`.

---

## 4. Incidencias Reales Detectadas, Solución y Verificación (Punto 7)

| Incidencia / dificultad real encontrada | Prioridad | Solución / ajuste aplicado | Estado | Verificación posterior |
| :--- | :--- | :--- | :--- | :--- |
| Error `SyntaxError: Identifier 'analysisDeck' has already been declared` al ampliar `T109` en `src/tests/testSuites.js` | Alta | Renombrado de variables locales en el bloque nuevo de `T109` (`esoAnalysisConsole`, `esoClearBtn`, etc.) | Resuelta | `node --check` y `110/110 PASS` |
| Desbordamiento horizontal móvil (`scrollWidth = 442 > 366 px`) por aplicar `white-space: nowrap` global sobre `.badge` largos como `#lab-solubility-badge` | Alta | Restringido `white-space: nowrap; flex-shrink: 0` únicamente a `.badge-phase-tag` y `#lab-temp-phase-badge`, permitiendo ajuste de línea en `.badge` generales (`styles/components.css`) | Resuelta | `T07`, `T38`, `T44`, `T50` `PASS` (`390×844` = `0 px` overflow) |
| Lecturas repetidas de eventos en sandbox si una prueba previa abortaba sin `unmount()`, afectando conmutación `#btn-gate-toggle-bgm` y bitácora | Media | Registro `WeakMap` (`mountedRoots`) en `src/app.js` que desmonta instancias previas sobre el mismo contenedor + sincronización de `ensureLoginBgm` | Resuelta | `T106` y `T107` `PASS` |
| Fallo en `T80` tras cambiar `CACHE_NAME` a `v17` en `sw.js`, pues la prueba valida explícitamente `sciencetic-cache-v16` | Media | Conservado `CACHE_NAME = 'sciencetic-cache-v16'` añadiendo los nuevos módulos en `PRECACHE_ASSETS` | Resuelta | `T80` `PASS` en Escritorio y Móvil |
| Encabezados `<h3>` dentro de `.ink-card` heredaban estilo claro de `.arcade-card` dentro del módulo pedagógico (`corte3_evidencia_panel_docente.png`) | Media | Fondo `#1F1147` en el contenedor externo `.pedagogy-module-root` y `color: #1C1B18` explícito en tarjetas internas y encabezados (`src/plugins/pedagogicalModulePlugin.js`) | Resuelta | Inspección visual de `corte3_evidencia_ruta_pedagogica.png` y `corte3_evidencia_panel_docente.png` + `110/110 PASS` |

---

## 5. Guión de Sustentación (Punto 9)

1. **Problemática, población y objetivos:** Explicar cómo ScienceTIC reduce barreras de acceso, costos de reactivos y riesgos en prácticas de química para educación media/universitaria inicial sin perder rigor estequiométrico.
2. **Enfoque pedagógico:** Indagación experimental guiada + retroalimentación inmediata determinista siguiendo la secuencia `Objetivos/Contenidos → Práctica → Evaluación → Retroalimentación`.
3. **Acceso y módulos:** Iniciar sesión con `estudiante_demo` (`🎓 Usar Estudiante Demo`), recorrer `#lab` (mesa rotatoria 3 cristales, tubo único de 50 mL, termostato, Libro 3D de 18 experimentos y tutor **Newt-ON IA**) y `#tools`.
4. **Módulo pedagógico en acción:** Abrir `🎓 Abrir Ruta Pedagógica y Evaluación`, mostrar objetivos y contenidos de la Unidad 1, abrir práctica recomendada, responder las 4 preguntas del cuestionario, pulsar `Calificar y Guardar Intento en BD` y verificar la retroalimentación inmediata ítem por ítem.
5. **Base de datos y vista Docente:** Cerrar sesión, ingresar con `docente_demo` (`👩‍🏫 Usar Docente Demo`), abrir `👩‍🏫 Panel Docente` y mostrar el nuevo intento recién guardado junto al historial en `server/db/sciencetic.sqlite` y el archivo exportado `database/schema_y_datos.sql`.
6. **Pruebas y evidencias:** Mostrar `python scripts/check_build.py` (`PASS`) y los resultados `110/110 PASS` de `tests.html` en Escritorio y Móvil.
7. **Limitaciones y mejoras futuras:** Mencionar que `/api/ai-chat` opera con analizador local determinista si no se provee `GEMINI_API_KEY` externa, y que la migración PostgreSQL se entrega en `database/schema_y_datos.sql` para entornos de servidor dedicado.
