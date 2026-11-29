/**
 * LAB QUEST 2.5D — Registro y Contrato Común de Instrumentos de Laboratorio (Fase 9)
 * Capa: Estado de Mesa, Recipientes e Instrumentos (Desacoplada de UI)
 *
 * Responsabilidades:
 * - Especificación formal del contrato común que todo instrumento debe implementar.
 * - Validación estructural de los 5 instrumentos de la Fase 9:
 *   1. Sonda digital de pH (ph_meter).
 *   2. Cuentagotas de indicadores (indicator_dropper).
 *   3. Mechero Bunsen de calentamiento activo (bunsen_burner).
 *   4. Asa de ensayo a la llama con espectro de emisión (flame_tester).
 *   5. Campana colectora y prueba virtual de gases (gas_collector_tester).
 * - Ciclo de vida desacoplado: selección, validación contextual, ejecución de acciones y cancelación.
 */

import { resolveVesselFlameEmission, FLAME_TEST_EDUCATIONAL_DISCLAIMER } from '../chemistry/flameEmissionData.js';
import { resolveAvailableVesselGases, evaluateVirtualSplintTest, GAS_SAFETY_DISCLAIMER } from '../chemistry/gasTestingData.js';

export const INSTRUMENT_REQUIRED_FIELDS = Object.freeze([
  'id',
  'nameEs',
  'nameEn',
  'descriptionEs',
  'descriptionEn',
  'category',
  'usageConditions',
  'availableActions',
  'initialState',
  'validate',
  'execute',
  'cancel',
  'visualAssets',
  'educationalNotes',
  'testSpec'
]);

/**
 * Valida que un objeto de instrumento satisfaga el contrato común formal.
 * @param {object} inst
 * @returns {{ valid: boolean, errors: string[] }}
 */
export function validateInstrumentContract(inst) {
  const errors = [];
  if (!inst || typeof inst !== 'object') {
    return {
      valid: false,
      errors: ['El instrumento debe ser un objeto válido y no nulo.']
    };
  }

  for (const field of INSTRUMENT_REQUIRED_FIELDS) {
    if (!(field in inst) || inst[field] === undefined) {
      errors.push(`Campo requerido ausente o indefinido: ${field}`);
    }
  }

  if (typeof inst.validate !== 'function') {
    errors.push('El instrumento debe definir una función validate().');
  }
  if (typeof inst.execute !== 'function') {
    errors.push('El instrumento debe definir una función execute().');
  }
  if (typeof inst.cancel !== 'function') {
    errors.push('El instrumento debe definir una función cancel().');
  }
  if (!Array.isArray(inst.availableActions) || inst.availableActions.length === 0) {
    errors.push('El instrumento debe declarar un array availableActions con al menos una acción.');
  }

  return Object.freeze({
    valid: errors.length === 0,
    errors
  });
}

// ============================================================================
// DEFINICIONES FORMALES DE LOS 5 INSTRUMENTOS DE FASE 9
// ============================================================================

const PH_METER_INSTRUMENT = Object.freeze({
  id: 'ph_meter',
  nameEs: 'Sonda Digital de pH',
  nameEn: 'Digital pH Probe',
  descriptionEs: 'Sensor electroquímico sumergible con compensación térmica PT100 para lectura directa de pH y concentraciones [H⁺]/[OH⁻].',
  descriptionEn: 'Submersible electrochemical probe with PT100 thermal compensation for direct pH and [H⁺]/[OH⁻] reading.',
  category: 'sensor',
  usageConditions: Object.freeze({
    requiresAqueousMedium: true,
    requiresActiveVessel: true
  }),
  availableActions: Object.freeze(['immerse', 'read_telemetry', 'remove']),
  initialState: Object.freeze({
    immersed: false,
    lastReading: null
  }),

  validate(context) {
    const vessel = context?.vessel;
    if (!vessel || (Number(vessel.currentVolumeMl) || 0) <= 0) {
      return Object.freeze({
        valid: false,
        error: 'EMPTY_VESSEL_FOR_PH',
        messageEs: 'El recipiente está vacío. La sonda de pH requiere inmersión en medio acuoso.',
        messageEn: 'Vessel is empty. pH probe requires immersion in aqueous medium.'
      });
    }

    if (vessel.ph?.status === 'not_applicable' || vessel.physicalStateSummary === 'solid') {
      return Object.freeze({
        valid: false,
        error: 'NON_AQUEOUS_PH_ERROR',
        messageEs: 'La sonda requiere disolución acuosa líquida para ionización hidronio/hidroxilo.',
        messageEn: 'Probe requires liquid aqueous solution for hydronium/hydroxide ionization.'
      });
    }

    return Object.freeze({ valid: true });
  },

  execute(action, params = {}, context = {}) {
    const vessel = context.vessel;
    const currentState = context.instrumentState || this.initialState;

    if (action === 'immerse') {
      const check = this.validate(context);
      if (!check.valid) return { ok: false, errorCode: check.error, messageEs: check.messageEs, messageEn: check.messageEn };

      const reading = Object.freeze({
        ph: vessel.ph?.roundedValue ?? vessel.ph?.value ?? 7.0,
        status: vessel.ph?.status ?? 'active',
        hIonMolarity: vessel.ph?.hIonMolarity ?? 1e-7,
        ohIonMolarity: vessel.ph?.ohIonMolarity ?? 1e-7,
        temperatureC: vessel.temperatureC ?? 20.0,
        timestamp: Date.now()
      });

      return {
        ok: true,
        nextState: Object.freeze({ ...currentState, immersed: true, lastReading: reading }),
        events: ['PH_PROBE_IMMERSED', 'PH_TELEMETRY_READ'],
        messageEs: `Sonda sumergida en ${vessel.shortEs}. Lectura: pH ${(reading.ph).toFixed(2)} (${reading.status}).`,
        messageEn: `Probe immersed in ${vessel.shortEn}. Reading: pH ${(reading.ph).toFixed(2)} (${reading.status}).`
      };
    }

    if (action === 'read_telemetry') {
      if (!currentState.immersed) {
        return { ok: false, errorCode: 'PROBE_NOT_IMMERSED', messageEs: 'La sonda no está sumergida en la disolución.', messageEn: 'Probe is not immersed in solution.' };
      }

      const reading = Object.freeze({
        ph: vessel.ph?.roundedValue ?? vessel.ph?.value ?? 7.0,
        status: vessel.ph?.status ?? 'active',
        hIonMolarity: vessel.ph?.hIonMolarity ?? 1e-7,
        ohIonMolarity: vessel.ph?.ohIonMolarity ?? 1e-7,
        temperatureC: vessel.temperatureC ?? 20.0,
        timestamp: Date.now()
      });

      return {
        ok: true,
        nextState: Object.freeze({ ...currentState, lastReading: reading }),
        events: ['PH_TELEMETRY_READ'],
        messageEs: `Telemetría actualizada: pH ${(reading.ph).toFixed(2)} a ${(reading.temperatureC).toFixed(1)} °C.`,
        messageEn: `Telemetry updated: pH ${(reading.ph).toFixed(2)} at ${(reading.temperatureC).toFixed(1)} °C.`
      };
    }

    if (action === 'remove') {
      return {
        ok: true,
        nextState: Object.freeze({ ...currentState, immersed: false }),
        events: ['PH_PROBE_REMOVED'],
        messageEs: 'Sonda de pH retirada del recipiente.',
        messageEn: 'pH probe removed from vessel.'
      };
    }

    return { ok: false, errorCode: 'UNKNOWN_INSTRUMENT_ACTION', messageEs: 'Acción no soportada.', messageEn: 'Unsupported action.' };
  },

  cancel(context) {
    return Object.freeze({ ...this.initialState });
  },

  visualAssets: Object.freeze({
    icon: '🧪',
    svgType: 'digital_ph_probe',
    badgeText: 'pH-METRO'
  }),

  educationalNotes: Object.freeze({
    titleEs: 'Fundamento Electroquímico de la Medida de pH',
    titleEn: 'Electrochemical Principles of pH Measurement',
    textEs: 'El electrodo de vidrio responde a la actividad termodinámica del ion H⁺ frente a un electrodo de referencia interno de Ag/AgCl. La respuesta sigue la ecuación de Nernst: E = E° - (2.303 RT / F)·pH.',
    textEn: 'The glass electrode responds to the thermodynamic activity of H⁺ ions relative to an internal Ag/AgCl reference electrode, governed by the Nernst equation: E = E° - (2.303 RT / F)·pH.'
  }),

  testSpec: Object.freeze({ selfTestAvailable: true })
});

const INDICATOR_DROPPER_INSTRUMENT = Object.freeze({
  id: 'indicator_dropper',
  nameEs: 'Cuentagotas de Indicadores',
  nameEn: 'Indicator Dropper',
  descriptionEs: 'Pipeta dosificadora calibrada (1 gota ≈ 0.05 mL) para fenolftaleína o indicador universal de amplio espectro.',
  descriptionEn: 'Calibrated dropper pipette (1 drop ≈ 0.05 mL) for phenolphthalein or wide-range universal indicator.',
  category: 'dosing_tool',
  usageConditions: Object.freeze({
    requiresActiveVessel: true,
    requiresCapacityAvailable: true
  }),
  availableActions: Object.freeze(['dose_drops', 'select_indicator', 'rinse']),
  initialState: Object.freeze({
    selectedIndicatorId: 'phenolphthalein',
    dropsDosedTotal: 0
  }),

  validate(context) {
    const vessel = context?.vessel;
    if (!vessel) return Object.freeze({ valid: false, error: 'NO_VESSEL', messageEs: 'No hay recipiente activo.', messageEn: 'No active vessel.' });

    if ((Number(vessel.currentVolumeMl) || 0) >= vessel.maxCapacityMl) {
      return Object.freeze({
        valid: false,
        error: 'VESSEL_CAPACITY_EXCEEDED',
        messageEs: 'El recipiente está lleno a su capacidad máxima.',
        messageEn: 'Vessel is at maximum capacity.'
      });
    }

    return Object.freeze({ valid: true });
  },

  execute(action, params = {}, context = {}) {
    const vessel = context.vessel;
    const currentState = context.instrumentState || this.initialState;

    if (action === 'select_indicator') {
      const indId = params.indicatorId === 'universal_indicator' ? 'universal_indicator' : 'phenolphthalein';
      return {
        ok: true,
        nextState: Object.freeze({ ...currentState, selectedIndicatorId: indId }),
        events: ['INDICATOR_SELECTED'],
        messageEs: `Indicador seleccionado: ${indId === 'universal_indicator' ? 'Indicador Universal' : 'Fenolftaleína'}.`,
        messageEn: `Selected indicator: ${indId === 'universal_indicator' ? 'Universal Indicator' : 'Phenolphthalein'}.`
      };
    }

    if (action === 'dose_drops') {
      const check = this.validate(context);
      if (!check.valid) return { ok: false, errorCode: check.error, messageEs: check.messageEs, messageEn: check.messageEn };

      const indId = params.indicatorId || currentState.selectedIndicatorId;
      const drops = Math.max(1, Math.min(10, Number(params.drops) || 1));
      const presentationId = indId === 'universal_indicator' ? 'universal_indicator_dropper' : 'phenolphthalein_dropper';

      return {
        ok: true,
        effects: [
          {
            type: 'add_substance',
            payload: {
              vesselId: vessel.id,
              substanceId: indId,
              presentationId,
              amount: String(drops),
              unit: 'drops'
            }
          }
        ],
        nextState: Object.freeze({
          ...currentState,
          selectedIndicatorId: indId,
          dropsDosedTotal: currentState.dropsDosedTotal + drops
        }),
        events: ['INDICATOR_DROPS_ADDED', 'COLOR_SHIFT_TRIGGERED'],
        messageEs: `Dosificadas ${drops} gota(s) de ${indId === 'universal_indicator' ? 'Indicador Universal' : 'Fenolftaleína'} en ${vessel.shortEs}.`,
        messageEn: `Dosed ${drops} drop(s) of ${indId === 'universal_indicator' ? 'Universal Indicator' : 'Phenolphthalein'} into ${vessel.shortEn}.`
      };
    }

    if (action === 'rinse') {
      return {
        ok: true,
        nextState: Object.freeze({ ...currentState, dropsDosedTotal: 0 }),
        events: ['DROPPER_RINSED'],
        messageEs: 'Cuentagotas enjuagado con agua destilada.',
        messageEn: 'Dropper rinsed with distilled water.'
      };
    }

    return { ok: false, errorCode: 'UNKNOWN_INSTRUMENT_ACTION', messageEs: 'Acción no soportada.', messageEn: 'Unsupported action.' };
  },

  cancel(context) {
    return Object.freeze({ ...this.initialState });
  },

  visualAssets: Object.freeze({
    icon: '💧',
    svgType: 'calibrated_dropper',
    badgeText: 'CUENTAGOTAS'
  }),

  educationalNotes: Object.freeze({
    titleEs: 'Equilibrio Químico de Indicadores Ácido-Base',
    titleEn: 'Chemical Equilibrium of Acid-Base Indicators',
    textEs: 'Los indicadores son ácidos orgánicos débiles HIn que viran de color al transformarse en su base conjugada In⁻ según el equilibrio HIn ⇌ H⁺ + In⁻ (pH = pKa ± 1).',
    textEn: 'Indicators are weak organic acids HIn changing color upon converting to conjugate base In⁻ per the equilibrium HIn ⇌ H⁺ + In⁻ (pH = pKa ± 1).'
  }),

  testSpec: Object.freeze({ selfTestAvailable: true })
});

const BUNSEN_BURNER_INSTRUMENT = Object.freeze({
  id: 'bunsen_burner',
  nameEs: 'Mechero Bunsen',
  nameEn: 'Bunsen Burner',
  descriptionEs: 'Fuente de calor regulable con collarín de admisión de aire para llama luminosa (~400 °C) o azul no luminosa (~900 °C).',
  descriptionEn: 'Regulated heat source with air intake collar for luminous flame (~400 °C) or non-luminous blue flame (~900 °C).',
  category: 'thermal_source',
  usageConditions: Object.freeze({
    requiresActiveVessel: true,
    maxPermissibleTempC: 150.0
  }),
  availableActions: Object.freeze(['ignite', 'set_flame_mode', 'heat_vessel', 'extinguish']),
  initialState: Object.freeze({
    ignited: false,
    flameMode: 'off', // 'off' | 'luminous' | 'non_luminous'
    flameTempC: 0
  }),

  validate(context) {
    const vessel = context?.vessel;
    if (!vessel) return Object.freeze({ valid: false, error: 'NO_VESSEL', messageEs: 'No hay recipiente en el soporte de calentamiento.', messageEn: 'No vessel on heating stand.' });

    if ((vessel.temperatureC || 20) >= 150.0) {
      return Object.freeze({
        valid: false,
        error: 'MAX_TEMP_REACHED',
        messageEs: 'Temperatura máxima de simulación alcanzada (150 °C).',
        messageEn: 'Maximum simulation temperature reached (150 °C).'
      });
    }

    return Object.freeze({ valid: true });
  },

  execute(action, params = {}, context = {}) {
    const vessel = context.vessel;
    const currentState = context.instrumentState || this.initialState;

    if (action === 'ignite') {
      const mode = params.flameMode === 'luminous' ? 'luminous' : 'non_luminous';
      const flameTemp = mode === 'luminous' ? 450 : 950;
      return {
        ok: true,
        nextState: Object.freeze({
          ignited: true,
          flameMode: mode,
          flameTempC: flameTemp
        }),
        events: ['BUNSEN_IGNITED', 'FLAME_MODE_CHANGED'],
        messageEs: `Mechero Bunsen encendido en llama ${mode === 'luminous' ? 'luminosa amarilla (~450 °C)' : 'azul no luminosa (~950 °C)'}.`,
        messageEn: `Bunsen burner ignited with ${mode === 'luminous' ? 'luminous yellow flame (~450 °C)' : 'non-luminous blue flame (~950 °C)'}.`
      };
    }

    if (action === 'set_flame_mode') {
      if (!currentState.ignited) {
        return { ok: false, errorCode: 'BURNER_NOT_IGNITED', messageEs: 'El mechero está apagado. Enciéndelo primero.', messageEn: 'Burner is off. Ignite first.' };
      }

      const mode = params.flameMode === 'luminous' ? 'luminous' : 'non_luminous';
      const flameTemp = mode === 'luminous' ? 450 : 950;
      return {
        ok: true,
        nextState: Object.freeze({ ...currentState, flameMode: mode, flameTempC: flameTemp }),
        events: ['FLAME_MODE_CHANGED'],
        messageEs: `Llama del mechero ajustada a ${mode === 'luminous' ? 'luminosa (aire cerrado)' : 'azul no luminosa (aire abierto)'}.`,
        messageEn: `Burner flame set to ${mode === 'luminous' ? 'luminous (air closed)' : 'non-luminous blue (air open)'}.`
      };
    }

    if (action === 'heat_vessel') {
      if (!currentState.ignited) {
        return { ok: false, errorCode: 'BURNER_NOT_IGNITED', messageEs: 'El mechero debe estar encendido para calentar el recipiente.', messageEn: 'Burner must be ignited to heat vessel.' };
      }

      const check = this.validate(context);
      if (!check.valid) return { ok: false, errorCode: check.error, messageEs: check.messageEs, messageEn: check.messageEn };

      const stepC = Number(params.stepCelsius) || (currentState.flameMode === 'non_luminous' ? 15.0 : 5.0);
      const currentTemp = vessel.temperatureC ?? 20.0;
      const targetTemp = Math.min(150.0, currentTemp + stepC);

      return {
        ok: true,
        effects: [
          {
            type: 'set_temperature',
            targetTemp,
            reason: 'calentamiento_mechero_bunsen'
          }
        ],
        nextState: currentState,
        events: ['VESSEL_HEATED_BY_BUNSEN'],
        messageEs: `Calentando ${vessel.shortEs} con mechero Bunsen: ${currentTemp.toFixed(1)} °C → ${targetTemp.toFixed(1)} °C.`,
        messageEn: `Heating ${vessel.shortEn} with Bunsen burner: ${currentTemp.toFixed(1)} °C → ${targetTemp.toFixed(1)} °C.`
      };
    }

    if (action === 'extinguish') {
      return {
        ok: true,
        nextState: Object.freeze({ ignited: false, flameMode: 'off', flameTempC: 0 }),
        events: ['BUNSEN_EXTINGUISHED'],
        messageEs: 'Mechero Bunsen apagado.',
        messageEn: 'Bunsen burner extinguished.'
      };
    }

    return { ok: false, errorCode: 'UNKNOWN_INSTRUMENT_ACTION', messageEs: 'Acción no soportada.', messageEn: 'Unsupported action.' };
  },

  cancel(context) {
    return Object.freeze({ ...this.initialState });
  },

  visualAssets: Object.freeze({
    icon: '🔥',
    svgType: 'bunsen_burner_metal',
    badgeText: 'MECHERO'
  }),

  educationalNotes: Object.freeze({
    titleEs: 'Combustión y Entrada de Aire en el Mechero Bunsen',
    titleEn: 'Combustion and Air Intake in the Bunsen Burner',
    textEs: 'Con la entrada de aire abierta, la combustión del gas es completa (CH₄ + 2O₂ → CO₂ + 2H₂O) produciendo una llama azul oxidante muy caliente y limpia sin depósito de hollín.',
    textEn: 'With air vents open, complete gas combustion (CH₄ + 2O₂ → CO₂ + 2H₂O) yields a clean, very hot non-luminous blue flame without soot deposit.'
  }),

  testSpec: Object.freeze({ selfTestAvailable: true })
});

const FLAME_TESTER_INSTRUMENT = Object.freeze({
  id: 'flame_tester',
  nameEs: 'Asa de Ensayo a la Llama',
  nameEn: 'Flame Test Wire Loop',
  descriptionEs: 'Asa de platino/nicrom para introducir micro-muestras de cationes en la zona no luminosa del mechero Bunsen y observar emisión atómica.',
  descriptionEn: 'Platinum/nichrome wire loop to introduce micro-samples of cations into non-luminous Bunsen flame to observe atomic emission.',
  category: 'spectroscopy_tool',
  usageConditions: Object.freeze({
    requiresIgnitedBunsen: true,
    requiresNonLuminousFlame: true,
    requiresLoadedLoop: true
  }),
  availableActions: Object.freeze(['dip_loop', 'burn_sample', 'clean_loop']),
  initialState: Object.freeze({
    loopLoaded: false,
    loadedSampleSource: null,
    emissionResult: null
  }),

  validate(context) {
    const burnerState = context?.instrumentsState?.bunsen_burner;
    if (!burnerState || !burnerState.ignited) {
      return Object.freeze({
        valid: false,
        error: 'BUNSEN_NOT_IGNITED',
        messageEs: 'El mechero Bunsen debe estar encendido para realizar el ensayo a la llama.',
        messageEn: 'Bunsen burner must be ignited to perform the flame test.'
      });
    }

    if (burnerState.flameMode === 'luminous') {
      return Object.freeze({
        valid: false,
        error: 'LUMINOUS_FLAME_UNSUITABLE',
        messageEs: 'La llama luminosa amarilla contiene partículas de hollín incandescente que enmascaran el espectro. Abre el collarín del mechero para obtener llama azul no luminosa.',
        messageEn: 'Luminous yellow flame has glowing soot particles masking the spectrum. Open burner collar to get non-luminous blue flame.'
      });
    }

    return Object.freeze({ valid: true });
  },

  execute(action, params = {}, context = {}) {
    const vessel = context.vessel;
    const currentState = context.instrumentState || this.initialState;

    if (action === 'dip_loop') {
      if (!vessel || (Number(vessel.currentVolumeMl) || 0) <= 0 && (Number(vessel.totalMassG) || 0) <= 0) {
        return { ok: false, errorCode: 'EMPTY_VESSEL_FOR_LOOP', messageEs: 'El recipiente está vacío. No hay muestra para impregnar el asa.', messageEn: 'Vessel is empty. No sample to load on loop.' };
      }

      return {
        ok: true,
        nextState: Object.freeze({
          ...currentState,
          loopLoaded: true,
          loadedSampleSource: vessel.shortEs,
          emissionResult: null
        }),
        events: ['SAMPLE_LOADED_ON_LOOP'],
        messageEs: `Asa de platino impregnada con muestra de ${vessel.shortEs}. Lista para introducir a la llama.`,
        messageEn: `Platinum loop dipped in sample from ${vessel.shortEn}. Ready to introduce to flame.`
      };
    }

    if (action === 'burn_sample') {
      if (!currentState.loopLoaded) {
        return { ok: false, errorCode: 'LOOP_NOT_LOADED', messageEs: 'El asa está limpia. Impregna el asa en una disolución o sal antes de introducirla a la llama.', messageEn: 'Loop is clean. Dip loop in solution or salt before flame introduction.' };
      }

      const check = this.validate(context);
      if (!check.valid) return { ok: false, errorCode: check.error, messageEs: check.messageEs, messageEn: check.messageEn };

      const emissionProfile = resolveVesselFlameEmission(vessel);

      const emissionResult = Object.freeze({
        diagnostic: emissionProfile.diagnostic,
        cationSymbol: emissionProfile.cationSymbol,
        elementNameEs: emissionProfile.elementNameEs,
        elementNameEn: emissionProfile.elementNameEn,
        colorHex: emissionProfile.colorHex,
        wavelengthNm: emissionProfile.wavelengthNm,
        spectrumLabelEs: emissionProfile.spectrumLabelEs,
        spectrumLabelEn: emissionProfile.spectrumLabelEn,
        descriptionEs: emissionProfile.descriptionEs,
        descriptionEn: emissionProfile.descriptionEn,
        disclaimer: FLAME_TEST_EDUCATIONAL_DISCLAIMER
      });

      return {
        ok: true,
        nextState: Object.freeze({
          ...currentState,
          emissionResult
        }),
        events: ['FLAME_TEST_OBSERVED'],
        messageEs: emissionProfile.diagnostic
          ? `Ensayo de llama: color ${emissionProfile.colorHex} (${emissionProfile.spectrumLabelEs}) debido al catión ${emissionProfile.cationSymbol}.`
          : 'Ensayo de llama: no se observa coloración diagnóstica en el espectro visible.',
        messageEn: emissionProfile.diagnostic
          ? `Flame test: color ${emissionProfile.colorHex} (${emissionProfile.spectrumLabelEn}) from ${emissionProfile.cationSymbol} cation.`
          : 'Flame test: no visible diagnostic color observed.'
      };
    }

    if (action === 'clean_loop') {
      return {
        ok: true,
        nextState: Object.freeze({ loopLoaded: false, loadedSampleSource: null, emissionResult: null }),
        events: ['LOOP_CLEANED'],
        messageEs: 'Asa sumergida en HCl concentrado y calcinada al rojo (limpieza completa).',
        messageEn: 'Loop dipped in conc. HCl and burned red-hot (thoroughly cleaned).'
      };
    }

    return { ok: false, errorCode: 'UNKNOWN_INSTRUMENT_ACTION', messageEs: 'Acción no soportada.', messageEn: 'Unsupported action.' };
  },

  cancel(context) {
    return Object.freeze({ ...this.initialState });
  },

  visualAssets: Object.freeze({
    icon: '✨',
    svgType: 'flame_test_loop',
    badgeText: 'ENSAYO LLAMA'
  }),

  educationalNotes: Object.freeze({
    titleEs: 'Emisión Atómica Cuántica vs Combustión',
    titleEn: 'Quantum Atomic Emission vs Combustion',
    textEs: FLAME_TEST_EDUCATIONAL_DISCLAIMER.es,
    textEn: FLAME_TEST_EDUCATIONAL_DISCLAIMER.en
  }),

  testSpec: Object.freeze({ selfTestAvailable: true })
});

const GAS_COLLECTOR_TESTER_INSTRUMENT = Object.freeze({
  id: 'gas_collector_tester',
  nameEs: 'Campana Colectora y Prueba de Gases',
  nameEn: 'Gas Trap & Identification Test',
  descriptionEs: 'Dispositivo de captación de gases desprendidos con campana de vidrio y prueba virtual con astilla incandescente/llama.',
  descriptionEn: 'Evolved gas collection apparatus with glass trap and virtual splint/flame identification test.',
  category: 'gas_analysis_tool',
  usageConditions: Object.freeze({
    requiresGasEvolved: true
  }),
  availableActions: Object.freeze(['trap_gas', 'virtual_splint_test', 'vent_gas']),
  initialState: Object.freeze({
    trappedGasId: null,
    trappedGasFormula: null,
    splintTestResult: null
  }),

  validate(context) {
    const vessel = context?.vessel;
    if (!vessel) return Object.freeze({ valid: false, error: 'NO_VESSEL', messageEs: 'No hay recipiente activo.', messageEn: 'No active vessel.' });

    const availableGases = resolveAvailableVesselGases(vessel);
    if (availableGases.length === 0) {
      return Object.freeze({
        valid: false,
        error: 'NO_GAS_EVOLVED',
        messageEs: 'No se detecta gas desprendido en el recipiente activo. Realiza primero una reacción generadora de gas (ej. HCl + NaHCO₃ para CO₂ o Zn + HCl para H₂).',
        messageEn: 'No gas evolution detected in active vessel. Perform a gas-generating reaction first (e.g. HCl + NaHCO3 for CO2 or Zn + HCl for H2).'
      });
    }

    return Object.freeze({ valid: true, gases: availableGases });
  },

  execute(action, params = {}, context = {}) {
    const currentState = context.instrumentState || this.initialState;

    if (action === 'trap_gas') {
      const check = this.validate(context);
      if (!check.valid) return { ok: false, errorCode: check.error, messageEs: check.messageEs, messageEn: check.messageEn };

      const gasObj = check.gases[0];
      return {
        ok: true,
        nextState: Object.freeze({
          trappedGasId: gasObj.substanceId,
          trappedGasFormula: gasObj.formula,
          splintTestResult: null
        }),
        events: ['GAS_TRAPPED'],
        messageEs: `Gas ${gasObj.formula} capturado con éxito en la campana colectora invertida.`,
        messageEn: `Gas ${gasObj.formula} successfully captured in inverted gas trap.`
      };
    }

    if (action === 'virtual_splint_test') {
      if (!currentState.trappedGasId) {
        return { ok: false, errorCode: 'NO_TRAPPED_GAS', messageEs: 'No hay gas recolectado en la campana. Captura un gas antes de la prueba virtual.', messageEn: 'No gas collected in trap. Capture gas before virtual test.' };
      }

      const evalRes = evaluateVirtualSplintTest(currentState.trappedGasId);

      return {
        ok: true,
        nextState: Object.freeze({
          ...currentState,
          splintTestResult: evalRes
        }),
        events: ['VIRTUAL_SPLINT_TEST_EXECUTED'],
        messageEs: `Prueba virtual de llama: ${evalRes.titleEs}`,
        messageEn: `Virtual flame test: ${evalRes.titleEn}`
      };
    }

    if (action === 'vent_gas') {
      return {
        ok: true,
        nextState: Object.freeze({ trappedGasId: null, trappedGasFormula: null, splintTestResult: null }),
        events: ['GAS_VENTED'],
        messageEs: 'Campana purgada. Gas evacuado hacia la atmósfera virtual.',
        messageEn: 'Trap purged. Gas vented to virtual atmosphere.'
      };
    }

    return { ok: false, errorCode: 'UNKNOWN_INSTRUMENT_ACTION', messageEs: 'Acción no soportada.', messageEn: 'Unsupported action.' };
  },

  cancel(context) {
    return Object.freeze({ ...this.initialState });
  },

  visualAssets: Object.freeze({
    icon: '💨',
    svgType: 'gas_collector_trap',
    badgeText: 'PRUEBA GASES'
  }),

  educationalNotes: Object.freeze({
    titleEs: 'Reconocimiento Didáctico de Gases y Seguridad',
    titleEn: 'Educational Gas Identification and Safety',
    textEs: GAS_SAFETY_DISCLAIMER.es,
    textEn: GAS_SAFETY_DISCLAIMER.en
  }),

  testSpec: Object.freeze({ selfTestAvailable: true })
});

// ============================================================================
// REGISTRO CENTRAL DE INSTRUMENTOS
// ============================================================================

export const REGISTERED_INSTRUMENTS = Object.freeze({
  ph_meter: PH_METER_INSTRUMENT,
  indicator_dropper: INDICATOR_DROPPER_INSTRUMENT,
  bunsen_burner: BUNSEN_BURNER_INSTRUMENT,
  flame_tester: FLAME_TESTER_INSTRUMENT,
  gas_collector_tester: GAS_COLLECTOR_TESTER_INSTRUMENT
});

/**
 * Obtiene la definición verificada de un instrumento por su ID.
 * @param {string} instrumentId
 * @returns {object|null}
 */
export function getInstrumentDefinition(instrumentId) {
  return REGISTERED_INSTRUMENTS[instrumentId] || null;
}

/**
 * Lista todos los instrumentos registrados que satisfacen el contrato común.
 * @returns {Array<object>}
 */
export function listRegisteredInstruments() {
  return Object.values(REGISTERED_INSTRUMENTS);
}

/**
 * Crea el estado inicial por defecto para todos los instrumentos.
 * @returns {object}
 */
export function createInitialInstrumentsState() {
  const state = {};
  for (const [id, def] of Object.entries(REGISTERED_INSTRUMENTS)) {
    state[id] = Object.freeze({ ...def.initialState });
  }
  return Object.freeze(state);
}
