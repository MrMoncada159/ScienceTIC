/**
 * LAB QUEST 2.5D — Datos y Reconocimiento Virtual de Gases (Fase 9)
 * Capa: Lógica Química / Análisis Cualitativo de Gases (Desacoplada de UI)
 *
 * Responsabilidades:
 * - Datos estructurados de comportamiento de gases frente a la llama / astilla incandescente.
 * - Distinción categórica entre gases combustibles (H₂) y gases incombustibles/extintores (CO₂).
 * - Detección de gases desprendidos en el recipiente.
 * - Advertencias pedagógicas de seguridad y prohibición estricta de instrucciones peligrosas en el mundo real.
 */

export const GAS_SAFETY_DISCLAIMER = Object.freeze({
  es: 'AVISO DE SEGURIDAD DIDÁCTICA Y SIMULACIÓN: Este simulador es exclusivamente virtual y pedagógico para la seguridad del usuario. Queda terminantemente prohibido intentar encender, confinar o manipular gases inflamables (como H₂) o mezclas reactivas fuera de instalaciones con campana de extracción certificada y supervisión docente acreditada.',
  en: 'STRICT SAFETY AND SIMULATION NOTICE: This simulator is strictly virtual and educational for safety. Never attempt to ignite, confine, or handle flammable gases (such as H2) or reactive mixtures outside professional research facilities with certified fume hoods and accredited academic supervision.'
});

export const GAS_PROFILES = Object.freeze({
  co2: Object.freeze({
    id: 'co2',
    formula: 'CO2',
    nameEs: 'Dióxido de carbono',
    nameEn: 'Carbon dioxide',
    combustible: false,
    supportsCombustion: false,
    behaviorType: 'extinguisher',
    splintTestOutcome: 'extinguished',
    visualEffect: 'flame_extinguished_instantly',
    resultTitleEs: 'Llama extinta inmediatamente (Gas incombustible / extintor)',
    resultTitleEn: 'Flame extinguished immediately (Non-combustible / fire-retardant gas)',
    explanationEs: 'El CO₂ es incombustible, no comburente y más denso que el aire. Al entrar en contacto con la llama o astilla virtual, desplaza el oxígeno circundante y sofoca la combustión de inmediato.',
    explanationEn: 'CO2 is non-combustible, does not support combustion, and is denser than air. Contact with the flame displaces ambient oxygen and immediately suffocates combustion.',
    limewaterObservationEs: 'Produce enturbiamiento blanquecino por precipitación de carbonato de calcio: Ca(OH)₂ + CO₂ → CaCO₃↓ + H₂O.',
    limewaterObservationEn: 'Yields milky white turbidity due to calcium carbonate precipitation: Ca(OH)₂ + CO₂ → CaCO₃↓ + H₂O.'
  }),

  h2: Object.freeze({
    id: 'h2',
    formula: 'H2',
    nameEs: 'Gas hidrógeno',
    nameEn: 'Hydrogen gas',
    combustible: true,
    supportsCombustion: false,
    behaviorType: 'flammable_pop',
    splintTestOutcome: 'pop_ignition',
    visualEffect: 'rapid_pop_micro_flash',
    resultTitleEs: 'Ignición virtual rápida con sonido sordo ("pop") y formación de micro-vapor',
    resultTitleEn: 'Rapid virtual ignition with soft "pop" and micro-vapor formation',
    explanationEs: 'El H₂ es un gas altamente inflamable. En presencia de una fuente de ignición virtual y oxígeno atmosférico, experimenta una combustión rápida exotérmica: 2H₂(g) + O₂(g) → 2H₂O(g).',
    explanationEn: 'Gaseous H2 is highly flammable. In the presence of a virtual ignition source and atmospheric oxygen, it undergoes rapid exothermic combustion: 2H2(g) + O2(g) → 2H2O(g).',
    limewaterObservationEs: 'No altera el agua de cal (permanece límpida).',
    limewaterObservationEn: 'Does not affect limewater (remains clear).'
  })
});

/**
 * Detecta qué gases están presentes o han sido desprendidos en el recipiente.
 * @param {object} vessel
 * @returns {Array<object>}
 */
export function resolveAvailableVesselGases(vessel) {
  if (!vessel || !Array.isArray(vessel.components) || vessel.components.length === 0) {
    return [];
  }

  const detected = [];
  for (const comp of vessel.components) {
    const isGasPhase = comp.physicalPhase === 'gas';
    const isGasId = comp.substanceId === 'co2' || comp.substanceId === 'h2';

    if (isGasPhase || isGasId) {
      const profile = GAS_PROFILES[comp.substanceId] || null;
      if (profile) {
        detected.push(Object.freeze({
          substanceId: comp.substanceId,
          formula: comp.formula || profile.formula,
          massG: Number(comp.addedMassG || comp.massG) || 0,
          volumeMl: Number(comp.occupiedVolumeMl || comp.volumeMl) || 0,
          profile
        }));
      }
    }
  }

  return detected;
}

/**
 * Evalúa la prueba virtual de la astilla/llama para un gas determinado.
 * @param {string} gasId
 * @returns {object}
 */
export function evaluateVirtualSplintTest(gasId) {
  const profile = GAS_PROFILES[gasId];
  if (!profile) {
    return Object.freeze({
      success: false,
      outcome: 'no_compatible_gas',
      reactionKind: 'no_compatible_gas',
      flammable: false,
      combustible: false,
      combustionSupporter: false,
      titleEs: 'Sin gas reactivo recolectado',
      titleEn: 'No reactive gas collected',
      messageEs: 'No hay gas compatible acumulado en el colector. La prueba virtual de llama requiere desprendimiento previo de gas.',
      messageEn: 'No compatible gas accumulated in collector. Virtual flame test requires prior gas evolution.',
      observationEs: 'Sin reacción observable con la astilla.',
      observationEn: 'No observable reaction with the splint.',
      visualEffect: 'none',
      disclaimer: GAS_SAFETY_DISCLAIMER
    });
  }

  const isH2 = profile.id === 'h2';
  const reactionKind = isH2 ? 'gas_flammable_pop' : 'gas_flame_extinguished';
  const observationEs = isH2
    ? 'El gas hidrógeno reacciona rápidamente con el oxígeno atmosférico ante la fuente de calor produciendo un sonido característico de detonación ("pop") y una micro-llama fugaz.'
    : 'El dióxido de carbono desplaza al oxígeno atmosférico y extingue de inmediato la llama o incandescencia de la astilla de madera.';
  const observationEn = isH2
    ? 'Hydrogen gas rapidly reacts with atmospheric oxygen near the heat source producing a characteristic "pop" sound and a fleeting micro-flame.'
    : 'Carbon dioxide displaces atmospheric oxygen and immediately extinguishes the flame or glowing wooden splint.';

  return Object.freeze({
    success: true,
    gasId: profile.id,
    formula: profile.formula,
    outcome: profile.splintTestOutcome,
    reactionKind,
    flammable: Boolean(profile.combustible),
    combustible: Boolean(profile.combustible),
    combustionSupporter: Boolean(profile.supportsCombustion),
    titleEs: profile.resultTitleEs,
    titleEn: profile.resultTitleEn,
    observationEs,
    observationEn,
    explanationEs: profile.explanationEs,
    explanationEn: profile.explanationEn,
    visualEffect: profile.visualEffect,
    disclaimer: GAS_SAFETY_DISCLAIMER
  });
}
