-- ==============================================================================
-- ScienceTIC — Migración 004: Cuestionarios Creados por Docentes e Imágenes
-- Motor: PostgreSQL 14+
-- ==============================================================================

BEGIN;

CREATE TABLE IF NOT EXISTS schema_migrations (
    version     VARCHAR(60) PRIMARY KEY,
    description TEXT NOT NULL DEFAULT '',
    applied_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 1. Cuestionarios autorizados y publicados únicamente por profesores
CREATE TABLE IF NOT EXISTS cuestionarios_docente (
    id                    BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    codigo                VARCHAR(80) NOT NULL UNIQUE,
    titulo                VARCHAR(200) NOT NULL,
    descripcion           TEXT NOT NULL DEFAULT '',
    modulo_codigo         VARCHAR(80) NOT NULL REFERENCES modulos_pedagogicos(codigo) ON DELETE CASCADE,
    actividad_codigo      VARCHAR(80) NOT NULL UNIQUE,
    creado_por_usuario_id BIGINT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    publicado             BOOLEAN NOT NULL DEFAULT TRUE,
    creado_en             TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    actualizado_en        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_cuestionarios_modulo ON cuestionarios_docente (modulo_codigo);

-- 2. Preguntas de opción múltiple con soporte de imagen adjunta y retroalimentación
CREATE TABLE IF NOT EXISTS cuestionario_preguntas (
    id                BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    cuestionario_id   BIGINT NOT NULL REFERENCES cuestionarios_docente(id) ON DELETE CASCADE,
    orden             INT NOT NULL DEFAULT 1 CHECK (orden > 0),
    enunciado         TEXT NOT NULL,
    imagen_url        TEXT NOT NULL DEFAULT '',
    imagen_alt        VARCHAR(240) NOT NULL DEFAULT '',
    opciones_json     JSONB NOT NULL DEFAULT '[]'::jsonb,
    opcion_correcta   VARCHAR(20) NOT NULL,
    retro_correcta    TEXT NOT NULL DEFAULT '',
    retro_incorrecta  TEXT NOT NULL DEFAULT ''
);

CREATE INDEX IF NOT EXISTS idx_cuestionario_preguntas_cuest ON cuestionario_preguntas (cuestionario_id, orden);

INSERT INTO schema_migrations (version, description)
VALUES ('004', 'Cuestionarios creados por docentes con preguntas e imágenes')
ON CONFLICT (version) DO NOTHING;

COMMIT;
