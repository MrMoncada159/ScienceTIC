/**
 * LAB QUEST 2.5D — Submódulo de Solubilidad y Precipitación en Medio Acuoso
 * Capa: Lógica Química Pura (Desacoplada de UI y DOM)
 *
 * Responsabilidades:
 * - Curvas de solubilidad verificadas S(T) en g / 100 mL H₂O para sales y sólidos del catálogo.
 * - Interpolación térmica determinista de la solubilidad según la temperatura actual.
 * - Evaluación de saturación y cálculo exacto de masa disuelta vs. sedimento en fondo.
 * - Redisolución de precipitados por calentamiento o adición de más disolvente.
 * - Tintes cromáticos de disoluciones iónicas y distinción entre precipitado insoluble Ksp y equilibrio S(T).
 */

export const SOLUBILITY_DATA_POINTS = Object.freeze({
  nacl: Object.freeze({
    id: 'nacl',
    nameEs: 'Cloruro de sodio',
    nameEn: 'Sodium chloride',
    molarMass: 58.44,
    crystalColorHex: '#F4EFE6',
    solutionTintHex: null,
    curveType: 'slightly_temperature_dependent',
    points: Object.freeze([
      { tempC: 0.0,   solubilityGPer100Ml: 35.7 },
      { tempC: 20.0,  solubilityGPer100Ml: 36.0 },
      { tempC: 60.0,  solubilityGPer100Ml: 37.3 },
      { tempC: 100.0, solubilityGPer100Ml: 39.1 }
    ])
  }),

  nahco3: Object.freeze({
    id: 'nahco3',
    nameEs: 'Hidrogenocarbonato de sodio (Bicarbonato)',
    nameEn: 'Sodium hydrogen carbonate',
    molarMass: 84.01,
    crystalColorHex: '#F8FAFC',
    solutionTintHex: null,
    curveType: 'temperature_dependent',
    points: Object.freeze([
      { tempC: 0.0,   solubilityGPer100Ml: 6.9 },
      { tempC: 20.0,  solubilityGPer100Ml: 9.6 },
      { tempC: 60.0,  solubilityGPer100Ml: 16.4 },
      { tempC: 100.0, solubilityGPer100Ml: 25.0 }
    ])
  }),

  cuso4: Object.freeze({
    id: 'cuso4',
    nameEs: 'Sulfato de cobre(II)',
    nameEn: 'Copper(II) sulfate',
    molarMass: 159.61,
    crystalColorHex: '#0284C7',
    solutionTintHex: '#0284C7',
    curveType: 'strongly_temperature_dependent',
    points: Object.freeze([
      { tempC: 0.0,   solubilityGPer100Ml: 14.3 },
      { tempC: 20.0,  solubilityGPer100Ml: 20.7 },
      { tempC: 60.0,  solubilityGPer100Ml: 40.0 },
      { tempC: 100.0, solubilityGPer100Ml: 75.4 }
    ])
  }),

  naoh: Object.freeze({
    id: 'naoh',
    nameEs: 'Hidróxido de sodio',
    nameEn: 'Sodium hydroxide',
    molarMass: 40.00,
    crystalColorHex: '#F4EFE6',
    solutionTintHex: null,
    curveType: 'highly_soluble',
    points: Object.freeze([
      { tempC: 0.0,   solubilityGPer100Ml: 42.0 },
      { tempC: 20.0,  solubilityGPer100Ml: 109.0 },
      { tempC: 60.0,  solubilityGPer100Ml: 174.0 },
      { tempC: 100.0, solubilityGPer100Ml: 313.0 }
    ])
  }),

  koh: Object.freeze({
    id: 'koh',
    nameEs: 'Hidróxido de potasio',
    nameEn: 'Potassium hydroxide',
    molarMass: 56.11,
    crystalColorHex: '#F4EFE6',
    solutionTintHex: null,
    curveType: 'highly_soluble',
    points: Object.freeze([
      { tempC: 0.0,   solubilityGPer100Ml: 95.7 },
      { tempC: 20.0,  solubilityGPer100Ml: 112.0 },
      { tempC: 60.0,  solubilityGPer100Ml: 146.0 },
      { tempC: 100.0, solubilityGPer100Ml: 178.0 }
    ])
  }),

  lioh: Object.freeze({
    id: 'lioh',
    nameEs: 'Hidróxido de litio',
    nameEn: 'Lithium hydroxide',
    molarMass: 23.95,
    crystalColorHex: '#F4EFE6',
    solutionTintHex: null,
    curveType: 'temperature_dependent',
    points: Object.freeze([
      { tempC: 0.0,   solubilityGPer100Ml: 11.9 },
      { tempC: 20.0,  solubilityGPer100Ml: 12.8 },
      { tempC: 60.0,  solubilityGPer100Ml: 14.3 },
      { tempC: 100.0, solubilityGPer100Ml: 19.1 }
    ])
  }),

  agcl: Object.freeze({
    id: 'agcl',
    nameEs: 'Cloruro de plata (Precipitado insoluble)',
    nameEn: 'Silver chloride (Insoluble precipitate)',
    molarMass: 143.32,
    crystalColorHex: '#F8FAFC',
    solutionTintHex: null,
    curveType: 'insoluble_ksp',
    ksp: 1.8e-10,
    solubilityGPer100Ml: 0.00019
  }),

  agi: Object.freeze({
    id: 'agi',
    nameEs: 'Yoduro de plata (Precipitado insoluble)',
    nameEn: 'Silver iodide (Insoluble precipitate)',
    molarMass: 234.77,
    crystalColorHex: '#FEF08A',
    solutionTintHex: null,
    curveType: 'insoluble_ksp',
    ksp: 8.5e-17,
    solubilityGPer100Ml: 0.000003
  }),

  kcl: Object.freeze({
    id: 'kcl',
    nameEs: 'Cloruro de potasio',
    nameEn: 'Potassium chloride',
    molarMass: 74.55,
    crystalColorHex: '#F4EFE6',
    solutionTintHex: null,
    curveType: 'temperature_dependent',
    points: Object.freeze([
      { tempC: 0.0,   solubilityGPer100Ml: 28.0 },
      { tempC: 20.0,  solubilityGPer100Ml: 34.2 },
      { tempC: 60.0,  solubilityGPer100Ml: 45.8 },
      { tempC: 100.0, solubilityGPer100Ml: 56.3 }
    ])
  }),

  ki: Object.freeze({
    id: 'ki',
    nameEs: 'Yoduro de potasio',
    nameEn: 'Potassium iodide',
    molarMass: 166.00,
    crystalColorHex: '#F4EFE6',
    solutionTintHex: null,
    curveType: 'highly_soluble',
    points: Object.freeze([
      { tempC: 0.0,   solubilityGPer100Ml: 128.0 },
      { tempC: 20.0,  solubilityGPer100Ml: 144.0 },
      { tempC: 60.0,  solubilityGPer100Ml: 176.0 },
      { tempC: 100.0, solubilityGPer100Ml: 208.0 }
    ])
  }),

  kno3: Object.freeze({
    id: 'kno3',
    nameEs: 'Nitrato de potasio',
    nameEn: 'Potassium nitrate',
    molarMass: 101.10,
    crystalColorHex: '#F4EFE6',
    solutionTintHex: null,
    curveType: 'strongly_temperature_dependent',
    points: Object.freeze([
      { tempC: 0.0,   solubilityGPer100Ml: 13.3 },
      { tempC: 20.0,  solubilityGPer100Ml: 31.6 },
      { tempC: 60.0,  solubilityGPer100Ml: 110.0 },
      { tempC: 100.0, solubilityGPer100Ml: 247.0 }
    ])
  }),

  agno3: Object.freeze({
    id: 'agno3',
    nameEs: 'Nitrato de plata',
    nameEn: 'Silver nitrate',
    molarMass: 169.87,
    crystalColorHex: '#F4EFE6',
    solutionTintHex: null,
    curveType: 'highly_soluble',
    points: Object.freeze([
      { tempC: 0.0,   solubilityGPer100Ml: 122.0 },
      { tempC: 20.0,  solubilityGPer100Ml: 216.0 },
      { tempC: 40.0,  solubilityGPer100Ml: 311.0 },
      { tempC: 60.0,  solubilityGPer100Ml: 440.0 },
      { tempC: 80.0,  solubilityGPer100Ml: 585.0 },
      { tempC: 100.0, solubilityGPer100Ml: 733.0 }
    ])
  }),

  pb_no3_2: Object.freeze({
    id: 'pb_no3_2',
    nameEs: 'Nitrato de plomo(II)',
    nameEn: 'Lead(II) nitrate',
    molarMass: 331.20,
    crystalColorHex: '#F4EFE6',
    solutionTintHex: null,
    curveType: 'temperature_dependent',
    points: Object.freeze([
      { tempC: 0.0,   solubilityGPer100Ml: 37.5 },
      { tempC: 20.0,  solubilityGPer100Ml: 54.3 },
      { tempC: 40.0,  solubilityGPer100Ml: 72.1 },
      { tempC: 60.0,  solubilityGPer100Ml: 91.6 },
      { tempC: 80.0,  solubilityGPer100Ml: 111.0 },
      { tempC: 100.0, solubilityGPer100Ml: 133.0 }
    ])
  }),

  bacl2: Object.freeze({
    id: 'bacl2',
    nameEs: 'Cloruro de bario',
    nameEn: 'Barium chloride',
    molarMass: 208.23,
    crystalColorHex: '#F4EFE6',
    solutionTintHex: null,
    curveType: 'temperature_dependent',
    points: Object.freeze([
      { tempC: 0.0,   solubilityGPer100Ml: 31.2 },
      { tempC: 20.0,  solubilityGPer100Ml: 35.8 },
      { tempC: 60.0,  solubilityGPer100Ml: 46.2 },
      { tempC: 100.0, solubilityGPer100Ml: 58.8 }
    ])
  }),

  na2so4: Object.freeze({
    id: 'na2so4',
    nameEs: 'Sulfato de sodio',
    nameEn: 'Sodium sulfate',
    molarMass: 142.04,
    crystalColorHex: '#F4EFE6',
    solutionTintHex: null,
    curveType: 'temperature_dependent',
    points: Object.freeze([
      { tempC: 0.0,   solubilityGPer100Ml: 4.9 },
      { tempC: 20.0,  solubilityGPer100Ml: 19.5 },
      { tempC: 40.0,  solubilityGPer100Ml: 48.8 },
      { tempC: 100.0, solubilityGPer100Ml: 42.5 }
    ])
  }),

  cacl2: Object.freeze({
    id: 'cacl2',
    nameEs: 'Cloruro de calcio',
    nameEn: 'Calcium chloride',
    molarMass: 110.98,
    crystalColorHex: '#F4EFE6',
    solutionTintHex: null,
    curveType: 'highly_soluble',
    points: Object.freeze([
      { tempC: 0.0,   solubilityGPer100Ml: 59.5 },
      { tempC: 20.0,  solubilityGPer100Ml: 74.5 },
      { tempC: 60.0,  solubilityGPer100Ml: 137.0 },
      { tempC: 100.0, solubilityGPer100Ml: 159.0 }
    ])
  }),

  c12h22o11: Object.freeze({
    id: 'c12h22o11',
    nameEs: 'Sacarosa (Azúcar)',
    nameEn: 'Sucrose',
    molarMass: 342.30,
    crystalColorHex: '#F4EFE6',
    solutionTintHex: null,
    curveType: 'strongly_temperature_dependent',
    points: Object.freeze([
      { tempC: 0.0,   solubilityGPer100Ml: 179.2 },
      { tempC: 20.0,  solubilityGPer100Ml: 203.9 },
      { tempC: 40.0,  solubilityGPer100Ml: 238.1 },
      { tempC: 60.0,  solubilityGPer100Ml: 287.3 },
      { tempC: 80.0,  solubilityGPer100Ml: 362.1 },
      { tempC: 100.0, solubilityGPer100Ml: 487.2 }
    ])
  }),

  c6h12o6: Object.freeze({
    id: 'c6h12o6',
    nameEs: 'Glucosa',
    nameEn: 'Glucose',
    molarMass: 180.16,
    crystalColorHex: '#F4EFE6',
    solutionTintHex: null,
    curveType: 'strongly_temperature_dependent',
    points: Object.freeze([
      { tempC: 0.0,   solubilityGPer100Ml: 46.0 },
      { tempC: 20.0,  solubilityGPer100Ml: 90.9 },
      { tempC: 40.0,  solubilityGPer100Ml: 160.0 },
      { tempC: 60.0,  solubilityGPer100Ml: 280.0 },
      { tempC: 80.0,  solubilityGPer100Ml: 440.0 },
      { tempC: 100.0, solubilityGPer100Ml: 550.0 }
    ])
  }),

  kmno4: Object.freeze({
    id: 'kmno4',
    nameEs: 'Permanganato de potasio',
    nameEn: 'Potassium permanganate',
    molarMass: 158.03,
    crystalColorHex: '#4A044E',
    solutionTintHex: '#8E24AA',
    curveType: 'strongly_temperature_dependent',
    points: Object.freeze([
      { tempC: 0.0,   solubilityGPer100Ml: 2.83 },
      { tempC: 20.0,  solubilityGPer100Ml: 6.34 },
      { tempC: 40.0,  solubilityGPer100Ml: 12.6 },
      { tempC: 60.0,  solubilityGPer100Ml: 22.1 },
      { tempC: 80.0,  solubilityGPer100Ml: 36.0 },
      { tempC: 100.0, solubilityGPer100Ml: 52.0 }
    ])
  }),

  nh4no3: Object.freeze({
    id: 'nh4no3',
    nameEs: 'Nitrato de amonio',
    nameEn: 'Ammonium nitrate',
    molarMass: 80.04,
    crystalColorHex: '#F4EFE6',
    solutionTintHex: null,
    endothermicDissolution: true,
    curveType: 'strongly_temperature_dependent',
    points: Object.freeze([
      { tempC: 0.0,   solubilityGPer100Ml: 118.0 },
      { tempC: 20.0,  solubilityGPer100Ml: 192.0 },
      { tempC: 40.0,  solubilityGPer100Ml: 286.0 },
      { tempC: 60.0,  solubilityGPer100Ml: 421.0 },
      { tempC: 80.0,  solubilityGPer100Ml: 580.0 },
      { tempC: 100.0, solubilityGPer100Ml: 871.0 }
    ])
  }),

  c6h8o7: Object.freeze({
    id: 'c6h8o7',
    nameEs: 'Ácido cítrico',
    nameEn: 'Citric acid',
    molarMass: 192.12,
    crystalColorHex: '#F4EFE6',
    solutionTintHex: null,
    curveType: 'strongly_temperature_dependent',
    points: Object.freeze([
      { tempC: 0.0,   solubilityGPer100Ml: 96.0 },
      { tempC: 20.0,  solubilityGPer100Ml: 147.7 },
      { tempC: 40.0,  solubilityGPer100Ml: 215.0 },
      { tempC: 60.0,  solubilityGPer100Ml: 290.0 },
      { tempC: 80.0,  solubilityGPer100Ml: 383.0 },
      { tempC: 100.0, solubilityGPer100Ml: 526.0 }
    ])
  }),

  h3bo3: Object.freeze({
    id: 'h3bo3',
    nameEs: 'Ácido bórico',
    nameEn: 'Boric acid',
    molarMass: 61.83,
    crystalColorHex: '#F8FAFC',
    solutionTintHex: null,
    curveType: 'strongly_temperature_dependent',
    points: Object.freeze([
      { tempC: 0.0,   solubilityGPer100Ml: 2.52 },
      { tempC: 20.0,  solubilityGPer100Ml: 4.72 },
      { tempC: 40.0,  solubilityGPer100Ml: 8.08 },
      { tempC: 60.0,  solubilityGPer100Ml: 12.97 },
      { tempC: 80.0,  solubilityGPer100Ml: 19.1 },
      { tempC: 100.0, solubilityGPer100Ml: 27.5 }
    ])
  }),

  fecl3: Object.freeze({
    id: 'fecl3',
    nameEs: 'Cloruro de hierro(III)',
    nameEn: 'Iron(III) chloride',
    molarMass: 162.20,
    crystalColorHex: '#78350F',
    solutionTintHex: '#D97706',
    curveType: 'strongly_temperature_dependent',
    points: Object.freeze([
      { tempC: 0.0,   solubilityGPer100Ml: 74.4 },
      { tempC: 20.0,  solubilityGPer100Ml: 91.8 },
      { tempC: 40.0,  solubilityGPer100Ml: 140.0 },
      { tempC: 60.0,  solubilityGPer100Ml: 315.0 },
      { tempC: 80.0,  solubilityGPer100Ml: 526.0 },
      { tempC: 100.0, solubilityGPer100Ml: 536.0 }
    ])
  }),

  feso4: Object.freeze({
    id: 'feso4',
    nameEs: 'Sulfato de hierro(II)',
    nameEn: 'Iron(II) sulfate',
    molarMass: 151.91,
    crystalColorHex: '#4ADE80',
    solutionTintHex: '#86EFAC',
    curveType: 'temperature_dependent',
    points: Object.freeze([
      { tempC: 0.0,   solubilityGPer100Ml: 15.6 },
      { tempC: 20.0,  solubilityGPer100Ml: 26.3 },
      { tempC: 40.0,  solubilityGPer100Ml: 40.2 },
      { tempC: 60.0,  solubilityGPer100Ml: 55.0 },
      { tempC: 80.0,  solubilityGPer100Ml: 43.6 },
      { tempC: 100.0, solubilityGPer100Ml: 30.0 }
    ])
  }),

  cocl2: Object.freeze({
    id: 'cocl2',
    nameEs: 'Cloruro de cobalto(II)',
    nameEn: 'Cobalt(II) chloride',
    molarMass: 129.84,
    crystalColorHex: '#F472B6',
    solutionTintHex: '#F472B6',
    hotSolutionTintHex: '#1D4ED8',
    hotThresholdC: 55,
    curveType: 'temperature_dependent',
    points: Object.freeze([
      { tempC: 0.0,   solubilityGPer100Ml: 43.5 },
      { tempC: 20.0,  solubilityGPer100Ml: 52.9 },
      { tempC: 40.0,  solubilityGPer100Ml: 69.5 },
      { tempC: 60.0,  solubilityGPer100Ml: 93.8 },
      { tempC: 80.0,  solubilityGPer100Ml: 97.6 },
      { tempC: 100.0, solubilityGPer100Ml: 106.0 }
    ])
  }),

  cucl2: Object.freeze({
    id: 'cucl2',
    nameEs: 'Cloruro de cobre(II)',
    nameEn: 'Copper(II) chloride',
    molarMass: 134.45,
    crystalColorHex: '#0D9488',
    solutionTintHex: '#0D9488',
    curveType: 'temperature_dependent',
    points: Object.freeze([
      { tempC: 0.0,   solubilityGPer100Ml: 68.6 },
      { tempC: 20.0,  solubilityGPer100Ml: 73.0 },
      { tempC: 40.0,  solubilityGPer100Ml: 81.8 },
      { tempC: 60.0,  solubilityGPer100Ml: 91.2 },
      { tempC: 80.0,  solubilityGPer100Ml: 102.0 },
      { tempC: 100.0, solubilityGPer100Ml: 120.0 }
    ])
  }),

  nicl2: Object.freeze({
    id: 'nicl2',
    nameEs: 'Cloruro de níquel(II)',
    nameEn: 'Nickel(II) chloride',
    molarMass: 129.60,
    crystalColorHex: '#22C55E',
    solutionTintHex: '#22C55E',
    curveType: 'temperature_dependent',
    points: Object.freeze([
      { tempC: 0.0,   solubilityGPer100Ml: 53.4 },
      { tempC: 20.0,  solubilityGPer100Ml: 64.2 },
      { tempC: 40.0,  solubilityGPer100Ml: 73.2 },
      { tempC: 60.0,  solubilityGPer100Ml: 81.2 },
      { tempC: 80.0,  solubilityGPer100Ml: 86.6 },
      { tempC: 100.0, solubilityGPer100Ml: 87.6 }
    ])
  }),

  zncl2: Object.freeze({
    id: 'zncl2',
    nameEs: 'Cloruro de cinc',
    nameEn: 'Zinc chloride',
    molarMass: 136.30,
    crystalColorHex: '#F4EFE6',
    solutionTintHex: null,
    curveType: 'highly_soluble',
    points: Object.freeze([
      { tempC: 0.0,   solubilityGPer100Ml: 342.0 },
      { tempC: 20.0,  solubilityGPer100Ml: 395.0 },
      { tempC: 60.0,  solubilityGPer100Ml: 488.0 },
      { tempC: 100.0, solubilityGPer100Ml: 614.0 }
    ])
  }),

  mgcl2: Object.freeze({
    id: 'mgcl2',
    nameEs: 'Cloruro de magnesio',
    nameEn: 'Magnesium chloride',
    molarMass: 95.21,
    crystalColorHex: '#F4EFE6',
    solutionTintHex: null,
    curveType: 'temperature_dependent',
    points: Object.freeze([
      { tempC: 0.0,   solubilityGPer100Ml: 52.9 },
      { tempC: 20.0,  solubilityGPer100Ml: 54.6 },
      { tempC: 60.0,  solubilityGPer100Ml: 61.0 },
      { tempC: 100.0, solubilityGPer100Ml: 73.3 }
    ])
  }),

  mgso4: Object.freeze({
    id: 'mgso4',
    nameEs: 'Sulfato de magnesio',
    nameEn: 'Magnesium sulfate',
    molarMass: 120.37,
    crystalColorHex: '#F4EFE6',
    solutionTintHex: null,
    curveType: 'temperature_dependent',
    points: Object.freeze([
      { tempC: 0.0,   solubilityGPer100Ml: 22.0 },
      { tempC: 20.0,  solubilityGPer100Ml: 35.1 },
      { tempC: 60.0,  solubilityGPer100Ml: 54.6 },
      { tempC: 100.0, solubilityGPer100Ml: 50.4 }
    ])
  }),

  na2co3: Object.freeze({
    id: 'na2co3',
    nameEs: 'Carbonato de sodio',
    nameEn: 'Sodium carbonate',
    molarMass: 105.99,
    crystalColorHex: '#F4EFE6',
    solutionTintHex: null,
    curveType: 'temperature_dependent',
    points: Object.freeze([
      { tempC: 0.0,   solubilityGPer100Ml: 7.0 },
      { tempC: 20.0,  solubilityGPer100Ml: 21.5 },
      { tempC: 40.0,  solubilityGPer100Ml: 49.0 },
      { tempC: 60.0,  solubilityGPer100Ml: 46.0 },
      { tempC: 100.0, solubilityGPer100Ml: 44.7 }
    ])
  }),

  k2co3: Object.freeze({
    id: 'k2co3',
    nameEs: 'Carbonato de potasio',
    nameEn: 'Potassium carbonate',
    molarMass: 138.21,
    crystalColorHex: '#F4EFE6',
    solutionTintHex: null,
    curveType: 'highly_soluble',
    points: Object.freeze([
      { tempC: 0.0,   solubilityGPer100Ml: 105.0 },
      { tempC: 20.0,  solubilityGPer100Ml: 111.0 },
      { tempC: 60.0,  solubilityGPer100Ml: 127.0 },
      { tempC: 100.0, solubilityGPer100Ml: 156.0 }
    ])
  }),

  k2cr2o7: Object.freeze({
    id: 'k2cr2o7',
    nameEs: 'Dicromato de potasio',
    nameEn: 'Potassium dichromate',
    molarMass: 294.18,
    crystalColorHex: '#EA580C',
    solutionTintHex: '#F97316',
    curveType: 'strongly_temperature_dependent',
    points: Object.freeze([
      { tempC: 0.0,   solubilityGPer100Ml: 4.9 },
      { tempC: 20.0,  solubilityGPer100Ml: 13.0 },
      { tempC: 60.0,  solubilityGPer100Ml: 45.6 },
      { tempC: 100.0, solubilityGPer100Ml: 102.0 }
    ])
  }),

  k2cro4: Object.freeze({
    id: 'k2cro4',
    nameEs: 'Cromato de potasio',
    nameEn: 'Potassium chromate',
    molarMass: 194.19,
    crystalColorHex: '#EAB308',
    solutionTintHex: '#FACC15',
    curveType: 'temperature_dependent',
    points: Object.freeze([
      { tempC: 0.0,   solubilityGPer100Ml: 57.1 },
      { tempC: 20.0,  solubilityGPer100Ml: 63.7 },
      { tempC: 60.0,  solubilityGPer100Ml: 73.0 },
      { tempC: 100.0, solubilityGPer100Ml: 80.1 }
    ])
  }),

  pbi2: Object.freeze({
    id: 'pbi2',
    nameEs: 'Yoduro de plomo(II) (Lluvia de oro)',
    nameEn: 'Lead(II) iodide (Golden rain)',
    molarMass: 461.01,
    crystalColorHex: '#FACC15',
    solutionTintHex: null,
    curveType: 'sparingly_soluble_temperature_dependent',
    ksp: 9.8e-9,
    solubilityGPer100Ml: 0.076,
    points: Object.freeze([
      { tempC: 0.0,   solubilityGPer100Ml: 0.044 },
      { tempC: 20.0,  solubilityGPer100Ml: 0.076 },
      { tempC: 60.0,  solubilityGPer100Ml: 0.200 },
      { tempC: 80.0,  solubilityGPer100Ml: 0.320 },
      { tempC: 100.0, solubilityGPer100Ml: 0.440 }
    ])
  }),

  baso4: Object.freeze({
    id: 'baso4',
    nameEs: 'Sulfato de bario (Precipitado insoluble)',
    nameEn: 'Barium sulfate (Insoluble precipitate)',
    molarMass: 233.39,
    crystalColorHex: '#FFFFFF',
    solutionTintHex: null,
    curveType: 'insoluble_ksp',
    ksp: 1.1e-10,
    solubilityGPer100Ml: 0.00025
  }),

  caco3: Object.freeze({
    id: 'caco3',
    nameEs: 'Carbonato de calcio (Insoluble)',
    nameEn: 'Calcium carbonate (Insoluble)',
    molarMass: 100.09,
    crystalColorHex: '#F4EFE6',
    solutionTintHex: null,
    curveType: 'insoluble_ksp',
    ksp: 3.3e-9,
    solubilityGPer100Ml: 0.0013
  }),

  cuoh2: Object.freeze({
    id: 'cuoh2',
    nameEs: 'Hidróxido de cobre(II) (Precipitado insoluble)',
    nameEn: 'Copper(II) hydroxide (Insoluble precipitate)',
    molarMass: 97.56,
    crystalColorHex: '#38BDF8',
    solutionTintHex: null,
    curveType: 'insoluble_ksp',
    ksp: 2.2e-20,
    solubilityGPer100Ml: 0.0000003
  }),

  feoh3: Object.freeze({
    id: 'feoh3',
    nameEs: 'Hidróxido de hierro(III) (Precipitado insoluble)',
    nameEn: 'Iron(III) hydroxide (Insoluble precipitate)',
    molarMass: 106.87,
    crystalColorHex: '#9A3412',
    solutionTintHex: null,
    curveType: 'insoluble_ksp',
    ksp: 2.8e-39,
    solubilityGPer100Ml: 0.00000001
  })
});

const SOLUBILITY_ALIASES = Object.freeze({
  'pb(no3)2': 'pb_no3_2',
  'pbno32': 'pb_no3_2',
  'cu(oh)2': 'cuoh2',
  'fe(oh)3': 'feoh3',
  'kscn': 'kcl',
  'nano3': 'kno3',
  'nh4cl': 'kcl',
  'licl': 'nacl'
});

const INSOLUBLE_ELEMENT_IDS = Object.freeze(new Set([
  'zn', 'mg', 'fe', 'cu', 'al', 'au', 'ag', 'ni', 'co', 'pt', 'pb', 'sn', 's8', 's', 'c',
  'sio2', 'mno2', 'fe2o3', 'fe3o4', 'cuo', 'tio2', 'zno'
]));

export function normalizeSolubilityId(rawId) {
  if (!rawId) return '';
  const low = String(rawId).trim().toLowerCase().replace(/_aq(_\d+m)?$/i, '').replace(/_solid(_[a-z]+)?$/i, '');
  if (SOLUBILITY_DATA_POINTS[low]) return low;
  if (SOLUBILITY_ALIASES[low]) return SOLUBILITY_ALIASES[low];
  const compact = low.replace(/[^a-z0-9]/g, '');
  if (SOLUBILITY_DATA_POINTS[compact]) return compact;
  if (SOLUBILITY_ALIASES[compact]) return SOLUBILITY_ALIASES[compact];
  return low;
}

export function getSoluteSolubilityProfile(substanceId, tempC = 20.0) {
  const key = normalizeSolubilityId(substanceId);
  const data = SOLUBILITY_DATA_POINTS[key] || null;
  if (!data) return null;
  let solutionTintHex = data.solutionTintHex || null;
  if (data.hotSolutionTintHex && Number(tempC) >= (data.hotThresholdC ?? 55)) {
    solutionTintHex = data.hotSolutionTintHex;
  }
  return { ...data, resolvedKey: key, solutionTintHex };
}

/**
 * Interpola linealmente la solubilidad S(T) de una sustancia dada una temperatura en °C.
 * @param {string} substanceId
 * @param {number} tempC
 * @returns {number|null} Límite de solubilidad en g / 100 mL H₂O (o null si no aplica)
 */
export function getSolubilityLimitGPer100Ml(substanceId, tempC) {
  const key = normalizeSolubilityId(substanceId);
  const data = SOLUBILITY_DATA_POINTS[key];
  if (!data) return null;

  if (!Array.isArray(data.points) || data.points.length === 0) {
    return data.solubilityGPer100Ml;
  }

  const points = data.points;
  const clampedT = Math.min(100.0, Math.max(0.0, Number(tempC) || 20.0));

  if (clampedT <= points[0].tempC) {
    return points[0].solubilityGPer100Ml;
  }
  if (clampedT >= points[points.length - 1].tempC) {
    return points[points.length - 1].solubilityGPer100Ml;
  }

  for (let i = 0; i < points.length - 1; i += 1) {
    const p1 = points[i];
    const p2 = points[i + 1];
    if (clampedT >= p1.tempC && clampedT <= p2.tempC) {
      const frac = (clampedT - p1.tempC) / (p2.tempC - p1.tempC);
      const val = p1.solubilityGPer100Ml + frac * (p2.solubilityGPer100Ml - p1.solubilityGPer100Ml);
      return Math.round((val + Number.EPSILON) * 1000) / 1000;
    }
  }

  return points[1]?.solubilityGPer100Ml ?? data.solubilityGPer100Ml ?? null;
}

/**
 * Evalúa el estado de solubilidad, saturación y presencia de sedimentos en un recipiente.
 * @param {object} vessel
 * @param {number} tempC
 * @returns {object}
 */
export function evaluateVesselSolubility(vessel, tempC = 20.0) {
  if (!vessel || !Array.isArray(vessel.components) || vessel.components.length === 0) {
    return Object.freeze({
      hasSolvent: false,
      hasSolute: false,
      waterVolumeMl: 0,
      totalDissolvedG: 0,
      totalSedimentG: 0,
      isSaturated: false,
      state: 'empty',
      solutes: [],
      precipitates: [],
      dominantSolutionTintHex: null,
      summaryEs: 'Recipiente vacío.',
      summaryEn: 'Empty vessel.'
    });
  }

  // 1. Determinar volumen total de agua disponible en mL
  let waterVolumeMl = 0;
  for (const c of vessel.components) {
    const idLow = String(c.substanceId || '').toLowerCase();
    if (idLow === 'h2o') {
      waterVolumeMl += Number(c.occupiedVolumeMl) || 0;
    } else if (c.physicalPhase === 'aqueous' || c.physicalPhase === 'liquid_aqueous') {
      waterVolumeMl += (Number(c.occupiedVolumeMl) || 0) * 0.98;
    }
  }

  if (waterVolumeMl <= 1e-4) {
    const solidMass = vessel.components
      .filter((c) => c.physicalPhase === 'solid')
      .reduce((acc, c) => acc + (Number(c.addedMassG) || 0), 0);

    return Object.freeze({
      hasSolvent: false,
      hasSolute: false,
      waterVolumeMl: 0,
      totalDissolvedG: 0,
      totalSedimentG: solidMass,
      isSaturated: false,
      state: solidMass > 0 ? 'dry_solids' : 'empty',
      solutes: [],
      precipitates: [],
      dominantSolutionTintHex: null,
      summaryEs: solidMass > 0 ? 'Sólidos anhidros en recipiente seco (sin disolvente acuoso).' : 'Sin fase acuosa.',
      summaryEn: solidMass > 0 ? 'Anhydrous solids in dry vessel (no aqueous solvent).' : 'No aqueous phase.'
    });
  }

  const solutes = [];
  const precipitates = [];
  let totalDissolvedG = 0;
  let totalSedimentG = 0;
  let hasAnySaturation = false;
  let dominantSolutionTintHex = null;

  for (const comp of vessel.components) {
    const rawId = String(comp.substanceId || '');
    const idLower = rawId.toLowerCase();
    if (idLower === 'h2o') {
      continue;
    }

    const normKey = normalizeSolubilityId(rawId);
    const profile = getSoluteSolubilityProfile(rawId, tempC);

    // Calcular masa efectiva del soluto (en disoluciones acuosas con M conocida usar moles * MM, no masa de agua+sal)
    let totalMass = Number(comp.addedMassG) || 0;
    const isAqComp = comp.physicalPhase === 'aqueous' || comp.physicalPhase === 'liquid_aqueous';
    if (isAqComp && typeof comp.moles === 'number' && comp.moles > 0 && profile?.molarMass) {
      totalMass = Math.min(totalMass, comp.moles * profile.molarMass);
    }
    if (totalMass <= 1e-6) continue;

    // A. Precipitados prácticamente insolubles por Ksp (ej. AgCl, BaSO4, CaCO3, Cu(OH)2, Fe(OH)3)
    if (profile && profile.curveType === 'insoluble_ksp') {
      const sedimentMass = totalMass;
      totalSedimentG += sedimentMass;
      precipitates.push(Object.freeze({
        substanceId: normKey,
        nameEs: profile.nameEs,
        nameEn: profile.nameEn,
        type: 'insoluble_ksp',
        massG: sedimentMass,
        dissolvedG: 0,
        sedimentG: sedimentMass,
        dissolvedFraction: 0,
        crystalColorHex: profile.crystalColorHex || '#F8FAFC',
        notesEs: `Precipitado insoluble en agua por bajo producto de solubilidad (Ksp = ${profile.ksp}).`
      }));
      continue;
    }

    // B. Metales y óxidos elementales insolubles en agua neutra
    if (INSOLUBLE_ELEMENT_IDS.has(idLower) || INSOLUBLE_ELEMENT_IDS.has(normKey)) {
      totalSedimentG += totalMass;
      precipitates.push(Object.freeze({
        substanceId: rawId,
        nameEs: comp.nameEs || rawId,
        nameEn: comp.nameEn || rawId,
        type: 'insoluble_metal',
        massG: totalMass,
        dissolvedG: 0,
        sedimentG: totalMass,
        dissolvedFraction: 0,
        notesEs: 'Sólido elemental / óxido insoluble en agua neutra.'
      }));
      continue;
    }

    // C. Sales y solutos con curva S(T)
    const limitPer100 = getSolubilityLimitGPer100Ml(rawId, tempC);
    if (limitPer100 !== null) {
      const maxSolubleG = (limitPer100 * waterVolumeMl) / 100;
      let dissolvedG = totalMass;
      let sedimentG = 0;
      let isSaturated = false;

      if (totalMass > maxSolubleG) {
        dissolvedG = maxSolubleG;
        sedimentG = totalMass - maxSolubleG;
        isSaturated = true;
        hasAnySaturation = true;
      }

      totalDissolvedG += dissolvedG;
      totalSedimentG += sedimentG;
      const dissolvedFraction = totalMass > 0 ? Math.min(1, dissolvedG / totalMass) : 0;
      if (profile?.solutionTintHex && dissolvedFraction > 0.02 && !dominantSolutionTintHex) {
        dominantSolutionTintHex = profile.solutionTintHex;
      }

      solutes.push(Object.freeze({
        substanceId: comp.substanceId,
        normalizedId: normKey,
        totalMassG: totalMass,
        dissolvedG,
        sedimentG,
        dissolvedFraction,
        undissolvedFraction: Math.max(0, 1 - dissolvedFraction),
        maxSolubleG,
        solubilityLimitGPer100Ml: limitPer100,
        solutionTintHex: profile?.solutionTintHex || null,
        crystalColorHex: profile?.crystalColorHex || comp.appearanceHex || '#F4EFE6',
        isSaturated,
        status: sedimentG > 0 ? 'saturated_with_sediment' : 'completely_dissolved'
      }));
    } else {
      // Sustancia sin curva específica (ácidos líquidos, alcoholes): miscibles en disolución
      totalDissolvedG += totalMass;
    }
  }

  let state = 'unsaturated';
  if (precipitates.length > 0) {
    state = 'precipitate_present';
  } else if (hasAnySaturation) {
    state = 'saturated_with_sediment';
  }

  return Object.freeze({
    hasSolvent: true,
    hasSolute: solutes.length > 0 || precipitates.length > 0,
    waterVolumeMl,
    temperatureC: tempC,
    totalDissolvedG,
    totalSedimentG,
    isSaturated: hasAnySaturation || precipitates.length > 0,
    state,
    solutes,
    precipitates,
    dominantSolutionTintHex,
    summaryEs: state === 'precipitate_present'
      ? `Precipitado insoluble presente (${totalSedimentG.toFixed(3)} g).`
      : state === 'saturated_with_sediment'
        ? `Disolución saturada a ${tempC.toFixed(1)} °C. Exceso en fondo: ${totalSedimentG.toFixed(3)} g.`
        : `Disolución insaturada a ${tempC.toFixed(1)} °C. Todos los solutos están disueltos.`,
    summaryEn: state === 'precipitate_present'
      ? `Insoluble precipitate present (${totalSedimentG.toFixed(3)} g).`
      : state === 'saturated_with_sediment'
        ? `Saturated solution at ${tempC.toFixed(1)} °C. Bottom sediment: ${totalSedimentG.toFixed(3)} g.`
        : `Unsaturated solution at ${tempC.toFixed(1)} °C. All solutes are dissolved.`
  });
}
