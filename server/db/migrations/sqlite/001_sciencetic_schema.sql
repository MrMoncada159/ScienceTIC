-- ==============================================================================
-- ScienceTIC — Esquema SQLite (base de datos local autocreada)
-- Migración: sqlite/001_sciencetic_schema.sql
-- Equivalente a server/db/migrations/001_init_sciencetic_schema.sql (PostgreSQL)
-- + 002_auth_bitacora.sql (cuentas, sesiones, bitácora y registro de reacciones).
-- ==============================================================================

PRAGMA foreign_keys = ON;

-- ------------------------------------------------------------------------------
-- 1. usuarios (cuentas registradas)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS usuarios (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre TEXT NOT NULL CHECK (length(nombre) BETWEEN 2 AND 80),
    email TEXT NOT NULL UNIQUE COLLATE NOCASE CHECK (length(email) BETWEEN 5 AND 254),
    password_hash TEXT NOT NULL,
    rol TEXT NOT NULL DEFAULT 'estudiante'
        CHECK (rol IN ('estudiante', 'profesor', 'investigador', 'admin')),
    activo INTEGER NOT NULL DEFAULT 1 CHECK (activo IN (0, 1)),
    ultimo_acceso_en TEXT,
    creado_en TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    actualizado_en TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

-- ------------------------------------------------------------------------------
-- 2. sesiones (tokens de acceso; solo se guarda el hash SHA-256 del token)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS sesiones (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    token_hash TEXT NOT NULL UNIQUE,
    user_agent TEXT,
    creado_en TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    expira_en TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_sesiones_usuario ON sesiones(usuario_id);
CREATE INDEX IF NOT EXISTS idx_sesiones_expira ON sesiones(expira_en);

-- ------------------------------------------------------------------------------
-- 3. elementos_quimicos (118 elementos IUPAC)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS elementos_quimicos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    simbolo TEXT NOT NULL UNIQUE,
    nombre TEXT NOT NULL,
    numero_atomico INTEGER NOT NULL UNIQUE CHECK (numero_atomico BETWEEN 1 AND 118),
    masa_atomica REAL NOT NULL CHECK (masa_atomica > 0),
    grupo INTEGER,
    periodo INTEGER,
    categoria TEXT,
    estado_estandar TEXT,
    color_hex TEXT,
    reactividad INTEGER DEFAULT 0,
    color_llama_hex TEXT,
    nombre_llama TEXT,
    columna_tabla INTEGER,
    fila_tabla INTEGER,
    fuente_datos TEXT DEFAULT 'IUPAC / CIAAW 2021',
    datos_json TEXT NOT NULL DEFAULT '{}',
    creado_en TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_elementos_categoria ON elementos_quimicos(categoria);

-- ------------------------------------------------------------------------------
-- 4. sustancias (catálogo maestro de compuestos)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS sustancias (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    codigo TEXT NOT NULL UNIQUE,
    nombre TEXT NOT NULL,
    formula TEXT NOT NULL,
    masa_molar REAL,
    estado TEXT,
    color TEXT,
    color_acuoso TEXT,
    ph_estandar REAL,
    grupo TEXT,
    color_llama_hex TEXT,
    nombre_llama TEXT,
    descripcion TEXT,
    receta_sintesis TEXT DEFAULT '{}',
    etiquetas TEXT DEFAULT '[]',
    datos_json TEXT NOT NULL DEFAULT '{}',
    creado_en TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_sustancias_formula ON sustancias(formula);
CREATE INDEX IF NOT EXISTS idx_sustancias_grupo ON sustancias(grupo);

-- ------------------------------------------------------------------------------
-- 5. composicion_sustancias (M:N sustancia ↔ elemento)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS composicion_sustancias (
    sustancia_id INTEGER NOT NULL REFERENCES sustancias(id) ON DELETE CASCADE,
    elemento_id INTEGER NOT NULL REFERENCES elementos_quimicos(id) ON DELETE RESTRICT,
    cantidad_atomica INTEGER NOT NULL CHECK (cantidad_atomica > 0),
    PRIMARY KEY (sustancia_id, elemento_id)
);

-- ------------------------------------------------------------------------------
-- 6. reacciones (reglas químicas deterministas)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS reacciones (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    codigo TEXT NOT NULL UNIQUE,
    nombre TEXT NOT NULL,
    ecuacion_texto TEXT NOT NULL,
    tipo TEXT,
    descripcion TEXT,
    temperatura_min_c REAL DEFAULT -273.15,
    delta_h_kj REAL,
    es_explosiva INTEGER NOT NULL DEFAULT 0,
    efecto_especial TEXT,
    prioridad INTEGER NOT NULL DEFAULT 50,
    datos_json TEXT NOT NULL DEFAULT '{}',
    creado_en TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_reacciones_tipo ON reacciones(tipo);

CREATE TABLE IF NOT EXISTS reactivos_reaccion (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    reaccion_id INTEGER NOT NULL REFERENCES reacciones(id) ON DELETE CASCADE,
    sustancia_id INTEGER REFERENCES sustancias(id) ON DELETE SET NULL,
    sustancia_codigo TEXT NOT NULL,
    coeficiente REAL NOT NULL DEFAULT 1,
    orden INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS productos_reaccion (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    reaccion_id INTEGER NOT NULL REFERENCES reacciones(id) ON DELETE CASCADE,
    sustancia_id INTEGER REFERENCES sustancias(id) ON DELETE SET NULL,
    sustancia_codigo TEXT NOT NULL,
    coeficiente REAL NOT NULL DEFAULT 1,
    orden INTEGER NOT NULL DEFAULT 1
);

-- ------------------------------------------------------------------------------
-- 7. Bioquímica y estructuras biológicas
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS moleculas_biologicas (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    codigo TEXT NOT NULL UNIQUE,
    sustancia_id INTEGER REFERENCES sustancias(id) ON DELETE SET NULL,
    nombre TEXT NOT NULL,
    clase TEXT NOT NULL,
    formula_quimica TEXT,
    funcion_biologica TEXT,
    descripcion TEXT,
    creado_en TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS estructuras_biologicas (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    codigo TEXT NOT NULL UNIQUE,
    nombre TEXT NOT NULL,
    tipo TEXT NOT NULL,
    tipo_celula TEXT NOT NULL DEFAULT 'ambas',
    funcion TEXT,
    descripcion TEXT,
    creado_en TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS componentes_estructura (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    estructura_padre_id INTEGER NOT NULL REFERENCES estructuras_biologicas(id) ON DELETE CASCADE,
    estructura_hija_id INTEGER NOT NULL REFERENCES estructuras_biologicas(id) ON DELETE CASCADE,
    nota TEXT,
    CHECK (estructura_padre_id <> estructura_hija_id),
    UNIQUE (estructura_padre_id, estructura_hija_id)
);

CREATE TABLE IF NOT EXISTS procesos_biologicos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    codigo TEXT NOT NULL UNIQUE,
    nombre TEXT NOT NULL,
    descripcion TEXT,
    ubicacion_celular TEXT,
    balance_energetico_atp REAL,
    creado_en TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS procesos_reacciones (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    proceso_id INTEGER NOT NULL REFERENCES procesos_biologicos(id) ON DELETE CASCADE,
    reaccion_id INTEGER NOT NULL REFERENCES reacciones(id) ON DELETE CASCADE,
    orden INTEGER NOT NULL CHECK (orden > 0),
    UNIQUE (proceso_id, orden)
);

-- ------------------------------------------------------------------------------
-- 8. experimentos (guardados por usuario; snapshot completo para restaurar el laboratorio)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS experimentos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    uuid TEXT NOT NULL,
    usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    titulo TEXT NOT NULL CHECK (length(titulo) BETWEEN 1 AND 180),
    tipo TEXT NOT NULL DEFAULT 'quimica_mesa',
    estado TEXT NOT NULL DEFAULT 'guardado'
        CHECK (estado IN ('activo', 'guardado', 'archivado')),
    recipiente_activo TEXT,
    temperatura_c REAL,
    volumen_total_ml REAL NOT NULL DEFAULT 0,
    ph_actual REAL,
    version_esquema TEXT,
    version_motor TEXT,
    version_catalogo TEXT,
    version_reglas TEXT,
    snapshot_json TEXT NOT NULL,
    creado_en TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    actualizado_en TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    UNIQUE (usuario_id, uuid)
);

CREATE INDEX IF NOT EXISTS idx_experimentos_usuario ON experimentos(usuario_id, actualizado_en DESC);

-- 9. Sustancias presentes en los recipientes del experimento
CREATE TABLE IF NOT EXISTS experimento_sustancias (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    experimento_id INTEGER NOT NULL REFERENCES experimentos(id) ON DELETE CASCADE,
    recipiente_id TEXT NOT NULL,
    sustancia_codigo TEXT NOT NULL,
    sustancia_id INTEGER REFERENCES sustancias(id) ON DELETE SET NULL,
    nombre TEXT,
    formula TEXT,
    cantidad REAL NOT NULL DEFAULT 0,
    unidad TEXT NOT NULL DEFAULT 'mL',
    moles REAL,
    masa_g REAL,
    volumen_ml REAL,
    fase_fisica TEXT
);

CREATE INDEX IF NOT EXISTS idx_exp_sustancias_exp ON experimento_sustancias(experimento_id);

-- 10. Registro de reacciones ocurridas en el experimento
CREATE TABLE IF NOT EXISTS experimento_reacciones (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    experimento_id INTEGER NOT NULL REFERENCES experimentos(id) ON DELETE CASCADE,
    reaccion_uid TEXT,
    nombre TEXT,
    ecuacion TEXT,
    ecuacion_ionica TEXT,
    tipo_resultado TEXT,
    delta_h TEXT,
    es_exotermica INTEGER NOT NULL DEFAULT 0,
    descripcion TEXT,
    ocurrido_en TEXT
);

CREATE INDEX IF NOT EXISTS idx_exp_reacciones_exp ON experimento_reacciones(experimento_id);

-- 11. Bitácora de laboratorio (fichas de la máquina de escribir)
CREATE TABLE IF NOT EXISTS bitacora_fichas (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    experimento_id INTEGER NOT NULL REFERENCES experimentos(id) ON DELETE CASCADE,
    ficha_uid TEXT,
    titulo TEXT,
    texto TEXT NOT NULL,
    reacciones_ids_json TEXT NOT NULL DEFAULT '[]',
    ecuaciones_json TEXT NOT NULL DEFAULT '[]',
    orden INTEGER NOT NULL DEFAULT 0,
    creado_en TEXT
);

CREATE INDEX IF NOT EXISTS idx_bitacora_exp ON bitacora_fichas(experimento_id, orden);

-- 12. Observaciones / eventos de la simulación
CREATE TABLE IF NOT EXISTS eventos_simulacion (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    experimento_id INTEGER NOT NULL REFERENCES experimentos(id) ON DELETE CASCADE,
    tipo_evento TEXT NOT NULL,
    descripcion TEXT,
    orden INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_eventos_exp ON eventos_simulacion(experimento_id);

-- ------------------------------------------------------------------------------
-- 13. assets 2.5D y audio
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS assets (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    codigo TEXT NOT NULL UNIQUE,
    nombre TEXT NOT NULL,
    tipo TEXT NOT NULL,
    ruta TEXT NOT NULL,
    formato TEXT NOT NULL,
    licencia TEXT NOT NULL DEFAULT 'CC-BY-4.0',
    autor TEXT DEFAULT 'ScienceTIC Core Team',
    version TEXT NOT NULL DEFAULT '1.0.0',
    notas TEXT,
    creado_en TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS asset_vinculos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    asset_id INTEGER NOT NULL REFERENCES assets(id) ON DELETE CASCADE,
    entidad_tipo TEXT NOT NULL,
    entidad_id INTEGER NOT NULL,
    uso TEXT NOT NULL DEFAULT 'principal',
    UNIQUE (asset_id, entidad_tipo, entidad_id, uso)
);

-- ------------------------------------------------------------------------------
-- 14. Módulo Pedagógico, Evaluaciones y Trazabilidad por Usuario (Corte 3)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS modulos_pedagogicos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    codigo TEXT NOT NULL UNIQUE,
    orden INTEGER NOT NULL,
    nivel_dificultad TEXT NOT NULL DEFAULT 'basico'
        CHECK (nivel_dificultad IN ('basico', 'intermedio', 'avanzado')),
    titulo TEXT NOT NULL,
    enfoque_pedagogico TEXT NOT NULL,
    objetivos_json TEXT NOT NULL DEFAULT '[]',
    contenidos_json TEXT NOT NULL DEFAULT '[]',
    ruta_practica TEXT NOT NULL DEFAULT 'lab',
    activo INTEGER NOT NULL DEFAULT 1 CHECK (activo IN (0, 1)),
    creado_en TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS actividades_evaluativas (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    modulo_id INTEGER NOT NULL REFERENCES modulos_pedagogicos(id) ON DELETE CASCADE,
    codigo TEXT NOT NULL UNIQUE,
    tipo TEXT NOT NULL
        CHECK (tipo IN ('cuestionario', 'minijuego_balanceo', 'reto_sales', 'experimento_guiado', 'titulacion')),
    titulo TEXT NOT NULL,
    puntaje_maximo REAL NOT NULL DEFAULT 100 CHECK (puntaje_maximo > 0),
    nota_aprobacion REAL NOT NULL DEFAULT 60 CHECK (nota_aprobacion >= 0 AND nota_aprobacion <= 100),
    dificultad TEXT NOT NULL DEFAULT 'basico'
        CHECK (dificultad IN ('basico', 'intermedio', 'avanzado')),
    config_json TEXT NOT NULL DEFAULT '{}',
    creado_en TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_actividades_modulo ON actividades_evaluativas(modulo_id);

CREATE TABLE IF NOT EXISTS intentos_actividad (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    actividad_id INTEGER REFERENCES actividades_evaluativas(id) ON DELETE SET NULL,
    actividad_codigo TEXT NOT NULL,
    modulo_codigo TEXT NOT NULL,
    puntaje_obtenido REAL NOT NULL CHECK (puntaje_obtenido >= 0),
    puntaje_maximo REAL NOT NULL DEFAULT 100 CHECK (puntaje_maximo > 0),
    porcentaje REAL NOT NULL CHECK (porcentaje >= 0 AND porcentaje <= 100),
    calificacion_escala_5 REAL NOT NULL CHECK (calificacion_escala_5 >= 0 AND calificacion_escala_5 <= 5),
    aprobado INTEGER NOT NULL DEFAULT 0 CHECK (aprobado IN (0, 1)),
    retroalimentacion TEXT NOT NULL DEFAULT '',
    respuestas_json TEXT NOT NULL DEFAULT '{}',
    duracion_seg INTEGER NOT NULL DEFAULT 0,
    creado_en TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_intentos_usuario ON intentos_actividad(usuario_id, creado_en DESC);
CREATE INDEX IF NOT EXISTS idx_intentos_actividad ON intentos_actividad(actividad_codigo);

CREATE TABLE IF NOT EXISTS cuestionarios_docente (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    codigo TEXT NOT NULL UNIQUE,
    titulo TEXT NOT NULL,
    descripcion TEXT NOT NULL DEFAULT '',
    modulo_codigo TEXT NOT NULL REFERENCES modulos_pedagogicos(codigo) ON DELETE CASCADE,
    actividad_codigo TEXT NOT NULL UNIQUE,
    creado_por_usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    publicado INTEGER NOT NULL DEFAULT 1 CHECK (publicado IN (0, 1)),
    creado_en TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    actualizado_en TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_cuestionarios_modulo ON cuestionarios_docente(modulo_codigo);

CREATE TABLE IF NOT EXISTS cuestionario_preguntas (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    cuestionario_id INTEGER NOT NULL REFERENCES cuestionarios_docente(id) ON DELETE CASCADE,
    orden INTEGER NOT NULL DEFAULT 1,
    enunciado TEXT NOT NULL,
    imagen_url TEXT NOT NULL DEFAULT '',
    imagen_alt TEXT NOT NULL DEFAULT '',
    opciones_json TEXT NOT NULL DEFAULT '[]',
    opcion_correcta TEXT NOT NULL,
    retro_correcta TEXT NOT NULL DEFAULT '',
    retro_incorrecta TEXT NOT NULL DEFAULT ''
);

CREATE INDEX IF NOT EXISTS idx_cuestionario_preguntas_cuest ON cuestionario_preguntas(cuestionario_id, orden);

-- ------------------------------------------------------------------------------
-- Control de versiones del esquema
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS schema_migrations (
    version TEXT PRIMARY KEY,
    aplicada_en TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
