-- ==============================================================================
-- ScienceTIC — Migración 003: Módulo Pedagógico, Evaluaciones e Intentos
-- Motor: PostgreSQL 14+
-- ==============================================================================

BEGIN;

CREATE TABLE IF NOT EXISTS schema_migrations (
    version     VARCHAR(60) PRIMARY KEY,
    description TEXT NOT NULL DEFAULT '',
    applied_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 1. Módulos pedagógicos organizados por nivel de dificultad
CREATE TABLE IF NOT EXISTS modulos_pedagogicos (
    id                 BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    codigo             VARCHAR(80) NOT NULL UNIQUE,
    orden              INT NOT NULL CHECK (orden > 0),
    nivel_dificultad   VARCHAR(20) NOT NULL DEFAULT 'basico'
        CHECK (nivel_dificultad IN ('basico', 'intermedio', 'avanzado')),
    titulo             VARCHAR(180) NOT NULL,
    enfoque_pedagogico TEXT NOT NULL,
    objetivos_json     JSONB NOT NULL DEFAULT '[]'::jsonb,
    contenidos_json    JSONB NOT NULL DEFAULT '[]'::jsonb,
    ruta_practica      VARCHAR(120) NOT NULL DEFAULT 'lab',
    activo             BOOLEAN NOT NULL DEFAULT TRUE,
    creado_en          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Actividades evaluativas asociadas a cada módulo pedagógico
CREATE TABLE IF NOT EXISTS actividades_evaluativas (
    id               BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    modulo_id        BIGINT NOT NULL REFERENCES modulos_pedagogicos(id) ON DELETE CASCADE,
    codigo           VARCHAR(80) NOT NULL UNIQUE,
    tipo             VARCHAR(40) NOT NULL
        CHECK (tipo IN ('cuestionario', 'minijuego_balanceo', 'reto_sales', 'experimento_guiado', 'titulacion')),
    titulo           VARCHAR(180) NOT NULL,
    puntaje_maximo   NUMERIC(6, 2) NOT NULL DEFAULT 100.00 CHECK (puntaje_maximo > 0),
    nota_aprobacion  NUMERIC(5, 2) NOT NULL DEFAULT 60.00 CHECK (nota_aprobacion >= 0 AND nota_aprobacion <= 100),
    dificultad       VARCHAR(20) NOT NULL DEFAULT 'basico'
        CHECK (dificultad IN ('basico', 'intermedio', 'avanzado')),
    config_json      JSONB NOT NULL DEFAULT '{}'::jsonb,
    creado_en        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_actividades_modulo ON actividades_evaluativas (modulo_id);

-- 3. Trazabilidad de intentos, calificaciones y retroalimentación por usuario
CREATE TABLE IF NOT EXISTS intentos_actividad (
    id                    BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    usuario_id            BIGINT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    actividad_id          BIGINT REFERENCES actividades_evaluativas(id) ON DELETE SET NULL,
    actividad_codigo      VARCHAR(80) NOT NULL,
    modulo_codigo         VARCHAR(80) NOT NULL,
    puntaje_obtenido      NUMERIC(7, 2) NOT NULL CHECK (puntaje_obtenido >= 0),
    puntaje_maximo        NUMERIC(7, 2) NOT NULL DEFAULT 100.00 CHECK (puntaje_maximo > 0),
    porcentaje            NUMERIC(5, 2) NOT NULL CHECK (porcentaje >= 0 AND porcentaje <= 100),
    calificacion_escala_5 NUMERIC(3, 2) NOT NULL CHECK (calificacion_escala_5 >= 0 AND calificacion_escala_5 <= 5),
    aprobado              BOOLEAN NOT NULL DEFAULT FALSE,
    retroalimentacion     TEXT NOT NULL DEFAULT '',
    respuestas_json       JSONB NOT NULL DEFAULT '{}'::jsonb,
    duracion_seg          INT NOT NULL DEFAULT 0 CHECK (duracion_seg >= 0),
    creado_en             TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_intentos_usuario ON intentos_actividad (usuario_id, creado_en DESC);
CREATE INDEX IF NOT EXISTS idx_intentos_actividad ON intentos_actividad (actividad_codigo);

INSERT INTO schema_migrations (version, description)
VALUES ('003', 'Módulos pedagógicos, actividades evaluativas e intentos por usuario')
ON CONFLICT (version) DO NOTHING;

COMMIT;
