/**
 * ScienceTIC 2.5D — Módulo Pedagógico Complementario (Ruta 4 Etapas + Cuestionarios Docentes con Imágenes)
 * Contrato: PLUGIN_LAYER_CONTRACT (100% desacoplado del núcleo del simulador).
 * Flujo explícito: Objetivos y Contenidos -> Actividad Práctica -> Evaluación -> Retroalimentación Inmediata en BD.
 * Control estricto de roles: SOLO los profesores (rol 'profesor' / 'admin') pueden crear, editar y eliminar cuestionarios.
 */

import {
  PEDAGOGY_FRAMEWORK,
  PEDAGOGY_MODULES,
  DEFAULT_TEACHER_QUIZZES,
  evaluatePedagogyQuiz,
  evaluateCustomQuiz
} from '../pedagogy/pedagogyData.js';
import { apiClient } from '../api/client.js';

const BUILTIN_QUIZ_IMAGES = Object.freeze([
  { id: '', label: '-- Sin diagrama integrado --', url: '' },
  {
    id: 'ph_scale',
    label: 'Diagrama: Escala Universal de pH (0–14)',
    url: './assets/images/textures/diagram_ph_universal_scale.svg',
    alt: 'Escala universal de pH 0 a 14 con colores indicadores'
  },
  {
    id: 'flame_spectra',
    label: 'Diagrama: Espectros de Emisión a la Llama',
    url: './assets/images/textures/diagram_flame_spectra_guide.svg',
    alt: 'Guía espectral de colores a la llama para cationes metálicos'
  },
  {
    id: 'beaker_250',
    label: 'Instrumento: Vaso de Precipitados 250 mL',
    url: './assets/images/instruments/inst_beaker_250ml_empty.svg',
    alt: 'Vaso de precipitados graduado de 250 mL'
  },
  {
    id: 'erlenmeyer_150',
    label: 'Instrumento: Matraz Erlenmeyer 150 mL',
    url: './assets/images/instruments/inst_erlenmeyer_flask_250ml.svg',
    alt: 'Matraz Erlenmeyer cónico de laboratorio'
  }
]);

function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatDateShort(iso) {
  if (!iso) return 'Reciente';
  try {
    return new Date(iso).toLocaleString('es-CO', {
      month: 'short',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
  } catch {
    return String(iso).slice(0, 16);
  }
}

function createEmptyQuestionDraft() {
  return {
    id: `preg_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
    enunciado: '',
    imagen_url: '',
    imagen_alt: '',
    opciones: [
      { id: 'a', label: '' },
      { id: 'b', label: '' },
      { id: 'c', label: '' },
      { id: 'd', label: '' }
    ],
    opcion_correcta: 'a',
    retro_correcta: '',
    retro_incorrecta: ''
  };
}

function createEmptyQuizDraft() {
  return {
    codigo: null,
    titulo: '',
    modulo_codigo: PEDAGOGY_MODULES[0].codigo,
    descripcion: '',
    preguntas: [createEmptyQuestionDraft()]
  };
}

function compressImageFileToDataUrl(file, maxDim = 760) {
  return new Promise((resolve, reject) => {
    if (!file) {
      reject(new Error('Archivo vacío'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('No se pudo leer la imagen'));
    reader.onload = () => {
      const rawUrl = String(reader.result || '');
      if (file.type === 'image/svg+xml' || rawUrl.length < 180000) {
        resolve(rawUrl);
        return;
      }
      if (typeof Image === 'undefined' || typeof document === 'undefined') {
        resolve(rawUrl);
        return;
      }
      const img = new Image();
      img.onload = () => {
        try {
          const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
          const w = Math.max(1, Math.round((img.width || 400) * scale));
          const h = Math.max(1, Math.round((img.height || 300) * scale));
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);
          const outMime = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
          const outUrl = canvas.toDataURL(outMime, 0.82);
          resolve(outUrl.length <= 600000 ? outUrl : canvas.toDataURL('image/jpeg', 0.68));
        } catch {
          resolve(rawUrl);
        }
      };
      img.onerror = () => resolve(rawUrl);
      img.src = rawUrl;
    };
    reader.readAsDataURL(file);
  });
}

export const pedagogicalModulePlugin = Object.freeze({
  id: 'pedagogical_path_module',
  name: 'Módulo Pedagógico: Ruta de Aprendizaje y Evaluación',
  nameEs: 'Módulo Pedagógico: Ruta de Aprendizaje y Evaluación',
  nameEn: 'Pedagogical Path & Evaluation Module',
  version: '1.1.0',
  category: 'educational_tool',
  description: 'Secuencia didáctica por niveles (Objetivos y Contenidos → Práctica Guiada → Evaluación → Retroalimentación Inmediata) con cuestionarios ilustrados del docente y seguimiento en BD.',
  dependencies: Object.freeze([]),

  lifecycle: Object.freeze({
    init() {},

    mount(containerElement, context) {
      let activeViewTab = 'route'; // 'route' | 'custom_quizzes' | 'progress' | 'builder' | 'teacher'
      let selectedModuleId = PEDAGOGY_MODULES[0].id;
      const selectedAnswersByModule = {};
      const lastEvalByModule = {};
      let saveStatus = null;

      let teacherQuizzes = [...DEFAULT_TEACHER_QUIZZES];
      let selectedCustomQuizCode = DEFAULT_TEACHER_QUIZZES[0]?.codigo || null;
      const customAnswersByCode = {};
      const customEvalByCode = {};
      let customSaveStatus = null;

      let quizDraft = createEmptyQuizDraft();
      let builderStatus = null;
      let aiTopic = '';
      let aiDifficulty = 'intermedio';
      let aiCount = 1;
      let aiIncludeImage = true;
      let aiGenerating = false;
      let aiStatus = null;

      let attemptsState = {
        loading: false,
        data: [],
        summary: { totalAttempts: 0, passedCount: 0, avgPercentage: 0, avgGrade5: 0 },
        courseAttempts: [],
        courseSummary: { totalAttempts: 0, passedCount: 0, avgPercentage: 0, avgGrade5: 0 },
        source: ''
      };
      let mounted = true;
      let startedAtMs = Date.now();

      function getCurrentUser() {
        const hostUser = context?.host?.authUser || null;
        if (hostUser) return hostUser;
        const stored = apiClient.getStoredAuthSession?.();
        return stored?.user || null;
      }

      async function loadTeacherQuizzes() {
        const res = await apiClient.getTeacherQuizzes();
        if (!mounted || !containerElement.isConnected) return;
        if (res?.ok && Array.isArray(res.data)) {
          teacherQuizzes = res.data;
          if (!teacherQuizzes.some((q) => q.codigo === selectedCustomQuizCode)) {
            selectedCustomQuizCode = teacherQuizzes[0]?.codigo || null;
          }
          render();
        }
      }

      async function loadAttempts(scope = 'mine') {
        attemptsState.loading = true;
        render();
        const res = await apiClient.getPedagogyAttempts({ scope });
        if (!mounted || !containerElement.isConnected) return;
        attemptsState = {
          loading: false,
          data: Array.isArray(res?.data) ? res.data : [],
          summary: res?.summary || { totalAttempts: 0, passedCount: 0, avgPercentage: 0, avgGrade5: 0 },
          courseAttempts: Array.isArray(res?.courseAttempts) ? res.courseAttempts : [],
          courseSummary: res?.courseSummary || { totalAttempts: 0, passedCount: 0, avgPercentage: 0, avgGrade5: 0 },
          source: res?.source || 'offline_local'
        };
        render();
      }

      function renderAttemptTableHtml(rows, showStudent = false) {
        if (attemptsState.loading) {
          return '<p style="font-size:var(--text-sm); margin:0;">Cargando registros desde la base de datos...</p>';
        }
        if (!rows || rows.length === 0) {
          return '<p style="font-size:var(--text-sm); margin:0; color:var(--text-muted-on-paper);">Aún no hay intentos registrados. Completa una evaluación o cuestionario para registrar el avance.</p>';
        }
        const bodyRows = rows.map((r) => {
          const passed = Number(r.aprobado) === 1 || r.aprobado === true;
          const badge = passed
            ? '<span class="badge badge-phase-active">APROBADO</span>'
            : '<span class="badge badge-verify">POR REFORZAR</span>';
          return `
            <tr style="border-bottom:1.5px solid #D5CEBE;">
              ${showStudent ? `<td style="padding:0.45rem; font-weight:700;">${escapeHtml(r.usuario_nombre || 'Estudiante')}<br><small style="opacity:0.75;">${escapeHtml(r.usuario_rol || 'estudiante')}</small></td>` : ''}
              <td style="padding:0.45rem;"><strong>${escapeHtml(r.actividad_titulo || r.actividad_codigo)}</strong><br><small style="font-family:var(--font-mono);">${escapeHtml(r.modulo_codigo)}</small></td>
              <td style="padding:0.45rem; font-family:var(--font-mono); font-weight:800;">${Number(r.calificacion_escala_5 || 0).toFixed(2)} / 5.0<br><small>${Number(r.porcentaje || 0).toFixed(0)}% (${Number(r.puntaje_obtenido || 0)}/${Number(r.puntaje_maximo || 100)})</small></td>
              <td style="padding:0.45rem;">${badge}</td>
              <td style="padding:0.45rem; font-size:0.76rem; max-width:320px;">${escapeHtml(r.retroalimentacion || 'Sin observaciones')}</td>
              <td style="padding:0.45rem; font-size:0.74rem; white-space:nowrap;">${escapeHtml(formatDateShort(r.creado_en))}</td>
            </tr>
          `;
        }).join('');

        return `
          <div style="width:100%; overflow-x:auto; border:2px solid var(--ink-black); border-radius:4px; background:#FFFDF8;">
            <table style="width:100%; border-collapse:collapse; font-size:0.8rem; color:var(--ink-black); text-align:left;">
              <thead>
                <tr style="background:var(--paper-cream); border-bottom:2px solid var(--ink-black);">
                  ${showStudent ? '<th style="padding:0.45rem;">Usuario</th>' : ''}
                  <th style="padding:0.45rem;">Actividad / Módulo</th>
                  <th style="padding:0.45rem;">Calificación</th>
                  <th style="padding:0.45rem;">Estado</th>
                  <th style="padding:0.45rem;">Retroalimentación</th>
                  <th style="padding:0.45rem;">Fecha</th>
                </tr>
              </thead>
              <tbody>${bodyRows}</tbody>
            </table>
          </div>
        `;
      }

      function renderFeedbackBoxHtml(evalResult, statusObj, idPrefix = 'pedagogy-feedback-box') {
        if (!evalResult) return '';
        return `
          <div
            id="${escapeHtml(idPrefix)}"
            role="status"
            style="border:3px solid var(--ink-black); border-radius:6px; padding:0.8rem; background:${evalResult.passed ? '#EAF6E2' : '#FFF3E0'}; color:var(--ink-black); box-shadow:4px 4px 0 var(--ink-black);"
          >
            <div style="display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:0.5rem; margin-bottom:0.5rem;">
              <strong style="font-size:0.95rem;">
                ${evalResult.passed ? '🎉 Retroalimentación Inmediata: ¡EVALUACIÓN APROBADA!' : '📘 Retroalimentación Inmediata: REFUERZO RECOMENDADO'}
              </strong>
              <span class="badge ${evalResult.passed ? 'badge-phase-active' : 'badge-verify'}" style="font-size:0.82rem;">
                Nota: ${evalResult.grade5.toFixed(1)} / 5.0 · ${evalResult.score}/${evalResult.maxScore} (${evalResult.percentage.toFixed(0)}%)
              </span>
            </div>
            <p style="margin:0 0 0.55rem 0; font-size:0.84rem; font-weight:700;">
              ${escapeHtml(evalResult.overallFeedback)}
            </p>
            ${statusObj ? `
              <div id="${escapeHtml(idPrefix)}-save-status" style="font-size:0.76rem; font-weight:800; padding:0.35rem 0.55rem; background:#FFFDF8; border:1.5px solid var(--ink-black); border-radius:4px; margin-bottom:0.6rem;">
                💾 ${escapeHtml(statusObj.message)}
              </div>
            ` : ''}
            <div style="display:flex; flex-direction:column; gap:0.4rem;">
              ${evalResult.itemFeedback.map((item) => `
                <div style="background:#FFFDF8; border:1.5px solid var(--ink-black); border-left:5px solid ${item.isCorrect ? '#74B743' : '#E03C31'}; border-radius:4px; padding:0.45rem 0.6rem; font-size:0.78rem;">
                  <strong>${item.isCorrect ? '✅' : '❌'} Ítem ${item.index}:</strong> Tu respuesta (${escapeHtml(item.chosenLabel)})<br>
                  <span>${escapeHtml(item.feedback)}</span>
                </div>
              `).join('')}
            </div>
          </div>
        `;
      }

      function renderRouteTabHtml(mod, user) {
        const answers = selectedAnswersByModule[mod.id] || {};
        const evalResult = lastEvalByModule[mod.id] || null;
        const levelBadgeClass = mod.nivelDificultad === 'basico'
          ? 'badge-phase-active'
          : (mod.nivelDificultad === 'intermedio' ? 'badge-confirmed' : 'badge-verify');

        const modulePillsHtml = PEDAGOGY_MODULES.map((m) => `
          <button
            type="button"
            class="btn ${m.id === mod.id ? 'btn-primary' : 'btn-arcade'} btn-pedagogy-select-module"
            data-module-id="${escapeHtml(m.id)}"
            style="min-height:44px; min-width:44px; flex:1 1 200px; text-align:left; font-size:0.78rem; font-weight:800;"
          >
            ${m.orden}. ${escapeHtml(m.nivelLabel)} · ${escapeHtml(m.titulo.split(',')[0])}
          </button>
        `).join('');

        const flowStepsHtml = PEDAGOGY_FRAMEWORK.learningFlow.map((step) => `
          <div style="flex:1 1 150px; background:var(--paper-cream); border:2px solid var(--ink-black); border-radius:4px; padding:0.4rem 0.55rem; font-size:0.74rem; font-weight:800; color:var(--ink-black);">
            ${escapeHtml(step)}
          </div>
        `).join('');

        const questionsHtml = (mod.questions || []).map((q, qIdx) => {
          const chosen = answers[q.id] || '';
          const optionsHtml = (q.options || []).map((opt) => {
            const checked = chosen === opt.id;
            return `
              <label
                style="display:flex; align-items:flex-start; gap:0.5rem; min-height:44px; padding:0.45rem 0.6rem; border:2px solid var(--ink-black); border-radius:4px; cursor:pointer; background:${checked ? '#FFEE00' : '#FFFFFF'}; color:var(--ink-black); font-size:0.8rem; font-weight:${checked ? '800' : '600'};"
              >
                <input
                  type="radio"
                  class="pedagogy-quiz-radio"
                  name="ped_q_${escapeHtml(q.id)}"
                  data-question-id="${escapeHtml(q.id)}"
                  value="${escapeHtml(opt.id)}"
                  ${checked ? 'checked' : ''}
                  style="margin-top:0.2rem; accent-color:#1C1B18; flex-shrink:0;"
                />
                <span><strong>${escapeHtml(opt.id.toUpperCase())})</strong> ${escapeHtml(opt.label)}</span>
              </label>
            `;
          }).join('');

          return `
            <fieldset style="border:2px solid var(--ink-black); border-radius:4px; padding:0.65rem; background:var(--paper-cream); margin:0;">
              <legend style="font-weight:900; font-size:0.84rem; color:var(--ink-black); padding:0 0.35rem;">
                Pregunta ${qIdx + 1} de ${mod.questions.length}
              </legend>
              <p style="margin:0 0 0.5rem 0; font-size:0.84rem; font-weight:700; color:var(--ink-black);">
                ${escapeHtml(q.prompt)}
              </p>
              <div style="display:flex; flex-direction:column; gap:0.4rem;">
                ${optionsHtml}
              </div>
            </fieldset>
          `;
        }).join('');

        return `
          <div style="display:flex; flex-direction:column; gap:0.75rem;">
            <div style="display:flex; flex-wrap:wrap; gap:0.45rem;">
              ${modulePillsHtml}
            </div>

            <div style="display:flex; flex-wrap:wrap; gap:0.4rem;">
              ${flowStepsHtml}
            </div>

            <div class="ink-card" style="padding:0.8rem; margin:0; background:var(--comic-cream, #FFFDF8); color:var(--ink-black, #1C1B18);">
              <div style="display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:0.4rem; margin-bottom:0.45rem;">
                <h3 style="margin:0; font-size:1rem; color:var(--ink-black, #1C1B18);">1. Objetivos y Contenidos · ${escapeHtml(mod.titulo)}</h3>
                <span class="badge ${levelBadgeClass}">${escapeHtml(mod.nivelLabel)}</span>
              </div>
              <p style="margin:0 0 0.5rem 0; font-size:0.8rem; color:var(--ink-black, #1C1B18);">
                <strong>Enfoque:</strong> ${escapeHtml(mod.enfoquePedagogico)}
              </p>
              <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(220px, 1fr)); gap:0.65rem;">
                <div style="background:var(--paper-cream); border:1.5px solid var(--ink-black); border-radius:4px; padding:0.55rem;">
                  <strong style="font-size:0.8rem; display:block; margin-bottom:0.3rem;">🎯 Objetivos de Aprendizaje</strong>
                  <ul style="margin:0; padding-left:1.1rem; font-size:0.78rem; display:flex; flex-direction:column; gap:0.25rem;">
                    ${mod.objetivos.map((o) => `<li>${escapeHtml(o)}</li>`).join('')}
                  </ul>
                </div>
                <div style="background:var(--paper-cream); border:1.5px solid var(--ink-black); border-radius:4px; padding:0.55rem;">
                  <strong style="font-size:0.8rem; display:block; margin-bottom:0.3rem;">📖 Contenidos Organizados</strong>
                  <ul style="margin:0; padding-left:1.1rem; font-size:0.78rem; display:flex; flex-direction:column; gap:0.25rem;">
                    ${mod.contenidos.map((c) => `<li>${escapeHtml(c)}</li>`).join('')}
                  </ul>
                </div>
              </div>
            </div>

            <div class="ink-card" style="padding:0.8rem; margin:0; background:var(--paper-cream); color:var(--ink-black, #1C1B18);">
              <h3 style="margin:0 0 0.35rem 0; font-size:0.95rem; color:var(--ink-black, #1C1B18);">2. Actividad Práctica y Simulación</h3>
              <p style="margin:0 0 0.6rem 0; font-size:0.82rem;">${escapeHtml(mod.actividadResumen)}</p>
              <div style="display:flex; flex-wrap:wrap; gap:0.5rem;">
                <button
                  type="button"
                  id="btn-ped-open-practice"
                  class="btn btn-primary"
                  style="min-height:44px; min-width:44px; font-weight:800; font-size:0.8rem;"
                >
                  🚀 Abrir Práctica Recomendada
                </button>
                <button
                  type="button"
                  id="btn-ped-open-lab-exp"
                  class="btn btn-arcade"
                  style="min-height:44px; min-width:44px; font-weight:800; font-size:0.8rem;"
                >
                  🧪 Ir al Laboratorio 2.5D y Libro Guiado
                </button>
              </div>
            </div>

            <div class="ink-card" style="padding:0.8rem; margin:0; background:var(--comic-cream, #FFFDF8); color:var(--ink-black, #1C1B18);">
              <div style="display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:0.4rem; margin-bottom:0.55rem;">
                <h3 style="margin:0; font-size:0.95rem; color:var(--ink-black, #1C1B18);">3. Evaluación Corta y Retroalimentación Inmediata</h3>
                <span class="badge badge-confirmed">Usuario: ${escapeHtml(user?.nombre || 'Sesión local')} (${escapeHtml(user?.rol || 'estudiante')})</span>
              </div>
              <form id="pedagogy-quiz-form" style="display:flex; flex-direction:column; gap:0.65rem;">
                ${questionsHtml}
                <div style="display:flex; flex-wrap:wrap; gap:0.5rem; align-items:center;">
                  <button
                    type="submit"
                    id="btn-submit-pedagogy-quiz"
                    class="btn btn-primary"
                    style="min-height:44px; min-width:44px; font-weight:900; font-size:0.86rem;"
                  >
                    ✅ Calificar y Guardar Intento en BD
                  </button>
                  <button
                    type="button"
                    id="btn-reset-pedagogy-quiz"
                    class="btn btn-arcade"
                    style="min-height:44px; min-width:44px; font-weight:700; font-size:0.8rem;"
                  >
                    ↺ Limpiar Respuestas
                  </button>
                </div>
              </form>
            </div>

            ${renderFeedbackBoxHtml(evalResult, saveStatus, 'pedagogy-feedback-box')}
          </div>
        `;
      }

      function renderCustomQuizzesTabHtml(user, isTeacher) {
        if (!teacherQuizzes || teacherQuizzes.length === 0) {
          return `
            <div class="ink-card" style="padding:0.9rem; margin:0; color:var(--ink-black);">
              <h3 style="margin:0 0 0.4rem 0;">📝 Cuestionarios del Docente</h3>
              <p style="margin:0; font-size:0.84rem;">El docente aún no ha publicado cuestionarios personalizados. ${isTeacher ? 'Usa la pestaña "✏️ Crear Cuestionarios" para crear el primero con texto e imágenes.' : ''}</p>
            </div>
          `;
        }

        const activeQuiz = teacherQuizzes.find((q) => q.codigo === selectedCustomQuizCode) || teacherQuizzes[0];
        const answers = customAnswersByCode[activeQuiz.codigo] || {};
        const evalResult = customEvalByCode[activeQuiz.codigo] || null;
        const modObj = PEDAGOGY_MODULES.find((m) => m.codigo === activeQuiz.modulo_codigo);

        const selectorHtml = teacherQuizzes.map((qz) => `
          <button
            type="button"
            class="btn ${qz.codigo === activeQuiz.codigo ? 'btn-primary' : 'btn-arcade'} btn-select-custom-quiz"
            data-quiz-code="${escapeHtml(qz.codigo)}"
            style="min-height:44px; min-width:44px; flex:1 1 200px; text-align:left; font-size:0.78rem; font-weight:800;"
          >
            📝 ${escapeHtml(qz.titulo)} (${(qz.preguntas || []).length} preg.)
          </button>
        `).join('');

        const questionsHtml = (activeQuiz.preguntas || []).map((q, qIdx) => {
          const qKey = String(q.id || `q_${qIdx + 1}`);
          const chosen = answers[qKey] || '';
          const hasImg = Boolean(q.imagen_url && String(q.imagen_url).trim().length > 0);
          const optionsHtml = (q.opciones || []).map((opt) => {
            const checked = chosen === opt.id;
            return `
              <label
                style="display:flex; align-items:flex-start; gap:0.5rem; min-height:44px; padding:0.45rem 0.6rem; border:2px solid var(--ink-black); border-radius:4px; cursor:pointer; background:${checked ? '#FFEE00' : '#FFFFFF'}; color:var(--ink-black); font-size:0.8rem; font-weight:${checked ? '800' : '600'};"
              >
                <input
                  type="radio"
                  class="custom-quiz-radio"
                  name="cq_${escapeHtml(activeQuiz.codigo)}_${escapeHtml(qKey)}"
                  data-question-id="${escapeHtml(qKey)}"
                  value="${escapeHtml(opt.id)}"
                  ${checked ? 'checked' : ''}
                  style="margin-top:0.2rem; accent-color:#1C1B18; flex-shrink:0;"
                />
                <span><strong>${escapeHtml(String(opt.id).toUpperCase())})</strong> ${escapeHtml(opt.label)}</span>
              </label>
            `;
          }).join('');

          return `
            <fieldset style="border:2px solid var(--ink-black); border-radius:4px; padding:0.65rem; background:var(--paper-cream); margin:0;">
              <legend style="font-weight:900; font-size:0.84rem; color:var(--ink-black); padding:0 0.35rem;">
                Pregunta ${qIdx + 1} de ${(activeQuiz.preguntas || []).length}
              </legend>
              <p style="margin:0 0 0.5rem 0; font-size:0.84rem; font-weight:700; color:var(--ink-black);">
                ${escapeHtml(q.enunciado)}
              </p>
              ${hasImg ? `
                <div style="margin:0 0 0.55rem 0; background:#FFFFFF; border:2px solid var(--ink-black); border-radius:4px; padding:0.4rem; text-align:center;">
                  <img
                    class="custom-quiz-question-img"
                    src="${escapeHtml(q.imagen_url)}"
                    alt="${escapeHtml(q.imagen_alt || q.enunciado)}"
                    style="max-width:100%; max-height:260px; width:auto; height:auto; display:inline-block; object-fit:contain; border-radius:2px;"
                  />
                </div>
              ` : ''}
              <div style="display:flex; flex-direction:column; gap:0.4rem;">
                ${optionsHtml}
              </div>
            </fieldset>
          `;
        }).join('');

        return `
          <div style="display:flex; flex-direction:column; gap:0.75rem;">
            <div style="display:flex; flex-wrap:wrap; gap:0.45rem;" id="ped-custom-quiz-selector">
              ${selectorHtml}
            </div>

            <div class="ink-card" style="padding:0.85rem; margin:0; background:var(--comic-cream, #FFFDF8); color:var(--ink-black, #1C1B18);">
              <div style="display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:0.45rem; margin-bottom:0.45rem;">
                <div>
                  <h3 style="margin:0; font-size:1.02rem; color:var(--ink-black);">${escapeHtml(activeQuiz.titulo)}</h3>
                  <small style="color:var(--ink-black); opacity:0.8;">
                    👩‍🏫 Autor: <strong>${escapeHtml(activeQuiz.autor_nombre || 'Docente')}</strong> · Unidad: <strong>${escapeHtml(modObj?.titulo || activeQuiz.modulo_codigo)}</strong>
                  </small>
                </div>
                <span class="badge badge-confirmed">Usuario: ${escapeHtml(user?.nombre || 'Invitado')} (${escapeHtml(user?.rol || 'estudiante')})</span>
              </div>
              ${activeQuiz.descripcion ? `<p style="margin:0 0 0.65rem 0; font-size:0.82rem;">${escapeHtml(activeQuiz.descripcion)}</p>` : ''}

              <form id="custom-quiz-form" style="display:flex; flex-direction:column; gap:0.65rem;">
                ${questionsHtml}
                <div style="display:flex; flex-wrap:wrap; gap:0.5rem; align-items:center;">
                  <button
                    type="submit"
                    id="btn-submit-custom-quiz"
                    class="btn btn-primary"
                    style="min-height:44px; min-width:44px; font-weight:900; font-size:0.86rem;"
                  >
                    ✅ Enviar Respuestas y Ver Nota
                  </button>
                  <button
                    type="button"
                    id="btn-reset-custom-quiz"
                    class="btn btn-arcade"
                    style="min-height:44px; min-width:44px; font-weight:700; font-size:0.8rem;"
                  >
                    ↺ Limpiar Respuestas
                  </button>
                </div>
              </form>
            </div>

            ${renderFeedbackBoxHtml(evalResult, customSaveStatus, 'custom-quiz-feedback-box')}
          </div>
        `;
      }

      function renderTeacherBuilderTabHtml(user, isTeacher) {
        if (!isTeacher) {
          return `
            <div class="ink-card" style="padding:0.9rem; margin:0; background:#FFF3E0; color:var(--ink-black);">
              <h3 style="margin:0 0 0.35rem 0;">🔒 Acceso Restringido</h3>
              <p style="margin:0; font-size:0.84rem;">Solo los usuarios con rol <strong>Docente (Profesor)</strong> pueden crear, editar o eliminar cuestionarios.</p>
            </div>
          `;
        }

        const modOptionsHtml = PEDAGOGY_MODULES.map((m) => `
          <option value="${escapeHtml(m.codigo)}" ${quizDraft.modulo_codigo === m.codigo ? 'selected' : ''}>
            ${m.orden}. ${escapeHtml(m.titulo)}
          </option>
        `).join('');

        const qCardsHtml = quizDraft.preguntas.map((q, qIdx) => {
          const hasImg = Boolean(q.imagen_url && String(q.imagen_url).trim().length > 0);
          const diagramOpts = BUILTIN_QUIZ_IMAGES.map((d) => `
            <option value="${escapeHtml(d.url)}" ${q.imagen_url === d.url ? 'selected' : ''}>${escapeHtml(d.label)}</option>
          `).join('');

          const optsRows = q.opciones.map((opt) => {
            const isCorrect = q.opcion_correcta === opt.id;
            return `
              <div style="display:flex; flex-wrap:wrap; align-items:center; gap:0.4rem;">
                <label style="display:inline-flex; align-items:center; gap:0.3rem; min-height:44px; min-width:96px; font-size:0.78rem; font-weight:800; cursor:pointer; background:${isCorrect ? '#EAF6E2' : '#FFFDF8'}; border:2px solid var(--ink-black); border-radius:4px; padding:0.25rem 0.5rem;">
                  <input
                    type="radio"
                    name="builder_correct_${qIdx}"
                    class="quiz-q-correct-radio"
                    data-q-index="${qIdx}"
                    value="${escapeHtml(opt.id)}"
                    ${isCorrect ? 'checked' : ''}
                    style="accent-color:#1C1B18;"
                  />
                  <span>${escapeHtml(opt.id.toUpperCase())} Correcta</span>
                </label>
                <input
                  type="text"
                  class="form-input quiz-q-opt-input"
                  data-q-index="${qIdx}"
                  data-opt-id="${escapeHtml(opt.id)}"
                  value="${escapeHtml(opt.label)}"
                  placeholder="Texto de la opción ${escapeHtml(opt.id.toUpperCase())}..."
                  style="flex:1 1 200px; min-height:44px;"
                />
              </div>
            `;
          }).join('');

          return `
            <fieldset style="border:2px solid var(--ink-black); border-radius:6px; padding:0.75rem; background:var(--paper-cream); margin:0;" data-builder-q="${qIdx}">
              <legend style="font-weight:900; font-size:0.86rem; color:var(--ink-black); padding:0 0.4rem;">
                Pregunta #${qIdx + 1}
              </legend>

              <div style="display:flex; justify-content:space-between; align-items:center; gap:0.45rem; margin-bottom:0.45rem; flex-wrap:wrap;">
                <label class="form-label" style="margin:0;">Enunciado de la pregunta:</label>
                <div style="display:flex; flex-wrap:wrap; gap:0.4rem;">
                  <button
                    type="button"
                    class="btn btn-arcade btn-quiz-newt-on-one"
                    data-q-index="${qIdx}"
                    ${aiGenerating ? 'disabled' : ''}
                    style="min-height:44px; min-width:44px; font-size:0.76rem; font-weight:800;"
                    title="Pedir a Newt-ON que redacte o regenere esta pregunta con opciones y retroalimentación"
                  >
                    🤖 Crear con Newt-ON
                  </button>
                  ${quizDraft.preguntas.length > 1 ? `
                    <button
                      type="button"
                      class="btn btn-danger btn-quiz-remove-question"
                      data-q-index="${qIdx}"
                      style="min-height:44px; min-width:44px; font-size:0.76rem;"
                    >
                      🗑️ Quitar Pregunta
                    </button>
                  ` : ''}
                </div>
              </div>

              <textarea
                class="form-input quiz-q-prompt"
                data-q-index="${qIdx}"
                rows="2"
                placeholder="Ej. Observa la imagen e identifica qué sucede al calentar..."
                style="width:100%; box-sizing:border-box; margin-bottom:0.55rem;"
              >${escapeHtml(q.enunciado)}</textarea>

              <div style="border:1.5px dashed var(--ink-black); background:#FFFDF8; border-radius:4px; padding:0.55rem; margin-bottom:0.6rem;">
                <strong style="display:block; font-size:0.78rem; margin-bottom:0.4rem;">🖼️ Imagen de la pregunta (opcional):</strong>
                <div style="display:flex; flex-wrap:wrap; gap:0.45rem; align-items:center; margin-bottom:0.45rem;">
                  <label class="btn btn-arcade" style="min-height:44px; min-width:44px; display:inline-flex; align-items:center; gap:0.35rem; cursor:pointer; font-size:0.78rem; font-weight:800;">
                    📁 Subir Imagen (PNG/JPG/SVG)
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml"
                      class="quiz-q-image-file"
                      data-q-index="${qIdx}"
                      style="display:none;"
                    />
                  </label>
                  <select class="form-select quiz-q-diagram-select" data-q-index="${qIdx}" style="flex:1 1 200px; min-height:44px;">
                    ${diagramOpts}
                  </select>
                  <button
                    type="button"
                    class="btn btn-danger btn-quiz-remove-image"
                    data-q-index="${qIdx}"
                    ${hasImg ? '' : 'disabled'}
                    style="min-height:44px; min-width:44px; font-size:0.76rem; ${hasImg ? '' : 'opacity:0.48; cursor:not-allowed;'}"
                    title="Eliminar la imagen asociada a esta pregunta"
                  >
                    🗑️ Eliminar Imagen
                  </button>
                </div>
                <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(190px, 1fr)); gap:0.4rem;">
                  <input
                    type="text"
                    class="form-input quiz-q-image-url"
                    data-q-index="${qIdx}"
                    value="${escapeHtml(q.imagen_url.startsWith('data:') ? '[Imagen cargada desde archivo]' : q.imagen_url)}"
                    placeholder="O pega URL / ruta de imagen..."
                    style="min-height:44px;"
                  />
                  <input
                    type="text"
                    class="form-input quiz-q-image-alt"
                    data-q-index="${qIdx}"
                    value="${escapeHtml(q.imagen_alt)}"
                    placeholder="Descripción corta (alt)..."
                    style="min-height:44px;"
                  />
                </div>
                ${hasImg ? `
                  <div style="margin-top:0.5rem; display:flex; flex-wrap:wrap; align-items:center; gap:0.6rem;">
                    <img
                      class="quiz-q-image-preview"
                      src="${escapeHtml(q.imagen_url)}"
                      alt="${escapeHtml(q.imagen_alt || 'Vista previa')}"
                      style="max-width:220px; max-height:130px; object-fit:contain; border:2px solid var(--ink-black); border-radius:4px; background:#FFFFFF;"
                    />
                    <button
                      type="button"
                      class="btn btn-danger btn-quiz-remove-image"
                      data-q-index="${qIdx}"
                      style="min-height:44px; min-width:44px; font-size:0.76rem;"
                    >
                      🗑️ Eliminar Imagen
                    </button>
                  </div>
                ` : ''}
              </div>

              <div style="display:flex; flex-direction:column; gap:0.4rem; margin-bottom:0.55rem;">
                <label class="form-label" style="margin:0;">Opciones de respuesta (marca la correcta, mínimo 2):</label>
                ${optsRows}
              </div>

              <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(210px, 1fr)); gap:0.45rem;">
                <div>
                  <label class="form-label" style="font-size:0.74rem;">Retroalimentación si acierta:</label>
                  <input
                    type="text"
                    class="form-input quiz-q-retro-ok"
                    data-q-index="${qIdx}"
                    value="${escapeHtml(q.retro_correcta)}"
                    placeholder="Explicación positiva..."
                    style="min-height:44px;"
                  />
                </div>
                <div>
                  <label class="form-label" style="font-size:0.74rem;">Retroalimentación si falla:</label>
                  <input
                    type="text"
                    class="form-input quiz-q-retro-bad"
                    data-q-index="${qIdx}"
                    value="${escapeHtml(q.retro_incorrecta)}"
                    placeholder="Pista o explicación correctiva..."
                    style="min-height:44px;"
                  />
                </div>
              </div>
            </fieldset>
          `;
        }).join('');

        const manageListHtml = (teacherQuizzes || []).map((qz) => `
          <div style="display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:0.5rem; border:2px solid var(--ink-black); border-radius:4px; padding:0.55rem 0.65rem; background:var(--paper-cream);">
            <div style="flex:1 1 220px;">
              <strong style="font-size:0.86rem;">${escapeHtml(qz.titulo)}</strong><br>
              <small style="opacity:0.8;">${(qz.preguntas || []).length} preguntas · Módulo ${escapeHtml(qz.modulo_codigo)} · Por ${escapeHtml(qz.autor_nombre || 'Docente')}</small>
            </div>
            <div style="display:flex; flex-wrap:wrap; gap:0.4rem;">
              <button type="button" class="btn btn-arcade btn-edit-teacher-quiz" data-quiz-code="${escapeHtml(qz.codigo)}" style="min-height:44px; min-width:44px; font-size:0.78rem;">
                ✏️ Editar
              </button>
              <button type="button" class="btn btn-danger btn-delete-teacher-quiz" data-quiz-code="${escapeHtml(qz.codigo)}" style="min-height:44px; min-width:44px; font-size:0.78rem;">
                🗑️ Eliminar
              </button>
            </div>
          </div>
        `).join('');

        return `
          <div style="display:flex; flex-direction:column; gap:0.8rem;">
            <div class="ink-card" style="padding:0.85rem; margin:0; background:var(--comic-cream, #FFFDF8); color:var(--ink-black);">
              <div style="display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:0.5rem; margin-bottom:0.55rem;">
                <div>
                  <h3 style="margin:0; font-size:1rem;">✏️ ${quizDraft.codigo ? 'Editando Cuestionario' : 'Crear Nuevo Cuestionario (Exclusivo Docente)'}</h3>
                  <small style="opacity:0.82;">Docente activo: <strong>${escapeHtml(user?.nombre || 'docente')}</strong> · Soporta preguntas múltiples e imágenes adjuntas.</small>
                </div>
                <button type="button" id="btn-quiz-new-draft" class="btn btn-arcade" style="min-height:44px; min-width:44px; font-size:0.78rem; font-weight:800;">
                  ✨ Limpiar / Nuevo
                </button>
              </div>

              <form id="teacher-quiz-builder-form" style="display:flex; flex-direction:column; gap:0.65rem;">
                <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(220px, 1fr)); gap:0.5rem;">
                  <div>
                    <label class="form-label" for="quiz-builder-title">Título del Cuestionario:</label>
                    <input
                      id="quiz-builder-title"
                      type="text"
                      class="form-input"
                      value="${escapeHtml(quizDraft.titulo)}"
                      placeholder="Ej. Taller Visual de Reacciones y pH"
                      style="min-height:44px;"
                      required
                    />
                  </div>
                  <div>
                    <label class="form-label" for="quiz-builder-module">Unidad / Módulo Pedagógico:</label>
                    <select id="quiz-builder-module" class="form-select" style="min-height:44px;">
                      ${modOptionsHtml}
                    </select>
                  </div>
                </div>

                <div>
                  <label class="form-label" for="quiz-builder-desc">Descripción o instrucciones para el estudiante:</label>
                  <input
                    id="quiz-builder-desc"
                    type="text"
                    class="form-input"
                    value="${escapeHtml(quizDraft.descripcion)}"
                    placeholder="Observa las gráficas o reacciones y selecciona la respuesta correcta..."
                    style="min-height:44px;"
                  />
                </div>

                <div
                  id="newt-on-quiz-generator-card"
                  style="border:2.5px solid var(--ink-black); border-radius:6px; padding:0.75rem; background:#F4EFE6; color:var(--ink-black); box-shadow:3px 3px 0 var(--ink-black);"
                >
                  <div style="display:flex; flex-wrap:wrap; align-items:center; gap:0.65rem; margin-bottom:0.5rem;">
                    <div style="width:52px; height:52px; flex-shrink:0; border:2px solid var(--ink-black); border-radius:6px; overflow:hidden; background:#FFFFFF;">
                      <svg viewBox="0 0 252 252" width="52" height="52" role="img" aria-label="Newt-ON Asistente IA">
                        <image href="./ela/Gemini_Generated_Image_n7kf30n7kf30n7kf.jpg" x="-325" y="-268" width="1440" height="2912" preserveAspectRatio="none" />
                      </svg>
                    </div>
                    <div style="flex:1 1 220px; min-width:0;">
                      <h4 style="margin:0; font-size:0.92rem; font-weight:900;">🤖 Asistente Newt-ON · Generador de Preguntas con IA</h4>
                      <small style="opacity:0.84; display:block;">Describe un tema, sustancia o experimento y Newt-ON redactará preguntas completas con 4 opciones, respuesta correcta, imagen y retroalimentación.</small>
                    </div>
                  </div>

                  <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(175px, 1fr)); gap:0.45rem; margin-bottom:0.45rem;">
                    <div style="grid-column:1 / -1;">
                      <label class="form-label" for="newt-on-quiz-topic" style="font-size:0.76rem;">Tema o experimento para Newt-ON:</label>
                      <input
                        id="newt-on-quiz-topic"
                        type="text"
                        class="form-input"
                        value="${escapeHtml(aiTopic)}"
                        placeholder="Ej. Disolución de CuSO4 con agitador, escala de pH, neutralización HCl + NaOH..."
                        style="min-height:44px; background:#FFFFFF;"
                      />
                    </div>
                    <div>
                      <label class="form-label" for="newt-on-quiz-difficulty" style="font-size:0.76rem;">Nivel:</label>
                      <select id="newt-on-quiz-difficulty" class="form-select" style="min-height:44px;">
                        <option value="basico" ${aiDifficulty === 'basico' ? 'selected' : ''}>Básico</option>
                        <option value="intermedio" ${aiDifficulty === 'intermedio' ? 'selected' : ''}>Intermedio</option>
                        <option value="avanzado" ${aiDifficulty === 'avanzado' ? 'selected' : ''}>Avanzado</option>
                      </select>
                    </div>
                    <div>
                      <label class="form-label" for="newt-on-quiz-count" style="font-size:0.76rem;">Cantidad:</label>
                      <select id="newt-on-quiz-count" class="form-select" style="min-height:44px;">
                        <option value="1" ${Number(aiCount) === 1 ? 'selected' : ''}>1 pregunta</option>
                        <option value="2" ${Number(aiCount) === 2 ? 'selected' : ''}>2 preguntas</option>
                        <option value="3" ${Number(aiCount) === 3 ? 'selected' : ''}>3 preguntas</option>
                      </select>
                    </div>
                    <label style="display:inline-flex; align-items:center; gap:0.45rem; min-height:44px; padding:0.35rem 0.55rem; border:2px solid var(--ink-black); border-radius:4px; background:#FFFDF8; font-size:0.76rem; font-weight:700; cursor:pointer; align-self:end;">
                      <input
                        type="checkbox"
                        id="newt-on-quiz-include-img"
                        ${aiIncludeImage ? 'checked' : ''}
                        style="accent-color:#1C1B18; flex-shrink:0;"
                      />
                      <span>Incluir diagrama del laboratorio si aplica</span>
                    </label>
                  </div>

                  <div style="display:flex; flex-wrap:wrap; align-items:center; gap:0.5rem;">
                    <button
                      type="button"
                      id="btn-newt-on-generate-questions"
                      class="btn btn-primary"
                      ${aiGenerating ? 'disabled' : ''}
                      style="min-height:44px; min-width:44px; font-weight:900; font-size:0.82rem;"
                    >
                      ${aiGenerating ? '⏳ Newt-ON redactando...' : '🤖 Crear Pregunta(s) con Newt-ON'}
                    </button>
                  </div>

                  ${aiStatus ? `
                    <div
                      id="newt-on-quiz-status"
                      role="status"
                      style="margin-top:0.5rem; padding:0.45rem 0.6rem; border:2px solid var(--ink-black); border-radius:4px; background:${aiStatus.ok ? '#EAF6E2' : '#FFE4E6'}; font-size:0.78rem; font-weight:800;"
                    >
                      ${escapeHtml(aiStatus.message)}
                    </div>
                  ` : ''}
                </div>

                <div style="display:flex; flex-direction:column; gap:0.65rem;">
                  ${qCardsHtml}
                </div>

                ${builderStatus ? `
                  <div id="quiz-builder-status" role="status" style="padding:0.5rem 0.65rem; border:2px solid var(--ink-black); border-radius:4px; background:${builderStatus.ok ? '#EAF6E2' : '#FFE4E6'}; font-size:0.8rem; font-weight:800;">
                    ${escapeHtml(builderStatus.message)}
                  </div>
                ` : ''}

                <div style="display:flex; flex-wrap:wrap; gap:0.5rem;">
                  <button type="button" id="btn-quiz-add-question" class="btn btn-arcade" style="min-height:44px; min-width:44px; font-weight:800;">
                    ➕ Añadir Pregunta
                  </button>
                  <button type="submit" id="btn-quiz-save-publish" class="btn btn-primary" style="min-height:44px; min-width:44px; font-weight:900;">
                    💾 Guardar y Publicar Cuestionario
                  </button>
                </div>
              </form>
            </div>

            <div class="ink-card" style="padding:0.85rem; margin:0; color:var(--ink-black);">
              <h3 style="margin:0 0 0.55rem 0; font-size:0.95rem;">📚 Cuestionarios Publicados (${(teacherQuizzes || []).length})</h3>
              <div id="teacher-quizzes-manage-list" style="display:flex; flex-direction:column; gap:0.45rem;">
                ${manageListHtml || '<p style="margin:0; font-size:0.82rem;">Sin cuestionarios publicados todavía.</p>'}
              </div>
            </div>
          </div>
        `;
      }

      function render() {
        const mod = PEDAGOGY_MODULES.find((m) => m.id === selectedModuleId) || PEDAGOGY_MODULES[0];
        const user = getCurrentUser();
        const isTeacher = Boolean(user && (user.rol === 'profesor' || user.rol === 'admin'));

        if ((activeViewTab === 'builder' || activeViewTab === 'teacher') && !isTeacher) {
          activeViewTab = 'route';
        }

        let tabBodyHtml = '';
        if (activeViewTab === 'route') {
          tabBodyHtml = renderRouteTabHtml(mod, user);
        } else if (activeViewTab === 'custom_quizzes') {
          tabBodyHtml = renderCustomQuizzesTabHtml(user, isTeacher);
        } else if (activeViewTab === 'builder') {
          tabBodyHtml = renderTeacherBuilderTabHtml(user, isTeacher);
        } else if (activeViewTab === 'progress') {
          const sum = attemptsState.summary || { totalAttempts: 0, passedCount: 0, avgPercentage: 0, avgGrade5: 0 };
          tabBodyHtml = `
            <div class="ink-card" style="padding:0.85rem; margin:0; color:var(--ink-black, #1C1B18);">
              <div style="display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:0.5rem; margin-bottom:0.6rem;">
                <div>
                  <h3 style="margin:0; color:var(--ink-black, #1C1B18);">📊 Mi Historial de Intentos y Calificaciones</h3>
                  <small style="color:var(--ink-black, #1C1B18); opacity:0.8;">Origen: ${attemptsState.source === 'database' ? 'Base de datos SQLite/PostgreSQL activa' : 'Almacenamiento local offline'}</small>
                </div>
                <button type="button" id="btn-refresh-my-attempts" class="btn btn-arcade" style="min-height:44px; min-width:44px; font-weight:700;">🔄 Actualizar</button>
              </div>
              <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(140px, 1fr)); gap:0.5rem; margin-bottom:0.75rem;">
                <div style="border:2px solid var(--ink-black); background:var(--paper-cream); padding:0.5rem; border-radius:4px;"><strong>Intentos:</strong> ${sum.totalAttempts}</div>
                <div style="border:2px solid var(--ink-black); background:var(--paper-cream); padding:0.5rem; border-radius:4px;"><strong>Aprobados:</strong> ${sum.passedCount}</div>
                <div style="border:2px solid var(--ink-black); background:var(--paper-cream); padding:0.5rem; border-radius:4px;"><strong>Promedio %:</strong> ${Number(sum.avgPercentage || 0).toFixed(1)}%</div>
                <div style="border:2px solid var(--ink-black); background:var(--paper-cream); padding:0.5rem; border-radius:4px;"><strong>Nota / 5.0:</strong> ${Number(sum.avgGrade5 || 0).toFixed(2)}</div>
              </div>
              ${renderAttemptTableHtml(attemptsState.data, false)}
            </div>
          `;
        } else {
          const cSum = attemptsState.courseSummary || { totalAttempts: 0, passedCount: 0, avgPercentage: 0, avgGrade5: 0 };
          tabBodyHtml = `
            <div class="ink-card" style="padding:0.85rem; margin:0; color:var(--ink-black, #1C1B18);">
              <div style="display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:0.5rem; margin-bottom:0.6rem;">
                <div>
                  <h3 style="margin:0; color:var(--ink-black, #1C1B18);">👩‍🏫 Panel Docente: Seguimiento de Estudiantes e Intentos</h3>
                  <small style="color:var(--ink-black, #1C1B18); opacity:0.8;">Consulta relacional consolidada de intentos, calificaciones y retroalimentación inmediata.</small>
                </div>
                <button type="button" id="btn-refresh-course-attempts" class="btn btn-arcade" style="min-height:44px; min-width:44px; font-weight:700;">🔄 Actualizar Curso</button>
              </div>
              <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(140px, 1fr)); gap:0.5rem; margin-bottom:0.75rem;">
                <div style="border:2px solid var(--ink-black); background:var(--paper-cream); padding:0.5rem; border-radius:4px;"><strong>Intentos totales:</strong> ${cSum.totalAttempts}</div>
                <div style="border:2px solid var(--ink-black); background:var(--paper-cream); padding:0.5rem; border-radius:4px;"><strong>Aprobados:</strong> ${cSum.passedCount}</div>
                <div style="border:2px solid var(--ink-black); background:var(--paper-cream); padding:0.5rem; border-radius:4px;"><strong>Promedio curso:</strong> ${Number(cSum.avgPercentage || 0).toFixed(1)}%</div>
                <div style="border:2px solid var(--ink-black); background:var(--paper-cream); padding:0.5rem; border-radius:4px;"><strong>Nota media / 5.0:</strong> ${Number(cSum.avgGrade5 || 0).toFixed(2)}</div>
              </div>
              ${renderAttemptTableHtml(attemptsState.courseAttempts, true)}
            </div>
          `;
        }

        containerElement.innerHTML = `
          <div class="arcade-card pedagogy-module-root" style="border:3px solid var(--ink-black); background:var(--arcade-night, #1F1147); color:var(--paper-cream, #F4EFE6); padding:1rem; border-radius:6px; max-width:100%; box-sizing:border-box;">
            <div style="display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:0.5rem; margin-bottom:0.75rem;">
              <div>
                <h2 class="arcade-glitch-title" style="margin:0; font-size:1.25rem;">🎓 MÓDULO PEDAGÓGICO · RUTA Y CUESTIONARIOS</h2>
                <span style="font-size:var(--text-xs); color:var(--comic-blue, #8AB8CE); font-weight:600;">
                  ${escapeHtml(PEDAGOGY_FRAMEWORK.approach)} · ${escapeHtml(PEDAGOGY_FRAMEWORK.targetPopulation)}
                </span>
              </div>
              <button
                type="button"
                id="btn-exit-pedagogy-module"
                class="btn btn-arcade"
                data-action="plugin-close"
                style="min-height:44px; min-width:44px; font-weight:700;"
              >
                ✕ Cerrar
              </button>
            </div>

            <div style="display:flex; flex-wrap:wrap; gap:0.45rem; margin-bottom:0.8rem;">
              <button
                type="button"
                id="btn-tab-ped-route"
                class="btn ${activeViewTab === 'route' ? 'btn-primary' : 'btn-arcade'}"
                style="min-height:44px; min-width:44px; font-weight:800;"
              >
                📚 Ruta Pedagógica (3 Niveles)
              </button>
              <button
                type="button"
                id="btn-tab-ped-custom-quizzes"
                class="btn ${activeViewTab === 'custom_quizzes' ? 'btn-primary' : 'btn-arcade'}"
                style="min-height:44px; min-width:44px; font-weight:800;"
              >
                📝 Cuestionarios del Docente (${(teacherQuizzes || []).length})
              </button>
              <button
                type="button"
                id="btn-tab-ped-progress"
                class="btn ${activeViewTab === 'progress' ? 'btn-primary' : 'btn-arcade'}"
                style="min-height:44px; min-width:44px; font-weight:800;"
              >
                📊 Mi Progreso y Notas
              </button>
              ${isTeacher ? `
                <button
                  type="button"
                  id="btn-pedagogy-quiz-builder"
                  class="btn ${activeViewTab === 'builder' ? 'btn-primary' : 'btn-arcade'}"
                  style="min-height:44px; min-width:44px; font-weight:800;"
                >
                  ✏️ Crear Cuestionarios
                </button>
                <button
                  type="button"
                  id="btn-tab-ped-teacher"
                  class="btn ${activeViewTab === 'teacher' ? 'btn-primary' : 'btn-arcade'}"
                  style="min-height:44px; min-width:44px; font-weight:800;"
                >
                  👩‍🏫 Panel Docente
                </button>
              ` : ''}
            </div>

            ${tabBodyHtml}
          </div>
        `;

        attachListeners();
      }

      function syncDraftInputsFromDom(root) {
        if (!root) return;
        const titleEl = root.querySelector('#quiz-builder-title');
        if (titleEl) quizDraft.titulo = titleEl.value;
        const modEl = root.querySelector('#quiz-builder-module');
        if (modEl) quizDraft.modulo_codigo = modEl.value;
        const descEl = root.querySelector('#quiz-builder-desc');
        if (descEl) quizDraft.descripcion = descEl.value;
        const aiTopicEl = root.querySelector('#newt-on-quiz-topic');
        if (aiTopicEl) aiTopic = aiTopicEl.value;
        const aiDiffEl = root.querySelector('#newt-on-quiz-difficulty');
        if (aiDiffEl) aiDifficulty = aiDiffEl.value;
        const aiCountEl = root.querySelector('#newt-on-quiz-count');
        if (aiCountEl) aiCount = Math.max(1, Math.min(3, Number(aiCountEl.value) || 1));
        const aiImgEl = root.querySelector('#newt-on-quiz-include-img');
        if (aiImgEl) aiIncludeImage = Boolean(aiImgEl.checked);
        root.querySelectorAll('.quiz-q-prompt').forEach((el) => {
          const idx = Number(el.getAttribute('data-q-index'));
          if (quizDraft.preguntas[idx]) quizDraft.preguntas[idx].enunciado = el.value;
        });
        root.querySelectorAll('.quiz-q-image-url').forEach((el) => {
          const idx = Number(el.getAttribute('data-q-index'));
          const val = String(el.value || '').trim();
          if (quizDraft.preguntas[idx] && val !== '[Imagen cargada desde archivo]') {
            quizDraft.preguntas[idx].imagen_url = val;
          }
        });
        root.querySelectorAll('.quiz-q-image-alt').forEach((el) => {
          const idx = Number(el.getAttribute('data-q-index'));
          if (quizDraft.preguntas[idx]) quizDraft.preguntas[idx].imagen_alt = el.value;
        });
        root.querySelectorAll('.quiz-q-opt-input').forEach((el) => {
          const idx = Number(el.getAttribute('data-q-index'));
          const optId = el.getAttribute('data-opt-id');
          const opt = quizDraft.preguntas[idx]?.opciones?.find((o) => o.id === optId);
          if (opt) opt.label = el.value;
        });
        root.querySelectorAll('.quiz-q-retro-ok').forEach((el) => {
          const idx = Number(el.getAttribute('data-q-index'));
          if (quizDraft.preguntas[idx]) quizDraft.preguntas[idx].retro_correcta = el.value;
        });
        root.querySelectorAll('.quiz-q-retro-bad').forEach((el) => {
          const idx = Number(el.getAttribute('data-q-index'));
          if (quizDraft.preguntas[idx]) quizDraft.preguntas[idx].retro_incorrecta = el.value;
        });
      }

      function attachListeners() {
        const root = containerElement.querySelector('.pedagogy-module-root');
        if (!root) return;

        const exitBtn = root.querySelector('#btn-exit-pedagogy-module');
        if (exitBtn) {
          context.addEventListener(exitBtn, 'click', () => {
            if (typeof context.emit === 'function') {
              context.emit('plugin:exit', { pluginId: 'pedagogical_path_module' });
            }
          });
        }

        const tabRoute = root.querySelector('#btn-tab-ped-route');
        if (tabRoute) {
          context.addEventListener(tabRoute, 'click', () => {
            activeViewTab = 'route';
            render();
          });
        }

        const tabCustomQuizzes = root.querySelector('#btn-tab-ped-custom-quizzes');
        if (tabCustomQuizzes) {
          context.addEventListener(tabCustomQuizzes, 'click', () => {
            activeViewTab = 'custom_quizzes';
            startedAtMs = Date.now();
            loadTeacherQuizzes();
            render();
          });
        }

        const tabProgress = root.querySelector('#btn-tab-ped-progress');
        if (tabProgress) {
          context.addEventListener(tabProgress, 'click', () => {
            activeViewTab = 'progress';
            loadAttempts('mine');
          });
        }

        const tabBuilder = root.querySelector('#btn-pedagogy-quiz-builder');
        if (tabBuilder) {
          context.addEventListener(tabBuilder, 'click', () => {
            activeViewTab = 'builder';
            loadTeacherQuizzes();
            render();
          });
        }

        const tabTeacher = root.querySelector('#btn-tab-ped-teacher');
        if (tabTeacher) {
          context.addEventListener(tabTeacher, 'click', () => {
            activeViewTab = 'teacher';
            loadAttempts('all');
          });
        }

        const refreshMine = root.querySelector('#btn-refresh-my-attempts');
        if (refreshMine) {
          context.addEventListener(refreshMine, 'click', () => loadAttempts('mine'));
        }

        const refreshCourse = root.querySelector('#btn-refresh-course-attempts');
        if (refreshCourse) {
          context.addEventListener(refreshCourse, 'click', () => loadAttempts('all'));
        }

        // --- Ruta Pedagógica Base ---
        root.querySelectorAll('.btn-pedagogy-select-module').forEach((btn) => {
          context.addEventListener(btn, 'click', () => {
            selectedModuleId = btn.getAttribute('data-module-id') || PEDAGOGY_MODULES[0].id;
            startedAtMs = Date.now();
            saveStatus = null;
            render();
          });
        });

        const openPracticeBtn = root.querySelector('#btn-ped-open-practice');
        if (openPracticeBtn) {
          context.addEventListener(openPracticeBtn, 'click', () => {
            const mod = PEDAGOGY_MODULES.find((m) => m.id === selectedModuleId) || PEDAGOGY_MODULES[0];
            if (typeof context.emit === 'function') {
              context.emit('pedagogy:navigate', {
                route: mod.rutaPractica,
                pluginId: mod.practicaPluginId,
                guidedExperimentId: mod.guidedExperimentId
              });
            }
          });
        }

        const openLabBtn = root.querySelector('#btn-ped-open-lab-exp');
        if (openLabBtn) {
          context.addEventListener(openLabBtn, 'click', () => {
            const mod = PEDAGOGY_MODULES.find((m) => m.id === selectedModuleId) || PEDAGOGY_MODULES[0];
            if (typeof context.emit === 'function') {
              context.emit('pedagogy:navigate', {
                route: 'lab',
                openGuidedModal: true,
                guidedExperimentId: mod.guidedExperimentId
              });
            }
          });
        }

        root.querySelectorAll('.pedagogy-quiz-radio').forEach((radio) => {
          context.addEventListener(radio, 'change', (e) => {
            const qId = e.target.getAttribute('data-question-id');
            if (!qId) return;
            if (!selectedAnswersByModule[selectedModuleId]) {
              selectedAnswersByModule[selectedModuleId] = {};
            }
            selectedAnswersByModule[selectedModuleId][qId] = e.target.value;
            render();
          });
        });

        const resetQuizBtn = root.querySelector('#btn-reset-pedagogy-quiz');
        if (resetQuizBtn) {
          context.addEventListener(resetQuizBtn, 'click', () => {
            selectedAnswersByModule[selectedModuleId] = {};
            delete lastEvalByModule[selectedModuleId];
            saveStatus = null;
            startedAtMs = Date.now();
            render();
          });
        }

        const quizForm = root.querySelector('#pedagogy-quiz-form');
        if (quizForm) {
          context.addEventListener(quizForm, 'submit', async (e) => {
            e.preventDefault();
            const answers = selectedAnswersByModule[selectedModuleId] || {};
            const evaluation = evaluatePedagogyQuiz(selectedModuleId, answers);
            if (!evaluation.ok) return;

            lastEvalByModule[selectedModuleId] = evaluation;
            saveStatus = { ok: true, source: 'pending', message: 'Guardando calificación y retroalimentación...' };
            render();

            const elapsedSec = Math.max(1, Math.round((Date.now() - startedAtMs) / 1000));
            const saveRes = await apiClient.recordPedagogyAttempt({
              actividad_codigo: evaluation.activityCode,
              modulo_codigo: evaluation.moduloCodigo,
              puntaje_obtenido: evaluation.score,
              puntaje_maximo: evaluation.maxScore,
              porcentaje: evaluation.percentage,
              aprobado: evaluation.passed,
              retroalimentacion: evaluation.overallFeedback,
              respuestas: answers,
              duracion_seg: elapsedSec
            });

            if (!mounted || !containerElement.isConnected) return;
            saveStatus = {
              ok: Boolean(saveRes?.ok),
              source: saveRes?.source || 'offline_local',
              message: saveRes?.source === 'database'
                ? 'Intento, nota y retroalimentación guardados en la base de datos SQLite.'
                : 'Intento, nota y retroalimentación guardados en respaldo local offline.'
            };
            if (typeof context.emit === 'function') {
              context.emit('pedagogy:attempt_recorded', { evaluation, saved: saveRes?.data || null });
            }
            render();
          });
        }

        // --- Cuestionarios del Docente (Estudiantes y Docentes) ---
        root.querySelectorAll('.btn-select-custom-quiz').forEach((btn) => {
          context.addEventListener(btn, 'click', () => {
            selectedCustomQuizCode = btn.getAttribute('data-quiz-code') || selectedCustomQuizCode;
            customSaveStatus = null;
            startedAtMs = Date.now();
            render();
          });
        });

        root.querySelectorAll('.custom-quiz-radio').forEach((radio) => {
          context.addEventListener(radio, 'change', (e) => {
            const qId = e.target.getAttribute('data-question-id');
            if (!qId || !selectedCustomQuizCode) return;
            if (!customAnswersByCode[selectedCustomQuizCode]) {
              customAnswersByCode[selectedCustomQuizCode] = {};
            }
            customAnswersByCode[selectedCustomQuizCode][qId] = e.target.value;
            render();
          });
        });

        const resetCustomBtn = root.querySelector('#btn-reset-custom-quiz');
        if (resetCustomBtn && selectedCustomQuizCode) {
          context.addEventListener(resetCustomBtn, 'click', () => {
            customAnswersByCode[selectedCustomQuizCode] = {};
            delete customEvalByCode[selectedCustomQuizCode];
            customSaveStatus = null;
            startedAtMs = Date.now();
            render();
          });
        }

        const customForm = root.querySelector('#custom-quiz-form');
        if (customForm) {
          context.addEventListener(customForm, 'submit', async (e) => {
            e.preventDefault();
            const quiz = teacherQuizzes.find((q) => q.codigo === selectedCustomQuizCode) || teacherQuizzes[0];
            if (!quiz) return;
            const answers = customAnswersByCode[quiz.codigo] || {};
            const evaluation = evaluateCustomQuiz(quiz, answers);
            if (!evaluation.ok) return;

            customEvalByCode[quiz.codigo] = evaluation;
            customSaveStatus = { ok: true, source: 'pending', message: 'Guardando calificación en la base de datos...' };
            render();

            const elapsedSec = Math.max(1, Math.round((Date.now() - startedAtMs) / 1000));
            const saveRes = await apiClient.recordPedagogyAttempt({
              actividad_codigo: evaluation.activityCode,
              actividad_titulo: quiz.titulo,
              modulo_codigo: evaluation.moduloCodigo,
              puntaje_obtenido: evaluation.score,
              puntaje_maximo: evaluation.maxScore,
              porcentaje: evaluation.percentage,
              aprobado: evaluation.passed,
              retroalimentacion: evaluation.overallFeedback,
              respuestas: answers,
              duracion_seg: elapsedSec
            });

            if (!mounted || !containerElement.isConnected) return;
            customSaveStatus = {
              ok: Boolean(saveRes?.ok),
              source: saveRes?.source || 'offline_local',
              message: saveRes?.source === 'database'
                ? 'Resultado guardado en SQLite y visible en Panel Docente.'
                : 'Resultado guardado en respaldo local.'
            };
            render();
          });
        }

        // --- Constructor Exclusivo Docente ---
        const titleInput = root.querySelector('#quiz-builder-title');
        if (titleInput) {
          context.addEventListener(titleInput, 'input', (e) => { quizDraft.titulo = e.target.value; });
        }
        const modSelect = root.querySelector('#quiz-builder-module');
        if (modSelect) {
          context.addEventListener(modSelect, 'change', (e) => { quizDraft.modulo_codigo = e.target.value; });
        }
        const descInput = root.querySelector('#quiz-builder-desc');
        if (descInput) {
          context.addEventListener(descInput, 'input', (e) => { quizDraft.descripcion = e.target.value; });
        }
        root.querySelectorAll('.quiz-q-prompt').forEach((el) => {
          context.addEventListener(el, 'input', (e) => {
            const idx = Number(e.target.getAttribute('data-q-index'));
            if (quizDraft.preguntas[idx]) quizDraft.preguntas[idx].enunciado = e.target.value;
          });
        });
        root.querySelectorAll('.quiz-q-image-alt').forEach((el) => {
          context.addEventListener(el, 'input', (e) => {
            const idx = Number(e.target.getAttribute('data-q-index'));
            if (quizDraft.preguntas[idx]) quizDraft.preguntas[idx].imagen_alt = e.target.value;
          });
        });
        const aiTopicInput = root.querySelector('#newt-on-quiz-topic');
        if (aiTopicInput) {
          context.addEventListener(aiTopicInput, 'input', (e) => { aiTopic = e.target.value; });
        }
        const aiDiffSelect = root.querySelector('#newt-on-quiz-difficulty');
        if (aiDiffSelect) {
          context.addEventListener(aiDiffSelect, 'change', (e) => { aiDifficulty = e.target.value; });
        }
        const aiCountSelect = root.querySelector('#newt-on-quiz-count');
        if (aiCountSelect) {
          context.addEventListener(aiCountSelect, 'change', (e) => {
            aiCount = Math.max(1, Math.min(3, Number(e.target.value) || 1));
          });
        }
        const aiImgCheckbox = root.querySelector('#newt-on-quiz-include-img');
        if (aiImgCheckbox) {
          context.addEventListener(aiImgCheckbox, 'change', (e) => { aiIncludeImage = Boolean(e.target.checked); });
        }

        function mapGeneratedQuestionToDraft(g, keepId = null) {
          const optMap = new Map((Array.isArray(g?.opciones) ? g.opciones : []).map((o) => [o.id, o.label]));
          const paddedOpts = ['a', 'b', 'c', 'd'].map((oid) => ({
            id: oid,
            label: optMap.get(oid) || ''
          }));
          return {
            id: keepId || g?.id || `preg_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
            enunciado: String(g?.enunciado || '').trim(),
            imagen_url: String(g?.imagen_url || '').trim(),
            imagen_alt: String(g?.imagen_alt || '').trim(),
            opciones: paddedOpts,
            opcion_correcta: String(g?.opcion_correcta || 'a').toLowerCase(),
            retro_correcta: String(g?.retro_correcta || '').trim(),
            retro_incorrecta: String(g?.retro_incorrecta || '').trim()
          };
        }

        async function runNewtOnQuestionGeneration(targetIndex = null) {
          if (aiGenerating) return;
          syncDraftInputsFromDom(root);
          const targetQ = targetIndex !== null ? quizDraft.preguntas[targetIndex] : null;
          const modObj = PEDAGOGY_MODULES.find((m) => m.codigo === quizDraft.modulo_codigo);
          const currentPrompt = String(targetQ?.enunciado || '').trim();
          const topicToUse = targetIndex !== null
            ? (aiTopic.trim() || (currentPrompt.length <= 70 ? currentPrompt : '') || quizDraft.titulo.trim() || modObj?.titulo || '')
            : (aiTopic.trim() || quizDraft.titulo.trim() || modObj?.titulo || '');
          const countToAsk = targetIndex !== null ? 1 : aiCount;
          const existingPrompts = quizDraft.preguntas
            .map((p) => p.enunciado)
            .filter(Boolean);

          aiGenerating = true;
          aiStatus = { ok: true, message: '🤖 Newt-ON está redactando pregunta(s) con el catálogo químico...' };
          render();

          const genRes = await apiClient.generateQuizQuestionsWithNewtOn({
            topic: topicToUse,
            modulo_codigo: quizDraft.modulo_codigo,
            difficulty: aiDifficulty,
            count: countToAsk,
            include_image: aiIncludeImage,
            existing_prompts: existingPrompts
          }, getCurrentUser());

          if (!mounted || !containerElement.isConnected) return;
          aiGenerating = false;

          if (!genRes?.ok || !Array.isArray(genRes.questions) || genRes.questions.length === 0) {
            aiStatus = { ok: false, message: genRes?.message || 'Newt-ON no pudo generar preguntas ahora.' };
            render();
            return;
          }

          const mapped = genRes.questions.map((g, i) => mapGeneratedQuestionToDraft(g, targetIndex !== null && i === 0 ? targetQ?.id : null));
          if (targetIndex !== null && quizDraft.preguntas[targetIndex]) {
            quizDraft.preguntas[targetIndex] = mapped[0];
          } else if (
            quizDraft.preguntas.length === 1 &&
            !String(quizDraft.preguntas[0].enunciado || '').trim() &&
            quizDraft.preguntas[0].opciones.every((o) => !String(o.label || '').trim())
          ) {
            quizDraft.preguntas = mapped;
          } else {
            quizDraft.preguntas.push(...mapped);
          }

          if (!String(quizDraft.titulo || '').trim()) {
            quizDraft.titulo = aiTopic.trim()
              ? `Evaluación: ${aiTopic.trim().slice(0, 64)}`
              : `Cuestionario: ${(modObj?.titulo || 'Laboratorio 2.5D').slice(0, 56)}`;
          }

          const srcLabel = String(genRes.source || '').includes('gemini') ? 'Gemini IA' : 'Motor Químico Newt-ON';
          aiStatus = {
            ok: true,
            message: `✅ Newt-ON (${srcLabel}) creó ${mapped.length} pregunta(s). Puedes editar el texto, opciones o imagen antes de publicar.`
          };
          render();
        }

        const aiGenBtn = root.querySelector('#btn-newt-on-generate-questions');
        if (aiGenBtn) {
          context.addEventListener(aiGenBtn, 'click', () => runNewtOnQuestionGeneration(null));
        }
        root.querySelectorAll('.btn-quiz-newt-on-one').forEach((btn) => {
          context.addEventListener(btn, 'click', () => {
            const idx = Number(btn.getAttribute('data-q-index'));
            if (!Number.isNaN(idx)) runNewtOnQuestionGeneration(idx);
          });
        });

        root.querySelectorAll('.quiz-q-image-url').forEach((el) => {
          context.addEventListener(el, 'input', (e) => {
            const idx = Number(e.target.getAttribute('data-q-index'));
            const val = String(e.target.value || '').trim();
            if (quizDraft.preguntas[idx] && val !== '[Imagen cargada desde archivo]') {
              quizDraft.preguntas[idx].imagen_url = val;
              root.querySelectorAll(`.btn-quiz-remove-image[data-q-index="${idx}"]`).forEach((rmBtn) => {
                rmBtn.disabled = !val;
                rmBtn.style.opacity = val ? '' : '0.48';
                rmBtn.style.cursor = val ? '' : 'not-allowed';
              });
            }
          });
          context.addEventListener(el, 'change', (e) => {
            const idx = Number(e.target.getAttribute('data-q-index'));
            const val = String(e.target.value || '').trim();
            if (quizDraft.preguntas[idx] && val !== '[Imagen cargada desde archivo]') {
              syncDraftInputsFromDom(root);
              quizDraft.preguntas[idx].imagen_url = val;
              render();
            }
          });
        });
        root.querySelectorAll('.quiz-q-diagram-select').forEach((el) => {
          context.addEventListener(el, 'change', (e) => {
            const idx = Number(e.target.getAttribute('data-q-index'));
            const val = e.target.value;
            if (quizDraft.preguntas[idx]) {
              syncDraftInputsFromDom(root);
              quizDraft.preguntas[idx].imagen_url = val;
              const diag = BUILTIN_QUIZ_IMAGES.find((d) => d.url === val);
              if (diag && !quizDraft.preguntas[idx].imagen_alt) {
                quizDraft.preguntas[idx].imagen_alt = diag.alt || '';
              }
              render();
            }
          });
        });
        root.querySelectorAll('.quiz-q-image-file').forEach((el) => {
          context.addEventListener(el, 'change', async (e) => {
            const idx = Number(e.target.getAttribute('data-q-index'));
            const file = e.target.files?.[0];
            if (!file || !quizDraft.preguntas[idx]) return;
            syncDraftInputsFromDom(root);
            try {
              const dataUrl = await compressImageFileToDataUrl(file);
              if (!mounted || !containerElement.isConnected) return;
              quizDraft.preguntas[idx].imagen_url = dataUrl;
              if (!quizDraft.preguntas[idx].imagen_alt) {
                quizDraft.preguntas[idx].imagen_alt = file.name.replace(/\.[^.]+$/, '');
              }
              builderStatus = { ok: true, message: `Imagen "${file.name}" adjuntada a la pregunta #${idx + 1}.` };
            } catch (err) {
              builderStatus = { ok: false, message: err?.message || 'No se pudo cargar la imagen.' };
            }
            render();
          });
        });
        root.querySelectorAll('.btn-quiz-remove-image').forEach((btn) => {
          context.addEventListener(btn, 'click', () => {
            const idx = Number(btn.getAttribute('data-q-index'));
            if (quizDraft.preguntas[idx]) {
              syncDraftInputsFromDom(root);
              quizDraft.preguntas[idx].imagen_url = '';
              quizDraft.preguntas[idx].imagen_alt = '';
              builderStatus = { ok: true, message: `🗑️ Imagen eliminada de la pregunta #${idx + 1}.` };
              render();
            }
          });
        });
        root.querySelectorAll('.quiz-q-correct-radio').forEach((el) => {
          context.addEventListener(el, 'change', (e) => {
            const idx = Number(e.target.getAttribute('data-q-index'));
            if (quizDraft.preguntas[idx]) {
              syncDraftInputsFromDom(root);
              quizDraft.preguntas[idx].opcion_correcta = e.target.value;
              render();
            }
          });
        });
        root.querySelectorAll('.quiz-q-opt-input').forEach((el) => {
          context.addEventListener(el, 'input', (e) => {
            const idx = Number(e.target.getAttribute('data-q-index'));
            const optId = e.target.getAttribute('data-opt-id');
            const opt = quizDraft.preguntas[idx]?.opciones?.find((o) => o.id === optId);
            if (opt) opt.label = e.target.value;
          });
        });
        root.querySelectorAll('.quiz-q-retro-ok').forEach((el) => {
          context.addEventListener(el, 'input', (e) => {
            const idx = Number(e.target.getAttribute('data-q-index'));
            if (quizDraft.preguntas[idx]) quizDraft.preguntas[idx].retro_correcta = e.target.value;
          });
        });
        root.querySelectorAll('.quiz-q-retro-bad').forEach((el) => {
          context.addEventListener(el, 'input', (e) => {
            const idx = Number(e.target.getAttribute('data-q-index'));
            if (quizDraft.preguntas[idx]) quizDraft.preguntas[idx].retro_incorrecta = e.target.value;
          });
        });

        const addQBtn = root.querySelector('#btn-quiz-add-question');
        if (addQBtn) {
          context.addEventListener(addQBtn, 'click', () => {
            syncDraftInputsFromDom(root);
            quizDraft.preguntas.push(createEmptyQuestionDraft());
            render();
          });
        }
        root.querySelectorAll('.btn-quiz-remove-question').forEach((btn) => {
          context.addEventListener(btn, 'click', () => {
            const idx = Number(btn.getAttribute('data-q-index'));
            syncDraftInputsFromDom(root);
            if (quizDraft.preguntas.length > 1) {
              quizDraft.preguntas.splice(idx, 1);
              render();
            }
          });
        });

        const newDraftBtn = root.querySelector('#btn-quiz-new-draft');
        if (newDraftBtn) {
          context.addEventListener(newDraftBtn, 'click', () => {
            quizDraft = createEmptyQuizDraft();
            builderStatus = null;
            aiTopic = '';
            aiStatus = null;
            render();
          });
        }

        const builderForm = root.querySelector('#teacher-quiz-builder-form');
        if (builderForm) {
          context.addEventListener(builderForm, 'submit', async (e) => {
            e.preventDefault();
            syncDraftInputsFromDom(root);
            builderStatus = { ok: true, message: 'Publicando cuestionario...' };
            render();

            const saveRes = await apiClient.saveTeacherQuiz(quizDraft, getCurrentUser());
            if (!mounted || !containerElement.isConnected) return;

            if (!saveRes?.ok) {
              builderStatus = { ok: false, message: saveRes?.message || 'No se pudo guardar el cuestionario.' };
              render();
              return;
            }

            selectedCustomQuizCode = saveRes.data?.codigo || selectedCustomQuizCode;
            await loadTeacherQuizzes();
            if (!mounted || !containerElement.isConnected) return;
            quizDraft = createEmptyQuizDraft();
            builderStatus = {
              ok: true,
              message: `✅ Cuestionario "${saveRes.data?.titulo}" publicado en ${saveRes.source === 'database' ? 'SQLite' : 'almacenamiento local'}. Ya está visible para los estudiantes.`
            };
            render();
          });
        }

        root.querySelectorAll('.btn-edit-teacher-quiz').forEach((btn) => {
          context.addEventListener(btn, 'click', () => {
            const code = btn.getAttribute('data-quiz-code');
            const found = teacherQuizzes.find((q) => q.codigo === code);
            if (!found) return;
            quizDraft = {
              codigo: found.codigo,
              titulo: found.titulo || '',
              modulo_codigo: found.modulo_codigo || PEDAGOGY_MODULES[0].codigo,
              descripcion: found.descripcion || '',
              preguntas: (found.preguntas || []).map((p, idx) => {
                const rawOpts = Array.isArray(p.opciones) ? p.opciones : [];
                const padded = ['a', 'b', 'c', 'd'].map((oid, oIdx) => ({
                  id: oid,
                  label: rawOpts[oIdx]?.label || ''
                }));
                return {
                  id: p.id || `preg_${idx + 1}`,
                  enunciado: p.enunciado || '',
                  imagen_url: p.imagen_url || '',
                  imagen_alt: p.imagen_alt || '',
                  opciones: padded,
                  opcion_correcta: p.opcion_correcta || 'a',
                  retro_correcta: p.retro_correcta || '',
                  retro_incorrecta: p.retro_incorrecta || ''
                };
              })
            };
            builderStatus = null;
            render();
          });
        });

        root.querySelectorAll('.btn-delete-teacher-quiz').forEach((btn) => {
          context.addEventListener(btn, 'click', async () => {
            const code = btn.getAttribute('data-quiz-code');
            if (!code) return;
            const res = await apiClient.deleteTeacherQuiz(code, getCurrentUser());
            if (!mounted || !containerElement.isConnected) return;
            if (res?.ok) {
              builderStatus = { ok: true, message: 'Cuestionario eliminado correctamente.' };
              await loadTeacherQuizzes();
            } else {
              builderStatus = { ok: false, message: res?.message || 'Error al eliminar cuestionario.' };
              render();
            }
          });
        });
      }

      render();
      loadTeacherQuizzes();
      context._cleanupFlag = () => {
        mounted = false;
      };
    },

    pause() {},
    resume() {},
    reset() {},
    unmount(context) {
      if (context && typeof context._cleanupFlag === 'function') {
        context._cleanupFlag();
      }
    }
  })
});
