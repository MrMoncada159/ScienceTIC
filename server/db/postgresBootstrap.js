/**
 * ScienceTIC 2.5D — PostgreSQL Cloud Auto-Bootstrap & Idempotent Seeder
 * Ejecuta las migraciones 001..004 en una base PostgreSQL nueva o existente
 * (Neon, Supabase, Vercel Postgres, Render o PostgreSQL local) bajo bloqueo
 * advisory lock distribuido y siembra el catálogo científico, cuentas demo,
 * módulos pedagógicos y cuestionarios docentes iniciales sin intervención manual.
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

import { ELEMENTS_LIST } from '../../src/chemistry/elementsData.js';
import { MASTER_SUBSTANCES_200 } from '../../src/chemistry/masterCatalogData.js';
import { REACTION_DATABASE } from '../../src/chemistry/reactionData.js';
import {
  DEMO_CREDENTIALS,
  PEDAGOGY_MODULES,
  PEDAGOGY_ACTIVITIES,
  DEFAULT_TEACHER_QUIZZES
} from '../../src/pedagogy/pedagogyData.js';

const MIGRATION_URLS = [
  new URL('./migrations/001_init_sciencetic_schema.sql', import.meta.url),
  new URL('./migrations/002_auth_bitacora.sql', import.meta.url),
  new URL('./migrations/003_modulo_pedagogico.sql', import.meta.url),
  new URL('./migrations/004_cuestionarios_docente.sql', import.meta.url)
];

const ADVISORY_LOCK_KEY = 74839201;

function hashPasswordPbkdf2(password) {
  const saltHex = crypto.randomBytes(16).toString('hex');
  const dk = crypto
    .pbkdf2Sync(String(password), Buffer.from(saltHex, 'hex'), 100000, 32, 'sha256')
    .toString('hex');
  return `pbkdf2_sha256$100000$${saltHex}$${dk}`;
}

function mapElementStateToDb(state) {
  const s = String(state || '').toLowerCase();
  if (['solido', 'liquido', 'gas', 'desconocido'].includes(s)) return s;
  return 'desconocido';
}

function mapSubstanceStateToDb(state) {
  const s = String(state || '').toLowerCase();
  if (['solido', 'liquido', 'gas', 'disolucion', 'plasma'].includes(s)) return s;
  return 'liquido';
}

function mapGroupToDb(group) {
  const g = String(group || '').toLowerCase();
  if (['acidos', 'bases', 'sales', 'metales', 'oxidos', 'organicos', 'indicadores'].includes(g)) {
    return g;
  }
  if (g === 'bioquimica' || g === 'disolventes') return 'organicos';
  return 'otros';
}

function mapReactionTypeToDb(type) {
  const t = String(type || '').toLowerCase();
  const valid = [
    'neutralizacion',
    'precipitacion',
    'redox',
    'combustion',
    'descomposicion',
    'sintesis',
    'complejo',
    'gas',
    'acido_carbonato'
  ];
  if (valid.includes(t)) return t;
  if (t === 'descomposicion_termica' || t === 'hidrolisis_bioquimica') return 'descomposicion';
  return 'otra';
}

function cleanMigrationBody(rawSql) {
  return rawSql
    .split(/\r?\n/)
    .filter((line) => {
      const st = line.trim();
      return (
        st !== 'BEGIN;' &&
        st !== 'COMMIT;' &&
        st !== 'CREATE EXTENSION IF NOT EXISTS "uuid-ossp";'
      );
    })
    .join('\n');
}

function readMigrationSql(url) {
  return cleanMigrationBody(fs.readFileSync(fileURLToPath(url), 'utf8'));
}

async function batchInsert(client, sqlPrefix, columnsPerRow, rows, sqlSuffix) {
  if (!rows.length) return;
  const chunkSize = Math.max(1, Math.floor(800 / columnsPerRow));
  for (let start = 0; start < rows.length; start += chunkSize) {
    const chunk = rows.slice(start, start + chunkSize);
    const params = [];
    const tuples = [];
    let p = 1;
    for (const row of chunk) {
      const placeholders = [];
      for (let c = 0; c < columnsPerRow; c++) {
        params.push(row[c] === undefined ? null : row[c]);
        placeholders.push(`$${p++}`);
      }
      tuples.push(`(${placeholders.join(', ')})`);
    }
    const fullSql = `${sqlPrefix} VALUES ${tuples.join(', ')} ${sqlSuffix}`;
    await client.query(fullSql, params);
  }
}

async function seedPostgresData(client) {
  // 1. Elementos Químicos (118 IUPAC)
  const elemRows = ELEMENTS_LIST.map((el) => [
    el.id,
    el.name,
    el.z,
    el.mass > 0 ? el.mass : 1.008,
    el.col >= 1 && el.col <= 18 ? el.col : null,
    el.row >= 1 && el.row <= 7 ? el.row : 7,
    el.category || 'otros',
    mapElementStateToDb(el.state),
    el.color || '#F4EFE6',
    Math.max(0, Math.min(5, Math.round(Number(el.reactivity || 0)))),
    el.flameColor || null,
    el.flameName || null,
    el.col >= 1 && el.col <= 18 ? el.col : null,
    el.row >= 1 && el.row <= 10 ? el.row : 10,
    JSON.stringify(el)
  ]);

  await batchInsert(
    client,
    `INSERT INTO elementos_quimicos
     (simbolo, nombre, numero_atomico, masa_atomica, grupo, periodo, categoria, estado_estandar, color_hex, reactividad, color_llama_hex, nombre_llama, columna_tabla, fila_tabla, datos_json)`,
    15,
    elemRows,
    `ON CONFLICT (simbolo) DO UPDATE SET
      nombre = EXCLUDED.nombre,
      masa_atomica = EXCLUDED.masa_atomica,
      categoria = EXCLUDED.categoria,
      color_llama_hex = EXCLUDED.color_llama_hex,
      nombre_llama = EXCLUDED.nombre_llama,
      datos_json = EXCLUDED.datos_json`
  );

  // 2. Catálogo Maestro de 203 Sustancias
  const sustRows = MASTER_SUBSTANCES_200.map((s) => {
    const phVal = typeof s.pH === 'number' && s.pH >= -2 && s.pH <= 16 ? s.pH : null;
    return [
      s.id,
      s.name || s.nameEs || s.id,
      s.formula || s.id,
      s.mass && s.mass > 0 ? s.mass : 18.015,
      mapSubstanceStateToDb(s.state),
      s.color || '#8AB8CE',
      s.aqColor || s.color || '#8AB8CE',
      phVal,
      mapGroupToDb(s.group),
      s.flameColor || null,
      s.flameName || null,
      s.desc || '',
      JSON.stringify(s.recetaSintesis || {}),
      JSON.stringify(s.etiquetas || []),
      JSON.stringify(s)
    ];
  });

  await batchInsert(
    client,
    `INSERT INTO sustancias
     (codigo, nombre, formula, masa_molar, estado, color, color_acuoso, ph_estandar, grupo, color_llama_hex, nombre_llama, descripcion, receta_sintesis, etiquetas, datos_json)`,
    15,
    sustRows,
    `ON CONFLICT (codigo) DO UPDATE SET
      nombre = EXCLUDED.nombre,
      formula = EXCLUDED.formula,
      masa_molar = EXCLUDED.masa_molar,
      color = EXCLUDED.color,
      color_acuoso = EXCLUDED.color_acuoso,
      ph_estandar = EXCLUDED.ph_estandar,
      grupo = EXCLUDED.grupo,
      color_llama_hex = EXCLUDED.color_llama_hex,
      nombre_llama = EXCLUDED.nombre_llama,
      receta_sintesis = EXCLUDED.receta_sintesis,
      etiquetas = EXCLUDED.etiquetas,
      datos_json = EXCLUDED.datos_json`
  );

  const elemDbRes = await client.query('SELECT id, simbolo FROM elementos_quimicos');
  const elemIdMap = new Map(elemDbRes.rows.map((r) => [r.simbolo, Number(r.id)]));

  const sustDbRes = await client.query('SELECT id, codigo FROM sustancias');
  const sustIdMap = new Map();
  for (const r of sustDbRes.rows) {
    sustIdMap.set(r.codigo, Number(r.id));
    sustIdMap.set(String(r.codigo).toLowerCase(), Number(r.id));
  }

  // 3. Composición Atómica (M:N sustancias <-> elementos)
  const compSeen = new Set();
  const compRows = [];
  for (const s of MASTER_SUBSTANCES_200) {
    const sustDbId = sustIdMap.get(s.id);
    if (!sustDbId || !s.recetaSintesis) continue;
    for (const [sym, count] of Object.entries(s.recetaSintesis)) {
      const elemDbId = elemIdMap.get(sym);
      const qty = Math.round(Number(count || 0));
      const key = `${sustDbId}:${elemDbId}`;
      if (elemDbId && qty > 0 && !compSeen.has(key)) {
        compSeen.add(key);
        compRows.push([sustDbId, elemDbId, qty]);
      }
    }
  }
  await batchInsert(
    client,
    `INSERT INTO composicion_sustancias (sustancia_id, elemento_id, cantidad_atomica)`,
    3,
    compRows,
    `ON CONFLICT (sustancia_id, elemento_id) DO UPDATE SET cantidad_atomica = EXCLUDED.cantidad_atomica`
  );

  // 4. Bioquímica y Assets 2.5D Canónicos
  const bioMolRows = [
    [
      'ATP',
      sustIdMap.get('ATP') || null,
      'Adenosín Trifosfato',
      'nucleotido',
      'C₁₀H₁₆N₅O₁₃P₃',
      'Moneda energética universal de las células eucariotas y procariotas.',
      'Molécula de alta energía que almacena energía libre en sus enlaces fosfodiéster.'
    ],
    [
      'ADP',
      sustIdMap.get('ADP') || null,
      'Adenosín Difosfato',
      'nucleotido',
      'C₁₀H₁₅N₅O₁₀P₂',
      'Aceptor de fosfato inorgánico durante la fosforilación oxidativa.',
      'Producto de la hidrólisis de ATP que libera energía para el trabajo celular.'
    ],
    [
      'Pi',
      sustIdMap.get('Pi') || null,
      'Fosfato Inorgánico',
      'otra',
      'HPO₄²⁻',
      'Grupo fosfato libre intermediario en el acoplamiento quimiosmótico.',
      'Ion ortofosfato que participa en fosforilaciones y amortiguación intracelular.'
    ]
  ];
  await batchInsert(
    client,
    `INSERT INTO moleculas_biologicas (codigo, sustancia_id, nombre, clase, formula_quimica, funcion_biologica, descripcion)`,
    7,
    bioMolRows,
    `ON CONFLICT (codigo) DO UPDATE SET nombre = EXCLUDED.nombre, funcion_biologica = EXCLUDED.funcion_biologica`
  );

  await batchInsert(
    client,
    `INSERT INTO estructuras_biologicas (codigo, nombre, tipo, tipo_celula, funcion, descripcion)`,
    6,
    [
      [
        'mitocondria_01',
        'Mitocondria Eucariota',
        'organelo',
        'animal',
        'Síntesis de ATP por fosforilación oxidativa',
        'Organelo de doble membrana responsable de la respiración celular aeróbica.'
      ],
      [
        'cloroplasto_01',
        'Cloroplasto Vegetal',
        'organelo',
        'vegetal',
        'Fotosíntesis oxigénica y fijación de carbono',
        'Organelo con tilacoides y estroma donde ocurre la conversión de energía lumínica en química.'
      ]
    ],
    `ON CONFLICT (codigo) DO UPDATE SET nombre = EXCLUDED.nombre, funcion = EXCLUDED.funcion`
  );

  await batchInsert(
    client,
    `INSERT INTO procesos_biologicos (codigo, nombre, descripcion, ubicacion_celular, balance_energetico_atp)`,
    5,
    [
      [
        'hidrolisis_atp',
        'Hidrólisis Bioenergética de ATP',
        'Ruptura exergónica del enlace fosfoanhídrido terminal del ATP (ATP + H₂O → ADP + Pi + Energía).',
        'Citosol / Matriz mitocondrial',
        -1.0
      ],
      [
        'respiracion_aerobica',
        'Respiración Celular Aeróbica',
        'Oxidación completa de glucosa acoplada a la cadena transportadora de electrones.',
        'Mitocondria',
        36.0
      ]
    ],
    `ON CONFLICT (codigo) DO UPDATE SET nombre = EXCLUDED.nombre, descripcion = EXCLUDED.descripcion`
  );

  // 5. Reacciones Químicas Deterministas
  const rxRows = REACTION_DATABASE.map((rx, idx) => {
    const rxCode = rx.id || `rxn_db_${idx + 1}`;
    const rxName = rx.name || rx.type || rx.equation || rxCode;
    const ecuacionTexto =
      rx.equation ||
      `${(rx.reactants || [])
        .map((r) => {
          const rId = typeof r === 'string' ? r : r.id;
          const rRatio = typeof r === 'object' && r.ratio > 1 ? r.ratio : '';
          return `${rRatio}${rId}`;
        })
        .join(' + ')} -> ${(rx.products || [])
        .map((p) => {
          const pId = typeof p === 'string' ? p : p.id;
          const pRatio = typeof p === 'object' && (p.ratio || p.amount) > 1 ? p.ratio || p.amount : '';
          return `${pRatio}${pId}`;
        })
        .join(' + ')}`;
    const isExplosion = Boolean(rx.explosion ?? rx.boom);
    const efectoEspecial = isExplosion
      ? 'explosion'
      : rx.precipitate
        ? 'precipitado'
        : rx.gas
          ? 'gas'
          : 'normal';

    return [
      rxCode,
      rxName,
      ecuacionTexto,
      mapReactionTypeToDb(rx.tipo || rx.type),
      rx.description || rx.desc || '',
      rx.minTemp != null ? Number(rx.minTemp) : -273.15,
      rx.deltaH ?? rx.deltaH_kJ ?? (rx.heat > 0 ? -rx.heat : rx.heat) ?? 0,
      isExplosion,
      efectoEspecial,
      rx.priority || 50,
      JSON.stringify(rx)
    ];
  });

  await batchInsert(
    client,
    `INSERT INTO reacciones (codigo, nombre, ecuacion_texto, tipo, descripcion, temperatura_min_c, delta_h_kj, es_explosiva, efecto_especial, prioridad, datos_json)`,
    11,
    rxRows,
    `ON CONFLICT (codigo) DO UPDATE SET
      nombre = EXCLUDED.nombre,
      ecuacion_texto = EXCLUDED.ecuacion_texto,
      tipo = EXCLUDED.tipo,
      es_explosiva = EXCLUDED.es_explosiva,
      efecto_especial = EXCLUDED.efecto_especial,
      prioridad = EXCLUDED.prioridad,
      datos_json = EXCLUDED.datos_json`
  );

  // Reactivos y productos de reacción
  const existingRxLinks = await client.query('SELECT COUNT(*)::int AS c FROM reactivos_reaccion');
  if (existingRxLinks.rows[0].c === 0) {
    const rxDbRes = await client.query('SELECT id, codigo FROM reacciones');
    const rxIdMap = new Map(rxDbRes.rows.map((r) => [r.codigo, Number(r.id)]));
    const reactivoRows = [];
    const productoRows = [];

    for (let idx = 0; idx < REACTION_DATABASE.length; idx++) {
      const rx = REACTION_DATABASE[idx];
      const rxCode = rx.id || `rxn_db_${idx + 1}`;
      const rxDbId = rxIdMap.get(rxCode);
      if (!rxDbId) continue;

      if (Array.isArray(rx.reactants)) {
        let ord = 1;
        for (const r of rx.reactants) {
          const rId = typeof r === 'string' ? r : r.id;
          const rawRatio = typeof r === 'object' ? Number(r.ratio || 1) : 1;
          const rRatio = Number.isFinite(rawRatio) && rawRatio > 0 ? rawRatio : 1;
          const sustId = sustIdMap.get(rId) || sustIdMap.get(String(rId || '').toLowerCase()) || null;
          if (rId) reactivoRows.push([rxDbId, sustId, String(rId), rRatio, ord++]);
        }
      }

      if (Array.isArray(rx.products)) {
        let ord = 1;
        for (const p of rx.products) {
          const pId = typeof p === 'string' ? p : p.id;
          const rawRatio = typeof p === 'object' ? Number(p.ratio || p.amount || 1) : 1;
          const pRatio = Number.isFinite(rawRatio) && rawRatio > 0 ? rawRatio : 1;
          const sustId = sustIdMap.get(pId) || sustIdMap.get(String(pId || '').toLowerCase()) || null;
          if (pId) productoRows.push([rxDbId, sustId, String(pId), pRatio, ord++]);
        }
      }
    }

    await batchInsert(
      client,
      `INSERT INTO reactivos_reaccion (reaccion_id, sustancia_id, sustancia_codigo, coeficiente, orden)`,
      5,
      reactivoRows,
      ''
    );
    await batchInsert(
      client,
      `INSERT INTO productos_reaccion (reaccion_id, sustancia_id, sustancia_codigo, coeficiente, orden)`,
      5,
      productoRows,
      ''
    );
  }

  // 6. Assets 2.5D Canónicos
  await batchInsert(
    client,
    `INSERT INTO assets (codigo, nombre, tipo, ruta, formato, notas)`,
    6,
    [
      ['vessel_beaker_250', 'Vaso de Precipitados 250 mL 2.5D', 'recipiente_25d', 'assets/vessels/beaker_250.svg', 'svg', 'Recipiente principal de mesa'],
      ['vessel_erlenmeyer_150', 'Matraz Erlenmeyer 150 mL 2.5D', 'recipiente_25d', 'assets/vessels/erlenmeyer_150.svg', 'svg', 'Matraz cónico para titulaciones'],
      ['vessel_test_tube_50', 'Tubo de Ensayo 50 mL 2.5D', 'recipiente_25d', 'assets/vessels/test_tube_1.svg', 'svg', 'Tubo de ensayo para microanálisis'],
      ['inst_bunsen_burner', 'Mechero Bunsen 2.5D', 'instrumento', 'assets/instruments/bunsen_burner.svg', 'svg', 'Fuente térmica regulable'],
      ['inst_ph_meter', 'pH-metro Digital de Sonda', 'instrumento', 'assets/instruments/ph_meter.svg', 'svg', 'Sonda potenciométrica de pH']
    ],
    `ON CONFLICT (codigo) DO UPDATE SET nombre = EXCLUDED.nombre, ruta = EXCLUDED.ruta`
  );

  // 7. Cuentas Demo de Sustentación (Estudiante y Docente)
  const nowIso = new Date().toISOString();
  const demoUserRows = Object.values(DEMO_CREDENTIALS).map((cred) => [
    cred.username,
    cred.email,
    hashPasswordPbkdf2(cred.password),
    cred.rol,
    true,
    nowIso,
    nowIso
  ]);
  await batchInsert(
    client,
    `INSERT INTO usuarios (nombre, email, password_hash, rol, activo, creado_en, actualizado_en)`,
    7,
    demoUserRows,
    `ON CONFLICT (email) DO NOTHING`
  );

  const demoUsersRes = await client.query(
    `SELECT id, nombre, email, rol FROM usuarios WHERE LOWER(email) IN ('estudiante_demo@sciencetic.local', 'docente_demo@sciencetic.local')`
  );
  const demoUserIds = {};
  for (const row of demoUsersRes.rows) {
    demoUserIds[row.rol] = Number(row.id);
  }

  // 8. Módulos Pedagógicos y Actividades Evaluativas
  const modRows = PEDAGOGY_MODULES.map((mod) => [
    mod.codigo,
    mod.orden,
    mod.nivelDificultad,
    mod.titulo,
    mod.enfoquePedagogico,
    JSON.stringify(mod.objetivos),
    JSON.stringify(mod.contenidos),
    mod.rutaPractica,
    true
  ]);
  await batchInsert(
    client,
    `INSERT INTO modulos_pedagogicos (codigo, orden, nivel_dificultad, titulo, enfoque_pedagogico, objetivos_json, contenidos_json, ruta_practica, activo)`,
    9,
    modRows,
    `ON CONFLICT (codigo) DO UPDATE SET
      orden = EXCLUDED.orden,
      nivel_dificultad = EXCLUDED.nivel_dificultad,
      titulo = EXCLUDED.titulo,
      enfoque_pedagogico = EXCLUDED.enfoque_pedagogico,
      objetivos_json = EXCLUDED.objetivos_json,
      contenidos_json = EXCLUDED.contenidos_json,
      ruta_practica = EXCLUDED.ruta_practica`
  );

  const modDbRes = await client.query('SELECT id, codigo FROM modulos_pedagogicos');
  const modDbIds = new Map(modDbRes.rows.map((r) => [r.codigo, Number(r.id)]));

  const actRows = [];
  for (const act of PEDAGOGY_ACTIVITIES) {
    const mId = modDbIds.get(act.moduloCodigo);
    if (!mId) continue;
    actRows.push([
      mId,
      act.codigo,
      act.tipo,
      act.titulo,
      act.puntajeMaximo,
      act.notaAprobacion,
      act.dificultad,
      JSON.stringify({ fuente: 'src/pedagogy/pedagogyData.js' })
    ]);
  }
  await batchInsert(
    client,
    `INSERT INTO actividades_evaluativas (modulo_id, codigo, tipo, titulo, puntaje_maximo, nota_aprobacion, dificultad, config_json)`,
    8,
    actRows,
    `ON CONFLICT (codigo) DO UPDATE SET
      modulo_id = EXCLUDED.modulo_id,
      tipo = EXCLUDED.tipo,
      titulo = EXCLUDED.titulo,
      puntaje_maximo = EXCLUDED.puntaje_maximo,
      nota_aprobacion = EXCLUDED.nota_aprobacion,
      dificultad = EXCLUDED.dificultad`
  );

  const actDbRes = await client.query('SELECT id, codigo FROM actividades_evaluativas');
  const actDbIds = new Map(actDbRes.rows.map((r) => [r.codigo, Number(r.id)]));

  // 9. Registros Iniciales de Prueba (Experimento Demo + Intentos para estudiante_demo)
  const demoStudentId = demoUserIds.estudiante;
  if (demoStudentId) {
    const existingAttempts = await client.query(
      'SELECT COUNT(*)::int AS c FROM intentos_actividad WHERE usuario_id = $1',
      [demoStudentId]
    );
    if (existingAttempts.rows[0].c === 0) {
      await client.query(
        `INSERT INTO intentos_actividad
         (usuario_id, actividad_id, actividad_codigo, modulo_codigo, puntaje_obtenido, puntaje_maximo, porcentaje, calificacion_escala_5, aprobado, retroalimentacion, respuestas_json, duracion_seg, creado_en)
         VALUES
         ($1, $2, 'eval_mod_01', 'mod_01_fundamentos', 75, 100, 75.0, 3.75, TRUE, $3, $4::jsonb, 95, $5),
         ($1, $6, 'act_arcade_balanceo', 'mod_02_estequiometria', 400, 500, 80.0, 4.0, TRUE, $7, $8::jsonb, 140, $5)`,
        [
          demoStudentId,
          actDbIds.get('eval_mod_01') || null,
          'Módulo aprobado (3/4 aciertos). Dominas la representación física S/L/G y el punto de ebullición PT100; repasa el bloque de ceros silenciosos.',
          JSON.stringify({ q1_estado_metal: 'a', q2_temperatura_ebullicion: 'c', q3_precipitado_oro: 'a', q4_cero_silencioso: 'a' }),
          nowIso,
          actDbIds.get('act_arcade_balanceo') || null,
          'Reto Arcade: 4/5 rondas balanceadas conservando los átomos elemento por elemento.',
          JSON.stringify({ roundsCleared: 4, totalRounds: 5 })
        ]
      );
    }

    const existingDemoExps = await client.query(
      'SELECT COUNT(*)::int AS c FROM experimentos WHERE usuario_id = $1',
      [demoStudentId]
    );
    if (existingDemoExps.rows[0].c === 0) {
      const demoUuid = 'exp_demo_lluvia_oro_001';
      const demoSnapshot = {
        id: demoUuid,
        title: 'Práctica Demo: Lluvia de Oro (PbI₂)',
        schemaVersion: 1,
        engineVersion: '0.13.0-phase13',
        catalogVersion: '1.1.0',
        rulesetVersion: '1.1.0',
        conditions: { temperatureC: 25.0, currentPh: 6.8 },
        vesselState: {
          activeVesselId: 'beaker_250',
          vessels: { beaker_250: { currentVolumeMl: 110, components: [] } }
        },
        reactionLog: [
          {
            id: 'rxn_demo_pbi2',
            name: 'Lluvia de Oro (Precipitación)',
            equation: 'Pb(NO₃)₂ + 2KI → PbI₂(s)↓ + 2KNO₃',
            netIonic: 'Pb²⁺(aq) + 2I⁻(aq) → PbI₂(s)↓',
            outcomeType: 'precipitate',
            deltaH: '-46.5 kJ/mol',
            isExothermic: true,
            description: 'Precipitado laminar dorado de yoduro de plomo(II).'
          }
        ],
        typewriterCards: [
          {
            id: 'twc_demo_001',
            title: 'Observación Unidad 1 · Lluvia de Oro',
            text: 'Al mezclar nitrato de plomo(II) con yoduro de potasio aparecen cristales amarillos dorados de PbI₂ en el fondo.',
            reactionIds: ['rxn_demo_pbi2'],
            reactionEquations: ['Pb(NO₃)₂ + 2KI → PbI₂(s)↓ + 2KNO₃'],
            verified: true
          }
        ]
      };
      await client.query(
        `INSERT INTO experimentos
         (uuid, usuario_id, titulo, tipo, estado, recipiente_activo, temperatura_c, volumen_total_ml, ph_actual, version_esquema, version_motor, version_catalogo, version_reglas, snapshot_json, creado_en, actualizado_en)
         VALUES ($1, $2, $3, 'quimica_mesa', 'guardado', 'beaker_250', 25.0, 110.0, 6.8, '1', '0.13.0-phase13', '1.1.0', '1.1.0', $4::jsonb, $5, $5)
         ON CONFLICT (usuario_id, uuid) DO NOTHING`,
        [demoUuid, demoStudentId, demoSnapshot.title, JSON.stringify(demoSnapshot), nowIso]
      );
    }
  }

  // 10. Cuestionario demo creado por docente_demo
  const demoTeacherId = demoUserIds.profesor;
  if (demoTeacherId && Array.isArray(DEFAULT_TEACHER_QUIZZES)) {
    const existingQuizzes = await client.query('SELECT COUNT(*)::int AS c FROM cuestionarios_docente');
    if (existingQuizzes.rows[0].c === 0) {
      for (const qz of DEFAULT_TEACHER_QUIZZES) {
        await client.query(
          `INSERT INTO cuestionarios_docente
           (codigo, titulo, descripcion, modulo_codigo, actividad_codigo, creado_por_usuario_id, publicado, creado_en, actualizado_en)
           VALUES ($1, $2, $3, $4, $5, $6, TRUE, $7, $7)
           ON CONFLICT (codigo) DO NOTHING`,
          [qz.codigo, qz.titulo, qz.descripcion || '', qz.modulo_codigo, qz.actividad_codigo, demoTeacherId, nowIso]
        );
        const qRow = await client.query('SELECT id FROM cuestionarios_docente WHERE codigo = $1', [qz.codigo]);
        const mId = modDbIds.get(qz.modulo_codigo);
        if (qRow.rows[0] && mId) {
          await client.query(
            `INSERT INTO actividades_evaluativas (modulo_id, codigo, tipo, titulo, puntaje_maximo, nota_aprobacion, dificultad, config_json)
             VALUES ($1, $2, 'cuestionario', $3, 100, 60, 'basico', $4::jsonb)
             ON CONFLICT (codigo) DO NOTHING`,
            [mId, qz.actividad_codigo, qz.titulo, JSON.stringify({ cuestionarioCodigo: qz.codigo, autor: 'docente_demo' })]
          );
          const quizDbId = qRow.rows[0].id;
          for (const pr of qz.preguntas || []) {
            await client.query(
              `INSERT INTO cuestionario_preguntas
               (cuestionario_id, orden, enunciado, imagen_url, imagen_alt, opciones_json, opcion_correcta, retro_correcta, retro_incorrecta)
               SELECT $1, $2, $3, $4, $5, $6::jsonb, $7, $8, $9
               WHERE NOT EXISTS (SELECT 1 FROM cuestionario_preguntas WHERE cuestionario_id = $1 AND orden = $2)`,
              [
                quizDbId,
                pr.orden || 1,
                pr.enunciado,
                pr.imagen_url || '',
                pr.imagen_alt || '',
                JSON.stringify(pr.opciones || []),
                pr.opcion_correcta,
                pr.retro_correcta || '',
                pr.retro_incorrecta || ''
              ]
            );
          }
        }
      }
    }
  }
}

async function isDatabaseReadyFastCheck(client) {
  try {
    const schemaCheck = await client.query(`
      SELECT
        to_regclass('public.usuarios') IS NOT NULL AS has_u,
        to_regclass('public.experimentos') IS NOT NULL AS has_exp,
        to_regclass('public.bitacora_fichas') IS NOT NULL AS has_bit,
        to_regclass('public.modulos_pedagogicos') IS NOT NULL AS has_mod,
        to_regclass('public.cuestionarios_docente') IS NOT NULL AS has_qz,
        EXISTS (
          SELECT 1 FROM information_schema.columns
          WHERE table_schema = 'public' AND table_name = 'experimento_sustancias' AND column_name = 'recipiente_id'
        ) AS has_es_col,
        EXISTS (
          SELECT 1 FROM information_schema.columns
          WHERE table_schema = 'public' AND table_name = 'experimento_reacciones' AND column_name = 'reaccion_uid'
        ) AS has_er_col,
        EXISTS (
          SELECT 1 FROM information_schema.columns
          WHERE table_schema = 'public' AND table_name = 'elementos_quimicos' AND column_name = 'datos_json'
        ) AS has_el_json
    `);
    const s = schemaCheck.rows[0];
    if (!s || !s.has_u || !s.has_exp || !s.has_bit || !s.has_mod || !s.has_qz || !s.has_es_col || !s.has_er_col || !s.has_el_json) {
      return false;
    }

    const countsCheck = await client.query(`
      SELECT
        (SELECT COUNT(*)::int FROM elementos_quimicos) AS el_c,
        (SELECT COUNT(*)::int FROM sustancias) AS sub_c,
        (SELECT COUNT(*)::int FROM reacciones) AS rx_c,
        (SELECT COUNT(*)::int FROM modulos_pedagogicos) AS mod_c,
        (SELECT COUNT(*)::int FROM usuarios WHERE LOWER(email) IN ('estudiante_demo@sciencetic.local', 'docente_demo@sciencetic.local')) AS demo_c
    `);
    const c = countsCheck.rows[0];
    return Boolean(c && c.el_c >= 118 && c.sub_c >= 200 && c.rx_c >= 1 && c.mod_c >= 3 && c.demo_c >= 2);
  } catch {
    return false;
  }
}

/**
 * Inicializa el esquema PostgreSQL y los datos científicos/pedagógicos iniciales
 * una única vez, de forma segura frente a arranques concurrentes en serverless.
 */
export async function ensurePostgresBootstrapped(pool) {
  const client = await pool.connect();
  try {
    if (await isDatabaseReadyFastCheck(client)) {
      return { bootstrapped: false, skipped: true };
    }

    await client.query('SELECT pg_advisory_lock($1)', [ADVISORY_LOCK_KEY]);
    try {
      // Re-evaluación tras obtener el advisory lock por si otra instancia acaba de completarlo
      if (await isDatabaseReadyFastCheck(client)) {
        return { bootstrapped: false, skipped: true };
      }

      try {
        await client.query('CREATE EXTENSION IF NOT EXISTS "uuid-ossp"');
      } catch {
        // Roles no superusuario en algunos proveedores gestionados ya tienen gen_random_uuid o no requieren uuid-ossp
      }

      await client.query(`
        CREATE TABLE IF NOT EXISTS schema_migrations (
          version VARCHAR(60) PRIMARY KEY,
          description TEXT NOT NULL DEFAULT '',
          applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `);

      for (const migUrl of MIGRATION_URLS) {
        const sqlBody = readMigrationSql(migUrl);
        await client.query('BEGIN');
        try {
          await client.query(sqlBody);
          await client.query('COMMIT');
        } catch (err) {
          try {
            await client.query('ROLLBACK');
          } catch {}
          throw err;
        }
      }

      await client.query(
        `INSERT INTO schema_migrations (version, description)
         VALUES ('001', 'Esquema inicial ScienceTIC 17 tablas')
         ON CONFLICT (version) DO NOTHING`
      );

      await client.query('BEGIN');
      try {
        await seedPostgresData(client);
        await client.query('COMMIT');
      } catch (err) {
        try {
          await client.query('ROLLBACK');
        } catch {}
        throw err;
      }

      return { bootstrapped: true, skipped: false };
    } finally {
      try {
        await client.query('SELECT pg_advisory_unlock($1)', [ADVISORY_LOCK_KEY]);
      } catch {}
    }
  } finally {
    client.release();
  }
}
