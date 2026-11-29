-- ==============================================================================
-- ScienceTIC — Migración 002: Autenticación, Sesiones, Bitácora y Alineación Cloud
-- Motor: PostgreSQL 14+
-- ==============================================================================

BEGIN;

-- 1. Tabla de sesiones autenticadas (Tokens SHA-256 vinculados a usuarios)
CREATE TABLE IF NOT EXISTS sesiones (
    id              BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    usuario_id      BIGINT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    token_hash      VARCHAR(128) NOT NULL UNIQUE,
    ip_origen       VARCHAR(64),
    user_agent      TEXT,
    expira_en       TIMESTAMPTZ NOT NULL,
    creado_en       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_sesiones_token ON sesiones (token_hash);
CREATE INDEX IF NOT EXISTS idx_sesiones_usuario ON sesiones (usuario_id);

-- 2. Extensiones de usuarios y catálogos para paridad completa JSON/SQL
ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS ultimo_acceso_en TIMESTAMPTZ;
ALTER TABLE elementos_quimicos ADD COLUMN IF NOT EXISTS datos_json JSONB DEFAULT '{}'::jsonb;
ALTER TABLE sustancias ADD COLUMN IF NOT EXISTS datos_json JSONB DEFAULT '{}'::jsonb;
ALTER TABLE reacciones ADD COLUMN IF NOT EXISTS efecto_especial VARCHAR(40) DEFAULT 'normal';
ALTER TABLE reacciones ADD COLUMN IF NOT EXISTS datos_json JSONB DEFAULT '{}'::jsonb;

-- 3. Flexibilizar reactivos/productos/bioquímica/assets para catálogo maestro
ALTER TABLE reactivos_reaccion ALTER COLUMN sustancia_id DROP NOT NULL;
ALTER TABLE reactivos_reaccion ADD COLUMN IF NOT EXISTS sustancia_codigo VARCHAR(80);
ALTER TABLE reactivos_reaccion DROP CONSTRAINT IF EXISTS reactivos_reaccion_coeficiente_check;
ALTER TABLE reactivos_reaccion ALTER COLUMN coeficiente TYPE NUMERIC(10, 4);
ALTER TABLE reactivos_reaccion ADD CONSTRAINT reactivos_reaccion_coeficiente_check CHECK (coeficiente > 0);

ALTER TABLE productos_reaccion ALTER COLUMN sustancia_id DROP NOT NULL;
ALTER TABLE productos_reaccion ADD COLUMN IF NOT EXISTS sustancia_codigo VARCHAR(80);
ALTER TABLE productos_reaccion DROP CONSTRAINT IF EXISTS productos_reaccion_coeficiente_check;
ALTER TABLE productos_reaccion ALTER COLUMN coeficiente TYPE NUMERIC(10, 4);
ALTER TABLE productos_reaccion ADD CONSTRAINT productos_reaccion_coeficiente_check CHECK (coeficiente > 0);

ALTER TABLE estructuras_biologicas DROP CONSTRAINT IF EXISTS estructuras_biologicas_tipo_check;
ALTER TABLE estructuras_biologicas ADD CONSTRAINT estructuras_biologicas_tipo_check
    CHECK (tipo IN ('celula', 'organulo', 'organelo', 'membrana', 'complejo_supramolecular', 'tejido'));

ALTER TABLE assets DROP CONSTRAINT IF EXISTS assets_tipo_check;
ALTER TABLE assets ADD CONSTRAINT assets_tipo_check
    CHECK (tipo IN ('sprite', 'spritesheet', 'modelo_3d', 'textura', 'audio', 'animacion', 'miniatura', 'icono', 'svg', 'recipiente_25d', 'instrumento'));

-- 4. Ampliar experimentos para restauración multi-dispositivo 1:1 y unicidad por usuario
ALTER TABLE experimentos DROP CONSTRAINT IF EXISTS experimentos_uuid_key;
CREATE UNIQUE INDEX IF NOT EXISTS idx_experimentos_usuario_uuid ON experimentos (usuario_id, uuid);
ALTER TABLE experimentos ADD COLUMN IF NOT EXISTS snapshot_json JSONB NOT NULL DEFAULT '{}'::jsonb;
ALTER TABLE experimentos ADD COLUMN IF NOT EXISTS recipiente_activo VARCHAR(60) NOT NULL DEFAULT 'beaker_250';
ALTER TABLE experimentos ADD COLUMN IF NOT EXISTS version_esquema VARCHAR(30);
ALTER TABLE experimentos ADD COLUMN IF NOT EXISTS version_motor VARCHAR(40);
ALTER TABLE experimentos ADD COLUMN IF NOT EXISTS version_catalogo VARCHAR(30);
ALTER TABLE experimentos ADD COLUMN IF NOT EXISTS version_reglas VARCHAR(30);
ALTER TABLE experimentos ALTER COLUMN ph_actual DROP NOT NULL;

-- 5. Ampliar experimento_sustancias y eventos_simulacion con metadatos de recipiente
ALTER TABLE experimento_sustancias ALTER COLUMN sustancia_id DROP NOT NULL;
ALTER TABLE experimento_sustancias ADD COLUMN IF NOT EXISTS recipiente_id VARCHAR(60) NOT NULL DEFAULT 'beaker_250';
ALTER TABLE experimento_sustancias ADD COLUMN IF NOT EXISTS sustancia_codigo VARCHAR(80);
ALTER TABLE experimento_sustancias ADD COLUMN IF NOT EXISTS nombre VARCHAR(150);
ALTER TABLE experimento_sustancias ADD COLUMN IF NOT EXISTS formula VARCHAR(100);
ALTER TABLE experimento_sustancias ADD COLUMN IF NOT EXISTS masa_g NUMERIC(12, 4) DEFAULT 0;
ALTER TABLE experimento_sustancias ADD COLUMN IF NOT EXISTS volumen_ml NUMERIC(12, 4) DEFAULT 0;

ALTER TABLE eventos_simulacion ADD COLUMN IF NOT EXISTS descripcion TEXT;
ALTER TABLE eventos_simulacion ADD COLUMN IF NOT EXISTS orden INT NOT NULL DEFAULT 0;

-- 6. Tabla de reacciones ocurridas en un experimento guardado
CREATE TABLE IF NOT EXISTS experimento_reacciones (
    id              BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    experimento_id  BIGINT NOT NULL REFERENCES experimentos(id) ON DELETE CASCADE,
    reaccion_uid    VARCHAR(80),
    nombre          VARCHAR(180) NOT NULL,
    ecuacion        VARCHAR(250) NOT NULL DEFAULT '',
    ecuacion_ionica VARCHAR(250),
    tipo_resultado  VARCHAR(60) DEFAULT 'reaction',
    delta_h         VARCHAR(50),
    es_exotermica   BOOLEAN NOT NULL DEFAULT TRUE,
    descripcion     TEXT,
    ocurrido_en     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
ALTER TABLE experimento_reacciones ADD COLUMN IF NOT EXISTS reaccion_uid VARCHAR(80);
ALTER TABLE experimento_reacciones ADD COLUMN IF NOT EXISTS delta_h VARCHAR(50);
CREATE INDEX IF NOT EXISTS idx_exp_rxn_exp ON experimento_reacciones (experimento_id);

-- 7. Tabla de fichas de Bitácora (Typewriter Log Cards) asociadas al experimento
CREATE TABLE IF NOT EXISTS bitacora_fichas (
    id                  BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    experimento_id      BIGINT NOT NULL REFERENCES experimentos(id) ON DELETE CASCADE,
    usuario_id          BIGINT REFERENCES usuarios(id) ON DELETE CASCADE,
    ficha_uid           VARCHAR(80) NOT NULL,
    orden               INT NOT NULL DEFAULT 1,
    titulo              VARCHAR(200) NOT NULL,
    texto               TEXT NOT NULL DEFAULT '',
    reacciones_ids_json JSONB NOT NULL DEFAULT '[]'::jsonb,
    ecuaciones_json     JSONB NOT NULL DEFAULT '[]'::jsonb,
    verificada          BOOLEAN NOT NULL DEFAULT TRUE,
    creado_en           TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
ALTER TABLE bitacora_fichas ALTER COLUMN usuario_id DROP NOT NULL;
ALTER TABLE bitacora_fichas ADD COLUMN IF NOT EXISTS texto TEXT NOT NULL DEFAULT '';
ALTER TABLE bitacora_fichas ADD COLUMN IF NOT EXISTS reacciones_ids_json JSONB NOT NULL DEFAULT '[]'::jsonb;
CREATE INDEX IF NOT EXISTS idx_bitacora_exp ON bitacora_fichas (experimento_id, orden);
CREATE INDEX IF NOT EXISTS idx_bitacora_usr ON bitacora_fichas (usuario_id);

CREATE TABLE IF NOT EXISTS schema_migrations (
    version     VARCHAR(60) PRIMARY KEY,
    description TEXT NOT NULL DEFAULT '',
    applied_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO schema_migrations (version, description)
VALUES ('002', 'Autenticación de usuarios, sesiones, reacciones de experimento, fichas de bitácora y paridad cloud')
ON CONFLICT (version) DO NOTHING;

COMMIT;
