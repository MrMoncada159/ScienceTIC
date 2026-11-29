# Diccionario de Datos — ScienceTIC 2.5D (`DICCIONARIO_DE_DATOS.md`)

**Archivo DDL y datos iniciales:** [`database/schema_y_datos.sql`](file:///c:/Users/julia/OneDrive/Desktop/Lab/database/schema_y_datos.sql) (PostgreSQL 14+)  
**Base de datos relacional en vivo:** [`server/db/sciencetic.sqlite`](file:///c:/Users/julia/OneDrive/Desktop/Lab/server/db/sciencetic.sqlite) (SQLite 3, `PRAGMA foreign_keys = ON`)  
**Total de tablas:** 24 tablas normalizadas con claves primarias, claves foráneas, restricciones `CHECK` e índices.

---

## 1. Control de Acceso y Sesiones

### 1.1 `usuarios`
Almacena cuentas registradas por nombre de usuario, rol académico y hash criptográfico `PBKDF2-HMAC-SHA256`.

| Campo | Tipo PostgreSQL / SQLite | Nulo | Clave / Restricción | Descripción |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `BIGINT GENERATED ALWAYS` / `INTEGER` | NO | **PK** | Identificador único autoincremental del usuario. |
| `nombre` | `VARCHAR(120)` / `TEXT` | NO | `length(nombre) BETWEEN 2 AND 80` | Nombre de usuario visible e identificador de acceso. |
| `email` | `VARCHAR(255)` / `TEXT` | NO | **UNIQUE** | Correo o identificador interno (`<usuario>@sciencetic.local`). |
| `password_hash` | `VARCHAR(255)` / `TEXT` | NO | — | Hash `pbkdf2_sha256$100000$<salt>$<hash>`. |
| `rol` | `VARCHAR(30)` / `TEXT` | NO | `CHECK (rol IN ('estudiante','profesor','investigador','admin'))` | Rol de autorización del usuario. Default `'estudiante'`. |
| `activo` | `BOOLEAN` / `INTEGER` | NO | `0/1` o `BOOLEAN` | Indica si la cuenta está habilitada. Default activo. |
| `ultimo_acceso_en` | `TIMESTAMPTZ` / `TEXT` | SÍ | — | Marca temporal ISO-8601 del último inicio de sesión. |
| `creado_en` | `TIMESTAMPTZ` / `TEXT` | NO | Default `NOW()` | Fecha de creación de la cuenta. |
| `actualizado_en` | `TIMESTAMPTZ` / `TEXT` | NO | Default `NOW()` | Última actualización del registro. |

### 1.2 `sesiones`
Tokens activos de sesión por usuario (solo almacena hash SHA-256).

| Campo | Tipo PostgreSQL / SQLite | Nulo | Clave / Restricción | Descripción |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `BIGINT` / `INTEGER` | NO | **PK** | Identificador único de sesión. |
| `usuario_id` | `BIGINT` / `INTEGER` | NO | **FK** → `usuarios(id)` `ON DELETE CASCADE` | Usuario propietario del token. |
| `token_hash` | `VARCHAR(128)` / `TEXT` | NO | **UNIQUE** | Resumen SHA-256 del token Bearer. |
| `ip_origen` | `VARCHAR(64)` | SÍ | — | Dirección IP de origen (opcional en PostgreSQL). |
| `user_agent` | `TEXT` | SÍ | — | Agente de navegador cliente (máx. 250 caracteres en dev). |
| `expira_en` | `TIMESTAMPTZ` / `TEXT` | NO | — | Caducidad de la sesión (+30 días desde login). |
| `creado_en` | `TIMESTAMPTZ` / `TEXT` | NO | Default `NOW()` | Fecha de emisión del token. |

---

## 2. Catálogo Químico y Estequiometría

### 2.1 `elementos_quimicos`
Los 118 elementos químicos oficiales IUPAC / CIAAW 2021 ($Z=1..118$).

| Campo | Tipo PostgreSQL / SQLite | Nulo | Clave / Restricción | Descripción |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `BIGINT` / `INTEGER` | NO | **PK** | Identificador interno del elemento. |
| `simbolo` | `VARCHAR(3)` / `TEXT` | NO | **UNIQUE** | Símbolo químico (`H`, `He`, ..., `Og`). |
| `nombre` | `VARCHAR(80)` / `TEXT` | NO | — | Nombre oficial en español. |
| `numero_atomico` | `INT` / `INTEGER` | NO | **UNIQUE**, `CHECK (1..118)` | Número atómico $Z$. |
| `masa_atomica` | `NUMERIC(10,5)` / `REAL` | NO | `CHECK (> 0)` | Masa atómica estándar (g/mol). |
| `grupo` | `INT` / `INTEGER` | SÍ | `CHECK (1..18)` | Grupo periódico IUPAC. |
| `periodo` | `INT` / `INTEGER` | SÍ | `CHECK (1..7)` | Periodo en la tabla periódica. |
| `categoria` | `VARCHAR(60)` / `TEXT` | SÍ | — | Familia periódica (`alcalinos`, `halogenos`, `gases_nobles`, etc.). |
| `estado_estandar` | `VARCHAR(20)` / `TEXT` | SÍ | `CHECK ('solido','liquido','gas','desconocido')` | Estado de agregación físico estándar (S/L/G). |
| `color_hex` | `VARCHAR(9)` / `TEXT` | SÍ | — | Color representativo hexadecimal. |
| `reactividad` | `INT` / `INTEGER` | NO | `CHECK (0..5)` | Índice relativo de reactividad. |
| `color_llama_hex` / `nombre_llama` | `VARCHAR` / `TEXT` | SÍ | — | Color e identificación en ensayo espectroscópico a la llama. |
| `columna_tabla` / `fila_tabla` | `INT` / `INTEGER` | SÍ | — | Coordenadas en la grilla `18×10`. |
| `fuente_datos` | `VARCHAR(150)` / `TEXT` | SÍ | Default `'IUPAC / CIAAW 2021'` | Procedencia científica de los datos. |
| `datos_json` | `TEXT` (SQLite) | SÍ | Default `'{}'` | Carga estructurada completa en espejo SQLite. |
| `creado_en` | `TIMESTAMPTZ` / `TEXT` | NO | Default `NOW()` | Timestamp de inserción. |

### 2.2 `sustancias`
Catálogo maestro de 203 compuestos químicos, disoluciones e indicadores.

| Campo | Tipo PostgreSQL / SQLite | Nulo | Clave / Restricción | Descripción |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `BIGINT` / `INTEGER` | NO | **PK** | Identificador interno de sustancia. |
| `codigo` | `VARCHAR(80)` / `TEXT` | NO | **UNIQUE** | Código único en el motor (`hcl`, `naoh`, `h2o`, `pb_no3_2`, etc.). |
| `nombre` | `VARCHAR(150)` / `TEXT` | NO | — | Nombre químico de la sustancia. |
| `formula` | `VARCHAR(100)` / `TEXT` | NO | — | Fórmula química con subíndices (`H₂O`, `Pb(NO₃)₂`). |
| `masa_molar` | `NUMERIC(12,4)` / `REAL` | NO/SÍ | `CHECK (> 0)` | Masa molar calculada/verificada (g/mol). |
| `densidad` | `NUMERIC(10,4)` | SÍ | `CHECK (> 0)` | Densidad en g/mL cuando aplica y está verificada. |
| `estado` | `VARCHAR(20)` / `TEXT` | SÍ | `CHECK ('solido','liquido','gas','disolucion','plasma')` | Estado físico principal de la presentación. |
| `color` / `color_acuoso` | `VARCHAR(60)` / `TEXT` | SÍ | — | Tinte sólido/puro y tintura en medio acuoso. |
| `ph_estandar` | `NUMERIC(4,2)` / `REAL` | SÍ | `CHECK (-2.00..16.00)` | pH de referencia acuosa estándar. |
| `grupo` | `VARCHAR(50)` / `TEXT` | SÍ | `CHECK` 8 grupos | Categoría del laboratorio (`acidos`, `bases`, `sales`, `metales`, etc.). |
| `color_llama_hex` / `nombre_llama` | `VARCHAR` / `TEXT` | SÍ | — | Emisión característica a la llama del catión. |
| `descripcion` | `TEXT` | SÍ | — | Descripción didáctica y propiedades clave. |
| `receta_sintesis` | `JSONB` / `TEXT` | SÍ | Default `'{}'` | Mapa elemento→estequiometría para síntesis. |
| `etiquetas` | `JSONB` / `TEXT` | SÍ | Default `'[]'` | Etiquetas de búsqueda y filtro. |
| `creado_en` | `TIMESTAMPTZ` / `TEXT` | NO | Default `NOW()` | Fecha de registro. |

### 2.3 `composicion_sustancias`
Relación N:M entre `sustancias` y `elementos_quimicos`.

| Campo | Tipo PostgreSQL / SQLite | Nulo | Clave / Restricción | Descripción |
| :--- | :--- | :--- | :--- | :--- |
| `sustancia_id` | `BIGINT` / `INTEGER` | NO | **PK compuesta**, **FK** → `sustancias(id)` `ON DELETE CASCADE` | Sustancia compuesta. |
| `elemento_id` | `BIGINT` / `INTEGER` | NO | **PK compuesta**, **FK** → `elementos_quimicos(id)` `ON DELETE RESTRICT` | Elemento constituyente. |
| `cantidad_atomica` | `INT` / `INTEGER` | NO | `CHECK (> 0)` | Subíndice de átomos del elemento en la fórmula. |

### 2.4 `reacciones`, `reactivos_reaccion` y `productos_reaccion`
Reglas declarativas balanceadas (46 reglas cargadas).

- **`reacciones`:** `id` (**PK**), `codigo` (**UNIQUE**), `nombre`, `ecuacion_texto`, `tipo` (`neutralizacion`, `precipitacion`, `redox`, `combustion`, `descomposicion`, `sintesis`, `complejo`, `gas`, `acido_carbonato`, `otra`), `descripcion`, `temperatura_min_c`, `delta_h_kj`, `es_explosiva`, `prioridad`.
- **`reactivos_reaccion`:** `id` (**PK**), `reaccion_id` (**FK** → `reacciones(id)` `ON DELETE CASCADE`), `sustancia_id` (**FK** → `sustancias(id)`), `sustancia_codigo` (SQLite), `coeficiente`, `orden`.
- **`productos_reaccion`:** `id` (**PK**), `reaccion_id` (**FK** → `reacciones(id)` `ON DELETE CASCADE`), `sustancia_id` (**FK** → `sustancias(id)`), `sustancia_codigo` (SQLite), `coeficiente`, `destino` (`disuelto`, `precipitado`, `gas_liberado`, `solvente`), `orden`.

---

## 3. Bioquímica, Estructuras Celulares y Assets

- **`moleculas_biologicas`:** `id` (**PK**), `codigo` (**UNIQUE**), `sustancia_id` (**FK** → `sustancias(id)` `ON DELETE SET NULL`), `nombre`, `clase`, `formula_quimica`, `funcion_biologica`, `descripcion`.
- **`estructuras_biologicas`:** `id` (**PK**), `codigo` (**UNIQUE**), `nombre`, `tipo`, `tipo_celula`, `funcion`, `descripcion`.
- **`componentes_estructura`:** `id` (**PK**), `estructura_padre_id` (**FK**), `estructura_hija_id` (**FK**), `nota`, `CHECK (padre <> hija)`, `UNIQUE (padre, hija)`.
- **`procesos_biologicos`:** `id` (**PK**), `codigo` (**UNIQUE**), `nombre`, `descripcion`, `ubicacion_celular`, `balance_energetico_atp`.
- **`procesos_reacciones`:** `id` (**PK**), `proceso_id` (**FK** → `procesos_biologicos(id)`), `reaccion_id` (**FK** → `reacciones(id)`), `orden`, `UNIQUE (proceso_id, orden)`.
- **`assets` y `asset_vinculos`:** Catálogo de recursos 2.5D/SVG (`id` PK, `codigo` UNIQUE, `nombre`, `tipo`, `ruta`, `formato`, `licencia`) y tabla de asociación polimórfica (`asset_id` FK → `assets(id)`, `entidad_tipo`, `entidad_id`, `uso`).

---

## 4. Experimentos Guardados, Reacciones y Bitácora

### 4.1 `experimentos`
Sesiones completas de laboratorio persistidas por usuario.

| Campo | Tipo PostgreSQL / SQLite | Nulo | Clave / Restricción | Descripción |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `BIGINT` / `INTEGER` | NO | **PK** | Identificador interno del experimento. |
| `uuid` | `VARCHAR(64)` / `TEXT` | NO | **UNIQUE** (o `UNIQUE(usuario_id, uuid)` en SQLite) | Identificador portable de experimento. |
| `usuario_id` | `BIGINT` / `INTEGER` | SÍ/NO | **FK** → `usuarios(id)` `ON DELETE CASCADE / SET NULL` | Dueño de la sesión guardada. |
| `titulo` | `VARCHAR(180)` / `TEXT` | NO | `length BETWEEN 1 AND 180` | Nombre asignado por el estudiante/docente. |
| `tipo` | `VARCHAR(40)` / `TEXT` | NO | Default `'quimica_mesa'` | Modalidad de ensayo. |
| `estado` | `VARCHAR(30)` / `TEXT` | NO | `CHECK ('activo','guardado','archivado')` | Estado de ciclo de vida del experimento. |
| `recipiente_activo` | `VARCHAR(60)` / `TEXT` | SÍ | Default `'beaker_250'` | Cristal activo al momento de guardar (`beaker_250`, `flask_150`, `test_tube`). |
| `temperatura_c` | `NUMERIC(6,2)` / `REAL` | SÍ | — | Temperatura de mesa en °C. |
| `volumen_total_ml` | `NUMERIC(10,2)` / `REAL` | NO | Default `0` | Volumen ocupado en mL. |
| `ph_actual` | `NUMERIC(4,2)` / `REAL` | SÍ | — | Lectura de pH actual (null si medio seco). |
| `version_esquema` / `version_motor` / `version_catalogo` / `version_reglas` | `VARCHAR` / `TEXT` | SÍ | — | Trazabilidad de versiones científicas. |
| `snapshot_json` | `JSONB` / `TEXT` | NO | — | Estado completo serializado para restauración 1:1. |
| `creado_en` / `actualizado_en` | `TIMESTAMPTZ` / `TEXT` | NO | — | Marcas temporales ISO-8601. |

### 4.2 Tablas Hijas Relacionales del Experimento
- **`experimento_sustancias`:** `id` (**PK**), `experimento_id` (**FK** → `experimentos(id)` `ON DELETE CASCADE`), `recipiente_id`, `sustancia_codigo`, `sustancia_id` (**FK** → `sustancias(id)`), `nombre`, `formula`, `cantidad`, `unidad`, `moles`, `masa_g`, `volumen_ml`, `fase_fisica`.
- **`experimento_reacciones`:** `id` (**PK**), `experimento_id` (**FK** → `experimentos(id)` `ON DELETE CASCADE`), `reaccion_uid`, `nombre`, `ecuacion`, `ecuacion_ionica`, `tipo_resultado`, `delta_h`, `es_exotermica`, `descripcion`, `ocurrido_en`.
- **`bitacora_fichas`:** `id` (**PK**), `experimento_id` (**FK** → `experimentos(id)` `ON DELETE CASCADE`), `ficha_uid`, `titulo`, `texto`, `reacciones_ids_json`, `ecuaciones_json`, `orden`, `creado_en`.
- **`eventos_simulacion`:** `id` (**PK**), `experimento_id` (**FK** → `experimentos(id)` `ON DELETE CASCADE`), `tipo_evento`, `descripcion`, `orden`.

---

## 5. Módulo Pedagógico y Trazabilidad Evaluativa (Corte 3)

### 5.1 `modulos_pedagogicos`
Unidades curriculares organizadas por dificultad progresiva.

| Campo | Tipo PostgreSQL / SQLite | Nulo | Clave / Restricción | Descripción |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `BIGINT` / `INTEGER` | NO | **PK** | Identificador interno de la unidad pedagógica. |
| `codigo` | `VARCHAR(80)` / `TEXT` | NO | **UNIQUE** | Código del módulo (`mod_01_fundamentos`, `mod_02_estequiometria`, `mod_03_acido_base_analisis`). |
| `orden` | `INT` / `INTEGER` | NO | `CHECK (> 0)` | Posición en la secuencia didáctica (`1..3`). |
| `nivel_dificultad` | `VARCHAR(20)` / `TEXT` | NO | `CHECK ('basico','intermedio','avanzado')` | Complejidad cognitiva del módulo. |
| `titulo` | `VARCHAR(180)` / `TEXT` | NO | — | Título completo de la unidad. |
| `enfoque_pedagogico` | `TEXT` | NO | — | Estrategia constructivista/experimental aplicada. |
| `objetivos_json` | `JSONB` / `TEXT` | NO | Default `'[]'` | Lista JSON de objetivos de aprendizaje. |
| `contenidos_json` | `JSONB` / `TEXT` | NO | Default `'[]'` | Lista JSON de contenidos temáticos organizados. |
| `ruta_practica` | `VARCHAR(120)` / `TEXT` | NO | Default `'lab'` | Vista/herramienta sugerida para la actividad práctica. |
| `activo` | `BOOLEAN` / `INTEGER` | NO | `0/1` o `BOOLEAN` | Habilita o deshabilita la unidad en UI. |
| `creado_en` | `TIMESTAMPTZ` / `TEXT` | NO | Default `NOW()` | Timestamp de registro. |

### 5.2 `actividades_evaluativas`
Evaluaciones y prácticas calificables vinculadas a cada módulo.

| Campo | Tipo PostgreSQL / SQLite | Nulo | Clave / Restricción | Descripción |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `BIGINT` / `INTEGER` | NO | **PK** | Identificador único de la actividad. |
| `modulo_id` | `BIGINT` / `INTEGER` | NO | **FK** → `modulos_pedagogicos(id)` `ON DELETE CASCADE` | Unidad curricular a la que pertenece. |
| `codigo` | `VARCHAR(80)` / `TEXT` | NO | **UNIQUE** | Código único (`eval_mod_01`, `eval_mod_02`, `act_arcade_balanceo`, `eval_mod_03`, `act_reto_sales`). |
| `tipo` | `VARCHAR(40)` / `TEXT` | NO | `CHECK ('cuestionario','minijuego_balanceo','reto_sales','experimento_guiado','titulacion')` | Naturaleza evaluativa de la actividad. |
| `titulo` | `VARCHAR(180)` / `TEXT` | NO | — | Nombre visible en historial y reportes docentes. |
| `puntaje_maximo` | `NUMERIC(6,2)` / `REAL` | NO | `CHECK (> 0)` | Escala base máxima (`100` o `500`). |
| `nota_aprobacion` | `NUMERIC(5,2)` / `REAL` | NO | `CHECK (0..100)` | Porcentaje mínimo aprobatorio (default `60`). |
| `dificultad` | `VARCHAR(20)` / `TEXT` | NO | `CHECK ('basico','intermedio','avanzado')` | Nivel de dificultad de la evaluación. |
| `config_json` | `JSONB` / `TEXT` | NO | Default `'{}'` | Metadatos de origen y configuración. |
| `creado_en` | `TIMESTAMPTZ` / `TEXT` | NO | Default `NOW()` | Timestamp de registro. |

### 5.3 `intentos_actividad`
Registro histórico de intentos, calificaciones y retroalimentación inmediata por usuario.

| Campo | Tipo PostgreSQL / SQLite | Nulo | Clave / Restricción | Descripción |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `BIGINT` / `INTEGER` | NO | **PK** | Identificador único del intento. |
| `usuario_id` | `BIGINT` / `INTEGER` | NO | **FK** → `usuarios(id)` `ON DELETE CASCADE` | Estudiante o docente que realizó el intento. |
| `actividad_id` | `BIGINT` / `INTEGER` | SÍ | **FK** → `actividades_evaluativas(id)` `ON DELETE SET NULL` | Referencia relacional a la actividad evaluativa. |
| `actividad_codigo` | `VARCHAR(80)` / `TEXT` | NO | — | Código de actividad evaluada (para consulta rápida). |
| `modulo_codigo` | `VARCHAR(80)` / `TEXT` | NO | — | Código del módulo pedagógico asociado. |
| `puntaje_obtenido` | `NUMERIC(7,2)` / `REAL` | NO | `CHECK (>= 0)` | Puntos obtenidos en el intento. |
| `puntaje_maximo` | `NUMERIC(7,2)` / `REAL` | NO | `CHECK (> 0)` | Puntaje máximo posible de la actividad. |
| `porcentaje` | `NUMERIC(5,2)` / `REAL` | NO | `CHECK (0..100)` | Porcentaje alcanzado (`0–100 %`). |
| `calificacion_escala_5` | `NUMERIC(3,2)` / `REAL` | NO | `CHECK (0..5)` | Nota convertida automáticamente a escala `0.0–5.0`. |
| `aprobado` | `BOOLEAN` / `INTEGER` | NO | `0/1` o `BOOLEAN` | `1`/`TRUE` si supera el umbral aprobatorio ($\ge 60\%$). |
| `retroalimentacion` | `TEXT` | NO | Default `''` | Mensaje de retroalimentación formativa inmediata generada al calificar. |
| `respuestas_json` | `JSONB` / `TEXT` | NO | Default `'{}'` | Mapa JSON de respuestas seleccionadas o resumen del reto. |
| `duracion_seg` | `INT` / `INTEGER` | NO | `CHECK (>= 0)` | Tiempo invertido en segundos. |
| `creado_en` | `TIMESTAMPTZ` / `TEXT` | NO | Default `NOW()` | Fecha/hora exacta del registro. |
