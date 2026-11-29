/**
 * ScienceTIC 2.5D — Núcleo Declarativo del Módulo Pedagógico y Evaluaciones
 * Flujo trazable: Objetivos / Contenidos -> Actividades Prácticas -> Evaluación -> Retroalimentación Inmediata.
 * Sin dependencias DOM para reutilizarse tanto en navegador como en scripts de sembrado Node.js.
 */

export const DEMO_CREDENTIALS = Object.freeze({
  estudiante: Object.freeze({
    username: 'estudiante_demo',
    email: 'estudiante_demo@sciencetic.local',
    password: 'Estudio2026!',
    rol: 'estudiante',
    labelEs: 'Estudiante Demo'
  }),
  profesor: Object.freeze({
    username: 'docente_demo',
    email: 'docente_demo@sciencetic.local',
    password: 'Docente2026!',
    rol: 'profesor',
    labelEs: 'Docente Demo'
  })
});

export const PEDAGOGY_FRAMEWORK = Object.freeze({
  problemStatement:
    'La enseñanza experimental de la química suele limitarse por falta de insumos, riesgos de manipulación reactiva y escasa retroalimentación inmediata entre la teoría estequiométrica y el fenómeno observable.',
  targetPopulation:
    'Estudiantes de educación media (grados 10.° y 11.°) y primeros semestres universitarios de química general, con acompañamiento docente.',
  approach:
    'Aprendizaje por Indagación Experimental Guiada y Constructivismo Determinista Asistido por Simulación 2.5D.',
  learningFlow: Object.freeze([
    '1. Objetivos y Contenidos',
    '2. Actividad Práctica en Simulador',
    '3. Evaluación Diagnóstica / Sumativa',
    '4. Retroalimentación Inmediata y Registro en BD'
  ]),
  difficultyLevels: Object.freeze([
    { id: 'basico', label: 'Nivel 1 · Básico', badgeClass: 'badge-phase-active' },
    { id: 'intermedio', label: 'Nivel 2 · Intermedio', badgeClass: 'badge-confirmed' },
    { id: 'avanzado', label: 'Nivel 3 · Avanzado', badgeClass: 'badge-verify' }
  ])
});

export const PEDAGOGY_MODULES = Object.freeze([
  Object.freeze({
    id: 'mod_01_fundamentos',
    codigo: 'mod_01_fundamentos',
    orden: 1,
    nivelDificultad: 'basico',
    nivelLabel: 'Nivel 1 · Básico',
    titulo: 'Fundamentos de la Materia, Tabla Periódica y Estados Físicos',
    enfoquePedagogico: 'Indagación guiada sobre propiedades periódicas, estados S/L/G y cambios térmicos sin ceros silenciosos.',
    rutaPractica: 'lab',
    practicaPluginId: 'periodic_table_explorer',
    guidedExperimentId: 'exp_golden_rain',
    objetivos: Object.freeze([
      'Diferenciar el comportamiento visual y físico de especies sólidas (S), líquidas (L) y gaseosas (G) en el laboratorio 2.5D.',
      'Interpretar número atómico (Z), masa molar y reactividad dentro de la Tabla Periódica de los 118 elementos IUPAC.',
      'Relacionar la temperatura del sensor PT100 (0 °C – 100 °C) con transiciones de fase y solubilidad acuosa.'
    ]),
    contenidos: Object.freeze([
      'Clasificación de sustancias en 8 familias químicas (ácidos, bases, sales, metales, óxidos, orgánicos, indicadores y biomoléculas).',
      'Lectura de propiedades intensivas y extensivas en unidades compatibles (g, mL, mol, °C).',
      'Práctica guiada: Lluvia de Oro (Pb(NO₃)₂ + 2KI → PbI₂(s)↓ + 2KNO₃) y exploración en Tabla Periódica 118.'
    ]),
    actividadResumen:
      'Explora un elemento reactivo en la Tabla Periódica 118 y ejecuta la práctica "Lluvia de Oro" en el Laboratorio 2.5D observando el precipitado sólido amarillo PbI₂.',
    activityCode: 'eval_mod_01',
    questions: Object.freeze([
      Object.freeze({
        id: 'q1_estado_metal',
        prompt: 'Al dosificar 5 g de potasio sólido (K) en un vaso seco sin agua en ScienceTIC, ¿cómo se representa físicamente el contenido?',
        options: Object.freeze([
          Object.freeze({ id: 'a', label: 'Como un sólido granulado o viruta en el fondo del recipiente, sin nivel falso de líquido.' }),
          Object.freeze({ id: 'b', label: 'Siempre como un líquido azul transparente que llena medio vaso.' }),
          Object.freeze({ id: 'c', label: 'Desaparece instantáneamente convirtiéndose en vacío.' })
        ]),
        correctOptionId: 'a',
        feedbackCorrect: '¡Correcto! El renderizador 2.5D respeta la fase física real (S/L/G): los sólidos secos se dibujan en el fondo y solo aparece columna líquida si existe fase acuosa o líquida.',
        feedbackIncorrect: 'Revisa los estados físicos en el laboratorio: un sólido puro sin disolvente no genera menisco líquido ni líquido azul artificial.'
      }),
      Object.freeze({
        id: 'q2_temperatura_ebullicion',
        prompt: 'Según el sensor PT100 del termostato de mesa, ¿a qué temperatura comienza la ebullición estándar del agua destilada a 1 atm?',
        options: Object.freeze([
          Object.freeze({ id: 'a', label: '0.0 °C' }),
          Object.freeze({ id: 'b', label: '37.0 °C' }),
          Object.freeze({ id: 'c', label: '100.0 °C' })
        ]),
        correctOptionId: 'c',
        feedbackCorrect: '¡Exacto! A 0 °C ocurre la solidificación/fusión, 37 °C corresponde a temperatura fisiológica y 100.0 °C marca el punto de ebullición normal del agua.',
        feedbackIncorrect: 'Comprueba en el termostato del laboratorio los preajustes de 0 °C y 100 °C: el agua hierve a 100.0 °C a presión estándar.'
      }),
      Object.freeze({
        id: 'q3_precipitado_oro',
        prompt: 'En el experimento guiado "Lluvia de Oro" (Pb(NO₃)₂ + 2 KI), ¿qué evidencia visual confirma la formación del producto PbI₂(s)?',
        options: Object.freeze([
          Object.freeze({ id: 'a', label: 'Escamas laminares doradas brillantes en suspensión y sedimento en el fondo.' }),
          Object.freeze({ id: 'b', label: 'Una explosión violeta inmediata con rotura de vidrio.' }),
          Object.freeze({ id: 'c', label: 'Desprendimiento de gas pardo rojizo NO₂.' })
        ]),
        correctOptionId: 'a',
        feedbackCorrect: '¡Muy bien! El yoduro de plomo(II) (PbI₂) es poco soluble en frío y cristaliza como escamas laminares doradas características.',
        feedbackIncorrect: 'Abre el Libro de Experimentos (Folio 1, Cap. 1): la Lluvia de Oro es una precipitación cristalina amarilla de PbI₂, sin explosión ni gas tóxico.'
      }),
      Object.freeze({
        id: 'q4_cero_silencioso',
        prompt: 'Si una propiedad fisicoquímica de una sustancia no ha sido verificada científicamente (valor null), ¿cómo la trata ScienceTIC?',
        options: Object.freeze([
          Object.freeze({ id: 'a', label: 'La reemplaza silenciosamente por 0 para continuar el cálculo.' }),
          Object.freeze({ id: 'b', label: 'Conserva null y bloquea su uso en cálculos críticos advirtiendo al estudiante.' }),
          Object.freeze({ id: 'c', label: 'Asume el valor de la sustancia anterior en el catálogo.' })
        ]),
        correctOptionId: 'b',
        feedbackCorrect: '¡Riguroso! Prohibir ceros silenciosos evita errores estequiométricos graves al distinguir una propiedad desconocida de una magnitud igual a cero.',
        feedbackIncorrect: 'El motor de ScienceTIC prohíbe convertir valores desconocidos (null) en ceros silenciosos; bloquea cálculos críticos sin dato verificado.'
      })
    ])
  }),
  Object.freeze({
    id: 'mod_02_estequiometria',
    codigo: 'mod_02_estequiometria',
    orden: 2,
    nivelDificultad: 'intermedio',
    nivelLabel: 'Nivel 2 · Intermedio',
    titulo: 'Estequiometría, Balanceo Atómico y Reactivo Limitante',
    enfoquePedagogico: 'Modelado cuantitativo de conservación de masa (Δm < 10⁻¹² g) y resolución guiada de ecuaciones.',
    rutaPractica: 'tools',
    practicaPluginId: 'arcade_equation_balancer',
    guidedExperimentId: 'exp_copper_nitric',
    objetivos: Object.freeze([
      'Aplicar la ley de conservación de la masa balanceando coeficientes estequiométricos sin alterar subíndices moleculares.',
      'Calcular el reactivo limitante, el avance de reacción (ξ) y el exceso remanente a partir de moles n = m/M o n = C·V.',
      'Interpretar el balance térmico (ΔH < 0 exotérmica vs. ΔH > 0 endotérmica) en reacciones de laboratorio.'
    ]),
    contenidos: Object.freeze([
      'Conversión dimensional estricta (mg/g/kg, mL/L, mmol/mol) y prohibición de cruces incompatibles.',
      'Reto Arcade: Balanceo de 5 ecuaciones reales (H₂O, NH₃, combustión de CH₄, Zn + HCl, Al₂O₃).',
      'Balanceador analítico por álgebra lineal exacta (Gauss-Jordan racional) y consola cuantitativa del laboratorio.'
    ]),
    actividadResumen:
      'Completa el reto "Reto Arcade: Balanceo Químico" o ejecuta la reacción HCl + NaOH / Cu + HNO₃ en el laboratorio revisando el Desglose Cuantitativo inferior.',
    activityCode: 'eval_mod_02',
    questions: Object.freeze([
      Object.freeze({
        id: 'q1_ley_conservacion',
        prompt: 'Al balancear la síntesis de amoníaco N₂ + H₂ → NH₃, ¿cuáles son los coeficientes estequiométricos correctos?',
        options: Object.freeze([
          Object.freeze({ id: 'a', label: '1 N₂ + 2 H₂ → 2 NH₃' }),
          Object.freeze({ id: 'b', label: '1 N₂ + 3 H₂ → 2 NH₃' }),
          Object.freeze({ id: 'c', label: '2 N₂ + 3 H₂ → 2 NH₃' })
        ]),
        correctOptionId: 'b',
        feedbackCorrect: '¡Correcto! 2 átomos de N y 6 átomos de H en reactivos igualan exactamente 2·(N + 3H) = 2 N y 6 H en productos.',
        feedbackIncorrect: 'Cuenta los átomos por elemento: con 3 H₂ aportas 6 hidrógenos, exactamente los presentes en 2 moléculas de NH₃.'
      }),
      Object.freeze({
        id: 'q2_reactivo_limitante',
        prompt: 'En la neutralización HCl(ac) + NaOH(ac) → NaCl(ac) + H₂O(l) (relación 1:1), mezclas 0.005 mol de HCl con 0.0025 mol de NaOH. ¿Cuál es el reactivo limitante?',
        options: Object.freeze([
          Object.freeze({ id: 'a', label: 'NaOH, porque sus 0.0025 mol se agotan primero y dejan 0.0025 mol de HCl en exceso.' }),
          Object.freeze({ id: 'b', label: 'HCl, porque siempre el ácido es el reactivo limitante.' }),
          Object.freeze({ id: 'c', label: 'NaCl, porque es el producto principal formado.' })
        ]),
        correctOptionId: 'a',
        feedbackCorrect: '¡Exacto! Como la estequiometría es 1:1, la especie con menor número de moles (0.0025 mol de NaOH) fija el avance ξ = 0.0025 mol.',
        feedbackIncorrect: 'El reactivo limitante nunca es un producto; en relación molar 1:1 se agota primero la especie con menos moles iniciales (NaOH).'
      }),
      Object.freeze({
        id: 'q3_entalpia',
        prompt: 'Si el tablero de reacción reporta ΔH° = -55.8 kJ/mol y aumenta la temperatura del vaso en el sensor PT100, ¿cómo se clasifica el proceso?',
        options: Object.freeze([
          Object.freeze({ id: 'a', label: 'Endotérmico, porque absorbe calor del vaso.' }),
          Object.freeze({ id: 'b', label: 'Exotérmico, porque libera energía térmica al entorno (ΔH < 0).' }),
          Object.freeze({ id: 'c', label: 'Mezcla inerte sin cambio químico.' })
        ]),
        correctOptionId: 'b',
        feedbackCorrect: '¡Excelente! Un cambio de entalpía negativo (ΔH < 0) indica liberación de energía hacia el medio acuoso.',
        feedbackIncorrect: 'Recuerda la convención termodinámica: ΔH < 0 representa reacción exotérmica (libera calor); ΔH > 0 es endotérmica.'
      }),
      Object.freeze({
        id: 'q4_cobre_nitrico',
        prompt: '¿Qué gas pardo-rojizo se desprende al oxidar virutas de cobre metálico con ácido nítrico concentrado?',
        options: Object.freeze([
          Object.freeze({ id: 'a', label: 'Hidrógeno molecular (H₂)' }),
          Object.freeze({ id: 'b', label: 'Dióxido de carbono (CO₂)' }),
          Object.freeze({ id: 'c', label: 'Dióxido de nitrógeno (NO₂)' })
        ]),
        correctOptionId: 'c',
        feedbackCorrect: '¡Correcto! Cu + 4HNO₃ → Cu(NO₃)₂ + 2NO₂(g)↑ + 2H₂O produce solución verde-azulada y denso vapor pardo de NO₂.',
        feedbackIncorrect: 'Revisa el Cap. 3 del Libro de Experimentos ("Nube Tóxica"): el gas pardo característico con HNO₃ concentrado es NO₂(g).'
      })
    ])
  }),
  Object.freeze({
    id: 'mod_03_acido_base_analisis',
    codigo: 'mod_03_acido_base_analisis',
    orden: 3,
    nivelDificultad: 'avanzado',
    nivelLabel: 'Nivel 3 · Avanzado',
    titulo: 'Equilibrio Ácido-Base, Titulación y Marcha Analítica Cualitativa',
    enfoquePedagogico: 'Inferencia analítica cuantitativa y cualitativa integrando curvas pH vs V, viraje cromático y ensayos diagnósticos.',
    rutaPractica: 'tools',
    practicaPluginId: 'qualitative_salt_analyzer',
    guidedExperimentId: 'exp_titration_hcl_naoh',
    objetivos: Object.freeze([
      'Determinar el punto de equivalencia (Veq) y el viraje de fenolftaleína en valoraciones ácido fuerte/débil con NaOH.',
      'Identificar cationes (Na⁺, K⁺, Cu²⁺, Ca²⁺, Zn²⁺) y aniones (Cl⁻, SO₄²⁻, HCO₃⁻) mediante ensayo a la llama, AgNO₃, HCl y NaOH.',
      'Interpretar el cálculo logarítmico riguroso de pH a partir de [H⁺]/[OH⁻] molares tras neutralización.'
    ]),
    contenidos: Object.freeze([
      'Curvas sigmoideas de titulación ácido-base y selección de indicadores según intervalo de viraje.',
      'Marcha analítica de sales: espectros a la llama (amarillo sodio, violeta potasio, verde-azulado cobre, rojo ladrillo calcio).',
      'Reto Incógnita: diagnóstico experimental paso a paso de una sal desconocida en Herramientas Educativas.'
    ]),
    actividadResumen:
      'Practica en "Simulador de Titulación Ácido-Base" alcanzando Veq y resuelve una muestra incógnita en "Análisis Sistemático de Sales".',
    activityCode: 'eval_mod_03',
    questions: Object.freeze([
      Object.freeze({
        id: 'q1_ph_medio',
        prompt: 'Para calcular el pH resultante al mezclar un ácido fuerte con una base fuerte en ScienceTIC, ¿cuál procedimiento es científicamente válido?',
        options: Object.freeze([
          Object.freeze({ id: 'a', label: 'Calcular el promedio aritmético simple entre ambos valores de pH.' }),
          Object.freeze({ id: 'b', label: 'Ejecutar primero la neutralización molar H⁺/OH⁻ y aplicar -log₁₀[H⁺] sobre el exceso restante.' }),
          Object.freeze({ id: 'c', label: 'Tomar siempre pH = 7.0 sin importar los volúmenes agregados.' })
        ]),
        correctOptionId: 'b',
        feedbackCorrect: '¡Correcto! Como el pH es logarítmico, nunca deben promediarse dos pH aritméticamente; primero se neutralizan moles y luego se calcula con [H⁺] o [OH⁻] neto.',
        feedbackIncorrect: 'El pH sigue una escala logarítmica negativa: promediar valores de pH es erróneo; se requiere balance molar previo.'
      }),
      Object.freeze({
        id: 'q2_fenolftaleina',
        prompt: 'Durante una titulación de 25 mL de HCl 0.1 M con NaOH 0.1 M usando fenolftaleína, ¿qué ocurre al superar Veq = 25.0 mL?',
        options: Object.freeze([
          Object.freeze({ id: 'a', label: 'El indicador vira de incoloro a rosa/fucsia intenso al entrar en zona alcalina (pH 8.2–10).' }),
          Object.freeze({ id: 'b', label: 'La disolución se vuelve rojo intenso a pH 1.0.' }),
          Object.freeze({ id: 'c', label: 'Se forma un precipitado negro insoluble.' })
        ]),
        correctOptionId: 'a',
        feedbackCorrect: '¡Exacto! En medio ácido la fenolftaleína es incolora y tras pasar el punto de equivalencia hacia medio básico vira nítidamente a fucsia.',
        feedbackIncorrect: 'Verifica el Simulador de Titulación en #tools: la fenolftaleína es incolora por debajo de pH 8.2 y vira a fucsia en exceso de NaOH.'
      }),
      Object.freeze({
        id: 'q3_agno3',
        prompt: 'En el Análisis Sistemático de Sales, la adición de AgNO₃ produce un precipitado blanco cuajoso (AgCl↓). ¿Qué anión confirma?',
        options: Object.freeze([
          Object.freeze({ id: 'a', label: 'Sulfato (SO₄²⁻)' }),
          Object.freeze({ id: 'b', label: 'Cloruro (Cl⁻)' }),
          Object.freeze({ id: 'c', label: 'Bicarbonato (HCO₃⁻)' })
        ]),
        correctOptionId: 'b',
        feedbackCorrect: '¡Muy bien! El catión Ag⁺ forma cloruro de plata (AgCl(s)↓), precipitado blanco cuajoso característico de haluros cloruro.',
        feedbackIncorrect: 'Revisa los ensayos de AgNO₃: el sulfato no precipita de esta forma y el carbonato se confirma por efervescencia de CO₂ con ácido.'
      }),
      Object.freeze({
        id: 'q4_llama_cobre',
        prompt: 'Una muestra desconocida colorea la llama del Bunsen de verde-azulado brillante y forma precipitado azul gelatinoso al añadir NaOH. ¿Qué catión contiene?',
        options: Object.freeze([
          Object.freeze({ id: 'a', label: 'Catión Sodio (Na⁺)' }),
          Object.freeze({ id: 'b', label: 'Catión Potasio (K⁺)' }),
          Object.freeze({ id: 'c', label: 'Catión Cobre(II) (Cu²⁺)' })
        ]),
        correctOptionId: 'c',
        feedbackCorrect: '¡Excelente deducción! Cu²⁺ emite un característico espectro verde-azulado en ensayo a la llama y precipita Cu(OH)₂(s)↓ azul gelatinoso con NaOH.',
        feedbackIncorrect: 'Na⁺ produce llama amarilla intensa y K⁺ llama violeta pálida sin precipitar hidróxidos con NaOH; ambos indicios apuntan a Cu²⁺.'
      })
    ])
  })
]);

export const PEDAGOGY_ACTIVITIES = Object.freeze([
  Object.freeze({
    codigo: 'eval_mod_01',
    moduloCodigo: 'mod_01_fundamentos',
    tipo: 'cuestionario',
    titulo: 'Evaluación Unidad 1: Materia, Tabla Periódica y Estados S/L/G',
    puntajeMaximo: 100,
    notaAprobacion: 60,
    dificultad: 'basico'
  }),
  Object.freeze({
    codigo: 'eval_mod_02',
    moduloCodigo: 'mod_02_estequiometria',
    tipo: 'cuestionario',
    titulo: 'Evaluación Unidad 2: Estequiometría y Reactivo Limitante',
    puntajeMaximo: 100,
    notaAprobacion: 60,
    dificultad: 'intermedio'
  }),
  Object.freeze({
    codigo: 'act_arcade_balanceo',
    moduloCodigo: 'mod_02_estequiometria',
    tipo: 'minijuego_balanceo',
    titulo: 'Práctica Interactiva: Reto Arcade de Balanceo Químico (5 rondas)',
    puntajeMaximo: 500,
    notaAprobacion: 60,
    dificultad: 'intermedio'
  }),
  Object.freeze({
    codigo: 'eval_mod_03',
    moduloCodigo: 'mod_03_acido_base_analisis',
    tipo: 'cuestionario',
    titulo: 'Evaluación Unidad 3: Ácido-Base, Titulación y Marcha Analítica',
    puntajeMaximo: 100,
    notaAprobacion: 60,
    dificultad: 'avanzado'
  }),
  Object.freeze({
    codigo: 'act_reto_sales',
    moduloCodigo: 'mod_03_acido_base_analisis',
    tipo: 'reto_sales',
    titulo: 'Práctica Analítica: Reto Incógnita de Sales Cualitativas',
    puntajeMaximo: 100,
    notaAprobacion: 60,
    dificultad: 'avanzado'
  })
]);

/**
 * Evaluador determinista puro de los cuestionarios pedagógicos.
 * Retorna calificación cuantitativa (0–100 y 0.0–5.0) junto con retroalimentación inmediata ítem por ítem.
 */
export function evaluatePedagogyQuiz(moduleId, selectedAnswers = {}) {
  const mod = PEDAGOGY_MODULES.find((m) => m.id === moduleId || m.codigo === moduleId);
  if (!mod) {
    return {
      ok: false,
      error: 'MODULE_NOT_FOUND',
      overallFeedback: 'El módulo pedagógico solicitado no existe.'
    };
  }

  const questions = mod.questions || [];
  const totalQuestions = questions.length;
  let correctCount = 0;

  const itemFeedback = questions.map((q, index) => {
    const chosenId = selectedAnswers && typeof selectedAnswers === 'object' ? selectedAnswers[q.id] : null;
    const isCorrect = Boolean(chosenId && chosenId === q.correctOptionId);
    if (isCorrect) correctCount += 1;
    const chosenOpt = (q.options || []).find((o) => o.id === chosenId) || null;
    const correctOpt = (q.options || []).find((o) => o.id === q.correctOptionId) || null;

    return {
      index: index + 1,
      questionId: q.id,
      prompt: q.prompt,
      chosenOptionId: chosenId || null,
      chosenLabel: chosenOpt ? chosenOpt.label : 'Sin respuesta',
      correctOptionId: q.correctOptionId,
      correctLabel: correctOpt ? correctOpt.label : '',
      isCorrect,
      feedback: isCorrect ? q.feedbackCorrect : q.feedbackIncorrect
    };
  });

  const maxScore = 100;
  const percentage = totalQuestions > 0 ? +((correctCount / totalQuestions) * 100).toFixed(2) : 0;
  const score = +percentage.toFixed(2);
  const grade5 = +((percentage / 20)).toFixed(2);
  const passed = percentage >= 60;

  const overallFeedback = passed
    ? `¡Módulo "${mod.titulo}" aprobado con ${correctCount}/${totalQuestions} aciertos (${grade5.toFixed(1)} / 5.0)! Continúa aplicando estos conceptos en el Laboratorio 2.5D.`
    : `Obtuviste ${correctCount}/${totalQuestions} aciertos (${grade5.toFixed(1)} / 5.0). Revisa la explicación científica debajo en los puntos señalados, repite la práctica recomendada y vuelve a intentarlo.`;

  return {
    ok: true,
    moduleId: mod.id,
    moduloCodigo: mod.codigo,
    activityCode: mod.activityCode,
    moduleTitle: mod.titulo,
    difficulty: mod.nivelDificultad,
    correctCount,
    totalQuestions,
    score,
    maxScore,
    percentage,
    grade5,
    passed,
    overallFeedback,
    itemFeedback
  };
}

/**
 * Cuestionario demostrativo inicial creado por el docente (con apoyo visual de diagrama de pH).
 */
export const DEFAULT_TEACHER_QUIZZES = Object.freeze([
  Object.freeze({
    id: 'cuest_demo_escala_ph',
    codigo: 'cuest_demo_escala_ph',
    titulo: 'Interpretación Visual de Escala Universal de pH y Llama',
    descripcion: 'Cuestionario demostrativo creado por el docente con apoyo gráfico de indicadores y espectros atómicos.',
    modulo_codigo: 'mod_03_acido_base_analisis',
    actividad_codigo: 'act_cuest_demo_escala_ph',
    autor_nombre: 'docente_demo',
    publicado: 1,
    preguntas: Object.freeze([
      Object.freeze({
        id: 'preg_demo_ph_1',
        orden: 1,
        enunciado: 'Observa la escala cromática universal de pH en la imagen. ¿Qué rango de pH y color corresponde al añadir fenolftaleína a una disolución alcalina de NaOH(ac)?',
        imagen_url: './assets/images/textures/diagram_ph_universal_scale.svg',
        imagen_alt: 'Escala universal de pH 0 a 14 con códigos de color',
        opciones: Object.freeze([
          Object.freeze({ id: 'a', label: 'pH ácido (< 4), rojo intenso' }),
          Object.freeze({ id: 'b', label: 'pH neutro (7.0), verde neutro' }),
          Object.freeze({ id: 'c', label: 'pH alcalino (> 8.2), viraje a fucsia / magenta' }),
          Object.freeze({ id: 'd', label: 'No produce ningún color ni indicador' })
        ]),
        opcion_correcta: 'c',
        retro_correcta: '¡Correcto! NaOH es una base fuerte (pH > 12) y vira la fenolftaleína a fucsia intenso sobre pH 8.2.',
        retro_incorrecta: 'Revisa la escala de pH en la imagen: las bases están en la zona alcalina (pH > 7) donde la fenolftaleína es fucsia.'
      }),
      Object.freeze({
        id: 'preg_demo_ph_2',
        orden: 2,
        enunciado: 'Al aumentar la temperatura de una disolución acuosa de KNO₃ saturada con cristales en el fondo mientras funciona el agitador magnético, ¿qué ocurre según la curva S(T)?',
        imagen_url: '',
        imagen_alt: '',
        opciones: Object.freeze([
          Object.freeze({ id: 'a', label: 'Aumenta la solubilidad S(T) y los cristales remanentes se disuelven al girar' }),
          Object.freeze({ id: 'b', label: 'El agua se vuelve sólida a 80 °C' }),
          Object.freeze({ id: 'c', label: 'Se transforma el potasio en sodio' })
        ]),
        opcion_correcta: 'a',
        retro_correcta: '¡Exacto! Para KNO₃ la solubilidad crece fuertemente con T; al calentar y agitar, el exceso sólido se redisuelve.',
        retro_incorrecta: 'Recuerda que la solubilidad de KNO₃ sube de 31.6 g/100 mL (20 °C) a más de 160 g/100 mL (80 °C).'
      })
    ])
  })
]);

/**
 * Evaluador determinista puro para cuestionarios creados por el docente.
 */
export function evaluateCustomQuiz(quiz, selectedAnswers = {}) {
  if (!quiz || !Array.isArray(quiz.preguntas) || quiz.preguntas.length === 0) {
    return {
      ok: false,
      error: 'QUIZ_EMPTY',
      overallFeedback: 'El cuestionario no contiene preguntas válidas.'
    };
  }

  const questions = quiz.preguntas;
  const totalQuestions = questions.length;
  let correctCount = 0;

  const itemFeedback = questions.map((q, index) => {
    const qKey = String(q.id || `q_${index + 1}`);
    const chosenId = selectedAnswers && typeof selectedAnswers === 'object' ? selectedAnswers[qKey] : null;
    const isCorrect = Boolean(chosenId && chosenId === q.opcion_correcta);
    if (isCorrect) correctCount += 1;

    const opts = Array.isArray(q.opciones) ? q.opciones : [];
    const chosenOpt = opts.find((o) => o.id === chosenId) || null;
    const correctOpt = opts.find((o) => o.id === q.opcion_correcta) || null;

    return {
      index: index + 1,
      questionId: qKey,
      prompt: q.enunciado,
      chosenOptionId: chosenId || null,
      chosenLabel: chosenOpt ? chosenOpt.label : 'Sin respuesta',
      correctOptionId: q.opcion_correcta,
      correctLabel: correctOpt ? correctOpt.label : '',
      isCorrect,
      feedback: isCorrect
        ? (q.retro_correcta || '¡Respuesta correcta!')
        : (q.retro_incorrecta || `Respuesta incorrecta. Opción correcta: ${correctOpt ? correctOpt.label : q.opcion_correcta}.`)
    };
  });

  const maxScore = 100;
  const percentage = +((correctCount / totalQuestions) * 100).toFixed(2);
  const score = +percentage.toFixed(2);
  const grade5 = +(percentage / 20).toFixed(2);
  const passed = percentage >= 60;

  const overallFeedback = passed
    ? `¡Cuestionario "${quiz.titulo}" aprobado con ${correctCount}/${totalQuestions} aciertos (${grade5.toFixed(1)} / 5.0)!`
    : `Obtuviste ${correctCount}/${totalQuestions} aciertos (${grade5.toFixed(1)} / 5.0) en "${quiz.titulo}". Revisa las explicaciones del docente y vuelve a intentarlo.`;

  return {
    ok: true,
    quizCode: quiz.codigo,
    moduloCodigo: quiz.modulo_codigo || 'mod_01_fundamentos',
    activityCode: quiz.actividad_codigo || `act_${quiz.codigo}`,
    moduleTitle: quiz.titulo,
    correctCount,
    totalQuestions,
    score,
    maxScore,
    percentage,
    grade5,
    passed,
    overallFeedback,
    itemFeedback
  };
}
