/**
 * ScienceTIC — Database Initializer & Seeder Script (SQLite)
 * Crea e inicializa automáticamente la base de datos relacional local (server/db/sciencetic.sqlite)
 * e inserta los 118 elementos de la Tabla Periódica, el Catálogo Maestro de 203 sustancias,
 * las relaciones de composición atómica, las moléculas/estructuras/procesos biológicos,
 * los assets 2.5D y la base de datos de reacciones, además de las tablas de autenticación
 * (usuarios, sesiones) y persistencia de experimentos con bitácora.
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';

import { ELEMENTS_LIST } from '../src/chemistry/elementsData.js';
import { MASTER_SUBSTANCES_200 } from '../src/chemistry/masterCatalogData.js';
import { REACTION_DATABASE } from '../src/chemistry/reactionData.js';
import { DEMO_CREDENTIALS, PEDAGOGY_MODULES, PEDAGOGY_ACTIVITIES, DEFAULT_TEACHER_QUIZZES } from '../src/pedagogy/pedagogyData.js';

function hashPasswordPbkdf2(password) {
  const saltHex = crypto.randomBytes(16).toString('hex');
  const dk = crypto.pbkdf2Sync(String(password), Buffer.from(saltHex, 'hex'), 100000, 32, 'sha256').toString('hex');
  return `pbkdf2_sha256$100000$${saltHex}$${dk}`;
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const SQLITE_DB_PATH = path.resolve(__dirname, '../server/db/sciencetic.sqlite');
const SQLITE_SCHEMA_PATH = path.resolve(__dirname, '../server/db/migrations/sqlite/001_sciencetic_schema.sql');

function mapGroupToDb(group) {
  const g = String(group || '').toLowerCase();
  if (['acidos', 'bases', 'sales', 'metales', 'oxidos', 'organicos', 'indicadores'].includes(g)) {
    return g;
  }
  if (g === 'bioquimica' || g === 'disolventes') return 'organicos';
  return 'otros';
}

function mapStateToDb(state) {
  const s = String(state || '').toLowerCase();
  if (['solido', 'liquido', 'gas', 'disolucion', 'plasma'].includes(s)) {
    return s;
  }
  return 'liquido';
}

function mapReactionTypeToDb(type) {
  const t = String(type || '').toLowerCase();
  const valid = [
    'neutralizacion', 'precipitacion', 'redox', 'combustion',
    'descomposicion', 'sintesis', 'complejo', 'gas', 'acido_carbonato'
  ];
  if (valid.includes(t)) return t;
  if (t === 'descomposicion_termica') return 'descomposicion';
  if (t === 'hidrolisis_bioquimica') return 'descomposicion';
  return 'otra';
}

export function seedSqliteDatabase(dbPath = SQLITE_DB_PATH) {
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA foreign_keys = ON;');
  const schemaSql = fs.readFileSync(SQLITE_SCHEMA_PATH, 'utf8');
  db.exec(schemaSql);

  db.exec('BEGIN TRANSACTION');
  try {
    // 1. Sembrado de 118 Elementos Químicos
    const elemIdMap = new Map();
    const insertElem = db.prepare(`
      INSERT INTO elementos_quimicos
      (numero_atomico, simbolo, nombre, masa_atomica, grupo, periodo, categoria, estado_estandar, color_hex, reactividad, color_llama_hex, nombre_llama, columna_tabla, fila_tabla, datos_json)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(simbolo) DO UPDATE SET
        nombre = excluded.nombre,
        masa_atomica = excluded.masa_atomica,
        categoria = excluded.categoria,
        color_llama_hex = excluded.color_llama_hex,
        nombre_llama = excluded.nombre_llama,
        datos_json = excluded.datos_json
    `);
    const selectElemId = db.prepare('SELECT id, simbolo FROM elementos_quimicos WHERE simbolo = ?');

    for (const el of ELEMENTS_LIST) {
      const periodo = el.row <= 7 ? el.row : 7;
      insertElem.run(
        el.z,
        el.id,
        el.name,
        el.mass,
        el.col,
        periodo,
        el.category,
        mapStateToDb(el.state),
        el.color || '#F4EFE6',
        el.reactivity || 0,
        el.flameColor || null,
        el.flameName || null,
        el.col,
        el.row,
        JSON.stringify(el)
      );
      const row = selectElemId.get(el.id);
      if (row) elemIdMap.set(row.simbolo, row.id);
    }

    // 2. Sembrado de Catálogo Maestro de 203 Sustancias
    const sustIdMap = new Map();
    const insertSust = db.prepare(`
      INSERT INTO sustancias
      (codigo, nombre, formula, masa_molar, estado, color, color_acuoso, ph_estandar, grupo, color_llama_hex, nombre_llama, descripcion, receta_sintesis, etiquetas, datos_json)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(codigo) DO UPDATE SET
        nombre = excluded.nombre,
        formula = excluded.formula,
        masa_molar = excluded.masa_molar,
        color = excluded.color,
        color_acuoso = excluded.color_acuoso,
        ph_estandar = excluded.ph_estandar,
        grupo = excluded.grupo,
        color_llama_hex = excluded.color_llama_hex,
        nombre_llama = excluded.nombre_llama,
        receta_sintesis = excluded.receta_sintesis,
        etiquetas = excluded.etiquetas,
        datos_json = excluded.datos_json
    `);
    const selectSustId = db.prepare('SELECT id, codigo FROM sustancias WHERE codigo = ?');

    for (const s of MASTER_SUBSTANCES_200) {
      insertSust.run(
        s.id,
        s.name,
        s.formula,
        s.mass || 18.0,
        mapStateToDb(s.state),
        s.color || '#8AB8CE',
        s.aqColor || s.color || '#8AB8CE',
        typeof s.pH === 'number' ? s.pH : 7.0,
        mapGroupToDb(s.group),
        s.flameColor || null,
        s.flameName || null,
        s.desc || '',
        JSON.stringify(s.recetaSintesis || {}),
        JSON.stringify(s.etiquetas || []),
        JSON.stringify(s)
      );
      const row = selectSustId.get(s.id);
      if (row) {
        sustIdMap.set(row.codigo, row.id);
        sustIdMap.set(String(row.codigo).toLowerCase(), row.id);
      }
    }

    // 3. Composición atómica (composicion_sustancias)
    const insertComp = db.prepare(`
      INSERT INTO composicion_sustancias (sustancia_id, elemento_id, cantidad_atomica)
      VALUES (?, ?, ?)
      ON CONFLICT(sustancia_id, elemento_id) DO UPDATE SET
        cantidad_atomica = excluded.cantidad_atomica
    `);

    for (const s of MASTER_SUBSTANCES_200) {
      const sustDbId = sustIdMap.get(s.id);
      if (!sustDbId || !s.recetaSintesis) continue;
      for (const [sym, count] of Object.entries(s.recetaSintesis)) {
        const elemDbId = elemIdMap.get(sym);
        if (elemDbId && count > 0) {
          insertComp.run(sustDbId, elemDbId, count);
        }
      }
    }

    // 4. Moléculas Biológicas, Estructuras y Procesos
    const insertMolBio = db.prepare(`
      INSERT INTO moleculas_biologicas
      (codigo, sustancia_id, nombre, clase, formula_quimica, funcion_biologica, descripcion)
      VALUES (?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(codigo) DO UPDATE SET
        nombre = excluded.nombre,
        funcion_biologica = excluded.funcion_biologica
    `);

    const bioSpecies = [
      {
        codigo: 'ATP',
        nombre: 'Adenosín Trifosfato',
        clase: 'nucleotido',
        formula: 'C₁₀H₁₆N₅O₁₃P₃',
        funcion: 'Moneda energética universal de las células eucariotas y procariotas.',
        desc: 'Molécula de alta energía que almacena energía libre en sus enlaces fosfodiéster.'
      },
      {
        codigo: 'ADP',
        nombre: 'Adenosín Difosfato',
        clase: 'nucleotido',
        formula: 'C₁₀H₁₅N₅O₁₀P₂',
        funcion: 'Aceptor de fosfato inorgánico durante la fosforilación oxidativa.',
        desc: 'Producto de la hidrólisis de ATP que libera energía para el trabajo celular.'
      },
      {
        codigo: 'Pi',
        nombre: 'Fosfato Inorgánico',
        clase: 'otra',
        formula: 'HPO₄²⁻',
        funcion: 'Grupo fosfato libre intermediario en el acoplamiento quimiosmótico.',
        desc: 'Ion ortofosfato que participa en fosforilaciones y amortiguación intracelular.'
      }
    ];

    for (const b of bioSpecies) {
      const sId = sustIdMap.get(b.codigo) || null;
      insertMolBio.run(b.codigo, sId, b.nombre, b.clase, b.formula, b.funcion, b.desc);
    }

    const insertEstBio = db.prepare(`
      INSERT INTO estructuras_biologicas (codigo, nombre, tipo, tipo_celula, funcion, descripcion)
      VALUES (?, ?, ?, ?, ?, ?)
      ON CONFLICT(codigo) DO UPDATE SET
        nombre = excluded.nombre,
        funcion = excluded.funcion
    `);
    insertEstBio.run('mitocondria_01', 'Mitocondria Eucariota', 'organelo', 'eucariota_animal', 'Síntesis de ATP por fosforilación oxidativa', 'Organelo de doble membrana responsable de la respiración celular aeróbica.');
    insertEstBio.run('cloroplasto_01', 'Cloroplasto Vegetal', 'organelo', 'eucariota_vegetal', 'Fotosíntesis oxigénica y fijación de carbono', 'Organelo con tilacoides y estroma donde ocurre la conversión de energía lumínica en química.');

    const insertProcBio = db.prepare(`
      INSERT INTO procesos_biologicos (codigo, nombre, descripcion, ubicacion_celular, balance_energetico_atp)
      VALUES (?, ?, ?, ?, ?)
      ON CONFLICT(codigo) DO UPDATE SET
        nombre = excluded.nombre,
        descripcion = excluded.descripcion
    `);
    insertProcBio.run('hidrolisis_atp', 'Hidrólisis Bioenergética de ATP', 'Ruptura exergónica del enlace fosfoanhídrido terminal del ATP (ATP + H₂O → ADP + Pi + Energía).', 'Citosol / Matriz mitocondrial', -1.0);
    insertProcBio.run('respiracion_aerobica', 'Respiración Celular Aeróbica', 'Oxidación completa de glucosa acoplada a la cadena transportadora de electrones.', 'Mitocondria', 36.0);

    // 5. Reacciones Químicas
    const insertRx = db.prepare(`
      INSERT INTO reacciones
      (codigo, nombre, ecuacion_texto, tipo, descripcion, temperatura_min_c, delta_h_kj, es_explosiva, efecto_especial, prioridad, datos_json)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(codigo) DO UPDATE SET
        nombre = excluded.nombre,
        ecuacion_texto = excluded.ecuacion_texto,
        tipo = excluded.tipo,
        es_explosiva = excluded.es_explosiva,
        prioridad = excluded.prioridad,
        datos_json = excluded.datos_json
    `);
    const selectRxId = db.prepare('SELECT id FROM reacciones WHERE codigo = ?');
    const clearReactivos = db.prepare('DELETE FROM reactivos_reaccion WHERE reaccion_id = ?');
    const clearProductos = db.prepare('DELETE FROM productos_reaccion WHERE reaccion_id = ?');
    const insertReactivo = db.prepare(`
      INSERT INTO reactivos_reaccion (reaccion_id, sustancia_id, sustancia_codigo, coeficiente, orden)
      VALUES (?, ?, ?, ?, ?)
    `);
    const insertProducto = db.prepare(`
      INSERT INTO productos_reaccion (reaccion_id, sustancia_id, sustancia_codigo, coeficiente, orden)
      VALUES (?, ?, ?, ?, ?)
    `);

    for (let idx = 0; idx < REACTION_DATABASE.length; idx++) {
      const rx = REACTION_DATABASE[idx];
      const rxCode = rx.id || `rxn_db_${idx + 1}`;
      const rxName = rx.name || rx.type || rx.equation || rxCode;
      const ecuacionTexto = rx.equation || `${(rx.reactants || []).map((r) => {
        const rId = typeof r === 'string' ? r : r.id;
        const rRatio = typeof r === 'object' && r.ratio > 1 ? r.ratio : '';
        return `${rRatio}${rId}`;
      }).join(' + ')} -> ${(rx.products || []).map((p) => {
        const pId = typeof p === 'string' ? p : p.id;
        const pRatio = typeof p === 'object' && (p.ratio || p.amount) > 1 ? (p.ratio || p.amount) : '';
        return `${pRatio}${pId}`;
      }).join(' + ')}`;

      const isExplosion = (rx.explosion ?? rx.boom) ? 1 : 0;
      const efectoEspecial = isExplosion ? 'explosion' : (rx.precipitate ? 'precipitado' : (rx.gas ? 'gas' : 'normal'));

      insertRx.run(
        rxCode,
        rxName,
        ecuacionTexto,
        mapReactionTypeToDb(rx.tipo || rx.type),
        rx.description || rx.desc || '',
        rx.minTemp != null ? rx.minTemp : -273.15,
        rx.deltaH ?? rx.deltaH_kJ ?? (rx.heat > 0 ? -rx.heat : rx.heat) ?? 0,
        isExplosion,
        efectoEspecial,
        rx.priority || 50,
        JSON.stringify(rx)
      );

      const rxRow = selectRxId.get(rxCode);
      if (rxRow) {
        const rxDbId = rxRow.id;
        clearReactivos.run(rxDbId);
        clearProductos.run(rxDbId);

        if (Array.isArray(rx.reactants)) {
          let ord = 1;
          for (const r of rx.reactants) {
            const rId = typeof r === 'string' ? r : r.id;
            const rRatio = typeof r === 'object' ? (r.ratio || 1) : 1;
            const sustId = sustIdMap.get(rId) || sustIdMap.get(String(rId || '').toLowerCase()) || null;
            if (rId) {
              insertReactivo.run(rxDbId, sustId, String(rId), rRatio, ord++);
            }
          }
        }

        if (Array.isArray(rx.products)) {
          let ord = 1;
          for (const p of rx.products) {
            const pId = typeof p === 'string' ? p : p.id;
            const pRatio = typeof p === 'object' ? (p.ratio || p.amount || 1) : 1;
            const sustId = sustIdMap.get(pId) || sustIdMap.get(String(pId || '').toLowerCase()) || null;
            if (pId) {
              insertProducto.run(rxDbId, sustId, String(pId), pRatio, ord++);
            }
          }
        }
      }
    }

    // 6. Assets 2.5D Canónicos
    const insertAsset = db.prepare(`
      INSERT INTO assets (codigo, nombre, tipo, ruta, formato, notas)
      VALUES (?, ?, ?, ?, ?, ?)
      ON CONFLICT(codigo) DO UPDATE SET
        nombre = excluded.nombre,
        ruta = excluded.ruta
    `);
    const canonicalAssets = [
      ['vessel_beaker_250', 'Vaso de Precipitados 250 mL 2.5D', 'recipiente_25d', 'assets/vessels/beaker_250.svg', 'svg', 'Recipiente principal de mesa'],
      ['vessel_erlenmeyer_150', 'Matraz Erlenmeyer 150 mL 2.5D', 'recipiente_25d', 'assets/vessels/erlenmeyer_150.svg', 'svg', 'Matraz cónico para titulaciones'],
      ['vessel_test_tube_50', 'Tubo de Ensayo 50 mL 2.5D', 'recipiente_25d', 'assets/vessels/test_tube_1.svg', 'svg', 'Tubo de ensayo para microanálisis'],
      ['inst_bunsen_burner', 'Mechero Bunsen 2.5D', 'instrumento', 'assets/instruments/bunsen_burner.svg', 'svg', 'Fuente térmica regulable'],
      ['inst_ph_meter', 'pH-metro Digital de Sonda', 'instrumento', 'assets/instruments/ph_meter.svg', 'svg', 'Sonda potenciométrica de pH']
    ];
    for (const [cod, nom, tipo, ruta, fmt, notas] of canonicalAssets) {
      insertAsset.run(cod, nom, tipo, ruta, fmt, notas);
    }

    // 7. Cuentas Demo de Sustentación (Estudiante y Docente, sin contraseñas ni correos personales)
    const nowIso = new Date().toISOString();
    const insertDemoUser = db.prepare(`
      INSERT INTO usuarios (nombre, email, password_hash, rol, activo, creado_en, actualizado_en)
      VALUES (?, ?, ?, ?, 1, ?, ?)
      ON CONFLICT(email) DO NOTHING
    `);
    const selectUserByEmail = db.prepare('SELECT id, nombre, email, rol FROM usuarios WHERE LOWER(email) = LOWER(?) LIMIT 1');

    const demoUserIds = {};
    for (const cred of Object.values(DEMO_CREDENTIALS)) {
      insertDemoUser.run(cred.username, cred.email, hashPasswordPbkdf2(cred.password), cred.rol, nowIso, nowIso);
      const uRow = selectUserByEmail.get(cred.email);
      if (uRow) demoUserIds[cred.rol] = uRow.id;
    }

    // 8. Módulos Pedagógicos y Actividades Evaluativas (Corte 3)
    const insertMod = db.prepare(`
      INSERT INTO modulos_pedagogicos
      (codigo, orden, nivel_dificultad, titulo, enfoque_pedagogico, objetivos_json, contenidos_json, ruta_practica, activo)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)
      ON CONFLICT(codigo) DO UPDATE SET
        orden = excluded.orden,
        nivel_dificultad = excluded.nivel_dificultad,
        titulo = excluded.titulo,
        enfoque_pedagogico = excluded.enfoque_pedagogico,
        objetivos_json = excluded.objetivos_json,
        contenidos_json = excluded.contenidos_json,
        ruta_practica = excluded.ruta_practica
    `);
    const selectModId = db.prepare('SELECT id FROM modulos_pedagogicos WHERE codigo = ?');
    const modDbIds = new Map();

    for (const mod of PEDAGOGY_MODULES) {
      insertMod.run(
        mod.codigo,
        mod.orden,
        mod.nivelDificultad,
        mod.titulo,
        mod.enfoquePedagogico,
        JSON.stringify(mod.objetivos),
        JSON.stringify(mod.contenidos),
        mod.rutaPractica
      );
      const mRow = selectModId.get(mod.codigo);
      if (mRow) modDbIds.set(mod.codigo, mRow.id);
    }

    const insertAct = db.prepare(`
      INSERT INTO actividades_evaluativas
      (modulo_id, codigo, tipo, titulo, puntaje_maximo, nota_aprobacion, dificultad, config_json)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(codigo) DO UPDATE SET
        modulo_id = excluded.modulo_id,
        tipo = excluded.tipo,
        titulo = excluded.titulo,
        puntaje_maximo = excluded.puntaje_maximo,
        nota_aprobacion = excluded.nota_aprobacion,
        dificultad = excluded.dificultad
    `);
    const selectActId = db.prepare('SELECT id FROM actividades_evaluativas WHERE codigo = ?');
    const actDbIds = new Map();

    for (const act of PEDAGOGY_ACTIVITIES) {
      const mId = modDbIds.get(act.moduloCodigo);
      if (!mId) continue;
      insertAct.run(
        mId,
        act.codigo,
        act.tipo,
        act.titulo,
        act.puntajeMaximo,
        act.notaAprobacion,
        act.dificultad,
        JSON.stringify({ fuente: 'src/pedagogy/pedagogyData.js' })
      );
      const aRow = selectActId.get(act.codigo);
      if (aRow) actDbIds.set(act.codigo, aRow.id);
    }

    // 9. Registros Iniciales de Prueba (Experimento + Intentos Pedagógicos para estudiante_demo)
    const demoStudentId = demoUserIds.estudiante;
    if (demoStudentId) {
      const existingAttempts = db.prepare('SELECT COUNT(*) as c FROM intentos_actividad WHERE usuario_id = ?').get(demoStudentId).c;
      if (existingAttempts === 0) {
        const insAttempt = db.prepare(`
          INSERT INTO intentos_actividad
          (usuario_id, actividad_id, actividad_codigo, modulo_codigo, puntaje_obtenido, puntaje_maximo, porcentaje, calificacion_escala_5, aprobado, retroalimentacion, respuestas_json, duracion_seg, creado_en)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `);
        insAttempt.run(
          demoStudentId,
          actDbIds.get('eval_mod_01') || null,
          'eval_mod_01',
          'mod_01_fundamentos',
          75,
          100,
          75.0,
          3.75,
          1,
          'Módulo aprobado (3/4 aciertos). Dominas la representación física S/L/G y el punto de ebullición PT100; repasa el bloque de ceros silenciosos.',
          JSON.stringify({ q1_estado_metal: 'a', q2_temperatura_ebullicion: 'c', q3_precipitado_oro: 'a', q4_cero_silencioso: 'a' }),
          95,
          nowIso
        );
        insAttempt.run(
          demoStudentId,
          actDbIds.get('act_arcade_balanceo') || null,
          'act_arcade_balanceo',
          'mod_02_estequiometria',
          400,
          500,
          80.0,
          4.0,
          1,
          'Reto Arcade: 4/5 rondas balanceadas conservando los átomos elemento por elemento.',
          JSON.stringify({ roundsCleared: 4, totalRounds: 5 }),
          140,
          nowIso
        );
      }

      const existingDemoExps = db.prepare('SELECT COUNT(*) as c FROM experimentos WHERE usuario_id = ?').get(demoStudentId).c;
      if (existingDemoExps === 0) {
        const demoUuid = 'exp_demo_lluvia_oro_001';
        const demoSnapshot = {
          id: demoUuid,
          title: 'Práctica Demo: Lluvia de Oro (PbI₂)',
          schemaVersion: 1,
          engineVersion: '0.13.0-phase13',
          catalogVersion: '1.1.0',
          rulesetVersion: '1.1.0',
          conditions: { temperatureC: 25.0, currentPh: 6.8 },
          vesselState: { activeVesselId: 'beaker_250', vessels: { beaker_250: { currentVolumeMl: 110, components: [] } } },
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
        db.prepare(`
          INSERT INTO experimentos
          (uuid, usuario_id, titulo, tipo, estado, recipiente_activo, temperatura_c, volumen_total_ml, ph_actual, version_esquema, version_motor, version_catalogo, version_reglas, snapshot_json, creado_en, actualizado_en)
          VALUES (?, ?, ?, 'quimica_mesa', 'guardado', 'beaker_250', 25.0, 110.0, 6.8, '1', '0.13.0-phase13', '1.1.0', '1.1.0', ?, ?, ?)
        `).run(demoUuid, demoStudentId, demoSnapshot.title, JSON.stringify(demoSnapshot), nowIso, nowIso);
      }
    }

    // 9b. Sembrar cuestionarios demo creados por docente_demo
    const demoTeacherId = demoUserIds.profesor;
    if (demoTeacherId && Array.isArray(DEFAULT_TEACHER_QUIZZES)) {
      const existingQuizzes = db.prepare('SELECT COUNT(*) as c FROM cuestionarios_docente').get().c;
      if (existingQuizzes === 0) {
        const insQuiz = db.prepare(`
          INSERT OR IGNORE INTO cuestionarios_docente
          (codigo, titulo, descripcion, modulo_codigo, actividad_codigo, creado_por_usuario_id, publicado, creado_en, actualizado_en)
          VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?)
        `);
        const insPregunta = db.prepare(`
          INSERT INTO cuestionario_preguntas
          (cuestionario_id, orden, enunciado, imagen_url, imagen_alt, opciones_json, opcion_correcta, retro_correcta, retro_incorrecta)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `);
        const insActQuiz = db.prepare(`
          INSERT OR IGNORE INTO actividades_evaluativas
          (modulo_id, codigo, tipo, titulo, puntaje_maximo, nota_aprobacion, dificultad, config_json)
          VALUES (?, ?, 'cuestionario', ?, 100, 60, 'basico', ?)
        `);

        for (const qz of DEFAULT_TEACHER_QUIZZES) {
          insQuiz.run(qz.codigo, qz.titulo, qz.descripcion || '', qz.modulo_codigo, qz.actividad_codigo, demoTeacherId, nowIso, nowIso);
          const qRow = db.prepare('SELECT id FROM cuestionarios_docente WHERE codigo = ?').get(qz.codigo);
          const mRow = db.prepare('SELECT id FROM modulos_pedagogicos WHERE codigo = ?').get(qz.modulo_codigo);
          if (qRow && mRow) {
            insActQuiz.run(mRow.id, qz.actividad_codigo, qz.titulo, JSON.stringify({ cuestionarioCodigo: qz.codigo, autor: 'docente_demo' }));
            for (const pr of (qz.preguntas || [])) {
              insPregunta.run(
                qRow.id,
                pr.orden || 1,
                pr.enunciado,
                pr.imagen_url || '',
                pr.imagen_alt || '',
                JSON.stringify(pr.opciones || []),
                pr.opcion_correcta,
                pr.retro_correcta || '',
                pr.retro_incorrecta || ''
              );
            }
          }
        }
      }
    }

    db.prepare(`INSERT OR IGNORE INTO schema_migrations (version) VALUES ('001_sqlite_full')`).run();
    db.prepare(`INSERT OR IGNORE INTO schema_migrations (version) VALUES ('003_pedagogia')`).run();
    db.prepare(`INSERT OR IGNORE INTO schema_migrations (version) VALUES ('004_cuestionarios_docente')`).run();

    db.exec('COMMIT');

    const counts = {
      elementos: db.prepare('SELECT COUNT(*) as c FROM elementos_quimicos').get().c,
      sustancias: db.prepare('SELECT COUNT(*) as c FROM sustancias').get().c,
      composicion: db.prepare('SELECT COUNT(*) as c FROM composicion_sustancias').get().c,
      reacciones: db.prepare('SELECT COUNT(*) as c FROM reacciones').get().c,
      moleculas_bio: db.prepare('SELECT COUNT(*) as c FROM moleculas_biologicas').get().c,
      assets: db.prepare('SELECT COUNT(*) as c FROM assets').get().c,
      usuarios: db.prepare('SELECT COUNT(*) as c FROM usuarios').get().c,
      experimentos: db.prepare('SELECT COUNT(*) as c FROM experimentos').get().c,
      modulos_pedagogicos: db.prepare('SELECT COUNT(*) as c FROM modulos_pedagogicos').get().c,
      actividades_evaluativas: db.prepare('SELECT COUNT(*) as c FROM actividades_evaluativas').get().c,
      intentos_actividad: db.prepare('SELECT COUNT(*) as c FROM intentos_actividad').get().c
    };

    db.close();
    console.log(`[ScienceTIC SQLite Seeder] Base de datos creada y sembrada en: ${dbPath}`);
    console.log(`  - ${counts.elementos} elementos químicos (IUPAC)`);
    console.log(`  - ${counts.sustancias} sustancias maestras (${counts.composicion} vínculos atómicos)`);
    console.log(`  - ${counts.reacciones} reacciones químicas`);
    console.log(`  - ${counts.moleculas_bio} moléculas biológicas y ${counts.assets} assets 2.5D`);
    console.log(`  - ${counts.modulos_pedagogicos} módulos pedagógicos, ${counts.actividades_evaluativas} actividades y ${counts.intentos_actividad} intentos`);
    console.log(`  - Tablas de usuarios (${counts.usuarios}) y experimentos/bitácora (${counts.experimentos}) listas.`);
    return counts;
  } catch (err) {
    db.exec('ROLLBACK');
    db.close();
    throw err;
  }
}

if (process.argv[1] === __filename) {
  try {
    seedSqliteDatabase();
  } catch (err) {
    console.error('[ScienceTIC Seeder] Error:', err);
    process.exit(1);
  }
}
