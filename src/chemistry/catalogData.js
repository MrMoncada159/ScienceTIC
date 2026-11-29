/**
 * LAB QUEST 2.5D — Initial Traceable Chemical Catalog Dataset (Fase 3)
 * Capa: Datos Configurables del Catálogo Químico (Desacoplado de la UI)
 *
 * Cumple Parte A y Parte B (Requisitos 2, 3, 4, 8, 11, 12):
 * - Cero valores por defecto silenciosos: `0` solo aparece cuando es un valor físico real verificado
 *   (ej. punto de fusión del agua `0 °C`). Cuando un dato no aplica o está desconocido/pendiente,
 *   se declara explícitamente `value: null` con `status: 'not_applicable' | 'unknown' | 'pending_review'`.
 * - Separa sustancia química pura (`entityKind`, `formula`, `properties`) de sus presentaciones
 *   físicas y disoluciones de laboratorio (`presentations`).
 */

export const INITIAL_CATALOG_DATA = Object.freeze([
  {
    id: 'h2o',
    entityKind: 'compound',
    category: 'solvent',
    names: {
      es: 'Agua destilada',
      en: 'Distilled Water'
    },
    formula: 'H₂O',
    symbol: null,
    synonyms: {
      es: ['óxido de dihidrógeno', 'agua pura', 'disolvente universal'],
      en: ['dihydrogen monoxide', 'pure water', 'universal solvent']
    },
    referenceState: 'liquid',
    verificationStatus: 'verified',
    sourceRecord: {
      sourceName: 'NIST Chemistry WebBook (SRD 69) / IUPAC',
      versionOrDate: '2024.1',
      referenceId: 'CAS 7732-18-5 · PubChem CID 962',
      notesEs: 'Disolvente de referencia a 20 °C y 1 atm.',
      notesEn: 'Reference laboratory solvent at 20 °C and 1 atm.'
    },
    properties: {
      molarMass:          { value: 18.015, unit: 'g/mol',    status: 'verified', noteEs: 'Masa molar estándar IUPAC', noteEn: 'Standard IUPAC molar mass' },
      density:            { value: 0.9982, unit: 'g/cm³',    status: 'verified', noteEs: 'A 20 °C', noteEn: 'At 20 °C' },
      meltingPoint:       { value: 0,      unit: '°C',       status: 'verified', noteEs: 'Cero físico real verificado (1 atm)', noteEn: 'Verified physical zero (1 atm)' },
      boilingPoint:       { value: 100,    unit: '°C',       status: 'verified', noteEs: 'A 1 atm', noteEn: 'At 1 atm' },
      solubilityWater20C: { value: null,   unit: 'g/100mL',  status: 'not_applicable', noteEs: 'Es el propio disolvente', noteEn: 'Substance is the solvent itself' },
      acidBaseProfile:    { value: 'Anfótero neutro (Kw = 1.0×10⁻¹⁴ a 25 °C)', unit: 'pH 7.00', status: 'verified', noteEs: 'Autoionización del agua', noteEn: 'Water autoionization' },
      flameColor:         { value: null,   unit: null,       status: 'not_applicable', noteEs: 'Sin emisión característica en ensayo a la llama', noteEn: 'No characteristic flame emission' }
    },
    presentations: [
      {
        id: 'h2o_liquid',
        formType: 'pure_liquid',
        labelEs: 'Líquido puro desionizado (Frasco lavador)',
        labelEn: 'Deionized pure liquid (Wash bottle)',
        defaultUnit: 'mL',
        concentration: { value: null, unit: null, status: 'not_applicable' },
        appearanceHex: '#8AB8CE'
      }
    ],
    tags: ['disolvente', 'neutro', 'líquido', 'base-experimental']
  },

  {
    id: 'hcl',
    entityKind: 'compound',
    category: 'acid',
    names: {
      es: 'Ácido clorhídrico',
      en: 'Hydrochloric Acid'
    },
    formula: 'HCl',
    symbol: null,
    synonyms: {
      es: ['cloruro de hidrógeno', 'ácido muriático', 'espíritu de sal'],
      en: ['hydrogen chloride', 'muriatic acid', 'spirits of salt']
    },
    referenceState: 'gas',
    verificationStatus: 'verified',
    sourceRecord: {
      sourceName: 'PubChem / CRC Handbook of Chemistry and Physics',
      versionOrDate: '104th Ed. (2023)',
      referenceId: 'CAS 7647-01-0 · PubChem CID 313',
      notesEs: 'Gas anhidro en estado puro; usado en laboratorio como disolución acuosa.',
      notesEn: 'Anhydrous gas when pure; used in laboratory as aqueous solution.'
    },
    properties: {
      molarMass:          { value: 36.46,  unit: 'g/mol',   status: 'verified', noteEs: 'HCl anhidro', noteEn: 'Anhydrous HCl' },
      density:            { value: 1.003,  unit: 'g/cm³',   status: 'calculated', noteEs: 'Disolución acuosa 0.1 M a 20 °C', noteEn: '0.1 M aqueous solution at 20 °C' },
      meltingPoint:       { value: -114.2, unit: '°C',      status: 'verified', noteEs: 'HCl puro', noteEn: 'Pure HCl' },
      boilingPoint:       { value: -85.05, unit: '°C',      status: 'verified', noteEs: 'HCl puro (1 atm)', noteEn: 'Pure HCl (1 atm)' },
      solubilityWater20C: { value: 72.0,   unit: 'g/100mL', status: 'verified', noteEs: 'Altamente soluble en agua a 20 °C', noteEn: 'Highly soluble in water at 20 °C' },
      acidBaseProfile:    { value: 'Ácido monoprótico fuerte (disociación completa en agua)', unit: 'pKa ≈ -6.3', status: 'verified', noteEs: 'Ácido mineral fuerte', noteEn: 'Strong mineral acid' },
      flameColor:         { value: null,   unit: null,      status: 'not_applicable', noteEs: 'No colorea la llama por sí mismo (favorece volatilización de cloruros metálicos)', noteEn: 'Does not color flame by itself' }
    },
    presentations: [
      {
        id: 'hcl_aq_01m',
        formType: 'aqueous_solution',
        labelEs: 'Disolución acuosa 0.10 M (Estándar valoración)',
        labelEn: '0.10 M Aqueous Solution (Titration standard)',
        defaultUnit: 'mL',
        concentration: { value: 0.1, unit: 'M', status: 'verified' },
        appearanceHex: '#F4EFE6'
      },
      {
        id: 'hcl_aq_10m',
        formType: 'aqueous_solution',
        labelEs: 'Disolución acuosa 1.0 M (Reactivo general)',
        labelEn: '1.0 M Aqueous Solution (General reagent)',
        defaultUnit: 'mL',
        concentration: { value: 1.0, unit: 'M', status: 'verified' },
        appearanceHex: '#F4EFE6'
      }
    ],
    tags: ['ácido-fuerte', 'monoprótico', 'cloruro', 'corrosivo']
  },

  {
    id: 'h2so4',
    entityKind: 'compound',
    category: 'acid',
    names: {
      es: 'Ácido sulfúrico',
      en: 'Sulfuric Acid'
    },
    formula: 'H₂SO₄',
    symbol: null,
    synonyms: {
      es: ['aceite de vitriolo', 'sulfato de dihidrógeno', 'tetraoxosulfato(VI) de hidrógeno'],
      en: ['oil of vitriol', 'dihydrogen sulfate']
    },
    referenceState: 'liquid',
    verificationStatus: 'verified',
    sourceRecord: {
      sourceName: 'PubChem / NIST Chemistry WebBook',
      versionOrDate: '2024.1',
      referenceId: 'CAS 7664-93-9 · PubChem CID 1118',
      notesEs: 'Ácido diprótico fuerte en su primera disociación.',
      notesEn: 'Strong diprotic acid in its first dissociation.'
    },
    properties: {
      molarMass:          { value: 98.079, unit: 'g/mol',   status: 'verified', noteEs: 'IUPAC 2021', noteEn: 'IUPAC 2021' },
      density:            { value: 1.830,  unit: 'g/cm³',   status: 'verified', noteEs: 'Líquido concentrado (98%) a 20 °C', noteEn: 'Concentrated liquid (98%) at 20 °C' },
      meltingPoint:       { value: 10.31,  unit: '°C',      status: 'verified', noteEs: 'Anhidro 100%', noteEn: '100% anhydrous' },
      boilingPoint:       { value: 337,    unit: '°C',      status: 'verified', noteEs: 'Descompone parcialmente a SO₃ + H₂O', noteEn: 'Partially decomposes to SO₃ + H₂O' },
      solubilityWater20C: { value: 'Miscible en todas proporciones (exotérmico)', unit: null, status: 'verified', noteEs: 'Dilución altamente exotérmica', noteEn: 'Highly exothermic dilution' },
      acidBaseProfile:    { value: 'Ácido diprótico (pKa₁ ≈ -3, pKa₂ = 1.99)', unit: 'pKa₂ = 1.99', status: 'verified', noteEs: 'Dos etapas de ionización', noteEn: 'Two ionization steps' },
      flameColor:         { value: null,   unit: null,      status: 'not_applicable', noteEs: 'Sin emisión característica en llama', noteEn: 'No characteristic flame emission' }
    },
    presentations: [
      {
        id: 'h2so4_aq_05m',
        formType: 'aqueous_solution',
        labelEs: 'Disolución acuosa diluida 0.50 M',
        labelEn: '0.50 M Dilute Aqueous Solution',
        defaultUnit: 'mL',
        concentration: { value: 0.5, unit: 'M', status: 'verified' },
        appearanceHex: '#F4EFE6'
      }
    ],
    tags: ['ácido-fuerte', 'diprótico', 'sulfato', 'exotérmico']
  },

  {
    id: 'ch3cooh',
    entityKind: 'compound',
    category: 'acid',
    names: {
      es: 'Ácido acético',
      en: 'Acetic Acid'
    },
    formula: 'CH₃COOH',
    symbol: null,
    synonyms: {
      es: ['ácido etanoico', 'ácido metanocarboxílico', 'componente ácido del vinagre'],
      en: ['ethanoic acid', 'glacial acetic acid', 'vinegar acid']
    },
    referenceState: 'liquid',
    verificationStatus: 'verified',
    sourceRecord: {
      sourceName: 'PubChem / IUPAC Gold Book',
      versionOrDate: '2023.2',
      referenceId: 'CAS 64-19-7 · PubChem CID 176',
      notesEs: 'Ácido carboxílico débil de referencia para equilibrios ácido-base.',
      notesEn: 'Reference weak carboxylic acid for acid-base equilibria.'
    },
    properties: {
      molarMass:          { value: 60.052, unit: 'g/mol', status: 'verified', noteEs: 'C₂H₄O₂', noteEn: 'C₂H₄O₂' },
      density:            { value: 1.049,  unit: 'g/cm³', status: 'verified', noteEs: 'Líquido glacial a 20 °C', noteEn: 'Glacial liquid at 20 °C' },
      meltingPoint:       { value: 16.6,   unit: '°C',    status: 'verified', noteEs: 'Cristaliza cerca de temperatura ambiente', noteEn: 'Crystallizes near room temperature' },
      boilingPoint:       { value: 117.9,  unit: '°C',    status: 'verified', noteEs: 'A 1 atm', noteEn: 'At 1 atm' },
      solubilityWater20C: { value: 'Miscible en todas proporciones', unit: null, status: 'verified', noteEs: 'Totalmente miscible en agua', noteEn: 'Fully miscible in water' },
      acidBaseProfile:    { value: 'Ácido monoprótico débil (Ka = 1.75×10⁻⁵)', unit: 'pKa = 4.76', status: 'verified', noteEs: 'A 25 °C', noteEn: 'At 25 °C' },
      flameColor:         { value: null,   unit: null,    status: 'not_applicable', noteEs: 'No aplica en ensayo de cationes inorgánicos', noteEn: 'Not applicable to inorganic cation flame test' }
    },
    presentations: [
      {
        id: 'ch3cooh_aq_01m',
        formType: 'aqueous_solution',
        labelEs: 'Disolución acuosa 0.10 M',
        labelEn: '0.10 M Aqueous Solution',
        defaultUnit: 'mL',
        concentration: { value: 0.1, unit: 'M', status: 'verified' },
        appearanceHex: '#F4EFE6'
      }
    ],
    tags: ['ácido-débil', 'orgánico', 'carboxílico', 'tampón']
  },

  {
    id: 'naoh',
    entityKind: 'compound',
    category: 'base',
    names: {
      es: 'Hidróxido de sodio',
      en: 'Sodium Hydroxide'
    },
    formula: 'NaOH',
    symbol: null,
    synonyms: {
      es: ['sosa cáustica', 'lejía sólida', 'hidrato de sodio'],
      en: ['caustic soda', 'lye', 'sodium hydrate']
    },
    referenceState: 'solid',
    verificationStatus: 'verified',
    sourceRecord: {
      sourceName: 'PubChem / CRC Handbook of Chemistry and Physics',
      versionOrDate: '104th Ed. (2023)',
      referenceId: 'CAS 1310-73-2 · PubChem CID 14798',
      notesEs: 'Base fuerte delicuescente; absorbe humedad y CO₂ atmosférico.',
      notesEn: 'Deliquescent strong base; absorbs moisture and atmospheric CO₂.'
    },
    properties: {
      molarMass:          { value: 39.997, unit: 'g/mol',   status: 'verified', noteEs: 'IUPAC 2021', noteEn: 'IUPAC 2021' },
      density:            { value: 2.13,   unit: 'g/cm³',   status: 'verified', noteEs: 'Sólido anhidro a 20 °C', noteEn: 'Anhydrous solid at 20 °C' },
      meltingPoint:       { value: 323,    unit: '°C',      status: 'verified', noteEs: 'Sólido anhidro', noteEn: 'Anhydrous solid' },
      boilingPoint:       { value: 1388,   unit: '°C',      status: 'verified', noteEs: 'A 1 atm', noteEn: 'At 1 atm' },
      solubilityWater20C: { value: 109.0,  unit: 'g/100mL', status: 'verified', noteEs: 'Disolución fuertemente exotérmica', noteEn: 'Strongly exothermic dissolution' },
      acidBaseProfile:    { value: 'Base fuerte monoprótica (disociación completa en agua)', unit: 'pKb ≈ -0.2', status: 'verified', noteEs: 'Hidróxido alcalino fuerte', noteEn: 'Strong alkali hydroxide' },
      flameColor:         { value: 'Amarillo intenso persistente (Catión Na⁺)', unit: '589 nm', status: 'verified', noteEs: 'Doblete D del sodio', noteEn: 'Sodium D-line doublet' }
    },
    presentations: [
      {
        id: 'naoh_solid_crystals',
        formType: 'solid_crystals',
        labelEs: 'Sólido en lentejas (Pellets anhidros)',
        labelEn: 'Solid pellets (Anhydrous)',
        defaultUnit: 'g',
        concentration: { value: null, unit: null, status: 'not_applicable' },
        appearanceHex: '#F4EFE6'
      },
      {
        id: 'naoh_aq_01m',
        formType: 'aqueous_solution',
        labelEs: 'Disolución acuosa 0.10 M (Valorante estándar)',
        labelEn: '0.10 M Aqueous Solution (Standard titrant)',
        defaultUnit: 'mL',
        concentration: { value: 0.1, unit: 'M', status: 'verified' },
        appearanceHex: '#F4EFE6'
      },
      {
        id: 'naoh_aq_10m',
        formType: 'aqueous_solution',
        labelEs: 'Disolución acuosa 1.0 M',
        labelEn: '1.0 M Aqueous Solution',
        defaultUnit: 'mL',
        concentration: { value: 1.0, unit: 'M', status: 'verified' },
        appearanceHex: '#F4EFE6'
      }
    ],
    tags: ['base-fuerte', 'álcali', 'sodio', 'valorante']
  },

  {
    id: 'nacl',
    entityKind: 'compound',
    category: 'salt',
    names: {
      es: 'Cloruro de sodio',
      en: 'Sodium Chloride'
    },
    formula: 'NaCl',
    symbol: null,
    synonyms: {
      es: ['sal común', 'halita', 'sal de mesa'],
      en: ['common salt', 'halite', 'table salt']
    },
    referenceState: 'solid',
    verificationStatus: 'verified',
    sourceRecord: {
      sourceName: 'PubChem / NIST Chemistry WebBook',
      versionOrDate: '2024.1',
      referenceId: 'CAS 7647-14-5 · PubChem CID 5234',
      notesEs: 'Electrolito fuerte neutro de referencia.',
      notesEn: 'Reference neutral strong electrolyte.'
    },
    properties: {
      molarMass:          { value: 58.44,  unit: 'g/mol',   status: 'verified', noteEs: 'IUPAC 2021', noteEn: 'IUPAC 2021' },
      density:            { value: 2.165,  unit: 'g/cm³',   status: 'verified', noteEs: 'Cristal cúbico a 20 °C', noteEn: 'Cubic crystal at 20 °C' },
      meltingPoint:       { value: 801,    unit: '°C',      status: 'verified', noteEs: 'A 1 atm', noteEn: 'At 1 atm' },
      boilingPoint:       { value: 1465,   unit: '°C',      status: 'verified', noteEs: 'A 1 atm', noteEn: 'At 1 atm' },
      solubilityWater20C: { value: 35.9,   unit: 'g/100mL', status: 'verified', noteEs: 'Solubilidad casi constante con T', noteEn: 'Solubility nearly flat with T' },
      acidBaseProfile:    { value: 'Sal neutra de ácido fuerte y base fuerte', unit: 'pH 7.00', status: 'verified', noteEs: 'No sufre hidrólisis', noteEn: 'Does not hydrolyze' },
      flameColor:         { value: 'Amarillo dorado intenso (Na⁺)', unit: '589 nm', status: 'verified', noteEs: 'Línea D del sodio', noteEn: 'Sodium D-line' }
    },
    presentations: [
      {
        id: 'nacl_solid_crystals',
        formType: 'solid_crystals',
        labelEs: 'Sal cristalina pura (Sólido)',
        labelEn: 'Pure crystalline salt (Solid)',
        defaultUnit: 'g',
        concentration: { value: null, unit: null, status: 'not_applicable' },
        appearanceHex: '#F4EFE6'
      },
      {
        id: 'nacl_aq_05m',
        formType: 'aqueous_solution',
        labelEs: 'Disolución salina acuosa 0.50 M',
        labelEn: '0.50 M Aqueous Saline Solution',
        defaultUnit: 'mL',
        concentration: { value: 0.5, unit: 'M', status: 'verified' },
        appearanceHex: '#F4EFE6'
      }
    ],
    tags: ['sal', 'haluro', 'neutro', 'sodio', 'ensayo-llama']
  },

  {
    id: 'nahco3',
    entityKind: 'compound',
    category: 'salt',
    names: {
      es: 'Bicarbonato de sodio',
      en: 'Sodium Bicarbonate'
    },
    formula: 'NaHCO₃',
    symbol: null,
    synonyms: {
      es: ['hidrogenocarbonato de sodio', 'carbonato ácido de sodio', 'bicarbonato sódico'],
      en: ['sodium hydrogen carbonate', 'baking soda', 'bicarbonate of soda']
    },
    referenceState: 'solid',
    verificationStatus: 'verified',
    sourceRecord: {
      sourceName: 'PubChem / CRC Handbook of Chemistry and Physics',
      versionOrDate: '104th Ed. (2023)',
      referenceId: 'CAS 144-55-8 · PubChem CID 516892',
      notesEs: 'Descompone térmicamente por encima de 50–80 °C liberando CO₂ y H₂O.',
      notesEn: 'Thermally decomposes above 50–80 °C releasing CO₂ and H₂O.'
    },
    properties: {
      molarMass:          { value: 84.007, unit: 'g/mol',   status: 'verified', noteEs: 'IUPAC 2021', noteEn: 'IUPAC 2021' },
      density:            { value: 2.20,   unit: 'g/cm³',   status: 'verified', noteEs: 'Polvo cristalino a 20 °C', noteEn: 'Crystalline powder at 20 °C' },
      meltingPoint:       { value: null,   unit: '°C',      status: 'not_applicable', noteEs: 'Descompone antes de fundir (>50 °C → Na₂CO₃ + H₂O + CO₂)', noteEn: 'Decomposes before melting (>50 °C → Na₂CO₃ + H₂O + CO₂)' },
      boilingPoint:       { value: null,   unit: '°C',      status: 'not_applicable', noteEs: 'No tiene punto de ebullición por descomposición térmica', noteEn: 'No boiling point due to thermal decomposition' },
      solubilityWater20C: { value: 9.6,    unit: 'g/100mL', status: 'verified', noteEs: 'A 20 °C', noteEn: 'At 20 °C' },
      acidBaseProfile:    { value: 'Sal anfiprótica ligeramente básica (pH ≈ 8.3 en disolución 0.1 M)', unit: 'pKa₁=6.35, pKa₂=10.33', status: 'verified', noteEs: 'Sistema carbónico', noteEn: 'Carbonic system' },
      flameColor:         { value: 'Amarillo intenso (Na⁺)', unit: '589 nm', status: 'verified', noteEs: 'Emisión de sodio', noteEn: 'Sodium emission' }
    },
    presentations: [
      {
        id: 'nahco3_solid_powder',
        formType: 'solid_powder',
        labelEs: 'Polvo blanco fino (Sólido)',
        labelEn: 'Fine white powder (Solid)',
        defaultUnit: 'g',
        concentration: { value: null, unit: null, status: 'not_applicable' },
        appearanceHex: '#F4EFE6'
      },
      {
        id: 'nahco3_aq_05m',
        formType: 'aqueous_solution',
        labelEs: 'Disolución acuosa 0.50 M',
        labelEn: '0.50 M Aqueous Solution',
        defaultUnit: 'mL',
        concentration: { value: 0.5, unit: 'M', status: 'verified' },
        appearanceHex: '#F4EFE6'
      }
    ],
    tags: ['sal', 'carbonato', 'anfótero', 'efervescencia', 'sodio']
  },

  {
    id: 'agno3',
    entityKind: 'compound',
    category: 'salt',
    names: {
      es: 'Nitrato de plata',
      en: 'Silver Nitrate'
    },
    formula: 'AgNO₃',
    symbol: null,
    synonyms: {
      es: ['piedra infernal', 'trioxonitrato(V) de plata'],
      en: ['lunar caustic', 'silver(I) nitrate']
    },
    referenceState: 'solid',
    verificationStatus: 'verified',
    sourceRecord: {
      sourceName: 'PubChem / CRC Handbook of Chemistry and Physics',
      versionOrDate: '104th Ed. (2023)',
      referenceId: 'CAS 7761-88-8 · PubChem CID 24470',
      notesEs: 'Reactivo clásico para precipitación cuantitativa de haluros (AgCl, AgBr, AgI).',
      notesEn: 'Classic reagent for quantitative halide precipitation (AgCl, AgBr, AgI).'
    },
    properties: {
      molarMass:          { value: 169.87, unit: 'g/mol',   status: 'verified', noteEs: 'IUPAC 2021', noteEn: 'IUPAC 2021' },
      density:            { value: 4.35,   unit: 'g/cm³',   status: 'verified', noteEs: 'Sólido ortorrómbico a 20 °C', noteEn: 'Orthorhombic solid at 20 °C' },
      meltingPoint:       { value: 209.7,  unit: '°C',      status: 'verified', noteEs: 'A 1 atm', noteEn: 'At 1 atm' },
      boilingPoint:       { value: null,   unit: '°C',      status: 'not_applicable', noteEs: 'Descompone a ~440 °C en Ag, NO₂ y O₂', noteEn: 'Decomposes at ~440 °C into Ag, NO₂ and O₂' },
      solubilityWater20C: { value: 216.0,  unit: 'g/100mL', status: 'verified', noteEs: 'Muy soluble en agua a 20 °C', noteEn: 'Very soluble in water at 20 °C' },
      acidBaseProfile:    { value: 'Sal prácticamente neutra en solución acuosa', unit: 'pH ≈ 6.0', status: 'verified', noteEs: 'Leve hidrólisis de Ag⁺', noteEn: 'Slight Ag⁺ hydrolysis' },
      flameColor:         { value: null,   unit: null,      status: 'not_applicable', noteEs: 'Ag⁺ no produce coloración diagnóstica en llama Bunsen', noteEn: 'Ag⁺ produces no diagnostic Bunsen flame color' }
    },
    presentations: [
      {
        id: 'agno3_aq_01m',
        formType: 'aqueous_solution',
        labelEs: 'Disolución acuosa 0.10 M (Frasco ámbar)',
        labelEn: '0.10 M Aqueous Solution (Amber bottle)',
        defaultUnit: 'mL',
        concentration: { value: 0.1, unit: 'M', status: 'verified' },
        appearanceHex: '#F4EFE6'
      },
      {
        id: 'agno3_solid_crystals',
        formType: 'solid_crystals',
        labelEs: 'Cristales incoloros (Sólido)',
        labelEn: 'Colorless crystals (Solid)',
        defaultUnit: 'g',
        concentration: { value: null, unit: null, status: 'not_applicable' },
        appearanceHex: '#F4EFE6'
      }
    ],
    tags: ['sal', 'nitrato', 'plata', 'precipitación', 'fotosensible']
  },

  {
    id: 'cuso4',
    entityKind: 'compound',
    category: 'salt',
    names: {
      es: 'Sulfato de cobre(II)',
      en: 'Copper(II) Sulfate'
    },
    formula: 'CuSO₄',
    symbol: null,
    synonyms: {
      es: ['sulfato cúprico', 'vitriolo azul (hidratado)', 'caparrosa azul'],
      en: ['cupric sulfate', 'blue vitriol (hydrated)', 'bluestone']
    },
    referenceState: 'solid',
    verificationStatus: 'verified',
    sourceRecord: {
      sourceName: 'PubChem / CRC Handbook of Chemistry and Physics',
      versionOrDate: '104th Ed. (2023)',
      referenceId: 'CAS 7758-98-7 · PubChem CID 24462',
      notesEs: 'Forma iones complejos acuo [Cu(H₂O)₆]²⁺ de color azul característico.',
      notesEn: 'Forms characteristic blue [Cu(H₂O)₆]²⁺ aquo complex ions.'
    },
    properties: {
      molarMass:          { value: 159.609, unit: 'g/mol',   status: 'verified', noteEs: 'Forma anhidra CuSO₄', noteEn: 'Anhydrous CuSO₄ form' },
      density:            { value: 3.60,    unit: 'g/cm³',   status: 'verified', noteEs: 'Anhidro (2.28 g/cm³ pentahidratado)', noteEn: 'Anhydrous (2.28 g/cm³ pentahydrate)' },
      meltingPoint:       { value: null,    unit: '°C',      status: 'not_applicable', noteEs: 'Descompone a >560 °C en CuO y SO₃', noteEn: 'Decomposes at >560 °C into CuO and SO₃' },
      boilingPoint:       { value: null,    unit: '°C',      status: 'not_applicable', noteEs: 'Descompone antes de hervir', noteEn: 'Decomposes before boiling' },
      solubilityWater20C: { value: 20.7,    unit: 'g/100mL', status: 'verified', noteEs: 'Expresado como CuSO₄ anhidro en agua a 20 °C', noteEn: 'Expressed as anhydrous CuSO₄ in water at 20 °C' },
      acidBaseProfile:    { value: 'Sal débilmente ácida por hidrólisis del catión Cu²⁺', unit: 'pH ≈ 4.2 (0.2 M)', status: 'verified', noteEs: 'Hidrólisis ácida débil', noteEn: 'Weak acidic hydrolysis' },
      flameColor:         { value: 'Verde azulado esmeralda (Cu²⁺)', unit: '510 nm', status: 'verified', noteEs: 'Emisión característica del cobre', noteEn: 'Characteristic copper emission' }
    },
    presentations: [
      {
        id: 'cuso4_solid_crystals',
        formType: 'solid_crystals',
        labelEs: 'Cristales azules (Sólido)',
        labelEn: 'Blue crystals (Solid)',
        defaultUnit: 'g',
        concentration: { value: null, unit: null, status: 'not_applicable' },
        appearanceHex: '#8AB8CE'
      },
      {
        id: 'cuso4_aq_02m',
        formType: 'aqueous_solution',
        labelEs: 'Disolución acuosa azul 0.20 M',
        labelEn: '0.20 M Blue Aqueous Solution',
        defaultUnit: 'mL',
        concentration: { value: 0.2, unit: 'M', status: 'verified' },
        appearanceHex: '#8AB8CE'
      }
    ],
    tags: ['sal', 'cobre', 'transición', 'ensayo-llama', 'redox']
  },

  {
    id: 'zn',
    entityKind: 'element',
    category: 'element_metal',
    names: {
      es: 'Cinc (Zinc)',
      en: 'Zinc'
    },
    formula: 'Zn',
    symbol: 'Zn',
    synonyms: {
      es: ['zinc metálico', 'cinc en granalla', 'elemento 30'],
      en: ['metallic zinc', 'zinc metal', 'element 30']
    },
    referenceState: 'solid',
    verificationStatus: 'verified',
    sourceRecord: {
      sourceName: 'IUPAC Standard Atomic Weights / CRC Handbook',
      versionOrDate: '2021 / 104th Ed.',
      referenceId: 'Z = 30 · CAS 7440-66-6',
      notesEs: 'Metal reductor activo frente a ácidos minerales (E° = -0.76 V).',
      notesEn: 'Active reducing metal with mineral acids (E° = -0.76 V).'
    },
    properties: {
      molarMass:          { value: 65.38,  unit: 'g/mol',   status: 'verified', noteEs: 'Peso atómico estándar IUPAC', noteEn: 'Standard IUPAC atomic weight' },
      density:            { value: 7.14,   unit: 'g/cm³',   status: 'verified', noteEs: 'A 20 °C', noteEn: 'At 20 °C' },
      meltingPoint:       { value: 419.53, unit: '°C',      status: 'verified', noteEs: 'A 1 atm', noteEn: 'At 1 atm' },
      boilingPoint:       { value: 907,    unit: '°C',      status: 'verified', noteEs: 'A 1 atm', noteEn: 'At 1 atm' },
      solubilityWater20C: { value: null,   unit: 'g/100mL', status: 'not_applicable', noteEs: 'Insoluble en agua pura; reacciona con ácidos', noteEn: 'Insoluble in pure water; reacts with acids' },
      acidBaseProfile:    { value: 'Metal anfótero (reacciona con ácidos y bases fuertes en caliente)', unit: 'E° = -0.76 V', status: 'verified', noteEs: 'Par redox Zn²⁺/Zn', noteEn: 'Zn²⁺/Zn redox couple' },
      flameColor:         { value: 'Destello blanco-azulado tenue (en ignición de polvo)', unit: null, status: 'didactic_approximation', noteEs: 'Observado solo con polvo fino en llama oxidante', noteEn: 'Observed only with fine powder in oxidizing flame' }
    },
    presentations: [
      {
        id: 'zn_granules',
        formType: 'solid_granules',
        labelEs: 'Granalla metálica de cinc',
        labelEn: 'Metallic zinc granules (mossy)',
        defaultUnit: 'g',
        concentration: { value: null, unit: null, status: 'not_applicable' },
        appearanceHex: '#8AB8CE'
      },
      {
        id: 'zn_powder',
        formType: 'solid_powder',
        labelEs: 'Polvo fino de cinc',
        labelEn: 'Fine zinc powder',
        defaultUnit: 'g',
        concentration: { value: null, unit: null, status: 'not_applicable' },
        appearanceHex: '#8AB8CE'
      }
    ],
    tags: ['elemento', 'metal', 'reductor', 'redox', 'granalla']
  },

  {
    id: 'mg',
    entityKind: 'element',
    category: 'element_metal',
    names: {
      es: 'Magnesio',
      en: 'Magnesium'
    },
    formula: 'Mg',
    symbol: 'Mg',
    synonyms: {
      es: ['magnesio metálico', 'cinta de magnesio', 'elemento 12'],
      en: ['metallic magnesium', 'magnesium ribbon', 'element 12']
    },
    referenceState: 'solid',
    verificationStatus: 'verified',
    sourceRecord: {
      sourceName: 'IUPAC Standard Atomic Weights / CRC Handbook',
      versionOrDate: '2021 / 104th Ed.',
      referenceId: 'Z = 12 · CAS 7439-95-4',
      notesEs: 'Metal alcalinotérreo muy electropositivo (E° = -2.37 V).',
      notesEn: 'Highly electropositive alkaline earth metal (E° = -2.37 V).'
    },
    properties: {
      molarMass:          { value: 24.305, unit: 'g/mol',   status: 'verified', noteEs: 'Peso atómico estándar IUPAC', noteEn: 'Standard IUPAC atomic weight' },
      density:            { value: 1.738,  unit: 'g/cm³',   status: 'verified', noteEs: 'A 20 °C', noteEn: 'At 20 °C' },
      meltingPoint:       { value: 650,    unit: '°C',      status: 'verified', noteEs: 'A 1 atm', noteEn: 'At 1 atm' },
      boilingPoint:       { value: 1091,   unit: '°C',      status: 'verified', noteEs: 'A 1 atm', noteEn: 'At 1 atm' },
      solubilityWater20C: { value: null,   unit: 'g/100mL', status: 'not_applicable', noteEs: 'Reacciona muy lentamente con agua fría; rápido con vapor o ácidos', noteEn: 'Reacts very slowly with cold water; fast with steam or acids' },
      acidBaseProfile:    { value: 'Metal reductor alcalinotérreo; su óxido MgO es básico', unit: 'E° = -2.37 V', status: 'verified', noteEs: 'Par redox Mg²⁺/Mg', noteEn: 'Mg²⁺/Mg redox couple' },
      flameColor:         { value: 'Luz blanca actínica deslumbrante (combustión de cinta)', unit: null, status: 'verified', noteEs: 'Oxidación térmica a MgO incandescente', noteEn: 'Thermal oxidation to incandescent MgO' }
    },
    presentations: [
      {
        id: 'mg_ribbon',
        formType: 'solid_ribbon',
        labelEs: 'Cinta de magnesio metálico',
        labelEn: 'Metallic magnesium ribbon',
        defaultUnit: 'g',
        concentration: { value: null, unit: null, status: 'not_applicable' },
        appearanceHex: '#F4EFE6'
      }
    ],
    tags: ['elemento', 'metal', 'alcalinotérreo', 'cinta', 'ignición']
  },

  {
    id: 'co2',
    entityKind: 'compound',
    category: 'gas',
    names: {
      es: 'Dióxido de carbono',
      en: 'Carbon Dioxide'
    },
    formula: 'CO₂',
    symbol: null,
    synonyms: {
      es: ['anhídrido carbónico', 'gas carbónico', 'hielo seco (sólido)'],
      en: ['carbonic acid gas', 'carbonic anhydride', 'dry ice (solid)']
    },
    referenceState: 'gas',
    verificationStatus: 'verified',
    sourceRecord: {
      sourceName: 'NIST Chemistry WebBook (SRD 69)',
      versionOrDate: '2024.1',
      referenceId: 'CAS 124-38-9 · PubChem CID 280',
      notesEs: 'Gas incoloro no inflamable; desplaza al oxígeno y apaga una astilla encendida.',
      notesEn: 'Colorless non-flammable gas; displaces oxygen and extinguishes a glowing splint.'
    },
    properties: {
      molarMass:          { value: 44.01,   unit: 'g/mol',   status: 'verified', noteEs: 'IUPAC 2021', noteEn: 'IUPAC 2021' },
      density:            { value: 0.00184, unit: 'g/cm³',   status: 'verified', noteEs: 'Gas a 20 °C y 1 atm (1.84 g/L)', noteEn: 'Gas at 20 °C and 1 atm (1.84 g/L)' },
      meltingPoint:       { value: null,    unit: '°C',      status: 'not_applicable', noteEs: 'No funde a 1 atm (punto triple a 5.11 atm y -56.6 °C)', noteEn: 'Does not melt at 1 atm (triple point at 5.11 atm and -56.6 °C)' },
      boilingPoint:       { value: -78.46,  unit: '°C',      status: 'verified', noteEs: 'Temperatura de sublimación a 1 atm', noteEn: 'Sublimation temperature at 1 atm' },
      solubilityWater20C: { value: 0.169,   unit: 'g/100mL', status: 'verified', noteEs: 'A 20 °C y 1 atm (forma equilibrio H₂CO₃)', noteEn: 'At 20 °C and 1 atm (forms H₂CO₃ equilibrium)' },
      acidBaseProfile:    { value: 'Óxido ácido (forma ácido carbónico débil en agua)', unit: 'pKa₁ = 6.35', status: 'verified', noteEs: 'CO₂(aq) + H₂O ⇌ H₂CO₃', noteEn: 'CO₂(aq) + H₂O ⇌ H₂CO₃' },
      flameColor:         { value: null,    unit: null,      status: 'not_applicable', noteEs: 'Gas inerte frente a la llama (extintor)', noteEn: 'Flame-extinguishing gas' }
    },
    presentations: [
      {
        id: 'co2_gas',
        formType: 'gas',
        labelEs: 'Gas puro / Efervescencia liberada',
        labelEn: 'Pure gas / Released effervescence',
        defaultUnit: 'mol',
        concentration: { value: null, unit: null, status: 'not_applicable' },
        appearanceHex: '#8AB8CE'
      }
    ],
    tags: ['gas', 'óxido-ácido', 'efervescencia', 'incombustible']
  },

  {
    id: 'phenolphthalein',
    entityKind: 'indicator',
    category: 'indicator',
    names: {
      es: 'Fenolftaleína (Indicador)',
      en: 'Phenolphthalein (Indicator)'
    },
    formula: 'C₂₀H₁₄O₄',
    symbol: null,
    synonyms: {
      es: ['3,3-bis(4-hidroxifenil)isobenzofuran-1(3H)-ona', 'indicador ácido-base fenolftaleína'],
      en: ['3,3-bis(4-hydroxyphenyl)isobenzofuran-1(3H)-one', 'phenolphthalein indicator']
    },
    referenceState: 'solid',
    verificationStatus: 'didactic_approximation',
    sourceRecord: {
      sourceName: 'PubChem / Vogel’s Textbook of Quantitative Chemical Analysis',
      versionOrDate: '6th Ed. / PubChem 2024',
      referenceId: 'CAS 77-09-8 · PubChem CID 4764',
      notesEs: 'Indicador de viraje incoloro (pH < 8.2) a rosa-magenta (pH > 10.0).',
      notesEn: 'Indicator transitioning from colorless (pH < 8.2) to pink-magenta (pH > 10.0).'
    },
    properties: {
      molarMass:          { value: 318.32, unit: 'g/mol',   status: 'verified', noteEs: 'Compuesto puro C₂₀H₁₄O₄', noteEn: 'Pure compound C₂₀H₁₄O₄' },
      density:            { value: 1.277,  unit: 'g/cm³',   status: 'verified', noteEs: 'Sólido cristalino a 20 °C', noteEn: 'Crystalline solid at 20 °C' },
      meltingPoint:       { value: 262.5,  unit: '°C',      status: 'verified', noteEs: 'Rango 260–263 °C', noteEn: 'Range 260–263 °C' },
      boilingPoint:       { value: null,   unit: '°C',      status: 'unknown',  noteEs: 'Descompone a alta temperatura; dato exacto no tabulado', noteEn: 'Decomposes at high temperature; exact datum not tabulated' },
      solubilityWater20C: { value: null,   unit: 'g/100mL', status: 'pending_review', noteEs: 'Casi insoluble en agua pura; se emplea en mezcla etanol-agua (en revisión científica)', noteEn: 'Nearly insoluble in pure water; used in ethanol-water mixture (pending review)' },
      acidBaseProfile:    { value: 'Intervalo de viraje pH 8.2 (incoloro) → 10.0 (magenta)', unit: 'pKa ≈ 9.4', status: 'didactic_approximation', noteEs: 'Modelo didáctico de interpolación cromática para Fase 8', noteEn: 'Didactic color interpolation model for Phase 8' },
      flameColor:         { value: null,   unit: null,      status: 'not_applicable', noteEs: 'Indicador orgánico en gotero', noteEn: 'Organic dropper indicator' }
    },
    presentations: [
      {
        id: 'phenolphthalein_dropper',
        formType: 'indicator_solution',
        labelEs: 'Gotero hidroalcohólico al 1 % (p/v)',
        labelEn: '1 % (w/v) Hydroalcoholic dropper',
        defaultUnit: 'drops',
        concentration: { value: 1.0, unit: '%w/v', status: 'didactic_approximation' },
        appearanceHex: '#FF1E8E'
      }
    ],
    tags: ['indicador', 'ácido-base', 'titulación', 'gotero']
  },

  {
    id: 'universal_indicator',
    entityKind: 'mixture',
    category: 'indicator',
    names: {
      es: 'Indicador Universal pH (Mezcla Yamada)',
      en: 'Universal pH Indicator (Yamada Mixture)'
    },
    formula: null,
    symbol: null,
    synonyms: {
      es: ['mezcla indicadora universal', 'indicador de amplio espectro pH 1-14'],
      en: ['universal indicator solution', 'wide-range pH indicator']
    },
    referenceState: 'aqueous',
    verificationStatus: 'pending_review',
    sourceRecord: {
      sourceName: 'J. Chem. Educ. (Formulación de Yamada) / Revisión Interna Fase 8',
      versionOrDate: 'Pendiente verificación Fase 8',
      referenceId: 'YAML-IND-UNIV-01',
      notesEs: 'Mezcla de azul de timol, rojo de metilo, azul de bromotimol y fenolftaleína. Curva exacta pendiente de revisión científica para Fase 8.',
      notesEn: 'Mixture of thymol blue, methyl red, bromothymol blue, and phenolphthalein. Exact curve pending scientific review for Phase 8.'
    },
    properties: {
      molarMass:          { value: null, unit: 'g/mol',   status: 'not_applicable', noteEs: 'Es una mezcla multicomponente; no tiene masa molar única', noteEn: 'Multi-component mixture; has no single molar mass' },
      density:            { value: null, unit: 'g/cm³',   status: 'pending_review', noteEs: 'Depende de la proporción etanol/agua (pendiente de revisión)', noteEn: 'Depends on ethanol/water ratio (pending review)' },
      meltingPoint:       { value: null, unit: '°C',      status: 'unknown',        noteEs: 'No determinado para la mezcla indicadora', noteEn: 'Undetermined for indicator mixture' },
      boilingPoint:       { value: null, unit: '°C',      status: 'unknown',        noteEs: 'No determinado para la mezcla indicadora', noteEn: 'Undetermined for indicator mixture' },
      solubilityWater20C: { value: null, unit: 'g/100mL', status: 'not_applicable', noteEs: 'Mezcla líquida miscible en fase acuosa', noteEn: 'Liquid mixture miscible in aqueous phase' },
      acidBaseProfile:    { value: 'Espectro continuo pH 1 (rojo) → 7 (verde) → 14 (violeta)', unit: 'pH 1–14', status: 'pending_review', noteEs: 'No usar en cálculos estequiométricos críticos', noteEn: 'Do not use in critical stoichiometric calculations' },
      flameColor:         { value: null, unit: null,      status: 'not_applicable', noteEs: 'No aplica', noteEn: 'Not applicable' }
    },
    presentations: [
      {
        id: 'universal_indicator_dropper',
        formType: 'indicator_solution',
        labelEs: 'Gotero de Indicador Universal',
        labelEn: 'Universal Indicator Dropper',
        defaultUnit: 'drops',
        concentration: { value: null, unit: null, status: 'not_applicable' },
        appearanceHex: '#74B743'
      }
    ],
    tags: ['indicador', 'mezcla', 'espectro-ph', 'en-revisión']
  },

  {
    id: 'h2',
    entityKind: 'element',
    category: 'gas',
    names: {
      es: 'Gas hidrógeno',
      en: 'Hydrogen gas'
    },
    formula: 'H₂',
    symbol: 'H',
    synonyms: {
      es: ['dihidrógeno', 'hidrógeno molecular'],
      en: ['dihydrogen', 'molecular hydrogen']
    },
    referenceState: 'gas',
    verificationStatus: 'verified',
    sourceRecord: {
      sourceName: 'NIST Chemistry WebBook / IUPAC 2021',
      versionOrDate: '2024',
      referenceId: 'CAS 1333-74-0 · PubChem CID 783',
      notesEs: 'Gas diatómico incoloro, inodoro y altamente combustible.',
      notesEn: 'Colorless, odorless, highly flammable diatomic gas.'
    },
    properties: {
      molarMass:          { value: 2.016, unit: 'g/mol',   status: 'verified', noteEs: 'Masa molar estándar IUPAC', noteEn: 'Standard IUPAC molar mass' },
      density:            { value: 0.00008988, unit: 'g/cm³', status: 'verified', noteEs: 'A 0 °C y 1 atm (0.08988 g/L)', noteEn: 'At 0 °C and 1 atm (0.08988 g/L)' },
      meltingPoint:       { value: -259.16, unit: '°C',    status: 'verified', noteEs: 'Punto de fusión a 1 atm', noteEn: 'Melting point at 1 atm' },
      boilingPoint:       { value: -252.87, unit: '°C',    status: 'verified', noteEs: 'Punto de ebullición a 1 atm', noteEn: 'Boiling point at 1 atm' },
      solubilityWater20C: { value: 0.00016, unit: 'g/100mL', status: 'verified', noteEs: 'Ligeramente soluble en agua', noteEn: 'Slightly soluble in water' },
      acidBaseProfile:    { value: 'Gas neutro no ionizable en agua', unit: null, status: 'verified', noteEs: 'Inerte frente al pH acuoso', noteEn: 'Inert to aqueous pH' },
      flameColor:         { value: 'Gas altamente inflamable: ignición rápida / pop en llama virtual con formación de vapor de agua', unit: null, status: 'verified', noteEs: 'Reacción 2H₂ + O₂ → 2H₂O', noteEn: 'Reaction 2H2 + O2 -> 2H2O' }
    },
    presentations: [
      {
        id: 'h2_gas',
        formType: 'gas',
        labelEs: 'Gas desprendido (Fase gaseosa)',
        labelEn: 'Evolved gas (Gas phase)',
        defaultUnit: 'mL',
        concentration: { value: null, unit: null, status: 'not_applicable' },
        appearanceHex: '#8AB8CE'
      }
    ],
    tags: ['gas', 'combustible', 'inflamable', 'elemento']
  },

  {
    id: 'zncl2',
    entityKind: 'compound',
    category: 'salt',
    names: {
      es: 'Cloruro de cinc',
      en: 'Zinc chloride'
    },
    formula: 'ZnCl₂',
    symbol: null,
    synonyms: {
      es: ['dicloruro de cinc', 'sal de cinc'],
      en: ['zinc dichloride', 'butter of zinc']
    },
    referenceState: 'solid',
    verificationStatus: 'verified',
    sourceRecord: {
      sourceName: 'CRC Handbook of Chemistry and Physics / NIST',
      versionOrDate: '104th Ed. (2023)',
      referenceId: 'CAS 7646-85-7 · PubChem CID 3007855',
      notesEs: 'Sal inorgánica delicuescente muy soluble en agua.',
      notesEn: 'Deliquescent inorganic salt highly soluble in water.'
    },
    properties: {
      molarMass:          { value: 136.286, unit: 'g/mol',   status: 'verified', noteEs: 'Masa molar estándar IUPAC 2021', noteEn: 'Standard IUPAC 2021 molar mass' },
      density:            { value: 2.907, unit: 'g/cm³',    status: 'verified', noteEs: 'A 25 °C en estado sólido', noteEn: 'At 25 °C in solid state' },
      meltingPoint:       { value: 290, unit: '°C',         status: 'verified', noteEs: 'Punto de fusión anhidro', noteEn: 'Anhydrous melting point' },
      boilingPoint:       { value: 732, unit: '°C',         status: 'verified', noteEs: 'Punto de ebullición a 1 atm', noteEn: 'Boiling point at 1 atm' },
      solubilityWater20C: { value: 432, unit: 'g/100mL',    status: 'verified', noteEs: 'Altamente soluble a 20 °C', noteEn: 'Highly soluble at 20 °C' },
      acidBaseProfile:    { value: 'Ácido de Lewis / disolución acuosa ligeramente ácida por hidrólisis (pH ~4)', unit: 'pH ~4', status: 'verified', noteEs: 'Hidrólisis de Zn²⁺', noteEn: 'Zn²⁺ hydrolysis' },
      flameColor:         { value: null, unit: null,         status: 'not_applicable', noteEs: 'Zn²⁺ no produce coloración diagnóstica en llama Bunsen', noteEn: 'Zn²⁺ produces no diagnostic color in Bunsen flame' }
    },
    presentations: [
      {
        id: 'zncl2_solid_granules',
        formType: 'solid_granules',
        labelEs: 'Gránulos delicuescentes de ZnCl₂',
        labelEn: 'Deliquescent ZnCl₂ granules',
        defaultUnit: 'g',
        concentration: { value: null, unit: null, status: 'not_applicable' },
        appearanceHex: '#F4EFE6'
      },
      {
        id: 'zncl2_aq_05m',
        formType: 'aqueous_solution',
        labelEs: 'Disolución acuosa 0.50 M',
        labelEn: '0.50 M Aqueous Solution',
        defaultUnit: 'mL',
        concentration: { value: 0.5, unit: 'M', status: 'verified' },
        appearanceHex: '#F4EFE6'
      }
    ],
    tags: ['sal', 'compuesto', 'soluble', 'producto-redox']
  },

  {
    id: 'hno3',
    entityKind: 'compound',
    category: 'acid',
    names: {
      es: 'Ácido nítrico',
      en: 'Nitric Acid'
    },
    formula: 'HNO3',
    symbol: null,
    synonyms: {
      es: ['ácido trioxonítrico(V)', 'agua fuerte', 'espíritu de nitro'],
      en: ['hydrogen nitrate', 'aqua fortis', 'spirits of nitre']
    },
    referenceState: 'liquid',
    verificationStatus: 'verified',
    sourceRecord: {
      sourceName: 'PubChem / CRC Handbook of Chemistry and Physics',
      versionOrDate: '104th Ed. (2023)',
      referenceId: 'CAS 7697-37-2 · PubChem CID 944',
      notesEs: 'Ácido mineral fuerte oxoácido monoprótico en disolución acuosa.',
      notesEn: 'Strong monoprotic mineral oxoacid in aqueous solution.'
    },
    properties: {
      molarMass:          { value: 63.012, unit: 'g/mol',   status: 'verified', noteEs: 'Masa molar estándar IUPAC 2021', noteEn: 'Standard IUPAC 2021 molar mass' },
      density:            { value: 1.031,  unit: 'g/cm³',   status: 'verified', noteEs: 'Disolución acuosa 1.0 M a 20 °C', noteEn: '1.0 M aqueous solution at 20 °C' },
      meltingPoint:       { value: -42.0,  unit: '°C',      status: 'verified', noteEs: 'HNO₃ anhidro puro', noteEn: 'Pure anhydrous HNO₃' },
      boilingPoint:       { value: 83.0,   unit: '°C',      status: 'verified', noteEs: 'HNO₃ puro a 1 atm', noteEn: 'Pure HNO₃ at 1 atm' },
      solubilityWater20C: { value: null,   unit: 'g/100mL', status: 'not_applicable', noteEs: 'Completamente miscible en agua', noteEn: 'Completely miscible with water' },
      acidBaseProfile:    { value: 'Ácido monoprótico fuerte (pKa = -1.4)', unit: 'pKa = -1.4', status: 'verified', noteEs: 'Disociación prácticamente completa', noteEn: 'Virtually complete dissociation' },
      flameColor:         { value: null,   unit: null,      status: 'not_applicable', noteEs: 'Sin emisión característica en llama', noteEn: 'No characteristic flame emission' }
    },
    presentations: [
      {
        id: 'hno3_aq_1m',
        formType: 'aqueous_solution',
        labelEs: 'Disolución acuosa 1.0 M',
        labelEn: '1.0 M Aqueous Solution',
        defaultUnit: 'mL',
        concentration: { value: 1.0, unit: 'M', status: 'verified' },
        appearanceHex: '#F4EFE6'
      }
    ],
    tags: ['ácido', 'compuesto', 'fuerte', 'mineral']
  },

  {
    id: 'koh',
    entityKind: 'compound',
    category: 'base',
    names: {
      es: 'Hidróxido de potasio',
      en: 'Potassium Hydroxide'
    },
    formula: 'KOH',
    symbol: null,
    synonyms: {
      es: ['potasa cáustica', 'hidrato de potasio'],
      en: ['caustic potash', 'potassium hydrate']
    },
    referenceState: 'solid',
    verificationStatus: 'verified',
    sourceRecord: {
      sourceName: 'PubChem / CRC Handbook of Chemistry and Physics',
      versionOrDate: '104th Ed. (2023)',
      referenceId: 'CAS 1310-58-3 · PubChem CID 4879',
      notesEs: 'Base inorgánica fuerte altamente higroscópica.',
      notesEn: 'Strong inorganic base, highly hygroscopic.'
    },
    properties: {
      molarMass:          { value: 56.105, unit: 'g/mol',   status: 'verified', noteEs: 'Masa molar estándar IUPAC 2021', noteEn: 'Standard IUPAC 2021 molar mass' },
      density:            { value: 2.044,  unit: 'g/cm³',   status: 'verified', noteEs: 'Sólido puro a 20 °C', noteEn: 'Pure solid at 20 °C' },
      meltingPoint:       { value: 360,    unit: '°C',      status: 'verified', noteEs: 'Sólido anhidro', noteEn: 'Anhydrous solid' },
      boilingPoint:       { value: 1327,   unit: '°C',      status: 'verified', noteEs: 'Punto de ebullición a 1 atm', noteEn: 'Boiling point at 1 atm' },
      solubilityWater20C: { value: 121.0,  unit: 'g/100mL', status: 'verified', noteEs: 'Muy soluble con fuerte desprendimiento térmico', noteEn: 'Very soluble with strong heat evolution' },
      acidBaseProfile:    { value: 'Base fuerte monohidroxílica (disociación total)', unit: 'pH ~14 (1 M)', status: 'verified', noteEs: 'Alcalinidad fuerte', noteEn: 'Strong alkalinity' },
      flameColor:         { value: 'Violeta tenue (766.5 nm)', unit: '766.5 nm', status: 'verified', noteEs: 'Emisión atómica de K⁺', noteEn: 'K⁺ atomic emission' }
    },
    presentations: [
      {
        id: 'koh_solid_pellets',
        formType: 'solid_crystals',
        labelEs: 'Lentejas sólidas de KOH',
        labelEn: 'Solid KOH pellets',
        defaultUnit: 'g',
        concentration: { value: null, unit: null, status: 'not_applicable' },
        appearanceHex: '#F4EFE6'
      },
      {
        id: 'koh_aq_1m',
        formType: 'aqueous_solution',
        labelEs: 'Disolución acuosa 1.0 M',
        labelEn: '1.0 M Aqueous Solution',
        defaultUnit: 'mL',
        concentration: { value: 1.0, unit: 'M', status: 'verified' },
        appearanceHex: '#F4EFE6'
      }
    ],
    tags: ['base', 'compuesto', 'fuerte', 'alcalino', 'lentejas']
  },

  {
    id: 'nh3_aq',
    entityKind: 'solution',
    category: 'base',
    names: {
      es: 'Amoníaco acuoso',
      en: 'Aqueous Ammonia'
    },
    formula: 'NH3',
    symbol: null,
    synonyms: {
      es: ['hidróxido de amonio', 'agua de amoníaco', 'espíritu de Hartshorn'],
      en: ['ammonium hydroxide', 'ammonia water', 'ammoniacal liquor']
    },
    referenceState: 'aqueous',
    verificationStatus: 'verified',
    sourceRecord: {
      sourceName: 'PubChem / CRC Handbook of Chemistry and Physics',
      versionOrDate: '104th Ed. (2023)',
      referenceId: 'CAS 1336-21-6 · PubChem CID 222',
      notesEs: 'Disolución de gas amoníaco en equilibrio de hidrólisis básica: NH3 + H2O <=> NH4+ + OH-.',
      notesEn: 'Aqueous ammonia in basic hydrolysis equilibrium: NH3 + H2O <=> NH4+ + OH-.'
    },
    properties: {
      molarMass:          { value: 17.031, unit: 'g/mol',   status: 'verified', noteEs: 'Masa molar del soluto NH₃ (IUPAC 2021)', noteEn: 'Molar mass of NH₃ solute (IUPAC 2021)' },
      density:            { value: 0.993,  unit: 'g/cm³',   status: 'verified', noteEs: 'Disolución acuosa 1.0 M a 20 °C', noteEn: '1.0 M aqueous solution at 20 °C' },
      meltingPoint:       { value: -77.7,  unit: '°C',      status: 'verified', noteEs: 'NH₃ puro', noteEn: 'Pure NH₃' },
      boilingPoint:       { value: -33.3,  unit: '°C',      status: 'verified', noteEs: 'Gas NH₃ a 1 atm', noteEn: 'NH₃ gas at 1 atm' },
      solubilityWater20C: { value: 52.9,   unit: 'g/100mL', status: 'verified', noteEs: 'Solubilidad del gas a 20 °C y 1 atm', noteEn: 'Gas solubility at 20 °C and 1 atm' },
      acidBaseProfile:    { value: 'Base débil (Kb = 1.8×10⁻⁵, pKb = 4.75)', unit: 'pKb = 4.75', status: 'verified', noteEs: 'Equilibrio básico débil', noteEn: 'Weak basic equilibrium' },
      flameColor:         { value: null,   unit: null,      status: 'not_applicable', noteEs: 'Sin emisión en llama', noteEn: 'No flame emission' }
    },
    presentations: [
      {
        id: 'nh3_aq_1m',
        formType: 'aqueous_solution',
        labelEs: 'Disolución acuosa 1.0 M',
        labelEn: '1.0 M Aqueous Solution',
        defaultUnit: 'mL',
        concentration: { value: 1.0, unit: 'M', status: 'verified' },
        appearanceHex: '#F4EFE6'
      }
    ],
    tags: ['base', 'disolución', 'débil', 'volátil']
  },

  {
    id: 'caoh2',
    entityKind: 'compound',
    category: 'base',
    names: {
      es: 'Hidróxido de calcio',
      en: 'Calcium Hydroxide'
    },
    formula: 'Ca(OH)2',
    symbol: null,
    synonyms: {
      es: ['cal apagada', 'cal hidratada', 'agua de cal'],
      en: ['slaked lime', 'hydrated lime', 'limewater']
    },
    referenceState: 'solid',
    verificationStatus: 'verified',
    sourceRecord: {
      sourceName: 'PubChem / CRC Handbook of Chemistry and Physics',
      versionOrDate: '104th Ed. (2023)',
      referenceId: 'CAS 1305-62-0 · PubChem CID 6432773',
      notesEs: 'Base moderadamente fuerte pero de baja solubilidad acuosa.',
      notesEn: 'Moderately strong base with low aqueous solubility.'
    },
    properties: {
      molarMass:          { value: 74.092, unit: 'g/mol',   status: 'verified', noteEs: 'Masa molar estándar IUPAC 2021', noteEn: 'Standard IUPAC 2021 molar mass' },
      density:            { value: 2.211,  unit: 'g/cm³',   status: 'verified', noteEs: 'Polvo seco a 20 °C', noteEn: 'Dry powder at 20 °C' },
      meltingPoint:       { value: 580,    unit: '°C',      status: 'verified', noteEs: 'Descompone en CaO + H₂O', noteEn: 'Decomposes to CaO + H₂O' },
      boilingPoint:       { value: null,   unit: '°C',      status: 'not_applicable', noteEs: 'Descompone antes de ebullición', noteEn: 'Decomposes before boiling' },
      solubilityWater20C: { value: 0.173,  unit: 'g/100mL', status: 'verified', noteEs: 'Solubilidad retrógrada: 0.173 g/100mL a 20 °C', noteEn: 'Retrograde solubility: 0.173 g/100mL at 20 °C' },
      acidBaseProfile:    { value: 'Base diprótica fuerte poco soluble (pH agua de cal ~12.4)', unit: 'pH ~12.4', status: 'verified', noteEs: 'Alcalinidad límpida de agua de cal', noteEn: 'Limewater alkalinity' },
      flameColor:         { value: 'Rojo ladrillo anaranjado (622 nm)', unit: '622 nm', status: 'verified', noteEs: 'Bandas moleculares CaOH / Ca⁺', noteEn: 'CaOH / Ca⁺ molecular bands' }
    },
    presentations: [
      {
        id: 'caoh2_solid_powder',
        formType: 'solid_powder',
        labelEs: 'Polvo blanco de Ca(OH)₂ (Cal apagada)',
        labelEn: 'White Ca(OH)₂ powder (Slaked lime)',
        defaultUnit: 'g',
        concentration: { value: null, unit: null, status: 'not_applicable' },
        appearanceHex: '#F4EFE6'
      },
      {
        id: 'caoh2_limewater',
        formType: 'aqueous_solution',
        labelEs: 'Agua de cal límpida saturada (~0.02 M)',
        labelEn: 'Clear saturated limewater (~0.02 M)',
        defaultUnit: 'mL',
        concentration: { value: 0.02, unit: 'M', status: 'verified' },
        appearanceHex: '#F4EFE6'
      }
    ],
    tags: ['base', 'compuesto', 'cal', 'agua-de-cal']
  },

  {
    id: 'kcl',
    entityKind: 'compound',
    category: 'salt',
    names: {
      es: 'Cloruro de potasio',
      en: 'Potassium Chloride'
    },
    formula: 'KCl',
    symbol: null,
    synonyms: {
      es: ['silvina', 'sal potásica'],
      en: ['sylvite', 'muriate of potash']
    },
    referenceState: 'solid',
    verificationStatus: 'verified',
    sourceRecord: {
      sourceName: 'PubChem / CRC Handbook of Chemistry and Physics',
      versionOrDate: '104th Ed. (2023)',
      referenceId: 'CAS 7447-40-7 · PubChem CID 4873',
      notesEs: 'Sal inorgánica neutra muy soluble en agua.',
      notesEn: 'Neutral inorganic salt highly soluble in water.'
    },
    properties: {
      molarMass:          { value: 74.548, unit: 'g/mol',   status: 'verified', noteEs: 'Masa molar estándar IUPAC 2021', noteEn: 'Standard IUPAC 2021 molar mass' },
      density:            { value: 1.984,  unit: 'g/cm³',   status: 'verified', noteEs: 'Sólido cristalino a 20 °C', noteEn: 'Crystalline solid at 20 °C' },
      meltingPoint:       { value: 770,    unit: '°C',      status: 'verified', noteEs: 'Punto de fusión', noteEn: 'Melting point' },
      boilingPoint:       { value: 1420,   unit: '°C',      status: 'verified', noteEs: 'Sublima / ebullición a 1 atm', noteEn: 'Sublimes / boils at 1 atm' },
      solubilityWater20C: { value: 34.2,   unit: 'g/100mL', status: 'verified', noteEs: '34.2 g / 100 mL a 20 °C', noteEn: '34.2 g / 100 mL at 20 °C' },
      acidBaseProfile:    { value: 'Sal neutra (ácido fuerte + base fuerte, pH ~7)', unit: 'pH 7.00', status: 'verified', noteEs: 'Sin hidrólisis apreciable', noteEn: 'No noticeable hydrolysis' },
      flameColor:         { value: 'Violeta / lila tenue (766.5 nm)', unit: '766.5 nm', status: 'verified', noteEs: 'Emisión atómica cuántica de K⁺', noteEn: 'K⁺ atomic emission' }
    },
    presentations: [
      {
        id: 'kcl_solid_crystals',
        formType: 'solid_crystals',
        labelEs: 'Cristales de KCl',
        labelEn: 'KCl crystals',
        defaultUnit: 'g',
        concentration: { value: null, unit: null, status: 'not_applicable' },
        appearanceHex: '#F4EFE6'
      },
      {
        id: 'kcl_aq_1m',
        formType: 'aqueous_solution',
        labelEs: 'Disolución acuosa 1.0 M',
        labelEn: '1.0 M Aqueous Solution',
        defaultUnit: 'mL',
        concentration: { value: 1.0, unit: 'M', status: 'verified' },
        appearanceHex: '#F4EFE6'
      }
    ],
    tags: ['sal', 'compuesto', 'soluble', 'potasio', 'llama-violeta']
  },

  {
    id: 'kno3',
    entityKind: 'compound',
    category: 'salt',
    names: {
      es: 'Nitrato de potasio',
      en: 'Potassium Nitrate'
    },
    formula: 'KNO3',
    symbol: null,
    synonyms: {
      es: ['salitre', 'nitro potásico'],
      en: ['saltpeter', 'nitre']
    },
    referenceState: 'solid',
    verificationStatus: 'verified',
    sourceRecord: {
      sourceName: 'PubChem / CRC Handbook of Chemistry and Physics',
      versionOrDate: '104th Ed. (2023)',
      referenceId: 'CAS 7757-79-1 · PubChem CID 24434',
      notesEs: 'Sal neutra oxidante con solubilidad marcadamente térmica.',
      notesEn: 'Neutral oxidizing salt with strong thermal solubility dependence.'
    },
    properties: {
      molarMass:          { value: 101.102, unit: 'g/mol',  status: 'verified', noteEs: 'Masa molar estándar IUPAC 2021', noteEn: 'Standard IUPAC 2021 molar mass' },
      density:            { value: 2.109,   unit: 'g/cm³',  status: 'verified', noteEs: 'Cristal a 20 °C', noteEn: 'Crystal at 20 °C' },
      meltingPoint:       { value: 334,     unit: '°C',     status: 'verified', noteEs: 'Punto de fusión', noteEn: 'Melting point' },
      boilingPoint:       { value: 400,     unit: '°C',     status: 'verified', noteEs: 'Descompone desprendiendo O₂', noteEn: 'Decomposes releasing O₂' },
      solubilityWater20C: { value: 31.6,    unit: 'g/100mL', status: 'verified', noteEs: '31.6 g/100mL a 20 °C (247 g a 100 °C)', noteEn: '31.6 g/100mL at 20 °C (247 g at 100 °C)' },
      acidBaseProfile:    { value: 'Sal neutra (pH ~7)', unit: 'pH 7.00', status: 'verified', noteEs: 'Sin hidrólisis', noteEn: 'No hydrolysis' },
      flameColor:         { value: 'Violeta / lila tenue (766.5 nm)', unit: '766.5 nm', status: 'verified', noteEs: 'Emisión de K⁺', noteEn: 'K⁺ emission' }
    },
    presentations: [
      {
        id: 'kno3_solid_crystals',
        formType: 'solid_crystals',
        labelEs: 'Cristales de KNO₃',
        labelEn: 'KNO₃ crystals',
        defaultUnit: 'g',
        concentration: { value: null, unit: null, status: 'not_applicable' },
        appearanceHex: '#F4EFE6'
      },
      {
        id: 'kno3_aq_1m',
        formType: 'aqueous_solution',
        labelEs: 'Disolución acuosa 1.0 M',
        labelEn: '1.0 M Aqueous Solution',
        defaultUnit: 'mL',
        concentration: { value: 1.0, unit: 'M', status: 'verified' },
        appearanceHex: '#F4EFE6'
      }
    ],
    tags: ['sal', 'compuesto', 'soluble', 'potasio', 'salitre']
  },

  {
    id: 'ki',
    entityKind: 'compound',
    category: 'salt',
    names: {
      es: 'Yoduro de potasio',
      en: 'Potassium Iodide'
    },
    formula: 'KI',
    symbol: null,
    synonyms: {
      es: ['sal iodada de potasio'],
      en: ['potassium monoiodide']
    },
    referenceState: 'solid',
    verificationStatus: 'verified',
    sourceRecord: {
      sourceName: 'PubChem / CRC Handbook of Chemistry and Physics',
      versionOrDate: '104th Ed. (2023)',
      referenceId: 'CAS 7681-11-0 · PubChem CID 4875',
      notesEs: 'Sal inorgánica muy soluble utilizada en ensayos de precipitación.',
      notesEn: 'Highly soluble inorganic salt used in precipitation assays.'
    },
    properties: {
      molarMass:          { value: 165.998, unit: 'g/mol',  status: 'verified', noteEs: 'Masa molar estándar IUPAC 2021', noteEn: 'Standard IUPAC 2021 molar mass' },
      density:            { value: 3.123,   unit: 'g/cm³',  status: 'verified', noteEs: 'Cristal a 20 °C', noteEn: 'Crystal at 20 °C' },
      meltingPoint:       { value: 681,     unit: '°C',     status: 'verified', noteEs: 'Punto de fusión', noteEn: 'Melting point' },
      boilingPoint:       { value: 1330,    unit: '°C',     status: 'verified', noteEs: 'Punto de ebullición a 1 atm', noteEn: 'Boiling point at 1 atm' },
      solubilityWater20C: { value: 144.0,   unit: 'g/100mL', status: 'verified', noteEs: 'Muy soluble: 144 g / 100 mL a 20 °C', noteEn: 'Very soluble: 144 g / 100 mL at 20 °C' },
      acidBaseProfile:    { value: 'Sal neutra (pH ~7)', unit: 'pH 7.00', status: 'verified', noteEs: 'Sin hidrólisis', noteEn: 'No hydrolysis' },
      flameColor:         { value: 'Violeta / lila tenue (766.5 nm)', unit: '766.5 nm', status: 'verified', noteEs: 'Emisión de K⁺', noteEn: 'K⁺ emission' }
    },
    presentations: [
      {
        id: 'ki_solid_crystals',
        formType: 'solid_crystals',
        labelEs: 'Cristales de KI',
        labelEn: 'KI crystals',
        defaultUnit: 'g',
        concentration: { value: null, unit: null, status: 'not_applicable' },
        appearanceHex: '#F4EFE6'
      },
      {
        id: 'ki_aq_05m',
        formType: 'aqueous_solution',
        labelEs: 'Disolución acuosa 0.50 M',
        labelEn: '0.50 M Aqueous Solution',
        defaultUnit: 'mL',
        concentration: { value: 0.5, unit: 'M', status: 'verified' },
        appearanceHex: '#F4EFE6'
      }
    ],
    tags: ['sal', 'compuesto', 'soluble', 'yoduro', 'reactivo-precipitacion']
  },

  {
    id: 'pb_no3_2',
    entityKind: 'compound',
    category: 'salt',
    names: {
      es: 'Nitrato de plomo(II)',
      en: 'Lead(II) Nitrate'
    },
    formula: 'Pb(NO3)2',
    symbol: null,
    synonyms: {
      es: ['dinitrato de plomo', 'nitrato plumboso'],
      en: ['lead dinitrate', 'plumbous nitrate']
    },
    referenceState: 'solid',
    verificationStatus: 'verified',
    sourceRecord: {
      sourceName: 'PubChem / CRC Handbook of Chemistry and Physics',
      versionOrDate: '104th Ed. (2023)',
      referenceId: 'CAS 10099-74-8 · PubChem CID 24924',
      notesEs: 'Sal soluble de plomo; reacciona con yoduro formando el precipitado amarillo PbI2.',
      notesEn: 'Soluble lead salt; reacts with iodide to form yellow PbI2 precipitate.'
    },
    properties: {
      molarMass:          { value: 331.208, unit: 'g/mol',  status: 'verified', noteEs: 'Masa molar estándar IUPAC 2021', noteEn: 'Standard IUPAC 2021 molar mass' },
      density:            { value: 4.53,    unit: 'g/cm³',  status: 'verified', noteEs: 'Sólido cristalino a 20 °C', noteEn: 'Crystalline solid at 20 °C' },
      meltingPoint:       { value: 470,     unit: '°C',     status: 'verified', noteEs: 'Descompone emitiendo NO₂ y O₂', noteEn: 'Decomposes emitting NO₂ and O₂' },
      boilingPoint:       { value: null,    unit: '°C',     status: 'not_applicable', noteEs: 'Descompone térmicamente', noteEn: 'Thermally decomposes' },
      solubilityWater20C: { value: 52.2,    unit: 'g/100mL', status: 'verified', noteEs: '52.2 g / 100 mL a 20 °C', noteEn: '52.2 g / 100 mL at 20 °C' },
      acidBaseProfile:    { value: 'Ligeramente ácida por hidrólisis de Pb²⁺ (pH ~3.5–4.5)', unit: 'pH ~4', status: 'verified', noteEs: 'Hidrólisis catiónica', noteEn: 'Cationic hydrolysis' },
      flameColor:         { value: 'Azul pálido / grisáceo tenue', unit: null, status: 'verified', noteEs: 'Emisión débil de plomo', noteEn: 'Weak lead emission' }
    },
    presentations: [
      {
        id: 'pb_no3_2_aq_05m',
        formType: 'aqueous_solution',
        labelEs: 'Disolución acuosa 0.50 M',
        labelEn: '0.50 M Aqueous Solution',
        defaultUnit: 'mL',
        concentration: { value: 0.5, unit: 'M', status: 'verified' },
        appearanceHex: '#F4EFE6'
      }
    ],
    tags: ['sal', 'compuesto', 'plomo', 'soluble', 'reactivo-lluvia-de-oro']
  },

  {
    id: 'pbi2',
    entityKind: 'compound',
    category: 'salt',
    names: {
      es: 'Yoduro de plomo(II)',
      en: 'Lead(II) Iodide'
    },
    formula: 'PbI2',
    symbol: null,
    synonyms: {
      es: ['lluvia de oro', 'yoduro plumboso'],
      en: ['golden rain precipitate', 'plumbous iodide']
    },
    referenceState: 'solid',
    verificationStatus: 'verified',
    sourceRecord: {
      sourceName: 'PubChem / CRC Handbook of Chemistry and Physics',
      versionOrDate: '104th Ed. (2023)',
      referenceId: 'CAS 10101-63-0 · PubChem CID 24925',
      notesEs: 'Precipitado cristalino amarillo intenso característico de la reacción "lluvia de oro".',
      notesEn: 'Bright yellow crystalline precipitate characteristic of the golden rain reaction.'
    },
    properties: {
      molarMass:          { value: 461.00,  unit: 'g/mol',  status: 'verified', noteEs: 'Masa molar estándar IUPAC 2021', noteEn: 'Standard IUPAC 2021 molar mass' },
      density:            { value: 6.16,    unit: 'g/cm³',  status: 'verified', noteEs: 'Sólido amarillo a 20 °C', noteEn: 'Yellow solid at 20 °C' },
      meltingPoint:       { value: 402,     unit: '°C',     status: 'verified', noteEs: 'Punto de fusión', noteEn: 'Melting point' },
      boilingPoint:       { value: 954,     unit: '°C',     status: 'verified', noteEs: 'Punto de ebullición', noteEn: 'Boiling point' },
      solubilityWater20C: { value: 0.076,   unit: 'g/100mL', status: 'verified', noteEs: 'Insoluble en frío (Ksp = 9.8×10⁻⁹); redisuelve al hervir', noteEn: 'Insoluble cold (Ksp = 9.8×10⁻⁹); redissolves hot' },
      acidBaseProfile:    { value: 'Insoluble / inerte en pH neutro', unit: 'pH ~7', status: 'verified', noteEs: 'Sal insoluble neutra', noteEn: 'Insoluble neutral salt' },
      flameColor:         { value: null,    unit: null,     status: 'not_applicable', noteEs: 'Sin emisión diagnóstica en llama', noteEn: 'No diagnostic flame emission' }
    },
    presentations: [
      {
        id: 'pbi2_precipitate',
        formType: 'solid_crystals',
        labelEs: 'Precipitado cristalino amarillo brillante (Lluvia de oro)',
        labelEn: 'Bright yellow crystalline precipitate (Golden rain)',
        defaultUnit: 'g',
        concentration: { value: null, unit: null, status: 'not_applicable' },
        appearanceHex: '#FFEE00'
      }
    ],
    tags: ['sal', 'compuesto', 'precipitado', 'amarillo', 'lluvia-de-oro', 'insoluble']
  },

  {
    id: 'bacl2',
    entityKind: 'compound',
    category: 'salt',
    names: {
      es: 'Cloruro de bario',
      en: 'Barium Chloride'
    },
    formula: 'BaCl2',
    symbol: null,
    synonyms: {
      es: ['dicloruro de bario', 'sal bárica'],
      en: ['barium dichloride']
    },
    referenceState: 'solid',
    verificationStatus: 'verified',
    sourceRecord: {
      sourceName: 'PubChem / CRC Handbook of Chemistry and Physics',
      versionOrDate: '104th Ed. (2023)',
      referenceId: 'CAS 10361-37-2 · PubChem CID 25204',
      notesEs: 'Reactivo para identificación y precipitación cuantitativa de sulfatos.',
      notesEn: 'Reagent for identification and quantitative precipitation of sulfates.'
    },
    properties: {
      molarMass:          { value: 208.23,  unit: 'g/mol',  status: 'verified', noteEs: 'Masa molar estándar IUPAC 2021', noteEn: 'Standard IUPAC 2021 molar mass' },
      density:            { value: 3.856,   unit: 'g/cm³',  status: 'verified', noteEs: 'Sólido anhidro a 20 °C', noteEn: 'Anhydrous solid at 20 °C' },
      meltingPoint:       { value: 962,     unit: '°C',     status: 'verified', noteEs: 'Punto de fusión', noteEn: 'Melting point' },
      boilingPoint:       { value: 1560,    unit: '°C',     status: 'verified', noteEs: 'Punto de ebullición', noteEn: 'Boiling point' },
      solubilityWater20C: { value: 35.8,    unit: 'g/100mL', status: 'verified', noteEs: '35.8 g / 100 mL a 20 °C', noteEn: '35.8 g / 100 mL at 20 °C' },
      acidBaseProfile:    { value: 'Sal neutra (pH ~7)', unit: 'pH 7.00', status: 'verified', noteEs: 'Sin hidrólisis', noteEn: 'No hydrolysis' },
      flameColor:         { value: 'Verde manzana característico (524.2 nm)', unit: '524.2 nm', status: 'verified', noteEs: 'Emisión atómica de Ba²⁺', noteEn: 'Ba²⁺ atomic emission' }
    },
    presentations: [
      {
        id: 'bacl2_aq_05m',
        formType: 'aqueous_solution',
        labelEs: 'Disolución acuosa 0.50 M',
        labelEn: '0.50 M Aqueous Solution',
        defaultUnit: 'mL',
        concentration: { value: 0.5, unit: 'M', status: 'verified' },
        appearanceHex: '#F4EFE6'
      }
    ],
    tags: ['sal', 'compuesto', 'soluble', 'bario', 'ensayo-sulfatos', 'llama-verde-manzana']
  },

  {
    id: 'na2so4',
    entityKind: 'compound',
    category: 'salt',
    names: {
      es: 'Sulfato de sodio',
      en: 'Sodium Sulfate'
    },
    formula: 'Na2SO4',
    symbol: null,
    synonyms: {
      es: ['sulfato sódico', 'sal de Glauber anhidra'],
      en: ['disodium sulfate', 'Glauber salt anhydrous']
    },
    referenceState: 'solid',
    verificationStatus: 'verified',
    sourceRecord: {
      sourceName: 'PubChem / CRC Handbook of Chemistry and Physics',
      versionOrDate: '104th Ed. (2023)',
      referenceId: 'CAS 7757-82-6 · PubChem CID 24436',
      notesEs: 'Sal neutra muy soluble, reactivo común de sulfato.',
      notesEn: 'Highly soluble neutral salt, common sulfate reagent.'
    },
    properties: {
      molarMass:          { value: 142.036, unit: 'g/mol',  status: 'verified', noteEs: 'Masa molar estándar IUPAC 2021', noteEn: 'Standard IUPAC 2021 molar mass' },
      density:            { value: 2.664,   unit: 'g/cm³',  status: 'verified', noteEs: 'Sólido anhidro a 20 °C', noteEn: 'Anhydrous solid at 20 °C' },
      meltingPoint:       { value: 884,     unit: '°C',     status: 'verified', noteEs: 'Punto de fusión', noteEn: 'Melting point' },
      boilingPoint:       { value: 1429,    unit: '°C',     status: 'verified', noteEs: 'Punto de ebullición', noteEn: 'Boiling point' },
      solubilityWater20C: { value: 19.5,    unit: 'g/100mL', status: 'verified', noteEs: '19.5 g / 100 mL a 20 °C (pico a 32.4 °C con 49.7 g)', noteEn: '19.5 g / 100 mL at 20 °C' },
      acidBaseProfile:    { value: 'Sal neutra (pH ~7)', unit: 'pH 7.00', status: 'verified', noteEs: 'Sin hidrólisis', noteEn: 'No hydrolysis' },
      flameColor:         { value: 'Amarillo dorado intenso (589.0 nm)', unit: '589.0 nm', status: 'verified', noteEs: 'Emisión atómica de Na⁺', noteEn: 'Na⁺ atomic emission' }
    },
    presentations: [
      {
        id: 'na2so4_solid',
        formType: 'solid_powder',
        labelEs: 'Polvo blanco de Na₂SO₄',
        labelEn: 'White Na₂SO₄ powder',
        defaultUnit: 'g',
        concentration: { value: null, unit: null, status: 'not_applicable' },
        appearanceHex: '#F4EFE6'
      },
      {
        id: 'na2so4_aq_05m',
        formType: 'aqueous_solution',
        labelEs: 'Disolución acuosa 0.50 M',
        labelEn: '0.50 M Aqueous Solution',
        defaultUnit: 'mL',
        concentration: { value: 0.5, unit: 'M', status: 'verified' },
        appearanceHex: '#F4EFE6'
      }
    ],
    tags: ['sal', 'compuesto', 'soluble', 'sulfato', 'sodio']
  },

  {
    id: 'baso4',
    entityKind: 'compound',
    category: 'salt',
    names: {
      es: 'Sulfato de bario',
      en: 'Barium Sulfate'
    },
    formula: 'BaSO4',
    symbol: null,
    synonyms: {
      es: ['barita', 'sulfato bárico'],
      en: ['baryte', 'barite']
    },
    referenceState: 'solid',
    verificationStatus: 'verified',
    sourceRecord: {
      sourceName: 'PubChem / CRC Handbook of Chemistry and Physics',
      versionOrDate: '104th Ed. (2023)',
      referenceId: 'CAS 7727-43-7 · PubChem CID 24414',
      notesEs: 'Precipitado blanco sumamente insoluble (Ksp = 1.1×10⁻¹⁰ a 25 °C).',
      notesEn: 'Extremely insoluble white precipitate (Ksp = 1.1×10⁻¹⁰ at 25 °C).'
    },
    properties: {
      molarMass:          { value: 233.386, unit: 'g/mol',  status: 'verified', noteEs: 'Masa molar estándar IUPAC 2021', noteEn: 'Standard IUPAC 2021 molar mass' },
      density:            { value: 4.49,    unit: 'g/cm³',  status: 'verified', noteEs: 'Sólido blanco denso a 20 °C', noteEn: 'Dense white solid at 20 °C' },
      meltingPoint:       { value: 1580,    unit: '°C',     status: 'verified', noteEs: 'Punto de fusión', noteEn: 'Melting point' },
      boilingPoint:       { value: null,    unit: '°C',     status: 'not_applicable', noteEs: 'Descompone por encima de 1600 °C', noteEn: 'Decomposes above 1600 °C' },
      solubilityWater20C: { value: 0.00024, unit: 'g/100mL', status: 'verified', noteEs: 'Prácticamente insoluble en agua y ácidos diluidos', noteEn: 'Virtually insoluble in water and dilute acids' },
      acidBaseProfile:    { value: 'Insoluble / neutro', unit: 'pH ~7', status: 'verified', noteEs: 'Sal insoluble químicamente inerte', noteEn: 'Insoluble chemically inert salt' },
      flameColor:         { value: 'Verde manzana tenue si se volatiliza', unit: null, status: 'verified', noteEs: 'Ensayo con hilo de platino', noteEn: 'Platinum wire assay' }
    },
    presentations: [
      {
        id: 'baso4_precipitate',
        formType: 'solid_powder',
        labelEs: 'Precipitado blanco pesado de BaSO₄',
        labelEn: 'Dense white BaSO₄ precipitate',
        defaultUnit: 'g',
        concentration: { value: null, unit: null, status: 'not_applicable' },
        appearanceHex: '#F4EFE6'
      }
    ],
    tags: ['sal', 'compuesto', 'precipitado', 'blanco', 'insoluble', 'sulfato']
  },

  {
    id: 'caco3',
    entityKind: 'compound',
    category: 'salt',
    names: {
      es: 'Carbonato de calcio',
      en: 'Calcium Carbonate'
    },
    formula: 'CaCO3',
    symbol: null,
    synonyms: {
      es: ['calcita', 'creta', 'piedra caliza', 'mármol'],
      en: ['calcite', 'chalk', 'limestone', 'marble']
    },
    referenceState: 'solid',
    verificationStatus: 'verified',
    sourceRecord: {
      sourceName: 'PubChem / CRC Handbook of Chemistry and Physics',
      versionOrDate: '104th Ed. (2023)',
      referenceId: 'CAS 471-34-1 · PubChem CID 10112',
      notesEs: 'Sal de calcio insoluble; efervesce vivamente con ácidos desprendiendo CO₂.',
      notesEn: 'Insoluble calcium salt; effervesces briskly with acids releasing CO₂.'
    },
    properties: {
      molarMass:          { value: 100.086, unit: 'g/mol',  status: 'verified', noteEs: 'Masa molar estándar IUPAC 2021', noteEn: 'Standard IUPAC 2021 molar mass' },
      density:            { value: 2.711,   unit: 'g/cm³',  status: 'verified', noteEs: 'Calcita a 20 °C', noteEn: 'Calcite at 20 °C' },
      meltingPoint:       { value: 825,     unit: '°C',     status: 'verified', noteEs: 'Descompone en CaO + CO₂ a 825 °C', noteEn: 'Decomposes to CaO + CO₂ at 825 °C' },
      boilingPoint:       { value: null,    unit: '°C',     status: 'not_applicable', noteEs: 'Descompone térmicamente', noteEn: 'Thermally decomposes' },
      solubilityWater20C: { value: 0.0013,  unit: 'g/100mL', status: 'verified', noteEs: 'Insoluble en agua pura (Ksp = 3.3×10⁻⁹)', noteEn: 'Insoluble in pure water (Ksp = 3.3×10⁻⁹)' },
      acidBaseProfile:    { value: 'Sal de ácido débil (básica en medio ácido por hidrólisis)', unit: 'pH ~9 (saturado)', status: 'verified', noteEs: 'Consume protones H⁺', noteEn: 'Consumes H⁺ protons' },
      flameColor:         { value: 'Rojo ladrillo anaranjado (622 nm)', unit: '622 nm', status: 'verified', noteEs: 'Emisión característica de Ca²⁺', noteEn: 'Ca²⁺ characteristic emission' }
    },
    presentations: [
      {
        id: 'caco3_solid_powder',
        formType: 'solid_powder',
        labelEs: 'Polvo blanco de CaCO₃ (Caliza/Tiza)',
        labelEn: 'White CaCO₃ powder (Limestone/Chalk)',
        defaultUnit: 'g',
        concentration: { value: null, unit: null, status: 'not_applicable' },
        appearanceHex: '#F4EFE6'
      }
    ],
    tags: ['sal', 'compuesto', 'carbonato', 'insoluble', 'efervescente']
  },

  {
    id: 'cacl2',
    entityKind: 'compound',
    category: 'salt',
    names: {
      es: 'Cloruro de calcio',
      en: 'Calcium Chloride'
    },
    formula: 'CaCl2',
    symbol: null,
    synonyms: {
      es: ['dicloruro de calcio'],
      en: ['calcium dichloride']
    },
    referenceState: 'solid',
    verificationStatus: 'verified',
    sourceRecord: {
      sourceName: 'PubChem / CRC Handbook of Chemistry and Physics',
      versionOrDate: '104th Ed. (2023)',
      referenceId: 'CAS 10043-52-4 · PubChem CID 5284359',
      notesEs: 'Sal inorgánica sumamente soluble y delicuescente.',
      notesEn: 'Highly soluble, deliquescent inorganic salt.'
    },
    properties: {
      molarMass:          { value: 110.978, unit: 'g/mol',  status: 'verified', noteEs: 'Masa molar estándar IUPAC 2021', noteEn: 'Standard IUPAC 2021 molar mass' },
      density:            { value: 2.15,    unit: 'g/cm³',  status: 'verified', noteEs: 'Sólido anhidro a 20 °C', noteEn: 'Anhydrous solid at 20 °C' },
      meltingPoint:       { value: 772,     unit: '°C',     status: 'verified', noteEs: 'Punto de fusión anhidro', noteEn: 'Anhydrous melting point' },
      boilingPoint:       { value: 1935,    unit: '°C',     status: 'verified', noteEs: 'Punto de ebullición', noteEn: 'Boiling point' },
      solubilityWater20C: { value: 74.5,    unit: 'g/100mL', status: 'verified', noteEs: 'Muy soluble: 74.5 g / 100 mL a 20 °C', noteEn: 'Very soluble: 74.5 g / 100 mL at 20 °C' },
      acidBaseProfile:    { value: 'Sal neutra (pH ~7)', unit: 'pH 7.00', status: 'verified', noteEs: 'Sin hidrólisis', noteEn: 'No hydrolysis' },
      flameColor:         { value: 'Rojo ladrillo anaranjado (622 nm)', unit: '622 nm', status: 'verified', noteEs: 'Emisión de Ca²⁺', noteEn: 'Ca²⁺ emission' }
    },
    presentations: [
      {
        id: 'cacl2_aq_1m',
        formType: 'aqueous_solution',
        labelEs: 'Disolución acuosa 1.0 M',
        labelEn: '1.0 M Aqueous Solution',
        defaultUnit: 'mL',
        concentration: { value: 1.0, unit: 'M', status: 'verified' },
        appearanceHex: '#F4EFE6'
      }
    ],
    tags: ['sal', 'compuesto', 'calcio', 'soluble', 'delicuescente']
  },

  {
    id: 'cuoh2',
    entityKind: 'compound',
    category: 'base',
    names: {
      es: 'Hidróxido de cobre(II)',
      en: 'Copper(II) Hydroxide'
    },
    formula: 'Cu(OH)2',
    symbol: null,
    synonyms: {
      es: ['hidróxido cúprico', 'azul de Bremen'],
      en: ['cupric hydroxide', 'Bremen blue']
    },
    referenceState: 'solid',
    verificationStatus: 'verified',
    sourceRecord: {
      sourceName: 'PubChem / CRC Handbook of Chemistry and Physics',
      versionOrDate: '104th Ed. (2023)',
      referenceId: 'CAS 20427-59-2 · PubChem CID 44147514',
      notesEs: 'Precipitado gelatinoso azul brillante característico de la reacción CuSO4 + 2 NaOH.',
      notesEn: 'Bright blue gelatinous precipitate characteristic of CuSO4 + 2 NaOH reaction.'
    },
    properties: {
      molarMass:          { value: 97.560,  unit: 'g/mol',  status: 'verified', noteEs: 'Masa molar estándar IUPAC 2021', noteEn: 'Standard IUPAC 2021 molar mass' },
      density:            { value: 3.368,   unit: 'g/cm³',  status: 'verified', noteEs: 'Sólido azul a 20 °C', noteEn: 'Blue solid at 20 °C' },
      meltingPoint:       { value: 80,      unit: '°C',     status: 'verified', noteEs: 'Descompone en CuO negro + H₂O a >80 °C', noteEn: 'Decomposes to black CuO + H₂O at >80 °C' },
      boilingPoint:       { value: null,    unit: '°C',     status: 'not_applicable', noteEs: 'Descompone térmicamente', noteEn: 'Thermally decomposes' },
      solubilityWater20C: { value: 0.0001,  unit: 'g/100mL', status: 'verified', noteEs: 'Insoluble en agua (Ksp = 2.2×10⁻²⁰)', noteEn: 'Insoluble in water (Ksp = 2.2×10⁻²⁰)' },
      acidBaseProfile:    { value: 'Base insoluble débil / anfótera en exceso de OH⁻', unit: 'pH ~7', status: 'verified', noteEs: 'Precipitado básico', noteEn: 'Basic precipitate' },
      flameColor:         { value: 'Verde esmeralda (510.5 nm)', unit: '510.5 nm', status: 'verified', noteEs: 'Emisión atómica de Cu²⁺', noteEn: 'Cu²⁺ atomic emission' }
    },
    presentations: [
      {
        id: 'cuoh2_precipitate',
        formType: 'solid_crystals',
        labelEs: 'Precipitado gelatinoso azul claro de Cu(OH)₂',
        labelEn: 'Light blue gelatinous Cu(OH)₂ precipitate',
        defaultUnit: 'g',
        concentration: { value: null, unit: null, status: 'not_applicable' },
        appearanceHex: '#00F0FF'
      }
    ],
    tags: ['base', 'compuesto', 'cobre', 'precipitado', 'azul', 'insoluble']
  },

  {
    id: 'fecl3',
    entityKind: 'compound',
    category: 'salt',
    names: {
      es: 'Cloruro de hierro(III)',
      en: 'Iron(III) Chloride'
    },
    formula: 'FeCl3',
    symbol: null,
    synonyms: {
      es: ['cloruro férrico', 'tricloruro de hierro'],
      en: ['ferric chloride', 'iron trichloride']
    },
    referenceState: 'solid',
    verificationStatus: 'verified',
    sourceRecord: {
      sourceName: 'PubChem / CRC Handbook of Chemistry and Physics',
      versionOrDate: '104th Ed. (2023)',
      referenceId: 'CAS 7705-08-0 · PubChem CID 24380',
      notesEs: 'Sal férrica muy soluble con disolución acuosa coloreada pardo-amarillenta.',
      notesEn: 'Highly soluble ferric salt with yellow-brown colored aqueous solution.'
    },
    properties: {
      molarMass:          { value: 162.195, unit: 'g/mol',  status: 'verified', noteEs: 'Masa molar estándar IUPAC 2021', noteEn: 'Standard IUPAC 2021 molar mass' },
      density:            { value: 2.898,   unit: 'g/cm³',  status: 'verified', noteEs: 'Sólido anhidro a 20 °C', noteEn: 'Anhydrous solid at 20 °C' },
      meltingPoint:       { value: 306,     unit: '°C',     status: 'verified', noteEs: 'Punto de fusión', noteEn: 'Melting point' },
      boilingPoint:       { value: 315,     unit: '°C',     status: 'verified', noteEs: 'Punto de ebullición', noteEn: 'Boiling point' },
      solubilityWater20C: { value: 91.2,    unit: 'g/100mL', status: 'verified', noteEs: '91.2 g / 100 mL a 20 °C', noteEn: '91.2 g / 100 mL at 20 °C' },
      acidBaseProfile:    { value: 'Ácida por fuerte hidrólisis de Fe³⁺ (pH ~1.5–2.0)', unit: 'pH ~2', status: 'verified', noteEs: 'Hidrólisis de catión trivalente', noteEn: 'Trivalent cation hydrolysis' },
      flameColor:         { value: 'Chispas doradas / sin coloración diagnóstica pura', unit: null, status: 'verified', noteEs: 'Llama no diagnóstica', noteEn: 'Non-diagnostic flame' }
    },
    presentations: [
      {
        id: 'fecl3_aq_05m',
        formType: 'aqueous_solution',
        labelEs: 'Disolución acuosa 0.50 M (Pardo amarillenta)',
        labelEn: '0.50 M Aqueous Solution (Yellowish brown)',
        defaultUnit: 'mL',
        concentration: { value: 0.5, unit: 'M', status: 'verified' },
        appearanceHex: '#FF6B00'
      }
    ],
    tags: ['sal', 'compuesto', 'hierro', 'soluble', 'coloreado']
  },

  {
    id: 'feoh3',
    entityKind: 'compound',
    category: 'base',
    names: {
      es: 'Hidróxido de hierro(III)',
      en: 'Iron(III) Hydroxide'
    },
    formula: 'Fe(OH)3',
    symbol: null,
    synonyms: {
      es: ['hidróxido férrico', 'óxido de hierro hidratado'],
      en: ['ferric hydroxide', 'hydrated iron oxide']
    },
    referenceState: 'solid',
    verificationStatus: 'verified',
    sourceRecord: {
      sourceName: 'PubChem / CRC Handbook of Chemistry and Physics',
      versionOrDate: '104th Ed. (2023)',
      referenceId: 'CAS 1309-33-7 · PubChem CID 91528',
      notesEs: 'Precipitado coloidal pardo-rojizo característico de la reacción FeCl3 + 3 NaOH.',
      notesEn: 'Reddish-brown colloidal precipitate characteristic of FeCl3 + 3 NaOH reaction.'
    },
    properties: {
      molarMass:          { value: 106.866, unit: 'g/mol',  status: 'verified', noteEs: 'Masa molar estándar IUPAC 2021', noteEn: 'Standard IUPAC 2021 molar mass' },
      density:            { value: 3.4,     unit: 'g/cm³',  status: 'verified', noteEs: 'Sólido pardo a 20 °C', noteEn: 'Brown solid at 20 °C' },
      meltingPoint:       { value: 135,     unit: '°C',     status: 'verified', noteEs: 'Deshidrata a FeO(OH) / Fe₂O₃ a >135 °C', noteEn: 'Dehydrates to FeO(OH) / Fe₂O₃ at >135 °C' },
      boilingPoint:       { value: null,    unit: '°C',     status: 'not_applicable', noteEs: 'Descompone térmicamente', noteEn: 'Thermally decomposes' },
      solubilityWater20C: { value: 0.000001, unit: 'g/100mL', status: 'verified', noteEs: 'Extremadamente insoluble (Ksp = 2.8×10⁻³⁹)', noteEn: 'Extremely insoluble (Ksp = 2.8×10⁻³⁹)' },
      acidBaseProfile:    { value: 'Base débil insoluble', unit: 'pH ~7', status: 'verified', noteEs: 'Precipitado insoluble', noteEn: 'Insoluble precipitate' },
      flameColor:         { value: null,    unit: null,     status: 'not_applicable', noteEs: 'Sin emisión diagnóstica en llama', noteEn: 'No diagnostic flame emission' }
    },
    presentations: [
      {
        id: 'feoh3_precipitate',
        formType: 'solid_powder',
        labelEs: 'Precipitado coloidal pardo rojizo de Fe(OH)₃',
        labelEn: 'Reddish brown colloidal Fe(OH)₃ precipitate',
        defaultUnit: 'g',
        concentration: { value: null, unit: null, status: 'not_applicable' },
        appearanceHex: '#E03C31'
      }
    ],
    tags: ['base', 'compuesto', 'hierro', 'precipitado', 'pardo', 'insoluble']
  },

  {
    id: 'nh4cl',
    entityKind: 'compound',
    category: 'salt',
    names: {
      es: 'Cloruro de amonio',
      en: 'Ammonium Chloride'
    },
    formula: 'NH4Cl',
    symbol: null,
    synonyms: {
      es: ['sal amoníaco', 'cloruro amónico'],
      en: ['sal ammoniac', 'ammonium muriate']
    },
    referenceState: 'solid',
    verificationStatus: 'verified',
    sourceRecord: {
      sourceName: 'PubChem / CRC Handbook of Chemistry and Physics',
      versionOrDate: '104th Ed. (2023)',
      referenceId: 'CAS 12125-02-9 · PubChem CID 25517',
      notesEs: 'Sal formada por neutralización de HCl y NH3; disolución ligeramente ácida.',
      notesEn: 'Salt formed by neutralization of HCl and NH3; slightly acidic solution.'
    },
    properties: {
      molarMass:          { value: 53.489,  unit: 'g/mol',  status: 'verified', noteEs: 'Masa molar estándar IUPAC 2021', noteEn: 'Standard IUPAC 2021 molar mass' },
      density:            { value: 1.527,   unit: 'g/cm³',  status: 'verified', noteEs: 'Sólido cristalino a 20 °C', noteEn: 'Crystalline solid at 20 °C' },
      meltingPoint:       { value: 338,     unit: '°C',     status: 'verified', noteEs: 'Sublima / descompone térmicamente', noteEn: 'Sublimes / thermally decomposes' },
      boilingPoint:       { value: 520,     unit: '°C',     status: 'verified', noteEs: 'Punto de ebullición aparente', noteEn: 'Apparent boiling point' },
      solubilityWater20C: { value: 37.2,    unit: 'g/100mL', status: 'verified', noteEs: '37.2 g / 100 mL a 20 °C', noteEn: '37.2 g / 100 mL at 20 °C' },
      acidBaseProfile:    { value: 'Ligeramente ácida por hidrólisis de NH₄⁺ (pH ~5.0)', unit: 'pH ~5.0', status: 'verified', noteEs: 'Sal de ácido fuerte y base débil', noteEn: 'Salt of strong acid and weak base' },
      flameColor:         { value: null,    unit: null,     status: 'not_applicable', noteEs: 'Sin emisión atómica en llama', noteEn: 'No flame atomic emission' }
    },
    presentations: [
      {
        id: 'nh4cl_aq_1m',
        formType: 'aqueous_solution',
        labelEs: 'Disolución acuosa 1.0 M',
        labelEn: '1.0 M Aqueous Solution',
        defaultUnit: 'mL',
        concentration: { value: 1.0, unit: 'M', status: 'verified' },
        appearanceHex: '#F4EFE6'
      }
    ],
    tags: ['sal', 'compuesto', 'amonio', 'soluble', 'ácido-débil']
  },

  {
    id: 'licl',
    entityKind: 'compound',
    category: 'salt',
    names: {
      es: 'Cloruro de litio',
      en: 'Lithium Chloride'
    },
    formula: 'LiCl',
    symbol: null,
    synonyms: {
      es: ['monocloruro de litio'],
      en: ['lithium monochloride']
    },
    referenceState: 'solid',
    verificationStatus: 'verified',
    sourceRecord: {
      sourceName: 'PubChem / CRC Handbook of Chemistry and Physics',
      versionOrDate: '104th Ed. (2023)',
      referenceId: 'CAS 7447-41-8 · PubChem CID 433294',
      notesEs: 'Sal inorgánica muy delicuescente con coloración rojo carmín en llama.',
      notesEn: 'Highly deliquescent inorganic salt with carmine-red flame color.'
    },
    properties: {
      molarMass:          { value: 42.390,  unit: 'g/mol',  status: 'verified', noteEs: 'Masa molar estándar IUPAC 2021', noteEn: 'Standard IUPAC 2021 molar mass' },
      density:            { value: 2.068,   unit: 'g/cm³',  status: 'verified', noteEs: 'Cristal a 20 °C', noteEn: 'Crystal at 20 °C' },
      meltingPoint:       { value: 605,     unit: '°C',     status: 'verified', noteEs: 'Punto de fusión', noteEn: 'Melting point' },
      boilingPoint:       { value: 1382,    unit: '°C',     status: 'verified', noteEs: 'Punto de ebullición', noteEn: 'Boiling point' },
      solubilityWater20C: { value: 83.2,    unit: 'g/100mL', status: 'verified', noteEs: 'Muy soluble: 83.2 g / 100 mL a 20 °C', noteEn: 'Very soluble: 83.2 g / 100 mL at 20 °C' },
      acidBaseProfile:    { value: 'Sal neutra (pH ~7)', unit: 'pH 7.00', status: 'verified', noteEs: 'Sin hidrólisis', noteEn: 'No hydrolysis' },
      flameColor:         { value: 'Rojo carmín intenso y brillante (670.8 nm)', unit: '670.8 nm', status: 'verified', noteEs: 'Línea cuántica de resonancia de Li⁺', noteEn: 'Li⁺ quantum resonance line' }
    },
    presentations: [
      {
        id: 'licl_solid_crystals',
        formType: 'solid_crystals',
        labelEs: 'Cristales de LiCl',
        labelEn: 'LiCl crystals',
        defaultUnit: 'g',
        concentration: { value: null, unit: null, status: 'not_applicable' },
        appearanceHex: '#F4EFE6'
      },
      {
        id: 'licl_aq_1m',
        formType: 'aqueous_solution',
        labelEs: 'Disolución acuosa 1.0 M',
        labelEn: '1.0 M Aqueous Solution',
        defaultUnit: 'mL',
        concentration: { value: 1.0, unit: 'M', status: 'verified' },
        appearanceHex: '#F4EFE6'
      }
    ],
    tags: ['sal', 'compuesto', 'litio', 'soluble', 'llama-rojo-carmin']
  },

  {
    id: 'bromothymol_blue',
    entityKind: 'indicator',
    category: 'indicator',
    names: {
      es: 'Azul de bromotimol',
      en: 'Bromothymol Blue'
    },
    formula: 'C27H28Br2O5S',
    symbol: null,
    synonyms: {
      es: ['3,3-dibromotimolsulfonaftaleína', 'BTB'],
      en: ['3,3-dibromothymolsulfonphthalein', 'BTB indicator']
    },
    referenceState: 'liquid',
    verificationStatus: 'verified',
    sourceRecord: {
      sourceName: 'PubChem / CRC Handbook of Chemistry and Physics',
      versionOrDate: '104th Ed. (2023)',
      referenceId: 'CAS 76-59-5 · PubChem CID 6450',
      notesEs: 'Indicador de viraje en la zona neutra: pH 6.0 amarillo a 7.6 azul (verde en neutro).',
      notesEn: 'Transition in neutral range: pH 6.0 yellow to 7.6 blue (green at neutral).'
    },
    properties: {
      molarMass:          { value: 624.38,  unit: 'g/mol',  status: 'verified', noteEs: 'Masa molar estándar IUPAC', noteEn: 'Standard IUPAC molar mass' },
      density:            { value: 0.985,   unit: 'g/cm³',  status: 'didactic_approximation', noteEs: 'Disolución hidroalcohólica al 0.04%', noteEn: '0.04% hydroalcoholic solution' },
      meltingPoint:       { value: 202,     unit: '°C',     status: 'verified', noteEs: 'Sólido puro', noteEn: 'Pure solid' },
      boilingPoint:       { value: null,    unit: '°C',     status: 'not_applicable', noteEs: 'Descompone antes de hervir', noteEn: 'Decomposes before boiling' },
      solubilityWater20C: { value: null,    unit: 'g/100mL', status: 'pending_review', noteEs: 'Solubilidad en agua pura limitada, soluble en disolvente hidroalcohólico', noteEn: 'Limited in pure water, soluble in hydroalcoholic solvent' },
      acidBaseProfile:    { value: 'Intervalo de viraje: pH 6.0 (amarillo) - 7.6 (azul)', unit: 'pH 6.0–7.6', status: 'verified', noteEs: 'Zona neutra', noteEn: 'Neutral zone' },
      flameColor:         { value: null,    unit: null,     status: 'not_applicable', noteEs: 'No aplica para indicadores', noteEn: 'Not applicable for indicators' }
    },
    presentations: [
      {
        id: 'bromothymol_blue_sol',
        formType: 'indicator_solution',
        labelEs: 'Gotero disolución de azul de bromotimol 0.04%',
        labelEn: '0.04% Bromothymol blue dropper solution',
        defaultUnit: 'drops',
        concentration: { value: 0.04, unit: '% m/v', status: 'verified' },
        appearanceHex: '#74B743'
      }
    ],
    tags: ['indicador', 'pH', 'colorimetría', 'viraje-neutro']
  },

  {
    id: 'methyl_orange',
    entityKind: 'indicator',
    category: 'indicator',
    names: {
      es: 'Naranja de metilo',
      en: 'Methyl Orange'
    },
    formula: 'C14H14N3NaO3S',
    symbol: null,
    synonyms: {
      es: ['helianthina', 'naranja III'],
      en: ['helianthin', 'orange III']
    },
    referenceState: 'liquid',
    verificationStatus: 'verified',
    sourceRecord: {
      sourceName: 'PubChem / CRC Handbook of Chemistry and Physics',
      versionOrDate: '104th Ed. (2023)',
      referenceId: 'CAS 547-58-0 · PubChem CID 23673835',
      notesEs: 'Indicador azoico con viraje en zona ácida: pH 3.1 rojo a 4.4 amarillo.',
      notesEn: 'Azo dye indicator with acidic range transition: pH 3.1 red to 4.4 yellow.'
    },
    properties: {
      molarMass:          { value: 327.33,  unit: 'g/mol',  status: 'verified', noteEs: 'Masa molar estándar IUPAC', noteEn: 'Standard IUPAC molar mass' },
      density:            { value: 1.001,   unit: 'g/cm³',  status: 'didactic_approximation', noteEs: 'Disolución acuosa al 0.1%', noteEn: '0.1% aqueous solution' },
      meltingPoint:       { value: 300,     unit: '°C',     status: 'verified', noteEs: 'Descompone por encima de 300 °C', noteEn: 'Decomposes above 300 °C' },
      boilingPoint:       { value: null,    unit: '°C',     status: 'not_applicable', noteEs: 'Descompone térmicamente', noteEn: 'Thermally decomposes' },
      solubilityWater20C: { value: 0.5,     unit: 'g/100mL', status: 'verified', noteEs: '0.5 g / 100 mL a 20 °C', noteEn: '0.5 g / 100 mL at 20 °C' },
      acidBaseProfile:    { value: 'Intervalo de viraje: pH 3.1 (rojo) - 4.4 (amarillo anaranjado)', unit: 'pH 3.1–4.4', status: 'verified', noteEs: 'Zona ácida', noteEn: 'Acidic zone' },
      flameColor:         { value: null,    unit: null,     status: 'not_applicable', noteEs: 'No aplica para indicadores', noteEn: 'Not applicable for indicators' }
    },
    presentations: [
      {
        id: 'methyl_orange_sol',
        formType: 'indicator_solution',
        labelEs: 'Gotero disolución de naranja de metilo 0.1%',
        labelEn: '0.1% Methyl orange dropper solution',
        defaultUnit: 'drops',
        concentration: { value: 0.1, unit: '% m/v', status: 'verified' },
        appearanceHex: '#FF6B00'
      }
    ],
    tags: ['indicador', 'pH', 'colorimetría', 'viraje-ácido']
  }
]);

export {
  MASTER_SUBSTANCES_200,
  SUBSTANCES_BY_ID,
  findMasterSubstanceById,
  filterMasterSubstancesByGroup
} from './masterCatalogData.js';

import { findMasterSubstanceById } from './masterCatalogData.js';

export function findChemicalById(id) {
  if (!id) return null;
  const target = String(id).trim();
  const master = findMasterSubstanceById(target);
  if (master) return master;
  return (
    INITIAL_CATALOG_DATA.find(
      (item) =>
        item.id === target.toLowerCase() ||
        item.formula === target ||
        item.names?.es?.toLowerCase() === target.toLowerCase() ||
        item.names?.en?.toLowerCase() === target.toLowerCase()
    ) || null
  );
}

