-- ==============================================================================
-- ScienceTIC — Schema Inicial Normalizado (PostgreSQL 14+)
-- Migración: 001_init_sciencetic_schema.sql
-- Especificación: Guía técnica de base de datos y biblioteca de assets 2.5D
-- ==============================================================================

BEGIN;

-- Extensión para generar UUIDs nativos si es necesario
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ------------------------------------------------------------------------------
-- 1. TABLA: usuarios
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS usuarios (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nombre VARCHAR(120) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    rol VARCHAR(30) NOT NULL DEFAULT 'estudiante'
        CHECK (rol IN ('estudiante', 'profesor', 'investigador', 'admin')),
    activo BOOLEAN NOT NULL DEFAULT TRUE,
    creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    actualizado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_usuarios_email ON usuarios(email);
CREATE INDEX IF NOT EXISTS idx_usuarios_rol ON usuarios(rol);

-- ------------------------------------------------------------------------------
-- 2. TABLA: elementos_quimicos (118 Elementos IUPAC)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS elementos_quimicos (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    simbolo VARCHAR(3) NOT NULL UNIQUE,
    nombre VARCHAR(80) NOT NULL,
    numero_atomico INT NOT NULL UNIQUE CHECK (numero_atomico >= 1 AND numero_atomico <= 118),
    masa_atomica NUMERIC(10, 5) NOT NULL CHECK (masa_atomica > 0),
    grupo INT CHECK (grupo >= 1 AND grupo <= 18),
    periodo INT NOT NULL CHECK (periodo >= 1 AND periodo <= 7),
    categoria VARCHAR(60) NOT NULL,
    estado_estandar VARCHAR(20) NOT NULL DEFAULT 'solido'
        CHECK (estado_estandar IN ('solido', 'liquido', 'gas', 'desconocido')),
    color_hex VARCHAR(9),
    reactividad INT NOT NULL DEFAULT 0 CHECK (reactividad >= 0 AND reactividad <= 5),
    color_llama_hex VARCHAR(9),
    nombre_llama VARCHAR(80),
    columna_tabla INT CHECK (columna_tabla >= 1 AND columna_tabla <= 18),
    fila_tabla INT CHECK (fila_tabla >= 1 AND fila_tabla <= 10),
    fuente_datos VARCHAR(150) DEFAULT 'IUPAC / CIAAW 2021',
    creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_elementos_simbolo ON elementos_quimicos(simbolo);
CREATE INDEX IF NOT EXISTS idx_elementos_numero ON elementos_quimicos(numero_atomico);
CREATE INDEX IF NOT EXISTS idx_elementos_categoria ON elementos_quimicos(categoria);

-- ------------------------------------------------------------------------------
-- 3. TABLA: sustancias (Catálogo Maestro de Compuestos)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS sustancias (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    codigo VARCHAR(80) NOT NULL UNIQUE,
    nombre VARCHAR(150) NOT NULL,
    formula VARCHAR(100) NOT NULL,
    formula_ascii VARCHAR(100),
    masa_molar NUMERIC(12, 4) NOT NULL CHECK (masa_molar > 0),
    densidad NUMERIC(10, 4) CHECK (densidad > 0),
    estado VARCHAR(20) NOT NULL DEFAULT 'liquido'
        CHECK (estado IN ('solido', 'liquido', 'gas', 'disolucion', 'plasma')),
    color VARCHAR(60),
    color_acuoso VARCHAR(60),
    ph_estandar NUMERIC(4, 2) CHECK (ph_estandar >= -2.00 AND ph_estandar <= 16.00),
    punto_ebullicion_c NUMERIC(8, 2),
    punto_fusion_c NUMERIC(8, 2),
    solubilidad_agua_20c NUMERIC(10, 4),
    grupo VARCHAR(50) NOT NULL DEFAULT 'otros'
        CHECK (grupo IN ('acidos', 'bases', 'sales', 'metales', 'oxidos', 'organicos', 'indicadores', 'otros')),
    es_indicador BOOLEAN NOT NULL DEFAULT FALSE,
    color_llama_hex VARCHAR(9),
    nombre_llama VARCHAR(80),
    nivel_riesgo INT NOT NULL DEFAULT 0 CHECK (nivel_riesgo >= 0 AND nivel_riesgo <= 4),
    descripcion TEXT,
    ficha_seguridad_url TEXT,
    receta_sintesis JSONB DEFAULT '{}'::jsonb,
    etiquetas JSONB DEFAULT '[]'::jsonb,
    verificada VARCHAR(30) NOT NULL DEFAULT 'verified'
        CHECK (verificada IN ('verified', 'calculated', 'didactic_approximation', 'pending_review')),
    fuente_cientifica TEXT,
    creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    actualizado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_sustancias_codigo ON sustancias(codigo);
CREATE INDEX IF NOT EXISTS idx_sustancias_formula ON sustancias(formula);
CREATE INDEX IF NOT EXISTS idx_sustancias_nombre ON sustancias(nombre);
CREATE INDEX IF NOT EXISTS idx_sustancias_grupo ON sustancias(grupo);

-- ------------------------------------------------------------------------------
-- 4. TABLA: composicion_sustancias (Relación M:N con elementos químicos)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS composicion_sustancias (
    sustancia_id BIGINT NOT NULL REFERENCES sustancias(id) ON DELETE CASCADE,
    elemento_id BIGINT NOT NULL REFERENCES elementos_quimicos(id) ON DELETE RESTRICT,
    cantidad_atomica INT NOT NULL CHECK (cantidad_atomica > 0),
    PRIMARY KEY (sustancia_id, elemento_id)
);

CREATE INDEX IF NOT EXISTS idx_comp_elemento ON composicion_sustancias(elemento_id);

-- ------------------------------------------------------------------------------
-- 5. TABLA: reacciones (Reglas Químicas Deterministas)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS reacciones (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    codigo VARCHAR(100) NOT NULL UNIQUE,
    nombre VARCHAR(180) NOT NULL,
    ecuacion_texto TEXT NOT NULL,
    tipo VARCHAR(60) NOT NULL
        CHECK (tipo IN ('neutralizacion', 'precipitacion', 'redox', 'combustion', 'descomposicion', 'sintesis', 'complejo', 'gas', 'acido_carbonato', 'otra')),
    descripcion TEXT,
    temperatura_min_c NUMERIC(6, 2) NOT NULL DEFAULT -273.15,
    temperatura_max_c NUMERIC(6, 2) NOT NULL DEFAULT 2000.00,
    requiere_medio_acuoso BOOLEAN NOT NULL DEFAULT FALSE,
    delta_h_kj NUMERIC(10, 2),
    es_explosiva BOOLEAN NOT NULL DEFAULT FALSE,
    produce_chispa BOOLEAN NOT NULL DEFAULT FALSE,
    color_chispa_hex VARCHAR(9),
    color_liquido_override VARCHAR(60),
    gas_nombre VARCHAR(60),
    gas_color VARCHAR(60),
    gas_intensidad INT CHECK (gas_intensidad >= 0 AND gas_intensidad <= 100),
    precipitado_nombre VARCHAR(120),
    precipitado_color VARCHAR(60),
    precipitado_brillante BOOLEAN NOT NULL DEFAULT FALSE,
    prioridad INT NOT NULL DEFAULT 50,
    verificada VARCHAR(30) NOT NULL DEFAULT 'verified'
        CHECK (verificada IN ('verified', 'calculated', 'didactic_approximation', 'pending_review')),
    fuente_cientifica TEXT,
    creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_reacciones_codigo ON reacciones(codigo);
CREATE INDEX IF NOT EXISTS idx_reacciones_tipo ON reacciones(tipo);
CREATE INDEX IF NOT EXISTS idx_reacciones_prioridad ON reacciones(prioridad DESC);

-- ------------------------------------------------------------------------------
-- 6. TABLA: reactivos_reaccion
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS reactivos_reaccion (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    reaccion_id BIGINT NOT NULL REFERENCES reacciones(id) ON DELETE CASCADE,
    sustancia_id BIGINT NOT NULL REFERENCES sustancias(id) ON DELETE RESTRICT,
    coeficiente INT NOT NULL CHECK (coeficiente > 0),
    fase VARCHAR(10) NOT NULL DEFAULT 'aq' CHECK (fase IN ('s', 'l', 'g', 'aq')),
    orden INT NOT NULL DEFAULT 1
);

CREATE INDEX IF NOT EXISTS idx_reactivos_reaccion ON reactivos_reaccion(reaccion_id);
CREATE INDEX IF NOT EXISTS idx_reactivos_sustancia ON reactivos_reaccion(sustancia_id);

-- ------------------------------------------------------------------------------
-- 7. TABLA: productos_reaccion
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS productos_reaccion (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    reaccion_id BIGINT NOT NULL REFERENCES reacciones(id) ON DELETE CASCADE,
    sustancia_id BIGINT NOT NULL REFERENCES sustancias(id) ON DELETE RESTRICT,
    coeficiente INT NOT NULL CHECK (coeficiente > 0),
    fase VARCHAR(10) NOT NULL DEFAULT 'aq' CHECK (fase IN ('s', 'l', 'g', 'aq')),
    destino VARCHAR(30) NOT NULL DEFAULT 'disuelto'
        CHECK (destino IN ('disuelto', 'precipitado', 'gas_liberado', 'solvente')),
    orden INT NOT NULL DEFAULT 1
);

CREATE INDEX IF NOT EXISTS idx_productos_reaccion ON productos_reaccion(reaccion_id);
CREATE INDEX IF NOT EXISTS idx_productos_sustancia ON productos_reaccion(sustancia_id);

-- ------------------------------------------------------------------------------
-- 8. TABLA: moleculas_biologicas (Bioquímica: ATP, Glucosa, etc.)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS moleculas_biologicas (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    codigo VARCHAR(80) NOT NULL UNIQUE,
    sustancia_id BIGINT REFERENCES sustancias(id) ON DELETE SET NULL,
    nombre VARCHAR(150) NOT NULL,
    clase VARCHAR(50) NOT NULL
        CHECK (clase IN ('nucleotido', 'carbohidrato', 'aminoacido', 'proteina', 'lipido', 'vitamina', 'coenzima', 'otra')),
    codigo_estructura VARCHAR(60),
    formula_quimica VARCHAR(100),
    funcion_biologica TEXT,
    descripcion TEXT,
    es_macromolecula BOOLEAN NOT NULL DEFAULT FALSE,
    peso_molecular_kda NUMERIC(10, 4),
    creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_mol_bio_clase ON moleculas_biologicas(clase);

-- ------------------------------------------------------------------------------
-- 9. TABLA: estructuras_biologicas (Células, Orgánulos)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS estructuras_biologicas (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    codigo VARCHAR(80) NOT NULL UNIQUE,
    nombre VARCHAR(120) NOT NULL,
    tipo VARCHAR(50) NOT NULL
        CHECK (tipo IN ('celula', 'organulo', 'membrana', 'complejo_supramolecular', 'tejido')),
    tipo_celula VARCHAR(30) NOT NULL DEFAULT 'ambas'
        CHECK (tipo_celula IN ('animal', 'vegetal', 'procariota', 'ambas', 'universal')),
    funcion TEXT,
    descripcion TEXT,
    posicion_relativa_25d JSONB DEFAULT '{}'::jsonb,
    creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_estructuras_tipo ON estructuras_biologicas(tipo);
CREATE INDEX IF NOT EXISTS idx_estructuras_celula ON estructuras_biologicas(tipo_celula);

-- ------------------------------------------------------------------------------
-- 10. TABLA: componentes_estructura (Jerarquía celular)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS componentes_estructura (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    estructura_padre_id BIGINT NOT NULL REFERENCES estructuras_biologicas(id) ON DELETE CASCADE,
    estructura_hija_id BIGINT NOT NULL REFERENCES estructuras_biologicas(id) ON DELETE CASCADE,
    nota TEXT,
    posicion_visual JSONB DEFAULT '{}'::jsonb,
    CHECK (estructura_padre_id <> estructura_hija_id),
    UNIQUE(estructura_padre_id, estructura_hija_id)
);

-- ------------------------------------------------------------------------------
-- 11. TABLA: procesos_biologicos (Respiración, Fotosíntesis, etc.)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS procesos_biologicos (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    codigo VARCHAR(80) NOT NULL UNIQUE,
    nombre VARCHAR(150) NOT NULL,
    descripcion TEXT,
    ubicacion_celular VARCHAR(100),
    modelo VARCHAR(60),
    nivel_educativo VARCHAR(30) DEFAULT 'universitario',
    balance_energetico_atp NUMERIC(8, 2),
    creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ------------------------------------------------------------------------------
-- 12. TABLA: procesos_reacciones (Paso a paso de un proceso biológico)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS procesos_reacciones (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    proceso_id BIGINT NOT NULL REFERENCES procesos_biologicos(id) ON DELETE CASCADE,
    reaccion_id BIGINT NOT NULL REFERENCES reacciones(id) ON DELETE CASCADE,
    orden INT NOT NULL CHECK (orden > 0),
    condicion_especifica TEXT,
    UNIQUE(proceso_id, orden)
);

-- ------------------------------------------------------------------------------
-- 13. TABLA: experimentos (Sesiones de Laboratorio)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS experimentos (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    uuid VARCHAR(64) NOT NULL UNIQUE,
    usuario_id BIGINT REFERENCES usuarios(id) ON DELETE SET NULL,
    titulo VARCHAR(180) NOT NULL,
    tipo VARCHAR(40) NOT NULL DEFAULT 'quimica_mesa',
    estado VARCHAR(30) NOT NULL DEFAULT 'activo'
        CHECK (estado IN ('activo', 'guardado', 'archivado', 'corrupted')),
    temperatura_c NUMERIC(6, 2) NOT NULL DEFAULT 20.00,
    volumen_total_ml NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    ph_actual NUMERIC(4, 2) NOT NULL DEFAULT 7.00,
    parametros_json JSONB NOT NULL DEFAULT '{}'::jsonb,
    resultado_json JSONB NOT NULL DEFAULT '{}'::jsonb,
    creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    actualizado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_experimentos_uuid ON experimentos(uuid);
CREATE INDEX IF NOT EXISTS idx_experimentos_usuario ON experimentos(usuario_id);

-- ------------------------------------------------------------------------------
-- 14. TABLA: experimento_sustancias (Sustancias en el recipiente)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS experimento_sustancias (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    experimento_id BIGINT NOT NULL REFERENCES experimentos(id) ON DELETE CASCADE,
    sustancia_id BIGINT NOT NULL REFERENCES sustancias(id) ON DELETE RESTRICT,
    cantidad NUMERIC(10, 4) NOT NULL CHECK (cantidad >= 0),
    unidad VARCHAR(20) NOT NULL DEFAULT 'mL',
    moles NUMERIC(14, 8),
    fase_fisica VARCHAR(20) NOT NULL DEFAULT 'liquido',
    funcion VARCHAR(50)
);

CREATE INDEX IF NOT EXISTS idx_exp_sustancias_exp ON experimento_sustancias(experimento_id);

-- ------------------------------------------------------------------------------
-- 15. TABLA: eventos_simulacion (Telemetría de la simulación)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS eventos_simulacion (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    experimento_id BIGINT NOT NULL REFERENCES experimentos(id) ON DELETE CASCADE,
    tipo_evento VARCHAR(60) NOT NULL,
    datos_json JSONB NOT NULL DEFAULT '{}'::jsonb,
    ocurrido_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_eventos_exp ON eventos_simulacion(experimento_id);

-- ------------------------------------------------------------------------------
-- 16. TABLA: assets (Registro Centralizado de Assets 2.5D y Audio)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS assets (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    codigo VARCHAR(100) NOT NULL UNIQUE,
    nombre VARCHAR(150) NOT NULL,
    tipo VARCHAR(40) NOT NULL
        CHECK (tipo IN ('sprite', 'spritesheet', 'modelo_3d', 'textura', 'audio', 'animacion', 'miniatura', 'icono', 'svg')),
    ruta TEXT NOT NULL,
    formato VARCHAR(20) NOT NULL,
    licencia VARCHAR(80) NOT NULL DEFAULT 'CC-BY-4.0',
    autor VARCHAR(100) DEFAULT 'ScienceTIC Core Team',
    version VARCHAR(20) NOT NULL DEFAULT '1.0.0',
    hash_sha256 VARCHAR(64),
    ancho_px INT,
    alto_px INT,
    duracion_ms INT,
    notas TEXT,
    creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_assets_codigo ON assets(codigo);
CREATE INDEX IF NOT EXISTS idx_assets_tipo ON assets(tipo);

-- ------------------------------------------------------------------------------
-- 17. TABLA: asset_vinculos (Vinculación Polimórfica de Assets)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS asset_vinculos (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    asset_id BIGINT NOT NULL REFERENCES assets(id) ON DELETE CASCADE,
    entidad_tipo VARCHAR(40) NOT NULL
        CHECK (entidad_tipo IN ('sustancia', 'elemento', 'reaccion', 'molecula_biologica', 'estructura_biologica', 'proceso_biologico', 'interfaz')),
    entidad_id BIGINT NOT NULL,
    uso VARCHAR(50) NOT NULL DEFAULT 'principal'
        CHECK (uso IN ('principal', 'miniatura', 'animacion_reaccion', 'audio_evento', 'textura_superficie', 'espectro_llama')),
    variante VARCHAR(50),
    UNIQUE(asset_id, entidad_tipo, entidad_id, uso)
);

CREATE INDEX IF NOT EXISTS idx_asset_vinculos_entidad ON asset_vinculos(entidad_tipo, entidad_id);

COMMIT;
