-- ==============================================================================
-- ScienceTIC — Migración 002: Autenticación, Sesiones y Bitácora de Experimentos
-- Motor: PostgreSQL 15+
-- ==============================================================================

BEGIN;

-- 1. Tabla de sesiones autenticadas (Tokens de sesión vinculados a usuarios)
CREATE TABLE IF NOT EXISTS sesiones (
    id              SERIAL PRIMARY KEY,
    usuario_id      INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    token_hash      VARCHAR(128) NOT NULL UNIQUE,
    ip_origen       VARCHAR(64),
    user_agent      TEXT,
    expira_en       TIMESTAMPTZ NOT NULL,
    creado_en       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_sesiones_token ON sesiones (token_hash);
CREATE INDEX IF NOT EXISTS idx_sesiones_usuario ON sesiones (usuario_id);

-- 2. Ampliar tabla experimentos con snapshot_json completo para restauración 1:1
ALTER TABLE experimentos ADD COLUMN IF NOT EXISTS snapshot_json JSONB NOT NULL DEFAULT '{}'::jsonb;
ALTER TABLE experimentos ADD COLUMN IF NOT EXISTS recipiente_activo VARCHAR(60) NOT NULL DEFAULT 'beaker_250';

-- 3. Tabla de reacciones ocurridas en un experimento guardado
CREATE TABLE IF NOT EXISTS experimento_reacciones (
    id                  SERIAL PRIMARY KEY,
    experimento_id      INTEGER NOT NULL REFERENCES experimentos(id) ON DELETE CASCADE,
    reaccion_codigo     VARCHAR(80),
    nombre              VARCHAR(180) NOT NULL,
    ecuacion            VARCHAR(250) NOT NULL,
    ecuacion_ionica     VARCHAR(250),
    tipo_resultado      VARCHAR(60) DEFAULT 'reaction',
    es_exotermica       BOOLEAN NOT NULL DEFAULT TRUE,
    delta_h_texto       VARCHAR(50),
    descripcion         TEXT,
    ocurrido_en         TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_exp_rxn_exp ON experimento_reacciones (experimento_id);

-- 4. Tabla de fichas de Bitácora (Typewriter Log Cards) asociadas al experimento y usuario
CREATE TABLE IF NOT EXISTS bitacora_fichas (
    id                  SERIAL PRIMARY KEY,
    experimento_id      INTEGER NOT NULL REFERENCES experimentos(id) ON DELETE CASCADE,
    usuario_id          INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    ficha_uid           VARCHAR(80) NOT NULL,
    orden               INTEGER NOT NULL DEFAULT 1,
    titulo              VARCHAR(200) NOT NULL,
    contenido           TEXT NOT NULL DEFAULT '',
    reacciones_json     JSONB NOT NULL DEFAULT '[]'::jsonb,
    ecuaciones_json     JSONB NOT NULL DEFAULT '[]'::jsonb,
    verificada          BOOLEAN NOT NULL DEFAULT TRUE,
    creado_en           TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_bitacora_exp ON bitacora_fichas (experimento_id);
CREATE INDEX IF NOT EXISTS idx_bitacora_usr ON bitacora_fichas (usuario_id);

INSERT INTO schema_migrations (version, description)
VALUES ('002', 'Autenticación de usuarios, sesiones, reacciones de experimento y fichas de bitácora')
ON CONFLICT (version) DO NOTHING;

COMMIT;
