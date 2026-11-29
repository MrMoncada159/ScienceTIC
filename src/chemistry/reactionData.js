/**
 * LAB QUEST 2.5D — Initial Verified Reaction Ruleset (Fase 5)
 * Capa: Datos Configurables del Motor de Reacciones (Desacoplado de la UI)
 *
 * Conjunto inicial pequeño y verificable. Cada regla declara: ID y versión, reactivos y
 * productos con coeficientes, condiciones de activación, tipo, ecuación iónica neta,
 * fases, observables, requisitos cuantitativos, fuente bibliográfica, nivel de confianza,
 * estado de verificación y supuestos/limitaciones del modelo.
 *
 * Las ecuaciones de texto NO se almacenan: se generan a partir de los datos estructurados
 * (`formatEquation`) para que el texto mostrado y la estequiometría nunca diverjan.
 */

export const REACTION_RULESET_VERSION = '1.1.0-phase13';

const AQUEOUS_STANDARD_CONDITIONS = Object.freeze({
  temperatureC: Object.freeze({ min: 0, max: 100 }),
  pressureAtm: Object.freeze({ min: 0.5, max: 2.0 }),
  requiresAqueousMedium: true,
  catalyst: null,
  pHRange: null
});

const STANDARD_QUANTITATIVE = Object.freeze({
  minimumMolesPerReactant: 1e-6,
  maxFiringsPerEvaluation: 1
});

const WATER_SOLVENT_PRODUCT = Object.freeze({
  substanceId: 'h2o',
  formula: 'H2O',
  equationPhase: 'l',
  resultPhase: 'liquid',
  fate: 'solvent',
  nameEs: 'Agua destilada',
  nameEn: 'Distilled Water',
  presentationId: 'h2o_liquid',
  labelEs: 'Líquido puro desionizado (Frasco lavador)',
  labelEn: 'Deionized pure liquid (Wash bottle)',
  appearanceHex: '#8AB8CE',
  densityGPerMl: 0.9982
});

export const INITIAL_REACTION_RULES = Object.freeze([
  {
    id: 'rxn_neutralization_hcl_naoh',
    version: '1.0.0',
    reactionType: 'neutralization',
    priority: 100,
    names: {
      es: 'Neutralización ácido fuerte – base fuerte (HCl + NaOH)',
      en: 'Strong acid – strong base neutralization (HCl + NaOH)'
    },
    reactants: [
      { substanceId: 'hcl', formula: 'HCl', coefficient: 1, acceptedPhases: ['aqueous'], equationPhase: 'aq' },
      { substanceId: 'naoh', formula: 'NaOH', coefficient: 1, acceptedPhases: ['aqueous', 'solid'], equationPhase: 'aq' }
    ],
    products: [
      {
        substanceId: 'nacl', formula: 'NaCl', coefficient: 1, equationPhase: 'aq', resultPhase: 'aqueous', fate: 'dissolved',
        nameEs: 'Cloruro de sodio', nameEn: 'Sodium Chloride',
        presentationId: 'rxn_nacl_aq', labelEs: 'NaCl disuelto (producto de reacción)', labelEn: 'Dissolved NaCl (reaction product)',
        appearanceHex: '#F4EFE6'
      },
      { ...WATER_SOLVENT_PRODUCT, coefficient: 1 }
    ],
    netIonic: {
      reactants: [
        { formula: 'H', charge: 1, coefficient: 1, equationPhase: 'aq' },
        { formula: 'OH', charge: -1, coefficient: 1, equationPhase: 'aq' }
      ],
      products: [
        { formula: 'H2O', charge: 0, coefficient: 1, equationPhase: 'l' }
      ]
    },
    conditions: AQUEOUS_STANDARD_CONDITIONS,
    observables: [
      {
        type: 'heat_release',
        descriptionEs: 'Reacción exotérmica sin cambio de color visible (disolución incolora).',
        descriptionEn: 'Exothermic reaction without visible color change (colorless solution).',
        enthalpyKJPerMolWater: -55.84,
        status: 'calculated',
        noteEs: 'ΔH° calculado con ΔfH° (H₂O(l) −285.83; OH⁻(aq) −229.99 kJ/mol). Variación de temperatura evaluada en Fase 8.',
        noteEn: 'ΔH° computed from ΔfH° (H₂O(l) −285.83; OH⁻(aq) −229.99 kJ/mol). Temperature change evaluated in Phase 8.'
      }
    ],
    quantitative: STANDARD_QUANTITATIVE,
    sourceRecord: {
      sourceName: 'NBS Tables of Chemical Thermodynamic Properties / Atkins & de Paula, Physical Chemistry',
      versionOrDate: 'J. Phys. Chem. Ref. Data 11 Suppl. 2 (1982) / 11th Ed. (2018)',
      referenceId: 'H⁺(aq) + OH⁻(aq) → H₂O(l); ΔH° = −55.84 kJ/mol',
      notesEs: 'Estequiometría 1:1 de ácido monoprótico fuerte con base monohidroxílica fuerte.',
      notesEn: '1:1 stoichiometry of strong monoprotic acid with strong monohydroxide base.'
    },
    verificationStatus: 'verified',
    confidence: 'high',
    assumptionsEs: [
      'Disociación completa de HCl y NaOH en disolución acuosa diluida.',
      'El NaOH sólido se considera disuelto si existe medio acuoso (saturación evaluada en Fase 8).',
      'El volumen de la disolución se considera aditivo; los solutos formados no añaden volumen.'
    ],
    assumptionsEn: [
      'Complete dissociation of HCl and NaOH in dilute aqueous solution.',
      'Solid NaOH is assumed dissolved when an aqueous medium exists (saturation evaluated in Phase 8).',
      'Solution volume is treated as additive; formed solutes add no volume.'
    ]
  },

  {
    id: 'rxn_neutralization_h2so4_naoh',
    version: '1.0.0',
    reactionType: 'neutralization',
    priority: 100,
    names: {
      es: 'Neutralización ácido diprótico – base fuerte (H₂SO₄ + 2 NaOH)',
      en: 'Diprotic acid – strong base neutralization (H₂SO₄ + 2 NaOH)'
    },
    reactants: [
      { substanceId: 'h2so4', formula: 'H2SO4', coefficient: 1, acceptedPhases: ['aqueous'], equationPhase: 'aq' },
      { substanceId: 'naoh', formula: 'NaOH', coefficient: 2, acceptedPhases: ['aqueous', 'solid'], equationPhase: 'aq' }
    ],
    products: [
      {
        substanceId: 'na2so4', formula: 'Na2SO4', coefficient: 1, equationPhase: 'aq', resultPhase: 'aqueous', fate: 'dissolved',
        nameEs: 'Sulfato de sodio', nameEn: 'Sodium Sulfate',
        presentationId: 'rxn_na2so4_aq', labelEs: 'Na₂SO₄ disuelto (producto de reacción)', labelEn: 'Dissolved Na₂SO₄ (reaction product)',
        appearanceHex: '#F4EFE6'
      },
      { ...WATER_SOLVENT_PRODUCT, coefficient: 2 }
    ],
    netIonic: {
      reactants: [
        { formula: 'H', charge: 1, coefficient: 2, equationPhase: 'aq' },
        { formula: 'OH', charge: -1, coefficient: 2, equationPhase: 'aq' }
      ],
      products: [
        { formula: 'H2O', charge: 0, coefficient: 2, equationPhase: 'l' }
      ]
    },
    conditions: AQUEOUS_STANDARD_CONDITIONS,
    observables: [
      {
        type: 'heat_release',
        descriptionEs: 'Reacción exotérmica sin cambio de color visible.',
        descriptionEn: 'Exothermic reaction without visible color change.',
        enthalpyKJPerMolWater: -55.84,
        status: 'didactic_approximation',
        noteEs: 'Se aplica el ΔH° de H⁺ + OH⁻ por mol de agua; la entalpía de la 2.ª disociación de HSO₄⁻ no se modela.',
        noteEn: 'H⁺ + OH⁻ ΔH° per mol water applied; HSO₄⁻ second-dissociation enthalpy not modeled.'
      }
    ],
    quantitative: STANDARD_QUANTITATIVE,
    sourceRecord: {
      sourceName: 'Harris, D. C. — Quantitative Chemical Analysis',
      versionOrDate: '9th Ed. (2015)',
      referenceId: 'H₂SO₄: pKa₂ (HSO₄⁻) = 1.99 a 25 °C',
      notesEs: 'Neutralización completa con 2 equivalentes de base fuerte.',
      notesEn: 'Complete neutralization with 2 equivalents of strong base.'
    },
    verificationStatus: 'verified',
    confidence: 'high',
    assumptionsEs: [
      'Ambos protones se neutralizan estequiométricamente; la especiación HSO₄⁻/SO₄²⁻ con base insuficiente se evaluará en Fase 8.',
      'El volumen de la disolución se considera aditivo; los solutos formados no añaden volumen.'
    ],
    assumptionsEn: [
      'Both protons are neutralized stoichiometrically; HSO₄⁻/SO₄²⁻ speciation with insufficient base is evaluated in Phase 8.',
      'Solution volume is treated as additive; formed solutes add no volume.'
    ]
  },

  {
    id: 'rxn_precipitation_agno3_nacl',
    version: '1.0.0',
    reactionType: 'precipitation',
    priority: 90,
    names: {
      es: 'Precipitación de cloruro de plata (AgNO₃ + NaCl)',
      en: 'Silver chloride precipitation (AgNO₃ + NaCl)'
    },
    reactants: [
      { substanceId: 'agno3', formula: 'AgNO3', coefficient: 1, acceptedPhases: ['aqueous', 'solid'], equationPhase: 'aq' },
      { substanceId: 'nacl', formula: 'NaCl', coefficient: 1, acceptedPhases: ['aqueous', 'solid'], equationPhase: 'aq' }
    ],
    products: [
      {
        substanceId: 'agcl', formula: 'AgCl', coefficient: 1, equationPhase: 's', resultPhase: 'solid', fate: 'precipitate',
        nameEs: 'Cloruro de plata', nameEn: 'Silver Chloride',
        presentationId: 'rxn_agcl_s', labelEs: 'Precipitado blanco cuajoso de AgCl', labelEn: 'White curdy AgCl precipitate',
        appearanceHex: '#F4EFE6',
        densityGPerMl: 5.56
      },
      {
        substanceId: 'nano3', formula: 'NaNO3', coefficient: 1, equationPhase: 'aq', resultPhase: 'aqueous', fate: 'dissolved',
        nameEs: 'Nitrato de sodio', nameEn: 'Sodium Nitrate',
        presentationId: 'rxn_nano3_aq', labelEs: 'NaNO₃ disuelto (producto de reacción)', labelEn: 'Dissolved NaNO₃ (reaction product)',
        appearanceHex: '#F4EFE6'
      }
    ],
    netIonic: {
      reactants: [
        { formula: 'Ag', charge: 1, coefficient: 1, equationPhase: 'aq' },
        { formula: 'Cl', charge: -1, coefficient: 1, equationPhase: 'aq' }
      ],
      products: [
        { formula: 'AgCl', charge: 0, coefficient: 1, equationPhase: 's', fate: 'precipitate' }
      ]
    },
    conditions: AQUEOUS_STANDARD_CONDITIONS,
    observables: [
      {
        type: 'precipitate',
        colorHex: '#F4EFE6',
        descriptionEs: 'Formación inmediata de precipitado blanco cuajoso de AgCl.',
        descriptionEn: 'Immediate formation of a white curdy AgCl precipitate.',
        status: 'verified',
        noteEs: 'Kps(AgCl) = 1.77×10⁻¹⁰ a 25 °C. El oscurecimiento fotoquímico no se modela.',
        noteEn: 'Ksp(AgCl) = 1.77×10⁻¹⁰ at 25 °C. Photochemical darkening is not modeled.'
      }
    ],
    quantitative: STANDARD_QUANTITATIVE,
    sourceRecord: {
      sourceName: 'Vogel’s Qualitative Inorganic Analysis / CRC Handbook of Chemistry and Physics',
      versionOrDate: '7th Ed. (1996) / 104th Ed. (2023)',
      referenceId: 'Kps AgCl = 1.77×10⁻¹⁰ (25 °C); densidad AgCl = 5.56 g/cm³',
      notesEs: 'Ensayo clásico de identificación de cloruros con nitrato de plata.',
      notesEn: 'Classic chloride identification test with silver nitrate.'
    },
    verificationStatus: 'verified',
    confidence: 'high',
    assumptionsEs: [
      'Precipitación cuantitativa: la fracción residual disuelta según Kps se ignora hasta la Fase 8.',
      'Los reactivos sólidos se consideran disueltos si existe medio acuoso (saturación evaluada en Fase 8).'
    ],
    assumptionsEn: [
      'Quantitative precipitation: residual dissolved fraction from Ksp is ignored until Phase 8.',
      'Solid reagents are assumed dissolved when an aqueous medium exists (saturation evaluated in Phase 8).'
    ]
  },

  {
    id: 'rxn_acid_carbonate_hcl_nahco3',
    version: '1.0.0',
    reactionType: 'acid_carbonate',
    priority: 80,
    names: {
      es: 'Ácido + hidrogenocarbonato con efervescencia (HCl + NaHCO₃)',
      en: 'Acid + hydrogen carbonate with effervescence (HCl + NaHCO₃)'
    },
    reactants: [
      { substanceId: 'hcl', formula: 'HCl', coefficient: 1, acceptedPhases: ['aqueous'], equationPhase: 'aq' },
      { substanceId: 'nahco3', formula: 'NaHCO3', coefficient: 1, acceptedPhases: ['aqueous', 'solid'], equationPhase: 'aq' }
    ],
    products: [
      {
        substanceId: 'nacl', formula: 'NaCl', coefficient: 1, equationPhase: 'aq', resultPhase: 'aqueous', fate: 'dissolved',
        nameEs: 'Cloruro de sodio', nameEn: 'Sodium Chloride',
        presentationId: 'rxn_nacl_aq', labelEs: 'NaCl disuelto (producto de reacción)', labelEn: 'Dissolved NaCl (reaction product)',
        appearanceHex: '#F4EFE6'
      },
      { ...WATER_SOLVENT_PRODUCT, coefficient: 1 },
      {
        substanceId: 'co2', formula: 'CO2', coefficient: 1, equationPhase: 'g', resultPhase: 'gas', fate: 'released_gas',
        nameEs: 'Dióxido de carbono', nameEn: 'Carbon Dioxide',
        presentationId: 'rxn_co2_g', labelEs: 'CO₂ desprendido (efervescencia)', labelEn: 'Released CO₂ (effervescence)',
        appearanceHex: '#8AB8CE'
      }
    ],
    netIonic: {
      reactants: [
        { formula: 'H', charge: 1, coefficient: 1, equationPhase: 'aq' },
        { formula: 'HCO3', charge: -1, coefficient: 1, equationPhase: 'aq' }
      ],
      products: [
        { formula: 'H2O', charge: 0, coefficient: 1, equationPhase: 'l' },
        { formula: 'CO2', charge: 0, coefficient: 1, equationPhase: 'g', fate: 'released_gas' }
      ]
    },
    conditions: AQUEOUS_STANDARD_CONDITIONS,
    observables: [
      {
        type: 'gas_evolution',
        gasFormula: 'CO2',
        descriptionEs: 'Efervescencia: burbujas de gas incoloro e inodoro (CO₂).',
        descriptionEn: 'Effervescence: bubbles of colorless, odorless gas (CO₂).',
        status: 'verified',
        noteEs: 'Identificación del gas (enturbiamiento del agua de cal) prevista en Fase 9.',
        noteEn: 'Gas identification (limewater test) planned for Phase 9.'
      }
    ],
    quantitative: STANDARD_QUANTITATIVE,
    sourceRecord: {
      sourceName: 'Vogel’s Qualitative Inorganic Analysis / Chang & Goldsby, Chemistry',
      versionOrDate: '7th Ed. (1996) / 13th Ed. (2019)',
      referenceId: 'Ensayo de carbonatos/hidrogenocarbonatos con ácido diluido',
      notesEs: 'El H₂CO₃ formado se descompone en H₂O y CO₂.',
      notesEn: 'The H₂CO₃ formed decomposes into H₂O and CO₂.'
    },
    verificationStatus: 'verified',
    confidence: 'high',
    assumptionsEs: [
      'Todo el CO₂ formado se considera liberado; la fracción disuelta (0.169 g/100 mL a 20 °C) se ignora.',
      'La descomposición de H₂CO₃ se considera instantánea.',
      'Si coexiste NaOH, la base fuerte consume primero el ácido (prioridad 100 > 80).'
    ],
    assumptionsEn: [
      'All CO₂ formed is treated as released; the dissolved fraction (0.169 g/100 mL at 20 °C) is ignored.',
      'H₂CO₃ decomposition is treated as instantaneous.',
      'If NaOH coexists, the strong base consumes the acid first (priority 100 > 80).'
    ]
  },

  {
    id: 'rxn_metal_acid_zn_hcl',
    version: '1.0.0',
    reactionType: 'redox',
    priority: 75,
    names: {
      es: 'Metal activo + ácido con desprendimiento de hidrógeno (Zn + 2HCl)',
      en: 'Active metal + acid with hydrogen evolution (Zn + 2HCl)'
    },
    reactants: [
      { substanceId: 'zn', formula: 'Zn', coefficient: 1, acceptedPhases: ['solid'], equationPhase: 's' },
      { substanceId: 'hcl', formula: 'HCl', coefficient: 2, acceptedPhases: ['aqueous'], equationPhase: 'aq' }
    ],
    products: [
      {
        substanceId: 'zncl2', formula: 'ZnCl2', coefficient: 1, equationPhase: 'aq', resultPhase: 'aqueous', fate: 'dissolved',
        nameEs: 'Cloruro de cinc', nameEn: 'Zinc Chloride',
        presentationId: 'rxn_zncl2_aq', labelEs: 'ZnCl₂ disuelto (producto de reacción)', labelEn: 'Dissolved ZnCl₂ (reaction product)',
        appearanceHex: '#F4EFE6'
      },
      {
        substanceId: 'h2', formula: 'H2', coefficient: 1, equationPhase: 'g', resultPhase: 'gas', fate: 'released_gas',
        nameEs: 'Gas hidrógeno', nameEn: 'Hydrogen Gas',
        presentationId: 'rxn_h2_g', labelEs: 'H₂ desprendido (gas combustible)', labelEn: 'Released H₂ (flammable gas)',
        appearanceHex: '#8AB8CE'
      }
    ],
    netIonic: {
      reactants: [
        { formula: 'Zn', charge: 0, coefficient: 1, equationPhase: 's' },
        { formula: 'H', charge: 1, coefficient: 2, equationPhase: 'aq' }
      ],
      products: [
        { formula: 'Zn', charge: 2, coefficient: 1, equationPhase: 'aq' },
        { formula: 'H2', charge: 0, coefficient: 1, equationPhase: 'g', fate: 'released_gas' }
      ]
    },
    conditions: AQUEOUS_STANDARD_CONDITIONS,
    observables: [
      {
        type: 'gas_evolution',
        gasFormula: 'H2',
        descriptionEs: 'Efervescencia vigorosa: desprendimiento de burbujas de gas hidrógeno (H₂ combustible).',
        descriptionEn: 'Vigorous effervescence: bubbles of flammable hydrogen gas (H₂).',
        status: 'verified',
        noteEs: 'Gas altamente inflamable: ignición rápida / pop en prueba virtual de gases (Fase 9).',
        noteEn: 'Highly flammable gas: rapid ignition / pop in virtual gas test (Phase 9).'
      },
      {
        type: 'heat_release',
        descriptionEs: 'Reacción redox exotérmica con desprendimiento térmico moderado.',
        descriptionEn: 'Exothermic redox reaction with moderate heat release.',
        status: 'verified',
        noteEs: 'ΔH° ≈ -153 kJ/mol.',
        noteEn: 'ΔH° ≈ -153 kJ/mol.'
      }
    ],
    quantitative: STANDARD_QUANTITATIVE,
    sourceRecord: {
      sourceName: 'NBS Tables of Chemical Thermodynamic Properties / Vogel’s Inorganic Chemistry',
      versionOrDate: '1982 / 7th Ed.',
      referenceId: 'Oxidación de cinc metálico por ácido clorhídrico',
      notesEs: 'Reacción de desplazamiento simple de referencia para generación de H₂.',
      notesEn: 'Reference single displacement reaction for H₂ generation.'
    },
    verificationStatus: 'verified',
    confidence: 'high',
    assumptionsEs: [
      'Todo el H₂ generado se considera liberado a la fase gaseosa por su bajísima solubilidad.',
      'El ZnCl₂ formado permanece completamente disuelto en la fase acuosa.'
    ],
    assumptionsEn: [
      'All H₂ generated is treated as released to gas phase due to very low solubility.',
      'The ZnCl₂ formed remains fully dissolved in aqueous phase.'
    ]
  },

  {
    id: 'rxn_neutralization_hno3_koh',
    version: '1.1.0',
    reactionType: 'neutralization',
    priority: 100,
    names: {
      es: 'Neutralización ácido fuerte – base fuerte (HNO₃ + KOH)',
      en: 'Strong acid – strong base neutralization (HNO₃ + KOH)'
    },
    reactants: [
      { substanceId: 'hno3', formula: 'HNO3', coefficient: 1, acceptedPhases: ['aqueous'], equationPhase: 'aq' },
      { substanceId: 'koh', formula: 'KOH', coefficient: 1, acceptedPhases: ['aqueous', 'solid'], equationPhase: 'aq' }
    ],
    products: [
      {
        substanceId: 'kno3', formula: 'KNO3', coefficient: 1, equationPhase: 'aq', resultPhase: 'aqueous', fate: 'dissolved',
        nameEs: 'Nitrato de potasio', nameEn: 'Potassium Nitrate',
        presentationId: 'rxn_kno3_aq', labelEs: 'KNO₃ disuelto (producto de reacción)', labelEn: 'Dissolved KNO₃ (reaction product)',
        appearanceHex: '#F4EFE6'
      },
      { ...WATER_SOLVENT_PRODUCT, coefficient: 1 }
    ],
    netIonic: {
      reactants: [
        { formula: 'H', charge: 1, coefficient: 1, equationPhase: 'aq' },
        { formula: 'OH', charge: -1, coefficient: 1, equationPhase: 'aq' }
      ],
      products: [
        { formula: 'H2O', charge: 0, coefficient: 1, equationPhase: 'l' }
      ]
    },
    conditions: AQUEOUS_STANDARD_CONDITIONS,
    observables: [
      {
        type: 'heat_release',
        descriptionEs: 'Reacción exotérmica sin cambio de color visible (disolución incolora).',
        descriptionEn: 'Exothermic reaction without visible color change (colorless solution).',
        enthalpyKJPerMolWater: -57.3,
        status: 'calculated',
        noteEs: 'Neutralización clásica con liberación de calor.',
        noteEn: 'Classical neutralization with heat release.'
      }
    ],
    quantitative: STANDARD_QUANTITATIVE,
    sourceRecord: {
      sourceName: 'CRC Handbook of Chemistry and Physics / NIST WebBook',
      versionOrDate: '104th Ed. (2023)',
      referenceId: 'H⁺(aq) + OH⁻(aq) → H₂O(l); ΔH° = −57.3 kJ/mol',
      notesEs: 'Neutralización equimolar ácido monoprótico con base de potasio.',
      notesEn: 'Equimolar neutralization of monoprotic acid with potassium base.'
    },
    verificationStatus: 'verified',
    confidence: 'high',
    assumptionsEs: [
      'Disociación completa de HNO₃ y KOH en disolución acuosa diluida.'
    ],
    assumptionsEn: [
      'Full dissociation of HNO₃ and KOH in dilute aqueous solution.'
    ]
  },

  {
    id: 'rxn_neutralization_hcl_nh3',
    version: '1.1.0',
    reactionType: 'neutralization',
    priority: 95,
    names: {
      es: 'Neutralización ácido fuerte – base débil (HCl + NH₃(aq))',
      en: 'Strong acid – weak base neutralization (HCl + NH₃(aq))'
    },
    reactants: [
      { substanceId: 'hcl', formula: 'HCl', coefficient: 1, acceptedPhases: ['aqueous'], equationPhase: 'aq' },
      { substanceId: 'nh3_aq', formula: 'NH3', coefficient: 1, acceptedPhases: ['aqueous'], equationPhase: 'aq' }
    ],
    products: [
      {
        substanceId: 'nh4cl', formula: 'NH4Cl', coefficient: 1, equationPhase: 'aq', resultPhase: 'aqueous', fate: 'dissolved',
        nameEs: 'Cloruro de amonio', nameEn: 'Ammonium Chloride',
        presentationId: 'rxn_nh4cl_aq', labelEs: 'NH₄Cl disuelto (producto de reacción)', labelEn: 'Dissolved NH₄Cl (reaction product)',
        appearanceHex: '#F4EFE6'
      }
    ],
    netIonic: {
      reactants: [
        { formula: 'H', charge: 1, coefficient: 1, equationPhase: 'aq' },
        { formula: 'NH3', charge: 0, coefficient: 1, equationPhase: 'aq' }
      ],
      products: [
        { formula: 'NH4', charge: 1, coefficient: 1, equationPhase: 'aq' }
      ]
    },
    conditions: AQUEOUS_STANDARD_CONDITIONS,
    observables: [
      {
        type: 'heat_release',
        descriptionEs: 'Neutralización exotérmica; neutraliza el olor penetrante del amoníaco.',
        descriptionEn: 'Exothermic neutralization; neutralizes pungent ammonia odor.',
        enthalpyKJPerMolWater: -52.2,
        status: 'calculated',
        noteEs: 'Sal de amonio disuelta.',
        noteEn: 'Dissolved ammonium salt.'
      }
    ],
    quantitative: STANDARD_QUANTITATIVE,
    sourceRecord: {
      sourceName: 'CRC Handbook of Chemistry and Physics',
      versionOrDate: '104th Ed. (2023)',
      referenceId: 'HCl(aq) + NH₃(aq) → NH₄Cl(aq)',
      notesEs: 'Formación de cloruro de amonio en fase acuosa.',
      notesEn: 'Formation of ammonium chloride in aqueous phase.'
    },
    verificationStatus: 'verified',
    confidence: 'high',
    assumptionsEs: [
      'Equilibrio NH₄⁺/NH₃ con disolución completa en medio acuoso.'
    ],
    assumptionsEn: [
      'NH₄⁺/NH₃ equilibrium with full dissolution in aqueous medium.'
    ]
  },

  {
    id: 'rxn_neutralization_hcl_caoh2',
    version: '1.1.0',
    reactionType: 'neutralization',
    priority: 95,
    names: {
      es: 'Neutralización ácido fuerte – hidróxido de calcio (2HCl + Ca(OH)₂)',
      en: 'Strong acid – calcium hydroxide neutralization (2HCl + Ca(OH)₂)'
    },
    reactants: [
      { substanceId: 'hcl', formula: 'HCl', coefficient: 2, acceptedPhases: ['aqueous'], equationPhase: 'aq' },
      { substanceId: 'caoh2', formula: 'Ca(OH)2', coefficient: 1, acceptedPhases: ['aqueous', 'solid'], equationPhase: 'aq' }
    ],
    products: [
      {
        substanceId: 'cacl2', formula: 'CaCl2', coefficient: 1, equationPhase: 'aq', resultPhase: 'aqueous', fate: 'dissolved',
        nameEs: 'Cloruro de calcio', nameEn: 'Calcium Chloride',
        presentationId: 'rxn_cacl2_aq', labelEs: 'CaCl₂ disuelto (producto de reacción)', labelEn: 'Dissolved CaCl₂ (reaction product)',
        appearanceHex: '#F4EFE6'
      },
      { ...WATER_SOLVENT_PRODUCT, coefficient: 2 }
    ],
    netIonic: {
      reactants: [
        { formula: 'H', charge: 1, coefficient: 2, equationPhase: 'aq' },
        { formula: 'Ca(OH)2', charge: 0, coefficient: 1, equationPhase: 's' }
      ],
      products: [
        { formula: 'Ca', charge: 2, coefficient: 1, equationPhase: 'aq' },
        { formula: 'H2O', charge: 0, coefficient: 2, equationPhase: 'l' }
      ]
    },
    conditions: AQUEOUS_STANDARD_CONDITIONS,
    observables: [
      {
        type: 'heat_release',
        descriptionEs: 'Reacción exotérmica y clarificación de suspensión lechosa de cal apagada.',
        descriptionEn: 'Exothermic reaction and clearing of milky slaked lime suspension.',
        status: 'verified',
        noteEs: 'Disolución del sólido suspendido por acidificación.',
        noteEn: 'Dissolution of suspended solid upon acidification.'
      }
    ],
    quantitative: STANDARD_QUANTITATIVE,
    sourceRecord: {
      sourceName: 'Lange’s Handbook of Chemistry',
      versionOrDate: '17th Ed.',
      referenceId: '2HCl + Ca(OH)₂ → CaCl₂ + 2H₂O',
      notesEs: 'Neutralización con formación de sal muy soluble CaCl₂.',
      notesEn: 'Neutralization yielding highly soluble CaCl₂.'
    },
    verificationStatus: 'verified',
    confidence: 'high',
    assumptionsEs: [
      'Si hay cal apagada sólida suspendida, se disuelve conforme reacciona con HCl.'
    ],
    assumptionsEn: [
      'Suspended solid slaked lime dissolves as it reacts with HCl.'
    ]
  },

  {
    id: 'rxn_precipitation_pb_no3_2_ki',
    version: '1.1.0',
    reactionType: 'precipitation',
    priority: 90,
    names: {
      es: 'Precipitación de yoduro de plomo(II) / "Lluvia de oro" (Pb(NO₃)₂ + 2KI)',
      en: 'Lead(II) iodide precipitation / "Golden rain" (Pb(NO₃)₂ + 2KI)'
    },
    reactants: [
      { substanceId: 'pb_no3_2', formula: 'Pb(NO3)2', coefficient: 1, acceptedPhases: ['aqueous', 'solid'], equationPhase: 'aq' },
      { substanceId: 'ki', formula: 'KI', coefficient: 2, acceptedPhases: ['aqueous', 'solid'], equationPhase: 'aq' }
    ],
    products: [
      {
        substanceId: 'pbi2', formula: 'PbI2', coefficient: 1, equationPhase: 's', resultPhase: 'solid', fate: 'precipitate',
        nameEs: 'Yoduro de plomo(II)', nameEn: 'Lead(II) Iodide',
        presentationId: 'rxn_pbi2_s', labelEs: 'PbI₂ precipitado (lluvia de oro)', labelEn: 'Precipitated PbI₂ (golden rain)',
        appearanceHex: '#FFD700'
      },
      {
        substanceId: 'kno3', formula: 'KNO3', coefficient: 2, equationPhase: 'aq', resultPhase: 'aqueous', fate: 'dissolved',
        nameEs: 'Nitrato de potasio', nameEn: 'Potassium Nitrate',
        presentationId: 'rxn_kno3_aq', labelEs: 'KNO₃ disuelto (producto de reacción)', labelEn: 'Dissolved KNO₃ (reaction product)',
        appearanceHex: '#F4EFE6'
      }
    ],
    netIonic: {
      reactants: [
        { formula: 'Pb', charge: 2, coefficient: 1, equationPhase: 'aq' },
        { formula: 'I', charge: -1, coefficient: 2, equationPhase: 'aq' }
      ],
      products: [
        { formula: 'PbI2', charge: 0, coefficient: 1, equationPhase: 's', fate: 'precipitate' }
      ]
    },
    conditions: AQUEOUS_STANDARD_CONDITIONS,
    observables: [
      {
        type: 'precipitation',
        descriptionEs: 'Formación instantánea de precipitado amarillo dorado intenso brillante ("lluvia de oro").',
        descriptionEn: 'Instantaneous formation of brilliant golden-yellow precipitate ("golden rain").',
        status: 'verified',
        noteEs: 'Ksp(PbI₂) = 9.8 × 10⁻⁹ a 25 °C.',
        noteEn: 'Ksp(PbI₂) = 9.8 × 10⁻⁹ at 25 °C.'
      }
    ],
    quantitative: STANDARD_QUANTITATIVE,
    sourceRecord: {
      sourceName: 'Vogel’s Qualitative Inorganic Analysis / CRC Handbook',
      versionOrDate: '7th Ed. / 104th Ed.',
      referenceId: 'Pb²⁺(aq) + 2I⁻(aq) → PbI₂(s)↓',
      notesEs: 'Reacción clásica didáctica de precipitación coloreada.',
      notesEn: 'Classic educational colored precipitation reaction.'
    },
    verificationStatus: 'verified',
    confidence: 'high',
    assumptionsEs: [
      'Precipitación cuantitativa inmediata a concentraciones estándar.'
    ],
    assumptionsEn: [
      'Immediate quantitative precipitation at standard concentrations.'
    ]
  },

  {
    id: 'rxn_precipitation_bacl2_na2so4',
    version: '1.1.0',
    reactionType: 'precipitation',
    priority: 90,
    names: {
      es: 'Precipitación de sulfato de bario (BaCl₂ + Na₂SO₄)',
      en: 'Barium sulfate precipitation (BaCl₂ + Na₂SO₄)'
    },
    reactants: [
      { substanceId: 'bacl2', formula: 'BaCl2', coefficient: 1, acceptedPhases: ['aqueous'], equationPhase: 'aq' },
      { substanceId: 'na2so4', formula: 'Na2SO4', coefficient: 1, acceptedPhases: ['aqueous'], equationPhase: 'aq' }
    ],
    products: [
      {
        substanceId: 'baso4', formula: 'BaSO4', coefficient: 1, equationPhase: 's', resultPhase: 'solid', fate: 'precipitate',
        nameEs: 'Sulfato de bario', nameEn: 'Barium Sulfate',
        presentationId: 'rxn_baso4_s', labelEs: 'BaSO₄ precipitado insoluble blanco', labelEn: 'White insoluble BaSO₄ precipitate',
        appearanceHex: '#FFFFFF'
      },
      {
        substanceId: 'nacl', formula: 'NaCl', coefficient: 2, equationPhase: 'aq', resultPhase: 'aqueous', fate: 'dissolved',
        nameEs: 'Cloruro de sodio', nameEn: 'Sodium Chloride',
        presentationId: 'rxn_nacl_aq', labelEs: 'NaCl disuelto (producto de reacción)', labelEn: 'Dissolved NaCl (reaction product)',
        appearanceHex: '#F4EFE6'
      }
    ],
    netIonic: {
      reactants: [
        { formula: 'Ba', charge: 2, coefficient: 1, equationPhase: 'aq' },
        { formula: 'SO4', charge: -2, coefficient: 1, equationPhase: 'aq' }
      ],
      products: [
        { formula: 'BaSO4', charge: 0, coefficient: 1, equationPhase: 's', fate: 'precipitate' }
      ]
    },
    conditions: AQUEOUS_STANDARD_CONDITIONS,
    observables: [
      {
        type: 'precipitation',
        descriptionEs: 'Formación inmediata de precipitado blanco denso y fino, insoluble en ácidos diluidos.',
        descriptionEn: 'Immediate formation of dense, fine white precipitate, insoluble in dilute acids.',
        status: 'verified',
        noteEs: 'Ksp(BaSO₄) = 1.1 × 10⁻¹⁰ a 25 °C.',
        noteEn: 'Ksp(BaSO₄) = 1.1 × 10⁻¹⁰ at 25 °C.'
      }
    ],
    quantitative: STANDARD_QUANTITATIVE,
    sourceRecord: {
      sourceName: 'Vogel’s Qualitative Inorganic Analysis',
      versionOrDate: '7th Ed.',
      referenceId: 'Ba²⁺(aq) + SO₄²⁻(aq) → BaSO₄(s)↓',
      notesEs: 'Ensayo analítico estándar para identificación de sulfato o bario.',
      notesEn: 'Standard analytical test for sulfate or barium identification.'
    },
    verificationStatus: 'verified',
    confidence: 'high',
    assumptionsEs: [
      'El precipitado de BaSO₄ no redisuelve en agua ni en ácido clorhídrico diluido.'
    ],
    assumptionsEn: [
      'BaSO₄ precipitate does not redissolve in water or dilute HCl.'
    ]
  },

  {
    id: 'rxn_precipitation_cuso4_naoh',
    version: '1.1.0',
    reactionType: 'precipitation',
    priority: 90,
    names: {
      es: 'Precipitación de hidróxido de cobre(II) (CuSO₄ + 2NaOH)',
      en: 'Copper(II) hydroxide precipitation (CuSO₄ + 2NaOH)'
    },
    reactants: [
      { substanceId: 'cuso4', formula: 'CuSO4', coefficient: 1, acceptedPhases: ['aqueous'], equationPhase: 'aq' },
      { substanceId: 'naoh', formula: 'NaOH', coefficient: 2, acceptedPhases: ['aqueous', 'solid'], equationPhase: 'aq' }
    ],
    products: [
      {
        substanceId: 'cuoh2', formula: 'Cu(OH)2', coefficient: 1, equationPhase: 's', resultPhase: 'solid', fate: 'precipitate',
        nameEs: 'Hidróxido de cobre(II)', nameEn: 'Copper(II) Hydroxide',
        presentationId: 'rxn_cuoh2_s', labelEs: 'Cu(OH)₂ precipitado azul gelatinoso', labelEn: 'Gelatinous blue Cu(OH)₂ precipitate',
        appearanceHex: '#3A9BDC'
      },
      {
        substanceId: 'na2so4', formula: 'Na2SO4', coefficient: 1, equationPhase: 'aq', resultPhase: 'aqueous', fate: 'dissolved',
        nameEs: 'Sulfato de sodio', nameEn: 'Sodium Sulfate',
        presentationId: 'rxn_na2so4_aq', labelEs: 'Na₂SO₄ disuelto (producto de reacción)', labelEn: 'Dissolved Na₂SO₄ (reaction product)',
        appearanceHex: '#F4EFE6'
      }
    ],
    netIonic: {
      reactants: [
        { formula: 'Cu', charge: 2, coefficient: 1, equationPhase: 'aq' },
        { formula: 'OH', charge: -1, coefficient: 2, equationPhase: 'aq' }
      ],
      products: [
        { formula: 'Cu(OH)2', charge: 0, coefficient: 1, equationPhase: 's', fate: 'precipitate' }
      ]
    },
    conditions: AQUEOUS_STANDARD_CONDITIONS,
    observables: [
      {
        type: 'precipitation',
        descriptionEs: 'Formación de precipitado gelatinoso azul pálido característico.',
        descriptionEn: 'Formation of characteristic gelatinous pale-blue precipitate.',
        status: 'verified',
        noteEs: 'Ksp(Cu(OH)₂) = 2.2 × 10⁻²⁰ a 25 °C.',
        noteEn: 'Ksp(Cu(OH)₂) = 2.2 × 10⁻²⁰ at 25 °C.'
      }
    ],
    quantitative: STANDARD_QUANTITATIVE,
    sourceRecord: {
      sourceName: 'Vogel’s Qualitative Inorganic Analysis',
      versionOrDate: '7th Ed.',
      referenceId: 'Cu²⁺(aq) + 2OH⁻(aq) → Cu(OH)₂(s)↓',
      notesEs: 'Reacción clásica para precipitación de hidróxido de cobre.',
      notesEn: 'Classic reaction for copper hydroxide precipitation.'
    },
    verificationStatus: 'verified',
    confidence: 'high',
    assumptionsEs: [
      'Precipitado termolábil si se hierve (descompone a CuO a altas temperaturas).'
    ],
    assumptionsEn: [
      'Heat-sensitive precipitate (decomposes to CuO at high temperatures).'
    ]
  },

  {
    id: 'rxn_precipitation_fecl3_naoh',
    version: '1.1.0',
    reactionType: 'precipitation',
    priority: 90,
    names: {
      es: 'Precipitación de hidróxido de hierro(III) (FeCl₃ + 3NaOH)',
      en: 'Iron(III) hydroxide precipitation (FeCl₃ + 3NaOH)'
    },
    reactants: [
      { substanceId: 'fecl3', formula: 'FeCl3', coefficient: 1, acceptedPhases: ['aqueous'], equationPhase: 'aq' },
      { substanceId: 'naoh', formula: 'NaOH', coefficient: 3, acceptedPhases: ['aqueous', 'solid'], equationPhase: 'aq' }
    ],
    products: [
      {
        substanceId: 'feoh3', formula: 'Fe(OH)3', coefficient: 1, equationPhase: 's', resultPhase: 'solid', fate: 'precipitate',
        nameEs: 'Hidróxido de hierro(III)', nameEn: 'Iron(III) Hydroxide',
        presentationId: 'rxn_feoh3_s', labelEs: 'Fe(OH)₃ precipitado pardo-rojizo', labelEn: 'Reddish-brown Fe(OH)₃ precipitate',
        appearanceHex: '#8B4513'
      },
      {
        substanceId: 'nacl', formula: 'NaCl', coefficient: 3, equationPhase: 'aq', resultPhase: 'aqueous', fate: 'dissolved',
        nameEs: 'Cloruro de sodio', nameEn: 'Sodium Chloride',
        presentationId: 'rxn_nacl_aq', labelEs: 'NaCl disuelto (producto de reacción)', labelEn: 'Dissolved NaCl (reaction product)',
        appearanceHex: '#F4EFE6'
      }
    ],
    netIonic: {
      reactants: [
        { formula: 'Fe', charge: 3, coefficient: 1, equationPhase: 'aq' },
        { formula: 'OH', charge: -1, coefficient: 3, equationPhase: 'aq' }
      ],
      products: [
        { formula: 'Fe(OH)3', charge: 0, coefficient: 1, equationPhase: 's', fate: 'precipitate' }
      ]
    },
    conditions: AQUEOUS_STANDARD_CONDITIONS,
    observables: [
      {
        type: 'precipitation',
        descriptionEs: 'Formación instantánea de precipitado floculento/gelatinoso marrón rojizo.',
        descriptionEn: 'Instantaneous formation of flocculent reddish-brown precipitate.',
        status: 'verified',
        noteEs: 'Ksp(Fe(OH)₃) = 2.8 × 10⁻³⁹ a 25 °C.',
        noteEn: 'Ksp(Fe(OH)₃) = 2.8 × 10⁻³⁹ at 25 °C.'
      }
    ],
    quantitative: STANDARD_QUANTITATIVE,
    sourceRecord: {
      sourceName: 'Vogel’s Qualitative Inorganic Analysis / CRC Handbook',
      versionOrDate: '7th Ed. / 104th Ed.',
      referenceId: 'Fe³⁺(aq) + 3OH⁻(aq) → Fe(OH)₃(s)↓',
      notesEs: 'Ensayo analítico clásico para catión férrico.',
      notesEn: 'Classic analytical test for ferric cation.'
    },
    verificationStatus: 'verified',
    confidence: 'high',
    assumptionsEs: [
      'Precipitación cuantitativa prácticamente total debido a su Ksp extremadamente baja.'
    ],
    assumptionsEn: [
      'Nearly complete quantitative precipitation due to extremely low Ksp.'
    ]
  },

  {
    id: 'rxn_acid_carbonate_hcl_caco3',
    version: '1.1.0',
    reactionType: 'acid_carbonate',
    priority: 80,
    names: {
      es: 'Descomposición de carbonato de calcio por ácido con efervescencia (2HCl + CaCO₃)',
      en: 'Calcium carbonate acid decomposition with effervescence (2HCl + CaCO₃)'
    },
    reactants: [
      { substanceId: 'hcl', formula: 'HCl', coefficient: 2, acceptedPhases: ['aqueous'], equationPhase: 'aq' },
      { substanceId: 'caco3', formula: 'CaCO3', coefficient: 1, acceptedPhases: ['solid'], equationPhase: 's' }
    ],
    products: [
      {
        substanceId: 'cacl2', formula: 'CaCl2', coefficient: 1, equationPhase: 'aq', resultPhase: 'aqueous', fate: 'dissolved',
        nameEs: 'Cloruro de calcio', nameEn: 'Calcium Chloride',
        presentationId: 'rxn_cacl2_aq', labelEs: 'CaCl₂ disuelto (producto de reacción)', labelEn: 'Dissolved CaCl₂ (reaction product)',
        appearanceHex: '#F4EFE6'
      },
      { ...WATER_SOLVENT_PRODUCT, coefficient: 1 },
      {
        substanceId: 'co2', formula: 'CO2', coefficient: 1, equationPhase: 'g', resultPhase: 'gas', fate: 'released_gas',
        nameEs: 'Dióxido de carbono', nameEn: 'Carbon Dioxide',
        presentationId: 'rxn_co2_g', labelEs: 'CO₂ desprendido (gas no combustible)', labelEn: 'Released CO₂ (non-flammable gas)',
        appearanceHex: '#8AB8CE'
      }
    ],
    netIonic: {
      reactants: [
        { formula: 'H', charge: 1, coefficient: 2, equationPhase: 'aq' },
        { formula: 'CaCO3', charge: 0, coefficient: 1, equationPhase: 's' }
      ],
      products: [
        { formula: 'Ca', charge: 2, coefficient: 1, equationPhase: 'aq' },
        { formula: 'H2O', charge: 0, coefficient: 1, equationPhase: 'l' },
        { formula: 'CO2', charge: 0, coefficient: 1, equationPhase: 'g', fate: 'released_gas' }
      ]
    },
    conditions: AQUEOUS_STANDARD_CONDITIONS,
    observables: [
      {
        type: 'gas_evolution',
        gasFormula: 'CO2',
        descriptionEs: 'Efervescencia vigorosa con desprendimiento de dióxido de carbono y disolución del carbonato de calcio.',
        descriptionEn: 'Vigorous effervescence with carbon dioxide release and calcium carbonate dissolution.',
        status: 'verified',
        noteEs: 'Gas incombustible que extingue llamas.',
        noteEn: 'Non-flammable gas that extinguishes flames.'
      }
    ],
    quantitative: STANDARD_QUANTITATIVE,
    sourceRecord: {
      sourceName: 'Lange’s Handbook of Chemistry / CRC Handbook',
      versionOrDate: '17th Ed. / 104th Ed.',
      referenceId: '2HCl(aq) + CaCO₃(s) → CaCl₂(aq) + H₂O(l) + CO₂(g)↑',
      notesEs: 'Reacción clásica de disolución ácida de caliza/mármol.',
      notesEn: 'Classic reaction for acid dissolution of limestone/marble.'
    },
    verificationStatus: 'verified',
    confidence: 'high',
    assumptionsEs: [
      'El CO₂ generado se libera a la fase gaseosa por baja solubilidad.',
      'CaCO₃ sólido se va consumiendo disolviéndose gradualmente.'
    ],
    assumptionsEn: [
      'Generated CO₂ is released to gas phase.',
      'Solid CaCO₃ is consumed gradually dissolving.'
    ]
  }
]);


/**
 * REACTION_DATABASE (Fase B)
 * Contiene todas las reglas de reacción de Layer 1:
 * - 28 reglas del simulador interactivo
 * - 11 reacciones especiales y espectaculares
 */
export const REACTION_DATABASE = Object.freeze([
{
                id: "rxn_na_h2o",
                reactants: ["Na", "H2O"],
                minTemp: -10,
                equation: "2Na(s) + 2H₂O(l) → 2NaOH(ac) + H₂(g)↑",
                type: "Explosiva / Alcalina",
                deltaH: -184,
                products: [{ id: "NaOH", amount: 2.0 }, { id: "H2", amount: 1.0 }],
                gas: { name: "H₂", color: "rgba(241, 245, 249, 0.5)", intensity: 95 },
                sparks: "#facc15",
                explosion: true,
                surfaceDart: true,
                specialEffect: "alkali_water",
                desc: "El sodio funde en una esfera plateada, corre por la superficie e inflama el hidrógeno con llama amarilla."
            },
{
                id: "rxn_k_h2o",
                reactants: ["K", "H2O"],
                minTemp: -15,
                equation: "2K(s) + 2H₂O(l) → 2KOH(ac) + H₂(g)↑",
                type: "Explosiva / Alcalina",
                deltaH: -220,
                products: [{ id: "KOH", amount: 2.0 }, { id: "H2", amount: 1.0 }],
                gas: { name: "H₂", color: "rgba(233, 213, 255, 0.55)", intensity: 100 },
                sparks: "#c084fc",
                explosion: true,
                surfaceDart: true,
                specialEffect: "alkali_water",
                desc: "El potasio detona instantáneamente en agua con llamas color violeta-lila y chispas."
            },
{
                id: "rxn_cs_h2o",
                reactants: ["Cs", "H2O"],
                minTemp: -30,
                equation: "2Cs(s) + 2H₂O(l) → 2CsOH(ac) + H₂(g)↑",
                type: "Detonación Extrema",
                deltaH: -280,
                products: [{ id: "CsOH", amount: 2.0 }, { id: "H2", amount: 1.0 }],
                gas: { name: "H₂", color: "rgba(199, 210, 254, 0.65)", intensity: 100 },
                sparks: "#818cf8",
                explosion: true,
                shockwave: true,
                surfaceDart: true,
                specialEffect: "alkali_water",
                desc: "¡Detonación violenta! El cesio reacciona instantáneamente liberando onda de choque y rompiendo el vaso."
            },
{
                id: "rxn_li_h2o",
                reactants: ["Li", "H2O"],
                minTemp: 0,
                equation: "2Li(s) + 2H₂O(l) → 2LiOH(ac) + H₂(g)↑",
                type: "Rédox Alcalina",
                deltaH: -110,
                products: [{ id: "LiOH", amount: 2.0 }, { id: "H2", amount: 1.0 }],
                gas: { name: "H₂", color: "rgba(254, 205, 211, 0.5)", intensity: 70 },
                sparks: "#e11d48",
                surfaceDart: true,
                specialEffect: "alkali_water",
                desc: "El litio flota y efervesce intensamente liberando gas hidrógeno."
            },
{
                id: "rxn_ca_h2o",
                reactants: ["Ca", "H2O"],
                minTemp: 0,
                equation: "Ca(s) + 2H₂O(l) → Ca(OH)₂(ac) + H₂(g)↑",
                type: "Rédox Alcalinotérrea",
                deltaH: -75,
                products: [{ id: "Ca(OH)2", amount: 1.0 }, { id: "H2", amount: 1.0 }],
                gas: { name: "H₂", color: "rgba(255,255,255,0.45)", intensity: 55 },
                precipitate: { name: "Ca(OH)₂", color: "#f8fafc" },
                desc: "El calcio se hunde desprendiendo burbujas de H₂ y enturbiando el agua con hidróxido de calcio."
            },

            // --- ACID + BASE NEUTRALIZATIONS ---,
{
                id: "rxn_db_hcl_naoh",
                reactants: ["HCl", "NaOH"],
                minTemp: -10,
                equation: "HCl(ac) + NaOH(ac) → NaCl(ac) + H₂O(l)",
                type: "Neutralización",
                deltaH: -57,
                products: [{ id: "NaCl", amount: 1.0 }, { id: "H2O", amount: 1.0 }],
                desc: "Neutralización ácido-base clásica formando cloruro de sodio y agua con liberación de calor."
            },
{
                id: "rxn_db_h2so4_naoh",
                reactants: ["H2SO4", "NaOH"],
                minTemp: -10,
                equation: "H₂SO₄(ac) + 2NaOH(ac) → Na₂SO₄(ac) + 2H₂O(l)",
                type: "Neutralización Exotérmica",
                deltaH: -85,
                products: [{ id: "Na2SO4", amount: 1.0 }, { id: "H2O", amount: 2.0 }],
                desc: "Neutralización fuerte altamente exotérmica de ácido sulfúrico con sosa cáustica."
            },
{
                id: "rxn_db_hno3_koh",
                reactants: ["HNO3", "KOH"],
                minTemp: -10,
                equation: "HNO₃(ac) + KOH(ac) → KNO₃(ac) + H₂O(l)",
                type: "Neutralización",
                deltaH: -57,
                products: [{ id: "KNO3", amount: 1.0 }, { id: "H2O", amount: 1.0 }],
                desc: "Formación de nitrato de potasio (salitre) en solución acuosa neutra."
            },

            // --- CARBONATES / BICARBONATES + ACIDS (Effervescence) ---,
{
                id: "rxn_db_nahco3_ch3cooh",
                reactants: ["NaHCO3", "CH3COOH"],
                minTemp: -5,
                equation: "NaHCO₃(s) + CH₃COOH(ac) → CH₃COONa(ac) + H₂O(l) + CO₂(g)↑",
                type: "Ácido-Base / Gas",
                deltaH: -15,
                products: [{ id: "CH3COONa", amount: 1.0 }, { id: "H2O", amount: 1.0 }, { id: "CO2", amount: 1.0 }],
                gas: { name: "CO₂", color: "rgba(255, 255, 255, 0.5)", intensity: 90 },
                desc: "¡Volcán químico! Intensa espuma y efervescencia de dióxido de carbono."
            },
{
                id: "rxn_db_nahco3_hcl",
                reactants: ["NaHCO3", "HCl"],
                minTemp: -5,
                equation: "NaHCO₃(s) + HCl(ac) → NaCl(ac) + H₂O(l) + CO₂(g)↑",
                type: "Desprendimiento de Gas",
                deltaH: -25,
                products: [{ id: "NaCl", amount: 1.0 }, { id: "H2O", amount: 1.0 }, { id: "CO2", amount: 1.0 }],
                gas: { name: "CO₂", color: "rgba(255, 255, 255, 0.5)", intensity: 95 },
                desc: "Efervescencia vigorosa liberando burbujas de CO₂."
            },
{
                id: "rxn_db_caco3_hcl",
                reactants: ["CaCO3", "HCl"],
                minTemp: -5,
                equation: "CaCO₃(s) + 2HCl(ac) → CaCl₂(ac) + H₂O(l) + CO₂(g)↑",
                type: "Disolución Ácida",
                deltaH: -30,
                products: [{ id: "CaCl2", amount: 1.0 }, { id: "H2O", amount: 1.0 }, { id: "CO2", amount: 1.0 }],
                gas: { name: "CO₂", color: "rgba(255, 255, 255, 0.45)", intensity: 80 },
                desc: "El carbonato de calcio se disuelve en ácido clorhídrico burbujeando CO₂."
            },

            // --- FAMOUS PRECIPITATIONS ---

{
                id: "rxn_db_agno3_nacl",
                reactants: ["AgNO3", "NaCl"],
                minTemp: -5,
                equation: "AgNO₃(ac) + NaCl(ac) → AgCl(s)↓ + NaNO₃(ac)",
                type: "Precipitación",
                deltaH: -18,
                products: [{ id: "AgCl", amount: 1.0 }, { id: "NaNO3", amount: 1.0 }],
                precipitate: { name: "AgCl (Blanco Cuajado)", color: "#f8fafc" },
                liquidColorOverride: "rgba(241, 245, 249, 0.55)",
                desc: "Precipitación instantánea de cloruro de plata blanco lechoso en el fondo del vaso."
            },
{
                id: "rxn_db_agno3_ki",
                reactants: ["AgNO3", "KI"],
                minTemp: -5,
                equation: "AgNO₃(ac) + KI(ac) → AgI(s)↓ + KNO₃(ac)",
                type: "Precipitación",
                deltaH: -20,
                products: [{ id: "AgI", amount: 1.0 }, { id: "KNO3", amount: 1.0 }],
                precipitate: { name: "AgI (Amarillo Pálido)", color: "#fef08a" },
                desc: "Formación de precipitado insoluble de yoduro de plata amarillo crema."
            },
{
                id: "rxn_db_cuso4_naoh",
                reactants: ["CuSO4", "NaOH"],
                minTemp: -5,
                equation: "CuSO₄(ac) + 2NaOH(ac) → Cu(OH)₂(s)↓ + Na₂SO₄(ac)",
                type: "Precipitación",
                deltaH: -15,
                products: [{ id: "Cu(OH)2", amount: 1.0 }, { id: "Na2SO4", amount: 1.0 }],
                precipitate: { name: "Cu(OH)₂ (Azul Celeste)", color: "#38bdf8" },
                liquidColorOverride: "rgba(56, 189, 248, 0.55)",
                desc: "Precipitado gelatinoso azul turquesa de hidróxido de cobre (II)."
            },
{
                id: "rxn_db_cuso4_nh3",
                reactants: ["CuSO4", "NH3"],
                minTemp: -5,
                equation: "CuSO₄(ac) + 4NH₃(ac) → [Cu(NH₃)₄]SO₄(ac)",
                type: "Complejo de Coordinación",
                deltaH: -22,
                products: [{ id: "[Cu(NH3)4]SO4", amount: 1.0 }],
                liquidColorOverride: "rgba(29, 78, 216, 0.88)",
                desc: "Formación del complejo tetraaminocobre (II) de color azul zafiro profundo."
            },
{
                id: "rxn_db_fecl3_naoh",
                reactants: ["FeCl3", "NaOH"],
                minTemp: -5,
                equation: "FeCl₃(ac) + 3NaOH(ac) → Fe(OH)₃(s)↓ + 3NaCl(ac)",
                type: "Precipitación",
                deltaH: -16,
                products: [{ id: "Fe(OH)3", amount: 1.0 }, { id: "NaCl", amount: 3.0 }],
                precipitate: { name: "Fe(OH)₃ (Óxido Rojizo)", color: "#b45309" },
                liquidColorOverride: "rgba(180, 83, 9, 0.45)",
                desc: "Precipitado denso color marrón herrumbre de hidróxido de hierro (III)."
            },
{
                id: "rxn_db_bacl2_h2so4",
                reactants: ["BaCl2", "H2SO4"],
                minTemp: -5,
                equation: "BaCl₂(ac) + H₂SO₄(ac) → BaSO₄(s)↓ + 2HCl(ac)",
                type: "Precipitación",
                deltaH: -24,
                products: [{ id: "BaSO4", amount: 1.0 }, { id: "HCl", amount: 2.0 }],
                precipitate: { name: "BaSO₄ (Blanco Denso)", color: "#ffffff" },
                desc: "Precipitado blanco radiopaco de sulfato de bario completamente insoluble."
            },
{
                id: "rxn_db_bacl2_cuso4",
                reactants: ["BaCl2", "CuSO4"],
                minTemp: -5,
                equation: "BaCl₂(ac) + CuSO₄(ac) → BaSO₄(s)↓ + CuCl₂(ac)",
                type: "Doble Desplazamiento",
                deltaH: -18,
                products: [{ id: "BaSO4", amount: 1.0 }, { id: "CuCl2", amount: 1.0 }],
                precipitate: { name: "BaSO₄ (Blanco)", color: "#ffffff" },
                liquidColorOverride: "rgba(16, 185, 129, 0.55)",
                desc: "Precipita sulfato de bario blanco mientras la solución vira a verde esmeralda (CuCl₂)."
            },

            // --- REDOX, METALS + ACIDS & CATALYSIS ---,
{
                id: "rxn_db_cu_hno3",
                reactants: ["Cu", "HNO3"],
                minTemp: 10,
                equation: "Cu(s) + 4HNO₃(ac) → Cu(NO₃)₂(ac) + 2NO₂(g)↑ + 2H₂O(l)",
                type: "Rédox / Gas Tóxico",
                deltaH: -95,
                products: [{ id: "Cu(NO3)2", amount: 1.0 }, { id: "NO2", amount: 2.0 }, { id: "H2O", amount: 2.0 }],
                gas: { name: "NO₂ (Marrón)", color: "rgba(180, 83, 9, 0.78)", intensity: 95 },
                liquidColorOverride: "rgba(6, 182, 212, 0.72)",
                desc: "El cobre se oxida tiñendo el líquido de azul-verdoso y expulsando densos vapores marrones de dióxido de nitrógeno."
            },
{
                id: "rxn_db_zn_hcl",
                reactants: ["Zn", "HCl"],
                minTemp: 0,
                equation: "Zn(s) + 2HCl(ac) → ZnCl₂(ac) + H₂(g)↑",
                type: "Desplazamiento Simple",
                deltaH: -65,
                products: [{ id: "ZnCl2", amount: 1.0 }, { id: "H2", amount: 1.0 }],
                gas: { name: "H₂", color: "rgba(241, 245, 249, 0.55)", intensity: 85 },
                desc: "Las granallas de zinc se disuelven rápidamente con fuerte burbujeo de hidrógeno gas."
            },
{
                id: "rxn_db_mg_hcl",
                reactants: ["Mg", "HCl"],
                minTemp: 0,
                equation: "Mg(s) + 2HCl(ac) → MgCl₂(ac) + H₂(g)↑",
                type: "Rédox Exotérmica",
                deltaH: -110,
                products: [{ id: "MgCl2", amount: 1.0 }, { id: "H2", amount: 1.0 }],
                gas: { name: "H₂", color: "rgba(255, 255, 255, 0.6)", intensity: 95 },
                desc: "Reacción muy rápida y caliente del magnesio con ácido clorhídrico desprendiendo H₂."
            },
{
                id: "rxn_db_fe_cuso4",
                reactants: ["Fe", "CuSO4"],
                minTemp: 0,
                equation: "Fe(s) + CuSO₄(ac) → FeSO₄(ac) + Cu(s)↓",
                type: "Desplazamiento Metálico",
                deltaH: -45,
                products: [{ id: "FeSO4", amount: 1.0 }, { id: "Cu", amount: 1.0 }],
                precipitate: { name: "Cobre Metálico (Cu)", color: "#d97706" },
                liquidColorOverride: "rgba(132, 204, 22, 0.45)",
                desc: "El hierro desplaza al cobre: el líquido azul se vuelve verde pálido y precipita cobre rojizo."
            },
{
                id: "rxn_db_h2o2_mno2",
                reactants: ["H2O2", "MnO2"],
                minTemp: 0,
                equation: "2H₂O₂(l) —[MnO₂]→ 2H₂O(l) + O₂(g)↑ + Calor",
                type: "Catálisis Exotérmica",
                deltaH: -135,
                products: [{ id: "H2O", amount: 2.0 }, { id: "O2", amount: 1.0 }, { id: "MnO2", amount: 0.2 }],
                gas: { name: "O₂ + Vapor", color: "rgba(255, 255, 255, 0.8)", intensity: 100 },
                specialEffect: "genie_smoke",
                desc: "¡Genio en la botella! El dióxido de manganeso descompone catalíticamente el peróxido en una columna de espuma y vapor de agua."
            },
{
                id: "rxn_db_h2o2_ki",
                reactants: ["H2O2", "KI"],
                minTemp: 0,
                equation: "2H₂O₂(ac) —[I⁻]→ 2H₂O(l) + O₂(g)↑",
                type: "Pasta de Dientes de Elefante",
                deltaH: -120,
                products: [{ id: "H2O", amount: 2.0 }, { id: "O2", amount: 1.0 }, { id: "KI", amount: 0.2 }],
                gas: { name: "O₂ Espuma", color: "rgba(253, 224, 71, 0.7)", intensity: 100 },
                liquidColorOverride: "rgba(245, 158, 11, 0.55)",
                specialEffect: "elephant_toothpaste",
                desc: "Descomposición rápida liberando oxígeno espumoso y coloración ámbar de triyoduro."
            },
{
                id: "rxn_db_kmno4_h2o2",
                reactants: ["KMnO4", "H2O2"],
                minTemp: 0,
                equation: "2KMnO₄ + 3H₂O₂ → 2MnO₂↓ + 3O₂↑ + 2KOH + 2H₂O",
                type: "Rédox Violenta",
                deltaH: -140,
                products: [{ id: "MnO2", amount: 2.0 }, { id: "O2", amount: 3.0 }, { id: "KOH", amount: 2.0 }, { id: "H2O", amount: 2.0 }],
                precipitate: { name: "MnO₂ (Negro)", color: "#1e293b" },
                gas: { name: "O₂", color: "rgba(255, 255, 255, 0.75)", intensity: 95 },
                liquidColorOverride: "rgba(226, 232, 240, 0.3)",
                specialEffect: "genie_smoke",
                desc: "El color púrpura del permanganato desaparece instantáneamente con violenta efervescencia y precipitado oscuro."
            },
{
                id: "rxn_db_al_naoh",
                reactants: ["Al", "NaOH"],
                minTemp: 15,
                equation: "2Al(s) + 2NaOH(ac) + 6H₂O(l) → 2Na[Al(OH)₄](ac) + 3H₂(g)↑",
                type: "Ataque Alcalino Anfótero",
                deltaH: -90,
                products: [{ id: "Na[Al(OH)4]", amount: 2.0 }, { id: "H2", amount: 3.0 }],
                gas: { name: "H₂", color: "rgba(248, 250, 252, 0.6)", intensity: 85 },
                desc: "El aluminio se disuelve en hidróxido de sodio formando aluminato y liberando abundante hidrógeno."
            },
{
                id: "rxn_db_cuo_h2so4",
                reactants: ["CuO", "H2SO4"],
                minTemp: 20,
                equation: "CuO(s) + H₂SO₄(ac) → CuSO₄(ac) + H₂O(l)",
                type: "Óxido Básico + Ácido",
                deltaH: -50,
                products: [{ id: "CuSO4", amount: 1.0 }, { id: "H2O", amount: 1.0 }],
                liquidColorOverride: "rgba(14, 165, 233, 0.7)",
                desc: "El polvo negro de óxido de cobre reacciona con ácido sulfúrico transformándose en sulfato de cobre azul."
            },

  // =========================================================================
  // 11 REACCIONES ESPECIALES Y ESPECTACULARES (Fase B)
  // =========================================================================

    // 1a. Serpiente Negra de Bicarbonato
  {
    id: "rxn_black_snake",
    reactants: ["NaHCO3"],
    minTemp: 100,
    equation: "2NaHCO₃(s) —[Δ]→ Na₂CO₃(s) + CO₂(g)↑ + H₂O(g)↑",
    type: "Descomposición Térmica (Serpiente Negra)",
    deltaH: 129,
    products: [{ id: "Na2CO3", amount: 1.0 }, { id: "CO2", amount: 1.0 }, { id: "H2O", amount: 1.0 }],
    gas: { name: "CO₂ / H₂O", color: "rgba(226, 232, 240, 0.6)", intensity: 80 },
    specialEffect: "black_snake",
    desc: "Descomposición térmica del bicarbonato de sodio en carbonato de sodio, liberando vapor de agua y dióxido de carbono que inflan la masa de carbono creando la Serpiente Negra."
  },

  // 1. Serpiente Negra del Faraón
  {
    id: "rxn_faraoh_snake",
    reactants: ["C12H22O11", "H2SO4"],
    minTemp: 20,
    equation: "C₁₂H₂₂O₁₁(s) + H₂SO₄(ac) → 12C(s) + 11H₂O(g)↑ + H₂SO₄(ac)",
    type: "Deshidratación Exotérmica (Serpiente Negra)",
    deltaH: -580,
    products: [{ id: "C", amount: 12.0 }, { id: "H2O", amount: 11.0 }, { id: "H2SO4", amount: 1.0 }],
    gas: { name: "H₂O(g) / SO₂", color: "rgba(226, 232, 240, 0.7)", intensity: 90 },
    liquidColorOverride: "rgba(30, 41, 59, 0.95)",
    specialEffect: "faraoh_snake",
    desc: "El ácido sulfúrico deshidrata violentamente la sacarosa: se erige una columna porosa cilíndrica negra de carbono acompañada de vapor denso y calor intenso."
  },

  // 2. Reacción Termita
  {
    id: "rxn_thermite",
    reactants: ["Fe2O3", "Al"],
    minTemp: 300,
    equation: "Fe₂O₃(s) + 2Al(s) → 2Fe(l) + Al₂O₃(s) + Calor (950 °C)",
    type: "Reducción Termita (Lluvia de Chispas)",
    deltaH: -850,
    products: [{ id: "Fe", amount: 2.0 }, { id: "Al2O3", amount: 1.0 }],
    sparks: "#fbbf24",
    specialEffect: "thermite",
    desc: "Reacción termita: reducción redox de altísima temperatura (alcanza 950 °C), generando hierro metálico fundido y una espectacular lluvia de chispas incandescentes."
  },

  // 3. Quimioluminiscencia (Luminol)
  {
    id: "rxn_chemiluminescence",
    reactants: ["luminol", "H2O2"],
    minTemp: 10,
    equation: "Luminol + 2H₂O₂ —[Fe/Cu]→ Aminoftalato* + N₂(g)↑ + 2H₂O + Luz (425 nm)",
    type: "Quimioluminiscencia (Brillo Azul Neón)",
    deltaH: -120,
    products: [{ id: "H2O", amount: 2.0 }, { id: "N2", amount: 1.0 }],
    gas: { name: "N₂", color: "rgba(241, 245, 249, 0.4)", intensity: 35 },
    liquidColorOverride: "rgba(0, 240, 255, 0.92)",
    specialEffect: "chemiluminescence",
    desc: "Oxidación catalizada del luminol: la desexcitación electrónica molecular libera energía como fotones de luz visible azul neón (425 nm)."
  },

  // 4. Lluvia de Oro
  {
    id: "rxn_golden_rain",
    reactants: ["Pb(NO3)2", "KI"],
    minTemp: 0,
    equation: "Pb(NO₃)₂(ac) + 2KI(ac) → PbI₂(s)↓ + 2KNO₃(ac)",
    type: "Precipitación Cristalina (Lluvia de Oro)",
    deltaH: -45,
    products: [{ id: "PbI2", amount: 1.0 }, { id: "KNO3", amount: 2.0 }],
    precipitate: { name: "Yoduro de Plomo (PbI₂)", color: "#facc15", sparkling: true },
    specialEffect: "golden_rain",
    desc: "Lluvia de oro: microcristales laminares dorados de PbI₂ cristalizan centelleando con destellos brillantes en el seno del líquido."
  },

  // 5a. Sangre Artificial
  {
    id: "rxn_artificial_blood",
    reactants: ["FeCl3", "KSCN"],
    minTemp: 0,
    equation: "FeCl₃(ac) + 3KSCN(ac) → Fe(SCN)₃(ac) + 3KCl(ac)",
    type: "Complejo de Coordinación (Sangre Artificial)",
    deltaH: -30,
    products: [{ id: "Fe(SCN)3", amount: 1.0 }, { id: "KCl", amount: 3.0 }],
    liquidColorOverride: "rgba(153, 0, 0, 0.95)",
    specialEffect: "artificial_blood",
    desc: "Complejo pentaacua(tiocianato)hierro(III): tiñe la disolución de un rojo sangre intenso e impenetrable."
  },

  // 5b. Azul de Prusia
  {
    id: "rxn_prussian_blue",
    reactants: ["FeCl3", "K4[Fe(CN)6]"],
    minTemp: 0,
    equation: "4FeCl₃(ac) + 3K₄[Fe(CN)₆](ac) → Fe₄[Fe(CN)₆]₃(s)↓ + 12KCl(ac)",
    type: "Precipitación de Pigmento (Azul de Prusia)",
    deltaH: -65,
    products: [{ id: "Fe4[Fe(CN)6]3", amount: 1.0 }, { id: "KCl", amount: 12.0 }],
    precipitate: { name: "Azul de Prusia (Fe₄[Fe(CN)₆]₃)", color: "#001f3f", sparkling: false },
    liquidColorOverride: "rgba(0, 31, 63, 0.95)",
    specialEffect: "prussian_blue",
    desc: "Precipitado finísimo azul ultramar profundo del histórico pigmento Azul de Prusia."
  },

  // 6. Botella Azul (Oscilación Rédox)
  {
    id: "rxn_blue_bottle",
    reactants: ["C6H12O6", "NaOH", "methylene_blue"],
    minTemp: 15,
    triggersOnStirrer: true,
    equation: "Glucosa + NaOH + Azul de Metileno ⇌ Leucoderivado Incoloro (reoxida con Agitador)",
    type: "Oscilación Rédox (Botella Azul)",
    deltaH: -15,
    products: [{ id: "CH3COONa", amount: 0.5 }],
    liquidColorOverride: "rgba(29, 78, 216, 0.85)",
    specialEffect: "blue_bottle",
    desc: "En reposo, la glucosa alcalina reduce el azul de metileno a su forma leuco incolora. Al activar el agitador, el oxígeno disuelto lo reoxida a azul zafiro."
  },

  // 7. Agua Regia (Ataque a Oro)
  {
    id: "rxn_aqua_regia_gold",
    reactants: ["HNO3", "HCl", "Au"],
    minTemp: 15,
    equation: "Au(s) + HNO₃(ac) + 3HCl(ac) → AuCl₃(ac) + NO(g)↑ + 2H₂O(l)",
    type: "Disolución de Metal Noble (Agua Regia)",
    deltaH: -92,
    products: [{ id: "AuCl3", amount: 1.0 }, { id: "NO", amount: 1.0 }, { id: "H2O", amount: 2.0 }],
    gas: { name: "NO(g) / NO₂", color: "rgba(180, 83, 9, 0.6)", intensity: 65 },
    liquidColorOverride: "rgba(234, 179, 8, 0.75)",
    specialEffect: "aqua_regia",
    desc: "El ácido cloroáurico se forma por acción sinérgica de los iones cloruro y el agente oxidante nítrico, disolviendo el oro metálico."
  },

  // 8. Ataque al Vidrio (HF)
  {
    id: "rxn_glass_attack",
    reactants: ["HF", "SiO2"],
    minTemp: 10,
    equation: "4HF(ac) + SiO₂(vidrio) → SiF₄(g)↑ + 2H₂O(l)",
    type: "Corrosión de Vidrio de Borosilicato",
    deltaH: -140,
    products: [{ id: "H2O", amount: 2.0 }],
    gas: { name: "SiF₄", color: "rgba(226, 232, 240, 0.4)", intensity: 50 },
    specialEffect: "glass_attack",
    desc: "El ácido fluorhídrico ataca la matriz de silicato del recipiente, agrietando el vidrio y liberando gas tetrafluoruro de silicio."
  },

  // 9. Magnetita y Agitación Magnética
  {
    id: "rxn_magnetite_stir",
    reactants: ["Fe3O4"],
    minTemp: 0,
    requiresStirrer: true,
    triggersOnStirrer: true,
    equation: "Fe₃O₄(s) —[Agitador Magnético]→ Conglomerado Ferromagnético Central",
    type: "Atracción Magnética",
    deltaH: 0,
    products: [{ id: "Fe3O4", amount: 1.0 }],
    specialEffect: "magnetite_stir",
    desc: "Las partículas de óxido ferroso-férrico se ordenan dipolarmente y se concentran sobre el centro del agitador magnético."
  },

  // 10. Descomposiciones Térmicas y Termocromismo
  {
    id: "rxn_thermal_caco3",
    reactants: ["CaCO3"],
    minTemp: 550,
    equation: "CaCO₃(s) → CaO(s) + CO₂(g)↑",
    type: "Calcinación Térmica",
    deltaH: 178,
    products: [{ id: "CaO", amount: 1.0 }],
    gas: { name: "CO₂", color: "rgba(241, 245, 249, 0.5)", intensity: 75 },
    desc: "Descomposición endotérmica del carbonato cálcico en cal viva (CaO) y desprendimiento gaseoso de dióxido de carbono."
  },
  {
    id: "rxn_thermal_kclo3",
    reactants: ["KClO3"],
    minTemp: 360,
    equation: "2KClO₃(s) → 2KCl(s) + 3O₂(g)↑",
    type: "Descomposición Térmica de Clorato",
    deltaH: -89,
    products: [{ id: "KCl", amount: 2.0 }],
    gas: { name: "O₂", color: "rgba(186, 230, 253, 0.6)", intensity: 85 },
    desc: "El clorato de potasio funde y se descompone térmicamente liberando oxígeno puro y cloruro de potasio."
  },
  {
    id: "rxn_thermal_ammonium_dichromate",
    reactants: ["(NH4)2Cr2O7"],
    minTemp: 180,
    equation: "(NH₄)₂Cr₂O₇(s) → Cr₂O₃(s)↓ + N₂(g)↑ + 4H₂O(g)↑",
    type: "Volcán Químico de Dicromato",
    deltaH: -428,
    products: [{ id: "Cr2O3", amount: 1.0 }],
    sparks: "#f97316",
    gas: { name: "N₂ / H₂O", color: "rgba(226, 232, 240, 0.6)", intensity: 90 },
    precipitate: { name: "Óxido de Cromo(III) (Ceniza Verde)", color: "#15803d", sparkling: false },
    specialEffect: "chemical_volcano",
    desc: "Descomposición autocatalítica espectacular que proyecta cenizas verde oscuro de Cr₂O₃ y chispas como un volcán en miniatura."
  },
  {
    id: "rxn_thermochromism_cocl2",
    reactants: ["CoCl2"],
    minTemp: 75,
    equation: "[Co(H₂O)₆]Cl₂(rosa) → CoCl₂(azul) + 6H₂O(g)↑",
    type: "Termocromismo de Hidratación",
    deltaH: 52,
    products: [{ id: "CoCl2", amount: 1.0 }],
    liquidColorOverride: "rgba(37, 99, 235, 0.85)",
    specialEffect: "cobalt_thermochromism",
    desc: "El cloruro de cobalto(II) cambia de coloración rosa pálido a azul ultramar por deshidratación térmica de la esfera de coordinación."
  },
  {
    id: "rxn_thermochromism_hgi2",
    reactants: ["HgI2"],
    minTemp: 127,
    equation: "α-HgI₂(rojo tetragonal) → β-HgI₂(amarillo ortorrómbico)",
    type: "Transición de Fase Termocrómica",
    deltaH: 12,
    liquidColorOverride: "rgba(250, 204, 21, 0.85)",
    desc: "Transición polimórfica reversible de fase cristalina tetragonal roja a ortorrómbica amarilla por encima de 127 °C."
  },
  {
    id: "rxn_thermochromism_zno",
    reactants: ["ZnO"],
    minTemp: 300,
    equation: "ZnO(blanco) → ZnO₁₋ₓ(amarillo por defectos intersticiales)",
    type: "Termocromismo de Defectos Reticulares",
    deltaH: 25,
    liquidColorOverride: "rgba(254, 240, 138, 0.8)",
    desc: "El óxido de zinc vira de blanco puro a amarillo brillante al calentarse debido a la pérdida parcial de oxígeno en la red cristalina."
  },
  {
    id: "rxn_melt_gallium",
    reactants: ["Ga"],
    minTemp: 29.7,
    equation: "Ga(s) → Ga(l) (Punto de Fusión: 29.7 °C)",
    type: "Cambio de Fase (Fusión)",
    deltaH: 5.59,
    products: [{ id: "Ga", amount: 1.0 }],
    desc: "El galio metálico funde a temperatura corporal (29.7 °C) transformándose en un líquido plateado brillante no tóxico."
  },

  // 11. Hidrólisis Bioquímica de ATP
  {
    id: "rxn_bio_atp_hydrolysis",
    reactants: ["ATP", "H2O"],
    minTemp: 15,
    equation: "ATP⁴⁻ + H₂O → ADP³⁻ + HPO₄²⁻(Pi) + H⁺ + Energía (ΔG°' = -30.5 kJ/mol)",
    type: "Hidrólisis Bioquímica de Nucleótido",
    deltaH: -30.5,
    products: [{ id: "ADP", amount: 1.0 }, { id: "Pi", amount: 1.0 }],
    liquidColorOverride: "rgba(56, 189, 248, 0.35)",
    specialEffect: "atp_energy_pulse",
    desc: "Ruptura hidrolítica del enlace fosfoanhídrido terminal de ATP; libera 30.5 kJ/mol de energía libre estándar para trabajo celular."
  },

  // =========================================================================
  // 12. REACCIONES FÍSICAS, EXPLOSIVAS POR CHISPA/AGITACIÓN Y NUEVAS SÍNTESIS
  // =========================================================================
  {
    id: "rxn_nitroglycerin_detonation",
    name: "Detonación de Nitroglicerina",
    reactants: ["C3H5N3O9"],
    minTemp: 50,
    requiresActivation: true,
    triggersOnSpark: true,
    triggersOnStirrer: true,
    equation: "4C₃H₅N₃O₉(l) —[Chispa / Agitación / Δ]→ 12CO₂(g)↑ + 10H₂O(g)↑ + 6N₂(g)↑ + O₂(g)↑",
    type: "Detonación Mecánica / Térmica",
    deltaH: -1541,
    products: [
      { id: "CO2", amount: 12.0 },
      { id: "H2O", amount: 10.0 },
      { id: "N2", amount: 6.0 },
      { id: "O2", amount: 1.0 }
    ],
    gas: { name: "CO₂ + N₂ + O₂ + Vapor", color: "rgba(255, 238, 0, 0.72)", intensity: 100 },
    sparks: "#FFEE00",
    explosion: true,
    shockwave: true,
    desc: "¡Detonación supersónica! La nitroglicerina líquida se descompone violentamente ante chispas eléctricas, agitación mecánica o calentamiento sobre 50 °C."
  },
  {
    id: "rxn_ni3_contact_detonation",
    name: "Detonación Táctil de Nitruro de Triyodo",
    reactants: ["NI3"],
    minTemp: 40,
    requiresActivation: true,
    triggersOnSpark: true,
    triggersOnStirrer: true,
    equation: "2NI₃(s) —[Agitación / Chispa]→ N₂(g)↑ + 3I₂(g)↑",
    type: "Detonación por Contacto",
    deltaH: -290,
    products: [{ id: "N2", amount: 1.0 }, { id: "I2", amount: 3.0 }],
    gas: { name: "I₂ (Vapor Púrpura)", color: "rgba(168, 85, 247, 0.85)", intensity: 100 },
    sparks: "#FF1E8E",
    explosion: true,
    shockwave: true,
    desc: "El nitruro de triyodo detona al mínimo roce del agitador o chispa liberando una nube espesa púrpura de yodo gaseoso."
  },
  {
    id: "rxn_black_powder_explosion",
    name: "Deflagración de Pólvora Negra",
    reactants: ["KNO3", "C", "S8"],
    minTemp: 300,
    requiresActivation: true,
    triggersOnSpark: true,
    equation: "16KNO₃(s) + 24C(s) + S₈(s) —[Chispa]→ 8K₂S(s) + 8N₂(g)↑ + 24CO₂(g)↑",
    type: "Deflagración Pirotécnica",
    deltaH: -640,
    products: [{ id: "K2S", amount: 8.0 }, { id: "N2", amount: 8.0 }, { id: "CO2", amount: 24.0 }],
    gas: { name: "CO₂ + N₂ (Humo)", color: "rgba(226, 232, 240, 0.82)", intensity: 100 },
    sparks: "#F5D033",
    explosion: true,
    shockwave: true,
    desc: "Al recibir una chispa o alta temperatura, la mezcla oxidante-reductora de nitrato de potasio, carbón y azufre deflagra instantáneamente."
  },
  {
    id: "rxn_oxyhydrogen_detonation",
    name: "Detonación de Mezcla Oxihidrógeno",
    reactants: ["H2", "O2"],
    minTemp: 500,
    requiresActivation: true,
    triggersOnSpark: true,
    equation: "2H₂(g) + O₂(g) —[Chispa]→ 2H₂O(g)↑",
    type: "Explosión Gaseosa",
    deltaH: -572,
    products: [{ id: "H2O", amount: 2.0 }],
    gas: { name: "H₂O(g) (Vapor)", color: "rgba(0, 240, 255, 0.45)", intensity: 95 },
    sparks: "#00F0FF",
    explosion: true,
    shockwave: true,
    desc: "La chispa inicia una reacción en cadena radicalaria entre hidrógeno y oxígeno formando agua con onda de choque audible."
  },
  {
    id: "rxn_sodium_azide_airbag",
    name: "Descomposición Instantánea de Azida de Sodio",
    reactants: ["NaN3"],
    minTemp: 275,
    requiresActivation: true,
    triggersOnSpark: true,
    equation: "2NaN₃(s) —[Chispa / >275 °C]→ 2Na(s) + 3N₂(g)↑",
    type: "Generación Súbita de Gas (Airbag)",
    deltaH: -43,
    products: [{ id: "Na", amount: 2.0 }, { id: "N2", amount: 3.0 }],
    gas: { name: "N₂ (Expansión Rápida)", color: "rgba(241, 245, 249, 0.78)", intensity: 100 },
    sparks: "#FFEE00",
    explosion: true,
    shockwave: true,
    desc: "Principio químico de los airbags automotrices: la azida de sodio detona liberando nitrógeno gaseoso en milisegundos."
  },
  {
    id: "rxn_ammonium_nitrate_detonation",
    name: "Descomposición Explosiva de Nitrato de Amonio",
    reactants: ["NH4NO3"],
    minTemp: 210,
    requiresActivation: true,
    triggersOnSpark: true,
    equation: "2NH₄NO₃(s) —[Chispa / >210 °C]→ 2N₂(g)↑ + O₂(g)↑ + 4H₂O(g)↑",
    type: "Descomposición Exotérmica Violenta",
    deltaH: -236,
    products: [{ id: "N2", amount: 2.0 }, { id: "O2", amount: 1.0 }, { id: "H2O", amount: 4.0 }],
    gas: { name: "N₂ + O₂ + H₂O(g)", color: "rgba(255, 107, 0, 0.65)", intensity: 100 },
    sparks: "#FF6B00",
    explosion: true,
    shockwave: true,
    desc: "Sobre 210 °C o con chispa intensa, el nitrato de amonio descompone súbitamente en un gran volumen de gases calientes."
  },
  {
    id: "rxn_calcium_carbide_water",
    name: "Hidrólisis de Carburo de Calcio (Gas Acetileno)",
    reactants: ["CaC2", "H2O"],
    minTemp: 0,
    equation: "CaC₂(s) + 2H₂O(l) → Ca(OH)₂(s)↓ + C₂H₂(g)↑",
    type: "Generación de Gas Combustible",
    deltaH: -127,
    products: [{ id: "Ca(OH)2", amount: 1.0 }, { id: "C2H2", amount: 1.0 }],
    gas: { name: "C₂H₂ (Acetileno)", color: "rgba(241, 245, 249, 0.65)", intensity: 90 },
    precipitate: { name: "Ca(OH)₂ (Lechoso)", color: "#f8fafc" },
    desc: "El carburo de calcio reacciona con agua liberando burbujas inflamables de gas acetileno (lámpara de carburo)."
  },
  {
    id: "rxn_sodium_hydride_water",
    name: "Reacción Violenta Hidruro de Sodio + Agua",
    reactants: ["NaH", "H2O"],
    minTemp: 0,
    equation: "NaH(s) + H₂O(l) → NaOH(ac) + H₂(g)↑",
    type: "Superbase / Ignición Hidrógeno",
    deltaH: -135,
    products: [{ id: "NaOH", amount: 1.0 }, { id: "H2", amount: 1.0 }],
    gas: { name: "H₂", color: "rgba(255, 238, 0, 0.55)", intensity: 95 },
    sparks: "#FFEE00",
    explosion: true,
    desc: "El hidruro de sodio libera hidrógeno de inmediato al tocar el agua generando gran calor e ignición."
  },
  {
    id: "rxn_kmno4_glycerin",
    name: "Autoignición Permanganato + Glicerina",
    reactants: ["KMnO4", "C3H8O3"],
    minTemp: 15,
    prefersStirrer: true,
    triggersOnStirrer: true,
    triggersOnSpark: true,
    equation: "14KMnO₄(s) + 4C₃H₈O₃(l) → 7K₂CO₃(s) + 7Mn₂O₃(s) + 5CO₂(g)↑ + 16H₂O(g)↑",
    type: "Oxidación Hipergólica",
    deltaH: -1950,
    products: [
      { id: "K2CO3", amount: 7.0 },
      { id: "Mn2O3", amount: 7.0 },
      { id: "CO2", amount: 5.0 },
      { id: "H2O", amount: 16.0 }
    ],
    gas: { name: "Vapor + CO₂", color: "rgba(244, 239, 230, 0.8)", intensity: 95 },
    sparks: "#FF1E8E",
    specialEffect: "chemical_volcano",
    desc: "Al mezclarse o agitarse la glicerina viscosa con cristales de KMnO₄ se produce oxidación hipergólica con chispas violetas."
  },
  {
    id: "rxn_white_phosphorus_o2",
    name: "Combustión de Fósforo Blanco en Oxígeno",
    reactants: ["P4", "O2"],
    minTemp: 20,
    triggersOnSpark: true,
    equation: "P₄(s) + 5O₂(g) → P₄O₁₀(s)↑",
    type: "Combustión Espontánea",
    deltaH: -2984,
    products: [{ id: "P4O10", amount: 1.0 }],
    gas: { name: "P₄O₁₀ (Humo Blanco)", color: "rgba(255, 255, 255, 0.92)", intensity: 100 },
    sparks: "#FFEE00",
    specialEffect: "combustion_flame",
    desc: "El fósforo blanco se oxida vigorosamente en atmósfera de oxígeno generando densas nubes blancas de pentóxido de fósforo."
  },
  {
    id: "rxn_al_bromine_violent",
    name: "Síntesis Exotérmica Aluminio + Bromo",
    reactants: ["Al", "Br2"],
    minTemp: 15,
    prefersStirrer: true,
    triggersOnStirrer: true,
    triggersOnSpark: true,
    equation: "2Al(s) + 3Br₂(l) → 2AlBr₃(s) + Chispas",
    type: "Halogenación Exotérmica",
    deltaH: -1022,
    products: [{ id: "AlBr3", amount: 2.0 }],
    gas: { name: "Br₂ (Vapor Rojo)", color: "rgba(185, 28, 28, 0.78)", intensity: 95 },
    sparks: "#FF6B00",
    specialEffect: "thermite",
    desc: "Al romperse la capa pasivadora con el agitador o calor, el aluminio arde en bromo líquido formando bromuro de aluminio y nubes rojizas."
  },
  {
    id: "rxn_al_iodine_water_catalyst",
    name: "Reacción Aluminio + Yodo Catalizada por Agua",
    reactants: ["Al", "I2", "H2O"],
    minTemp: 10,
    prefersStirrer: true,
    triggersOnStirrer: true,
    triggersOnSpark: true,
    equation: "2Al(s) + 3I₂(s) —[H₂O]→ 2AlI₃(s) + I₂(g)↑",
    type: "Síntesis Catalizada",
    deltaH: -628,
    products: [{ id: "AlI3", amount: 2.0 }, { id: "H2O", amount: 1.0 }],
    gas: { name: "I₂ (Vapor Violeta)", color: "rgba(168, 85, 247, 0.85)", intensity: 100 },
    sparks: "#FF1E8E",
    specialEffect: "chemical_volcano",
    desc: "Unas gotas de agua activan el contacto sólido-sólido entre aluminio y yodo liberando calor, chispas y humo púrpura."
  },
  {
    id: "rxn_boric_methanol_green_flame",
    name: "Fuego Verde de Borato de Trimetilo",
    reactants: ["H3BO3", "CH3OH"],
    minTemp: 150,
    requiresActivation: true,
    triggersOnSpark: true,
    equation: "H₃BO₃(s) + 3CH₃OH(l) —[Chispa]→ B(OCH₃)₃(g) + 3H₂O(l) + Llama Verde",
    type: "Combustión Cromática",
    deltaH: -720,
    products: [{ id: "B(OCH3)3", amount: 1.0 }, { id: "H2O", amount: 3.0 }],
    sparks: "#74B743",
    liquidColorOverride: "rgba(116, 183, 67, 0.72)",
    specialEffect: "green_flame",
    desc: "La esterificación del ácido bórico con metanol forma borato de trimetilo volátil que arde con intensa llama verde esmeralda al recibir chispa."
  },
  {
    id: "rxn_starch_iodine_clock",
    name: "Complejo Azul-Noche Almidón + Yodo",
    reactants: ["starch", "I2"],
    minTemp: 0,
    prefersStirrer: true,
    triggersOnStirrer: true,
    equation: "Almidón + I₂ → [Amilosa·I₂](complejo azul-negro intenso)",
    type: "Indicador Macromoecular",
    deltaH: -18,
    products: [{ id: "starch", amount: 1.0 }, { id: "I2", amount: 1.0 }],
    liquidColorOverride: "rgba(18, 9, 43, 0.92)",
    desc: "Las moléculas de yodo se intercalan dentro de la hélice de amilosa al mezclarse, tiñendo el medio de azul noche casi opaco."
  },
  {
    id: "rxn_citric_bicarbonate_endothermic",
    name: "Efervescencia Endotérmica (Ácido Cítrico + Bicarbonato)",
    reactants: ["C6H8O7", "NaHCO3"],
    minTemp: 0,
    prefersStirrer: true,
    triggersOnStirrer: true,
    equation: "C₆H₈O₇(ac) + 3NaHCO₃(s) → Na₃C₆H₅O₇(ac) + 3CO₂(g)↑ + 3H₂O(l)",
    type: "Neutralización Endotérmica",
    deltaH: 70,
    products: [{ id: "Na3C6H5O7", amount: 1.0 }, { id: "CO2", amount: 3.0 }, { id: "H2O", amount: 3.0 }],
    gas: { name: "CO₂ (Frío)", color: "rgba(241, 245, 249, 0.65)", intensity: 90 },
    desc: "Al disolverse y agitarse, la reacción absorbe calor del entorno haciendo descender la temperatura del líquido mientras burbujea CO₂."
  },

  // =========================================================================
  // 13. REACCIONES CLÁSICAS DE ELEMENTOS PUROS (Sublimación, Combustión, Síntesis)
  // =========================================================================
  {
    id: "rxn_iodine_sublimation",
    name: "Sublimación Violeta del Yodo Elemental",
    reactants: ["I2"],
    minTemp: 70,
    equation: "I₂(s) + Δ → I₂(g)↑ (vapor violeta intenso)",
    type: "Sublimación / Vapor Cromático",
    deltaH: 62.4,
    products: [{ id: "I2", amount: 1.0, state: "gas" }],
    gas: { name: "I₂ (Vapor Violeta)", color: "rgba(147, 51, 234, 0.82)", intensity: 90 },
    specialEffect: "sublimation_violet",
    desc: "Al calentar yodo cristalino por encima de 70 °C sublima directamente en denso vapor violeta que recristaliza en las paredes frías."
  },
  {
    id: "rxn_mg_combustion",
    name: "Combustión Deslumbrante de Magnesio",
    reactants: ["Mg", "O2"],
    minTemp: 400,
    requiresActivation: true,
    triggersOnSpark: true,
    equation: "2Mg(s) + O₂(g) —[Chispa / Δ]→ 2MgO(s) + Luz Actínica",
    type: "Oxidación Deslumbrante",
    deltaH: -1203,
    products: [{ id: "MgO", amount: 2.0 }],
    sparks: "#FFFBEB",
    gas: { name: "MgO (Humo Blanco)", color: "rgba(255, 255, 255, 0.85)", intensity: 85 },
    precipitate: { name: "MgO(s) ceniza blanca", color: "#F8FAFC" },
    specialEffect: "dazzling_flash",
    desc: "La cinta de magnesio arde con una llama blanca cegadora formando humo y polvo blanco de óxido de magnesio."
  },
  {
    id: "rxn_na_cl2_synthesis",
    name: "Síntesis Violenta Sodio + Cloro",
    reactants: ["Na", "Cl2"],
    minTemp: 20,
    triggersOnSpark: true,
    equation: "2Na(s) + Cl₂(g) → 2NaCl(s) + Llama Amarilla",
    type: "Síntesis Haluro Exotérmica",
    deltaH: -822,
    products: [{ id: "NaCl", amount: 2.0 }],
    sparks: "#FACC15",
    gas: { name: "NaCl(s) humo blanco", color: "rgba(255, 255, 255, 0.78)", intensity: 80 },
    specialEffect: "combustion_flame",
    desc: "El sodio metálico reacciona violentamente con gas cloro formando cloruro de sodio con intensa llama amarilla."
  },
  {
    id: "rxn_fe_s8_synthesis",
    name: "Síntesis Exotérmica Hierro + Azufre",
    reactants: ["Fe", "S8"],
    minTemp: 200,
    triggersOnSpark: true,
    equation: "8Fe(s) + S₈(s) —[Δ]→ 8FeS(s) + Incandescencia",
    type: "Síntesis Mineral",
    deltaH: -800,
    products: [{ id: "FeS", amount: 8.0 }],
    sparks: "#FF6B00",
    precipitate: { name: "FeS(s) sulfuro ferroso negro", color: "#27272A" },
    specialEffect: "thermite",
    desc: "Al calentar la mezcla de hierro y azufre por encima de 200 °C se propaga una incandescencia formando sulfuro ferroso sólido."
  }

]);

export function findReactionRule(query, temperature = 20, options = {}) {
  if (typeof query === 'string') {
    const target = query.trim().toLowerCase();
    const aliasMap = {
      'rxn_black_snake': 'rxn_faraoh_snake',
      'rxn_atp_hydrolysis': 'rxn_bio_atp_hydrolysis'
    };
    const resolvedTarget = aliasMap[target] || target;
    return (
      REACTION_DATABASE.find(
        (rule) =>
          rule &&
          (rule.id?.toLowerCase() === resolvedTarget ||
            rule.id?.toLowerCase() === target ||
            rule.type?.toLowerCase() === target ||
            rule.specialEffect?.toLowerCase() === target)
      ) ||
      INITIAL_REACTION_RULES.find((rule) => rule && rule.id?.toLowerCase() === target) ||
      null
    );
  }

  if (!Array.isArray(query) || query.length === 0) return null;
  const present = query.map((id) => String(id).trim());

  return (
    REACTION_DATABASE.find((rule) => {
      if (!rule || !Array.isArray(rule.reactants)) return false;
      const hasAll = rule.reactants.every((r) => {
        const rId = typeof r === 'string' ? r : (r?.substanceId || r?.id || '');
        return present.some((p) => p.toLowerCase() === rId.toLowerCase() || p === rId);
      });
      if (!hasAll) return false;
      const minTemp = rule.minTemp != null ? rule.minTemp : -273;
      const activatedByTrigger = Boolean(
        (rule.triggersOnSpark && options.hasSpark) ||
        (rule.triggersOnStirrer && options.stirrerActive)
      );
      if (temperature < minTemp && !activatedByTrigger) return false;
      if (rule.specialEffect === 'thermite' && temperature < 300 && !options.hasSpark) return false;
      return true;
    }) || null
  );
}
