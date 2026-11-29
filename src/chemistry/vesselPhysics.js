/**
 * ScienceTIC 2.5D — Pure Chemical & Physical Vessel Behavior Engine
 * Capa: Física de Fluidos, Densidad, Flotación, Viscosidad y Disparadores Mecánicos (100% sin DOM)
 *
 * Responsabilidades:
 * - Proveer perfiles físicos reales (densidad g/mL, viscosidad, miscibilidad, flotación en agua,
 *   magnetismo, volatilidad, sensibilidad a chispas/agitación y temperatura de ignición/fusión).
 * - Ordenar líquidos en capas estratificadas por densidad cuando aún no están homogeneizados.
 * - Calcular alturas de equilibrio por empuje/flotabilidad y dosis seguras para llenado completo
 *   con sólidos o líquidos respetando la capacidad máxima del recipiente.
 */

function deepFreeze(obj) {
  if (!obj || typeof obj !== 'object') return obj;
  Object.freeze(obj);
  for (const key of Object.keys(obj)) {
    deepFreeze(obj[key]);
  }
  return obj;
}

export const SUBSTANCE_PHYSICS_TABLE = deepFreeze({
  // === Líquidos y Disoluciones ===
  h2o: {
    phase: 'liquid',
    density: 1.0,
    viscosity: 0.15,
    miscibleWater: true,
    volatile: false,
    buoyancy: 0,
    grainStyle: null
  },
  d2o: {
    phase: 'liquid',
    density: 1.11,
    viscosity: 0.18,
    miscibleWater: true,
    volatile: false,
    buoyancy: 0,
    grainStyle: null
  },
  c3h5n3o9: {
    phase: 'liquid',
    density: 1.60,
    viscosity: 0.72,
    miscibleWater: false,
    oily: true,
    shockSensitive: true,
    sparkExplosive: true,
    autoDetonateTempC: 50,
    buoyancy: 0,
    grainStyle: null
  },
  c3h8o3: {
    phase: 'liquid',
    density: 1.26,
    viscosity: 0.92,
    miscibleWater: true,
    oily: true,
    buoyancy: 0,
    grainStyle: null
  },
  h2so4: {
    phase: 'liquid',
    density: 1.84,
    viscosity: 0.65,
    miscibleWater: true,
    buoyancy: 0,
    grainStyle: null
  },
  hcl: {
    phase: 'liquid',
    density: 1.18,
    viscosity: 0.20,
    miscibleWater: true,
    buoyancy: 0,
    grainStyle: null
  },
  hno3: {
    phase: 'liquid',
    density: 1.42,
    viscosity: 0.22,
    miscibleWater: true,
    buoyancy: 0,
    grainStyle: null
  },
  ch3cooh: {
    phase: 'liquid',
    density: 1.05,
    viscosity: 0.22,
    miscibleWater: true,
    buoyancy: 0,
    grainStyle: null
  },
  h2o2: {
    phase: 'liquid',
    density: 1.11,
    viscosity: 0.20,
    miscibleWater: true,
    buoyancy: 0,
    grainStyle: null
  },
  hf: {
    phase: 'liquid',
    density: 1.15,
    viscosity: 0.18,
    miscibleWater: true,
    buoyancy: 0,
    grainStyle: null
  },
  c2h5oh: {
    phase: 'liquid',
    density: 0.79,
    viscosity: 0.12,
    miscibleWater: true,
    volatile: true,
    flammable: true,
    buoyancy: 0,
    grainStyle: null
  },
  ch3oh: {
    phase: 'liquid',
    density: 0.79,
    viscosity: 0.11,
    miscibleWater: true,
    volatile: true,
    flammable: true,
    buoyancy: 0,
    grainStyle: null
  },
  c3h6o: {
    phase: 'liquid',
    density: 0.79,
    viscosity: 0.10,
    miscibleWater: true,
    volatile: true,
    flammable: true,
    buoyancy: 0,
    grainStyle: null
  },
  br2: {
    phase: 'liquid',
    density: 3.12,
    viscosity: 0.25,
    miscibleWater: false,
    volatile: true,
    fumingColor: 'rgba(185, 28, 28, 0.55)',
    buoyancy: 0,
    grainStyle: null
  },
  hg: {
    phase: 'liquid',
    density: 13.53,
    viscosity: 0.35,
    miscibleWater: false,
    metallicLiquid: true,
    buoyancy: 0,
    grainStyle: null
  },

  // === Sólidos (Metales, Explosivos, Sales y Reactivos) ===
  li: {
    phase: 'solid',
    density: 0.53,
    floatsInWater: true,
    alkaliReactive: true,
    grainStyle: 'metal_chunk'
  },
  k: {
    phase: 'solid',
    density: 0.86,
    floatsInWater: true,
    alkaliReactive: true,
    grainStyle: 'metal_chunk'
  },
  na: {
    phase: 'solid',
    density: 0.97,
    floatsInWater: true,
    alkaliReactive: true,
    grainStyle: 'metal_chunk'
  },
  cs: {
    phase: 'solid',
    density: 1.87,
    floatsInWater: false,
    alkaliReactive: true,
    grainStyle: 'metal_chunk'
  },
  rb: {
    phase: 'solid',
    density: 1.53,
    floatsInWater: false,
    alkaliReactive: true,
    grainStyle: 'metal_chunk'
  },
  ga: {
    phase: 'solid',
    density: 5.91,
    meltingPointC: 29.7,
    grainStyle: 'metal_chunk'
  },
  fe: {
    phase: 'solid',
    density: 7.87,
    magnetic: true,
    grainStyle: 'metal_chunk'
  },
  fe3o4: {
    phase: 'solid',
    density: 5.17,
    magnetic: true,
    grainStyle: 'powder'
  },
  cu: {
    phase: 'solid',
    density: 8.96,
    grainStyle: 'metal_chunk'
  },
  zn: {
    phase: 'solid',
    density: 7.14,
    grainStyle: 'metal_chunk'
  },
  al: {
    phase: 'solid',
    density: 2.70,
    grainStyle: 'metal_chunk'
  },
  mg: {
    phase: 'solid',
    density: 1.74,
    grainStyle: 'metal_chunk'
  },
  au: {
    phase: 'solid',
    density: 19.32,
    grainStyle: 'metal_chunk'
  },
  ag: {
    phase: 'solid',
    density: 10.49,
    grainStyle: 'metal_chunk'
  },
  pb: {
    phase: 'solid',
    density: 11.34,
    grainStyle: 'metal_chunk'
  },
  ti: {
    phase: 'solid',
    density: 4.51,
    grainStyle: 'metal_chunk'
  },
  ca: {
    phase: 'solid',
    density: 1.55,
    grainStyle: 'metal_chunk'
  },
  ni3: {
    phase: 'solid',
    density: 3.50,
    shockSensitive: true,
    sparkExplosive: true,
    autoDetonateTempC: 40,
    grainStyle: 'crystal'
  },
  nan3: {
    phase: 'solid',
    density: 1.85,
    sparkExplosive: true,
    autoDetonateTempC: 275,
    grainStyle: 'powder'
  },
  nh4no3: {
    phase: 'solid',
    density: 1.72,
    sparkExplosive: true,
    autoDetonateTempC: 210,
    solubleWater: true,
    grainStyle: 'crystal'
  },
  p4: {
    phase: 'solid',
    density: 1.82,
    pyrophoric: true,
    autoDetonateTempC: 34,
    grainStyle: 'crystal'
  },
  p: {
    phase: 'solid',
    density: 1.82,
    pyrophoric: true,
    autoDetonateTempC: 34,
    grainStyle: 'crystal'
  },
  kno3: {
    phase: 'solid',
    density: 2.11,
    solubleWater: true,
    grainStyle: 'crystal'
  },
  c: {
    phase: 'solid',
    density: 2.26,
    grainStyle: 'powder'
  },
  s8: {
    phase: 'solid',
    density: 2.07,
    flammable: true,
    grainStyle: 'powder'
  },
  s: {
    phase: 'solid',
    density: 2.07,
    flammable: true,
    grainStyle: 'powder'
  },
  fe2o3: {
    phase: 'solid',
    density: 5.24,
    grainStyle: 'powder'
  },
  mno2: {
    phase: 'solid',
    density: 5.03,
    grainStyle: 'powder'
  },
  cac2: {
    phase: 'solid',
    density: 2.22,
    grainStyle: 'crystal'
  },
  nah: {
    phase: 'solid',
    density: 1.39,
    sparkExplosive: true,
    grainStyle: 'powder'
  },
  kmno4: {
    phase: 'solid',
    density: 2.70,
    solubleWater: true,
    grainStyle: 'crystal'
  },
  cuso4: {
    phase: 'solid',
    density: 2.29,
    solubleWater: true,
    grainStyle: 'crystal'
  },
  nacl: {
    phase: 'solid',
    density: 2.16,
    solubleWater: true,
    grainStyle: 'crystal'
  },
  nahco3: {
    phase: 'solid',
    density: 2.20,
    solubleWater: true,
    grainStyle: 'powder'
  },
  caco3: {
    phase: 'solid',
    density: 2.71,
    grainStyle: 'powder'
  },
  c12h22o11: {
    phase: 'solid',
    density: 1.59,
    solubleWater: true,
    grainStyle: 'crystal'
  },
  c6h12o6: {
    phase: 'solid',
    density: 1.54,
    solubleWater: true,
    grainStyle: 'crystal'
  },
  i2: {
    phase: 'solid',
    density: 4.93,
    sublimesTempC: 70,
    grainStyle: 'crystal'
  },
  ki: {
    phase: 'solid',
    density: 3.12,
    solubleWater: true,
    grainStyle: 'crystal'
  },
  starch: {
    phase: 'solid',
    density: 1.50,
    solubleWater: true,
    grainStyle: 'powder'
  },
  c6h8o7: {
    phase: 'solid',
    density: 1.66,
    solubleWater: true,
    grainStyle: 'crystal'
  },
  h3bo3: {
    phase: 'solid',
    density: 1.44,
    solubleWater: true,
    grainStyle: 'crystal'
  },
  kclo3: {
    phase: 'solid',
    density: 2.32,
    solubleWater: true,
    grainStyle: 'crystal'
  },
  naoh: {
    phase: 'solid',
    density: 2.13,
    solubleWater: true,
    grainStyle: 'crystal'
  },
  koh: {
    phase: 'solid',
    density: 2.04,
    solubleWater: true,
    grainStyle: 'crystal'
  },
  fecl3: {
    phase: 'solid',
    density: 2.90,
    solubleWater: true,
    grainStyle: 'crystal'
  },
  luminol: {
    phase: 'solid',
    density: 1.40,
    solubleWater: true,
    grainStyle: 'powder'
  },

  // === Gases ===
  h2: {
    phase: 'gas',
    density: 0.00009,
    buoyancy: 1,
    flammable: true
  },
  he: {
    phase: 'gas',
    density: 0.00018,
    buoyancy: 1
  },
  ch4: {
    phase: 'gas',
    density: 0.00066,
    buoyancy: 1,
    flammable: true
  },
  nh3: {
    phase: 'gas',
    density: 0.00073,
    buoyancy: 1,
    miscibleWater: true
  },
  c2h2: {
    phase: 'gas',
    density: 0.0011,
    buoyancy: 1,
    flammable: true
  },
  co2: {
    phase: 'gas',
    density: 0.00198,
    buoyancy: -0.5
  },
  cl2: {
    phase: 'gas',
    density: 0.00321,
    buoyancy: -0.5
  },
  no2: {
    phase: 'gas',
    density: 0.00205,
    buoyancy: -0.5
  },
  so2: {
    phase: 'gas',
    density: 0.00293,
    buoyancy: -0.5
  },
  o2: {
    phase: 'gas',
    density: 0.00143,
    buoyancy: 0.1
  },
  n2: {
    phase: 'gas',
    density: 0.00125,
    buoyancy: 0.1
  },
  co: {
    phase: 'gas',
    density: 0.00125,
    buoyancy: 0.1,
    flammable: true
  }
});

function normalizeSubstanceKey(substanceOrComp) {
  if (!substanceOrComp) return '';
  if (typeof substanceOrComp === 'string') {
    return substanceOrComp.trim().toLowerCase().replace(/_(aq|liquid|solid|gas|powder|crystals)$/i, '');
  }
  const raw = substanceOrComp.catalogId || substanceOrComp.substanceId || substanceOrComp.id || '';
  return String(raw).trim().toLowerCase().replace(/_(aq|liquid|solid|gas|powder|crystals)$/i, '');
}

function resolveRawPhase(substanceOrComp) {
  const ph = String(
    substanceOrComp?.physicalPhase ||
    substanceOrComp?.state ||
    substanceOrComp?.referenceState ||
    substanceOrComp?.presentations?.[0]?.physicalPhase ||
    ''
  ).toLowerCase();
  if (ph === 'gas' || ph === 'gas_cylinder') return 'gas';
  if (ph === 'liquid' || ph === 'liquido' || ph === 'aqueous' || ph === 'liquid_aqueous' || ph === 'pure_liquid') {
    return 'liquid';
  }
  if (ph === 'solid' || ph === 'solido' || ph.startsWith('solid_')) return 'solid';
  return 'solid';
}

/**
 * Devuelve un perfil físico normalizado congelado para cualquier sustancia o componente.
 * @param {object|string} substanceOrComp
 */
export function getSubstancePhysicsProfile(substanceOrComp) {
  const key = normalizeSubstanceKey(substanceOrComp);
  const exact = SUBSTANCE_PHYSICS_TABLE[key] || null;
  const fallbackPhase = resolveRawPhase(typeof substanceOrComp === 'object' ? substanceOrComp : null);
  const explicitDensity =
    Number(substanceOrComp?.properties?.density?.value) ||
    Number(substanceOrComp?.densityGPerMl) ||
    Number(substanceOrComp?.density) ||
    Number(substanceOrComp?.presentations?.[0]?.densityGPerMl) ||
    null;

  if (exact) {
    return Object.freeze({
      id: key,
      phase: exact.phase || fallbackPhase,
      density: exact.density,
      viscosity: exact.viscosity ?? (fallbackPhase === 'liquid' ? 0.2 : 0),
      miscibleWater: Boolean(exact.miscibleWater),
      volatile: Boolean(exact.volatile),
      flammable: Boolean(exact.flammable),
      oily: Boolean(exact.oily),
      metallicLiquid: Boolean(exact.metallicLiquid),
      shockSensitive: Boolean(exact.shockSensitive),
      sparkExplosive: Boolean(exact.sparkExplosive),
      pyrophoric: Boolean(exact.pyrophoric),
      floatsInWater: Boolean(exact.floatsInWater),
      alkaliReactive: Boolean(exact.alkaliReactive),
      magnetic: Boolean(exact.magnetic),
      solubleWater: Boolean(exact.solubleWater),
      autoDetonateTempC: exact.autoDetonateTempC ?? null,
      meltingPointC: exact.meltingPointC ?? null,
      sublimesTempC: exact.sublimesTempC ?? null,
      buoyancy: exact.buoyancy ?? 0,
      fumingColor: exact.fumingColor || null,
      grainStyle: exact.grainStyle || (fallbackPhase === 'solid' ? 'powder' : null)
    });
  }

  const tags = Array.isArray(substanceOrComp?.tags || substanceOrComp?.etiquetas)
    ? (substanceOrComp.tags || substanceOrComp.etiquetas)
    : [];
  const defaultDensity = explicitDensity && explicitDensity > 0
    ? explicitDensity
    : (fallbackPhase === 'liquid' ? 1.05 : (fallbackPhase === 'gas' ? 0.0012 : 2.3));

  return Object.freeze({
    id: key || 'unknown',
    phase: fallbackPhase,
    density: defaultDensity,
    viscosity: fallbackPhase === 'liquid' ? 0.2 : 0,
    miscibleWater: fallbackPhase === 'liquid',
    volatile: tags.some((t) => String(t).includes('volatil')),
    flammable: tags.some((t) => String(t).includes('combustible')),
    oily: false,
    metallicLiquid: false,
    shockSensitive: tags.some((t) => String(t).includes('explosivo') || String(t).includes('agitacion')),
    sparkExplosive: tags.some((t) => String(t).includes('explosivo') || String(t).includes('combustible')),
    pyrophoric: tags.some((t) => String(t).includes('espontaneo')),
    floatsInWater: defaultDensity < 1.0,
    alkaliReactive: tags.includes('metal_alcalino'),
    magnetic: tags.includes('magnetico'),
    solubleWater: tags.includes('sal') || tags.includes('azucar_reductor'),
    autoDetonateTempC: null,
    meltingPointC: null,
    sublimesTempC: null,
    buoyancy: fallbackPhase === 'gas' ? 0.1 : 0,
    fumingColor: null,
    grainStyle: fallbackPhase === 'solid' ? (tags.includes('metal') || tags.includes('metal_transicion') ? 'metal_chunk' : 'powder') : null
  });
}

/**
 * Ordena las fases líquidas por densidad (más denso en el fondo, menos denso arriba)
 * cuando el mezclado es bajo (< 0.85) o existen fluidos inmiscibles.
 * @param {Array<object>} contents
 * @param {number} [mixingLevel=0]
 * @param {string} [blendedColorHex='#8AB8CE']
 * @returns {Array<{ id: string, name: string, volumeMl: number, fraction: number, density: number, viscosity: number, color: string, oily: boolean, metallicLiquid: boolean, miscibleWater: boolean }>}
 */
export function computeLiquidLayers(contents = [], mixingLevel = 0, blendedColorHex = '#8AB8CE') {
  const rawLiquids = [];
  for (const item of contents || []) {
    const profile = item?.physics || getSubstancePhysicsProfile(item);
    const phase = resolveRawPhase(item);
    if (phase !== 'liquid' && profile.phase !== 'liquid') continue;
    const vol = Number(item.volumeMl ?? item.occupiedVolumeMl ?? item.amount) || 0;
    if (vol <= 0.01) continue;
    rawLiquids.push({
      id: normalizeSubstanceKey(item),
      name: item.name || item.nameEs || item.formula || item.id,
      volumeMl: vol,
      density: profile.density,
      viscosity: profile.viscosity,
      color: item.color || item.appearanceHex || '#8AB8CE',
      oily: Boolean(profile.oily),
      metallicLiquid: Boolean(profile.metallicLiquid),
      miscibleWater: Boolean(profile.miscibleWater)
    });
  }

  if (rawLiquids.length === 0) return [];

  const totalVol = rawLiquids.reduce((acc, l) => acc + l.volumeMl, 0);
  if (totalVol <= 0.01) return [];

  // Consolidar componentes con el mismo ID físico
  const mergedMap = new Map();
  for (const lq of rawLiquids) {
    const prev = mergedMap.get(lq.id);
    if (prev) {
      prev.volumeMl += lq.volumeMl;
    } else {
      mergedMap.set(lq.id, { ...lq });
    }
  }
  const merged = Array.from(mergedMap.values());
  const mix = Math.max(0, Math.min(1, Number(mixingLevel) || 0));

  // Si todos los líquidos presentes son miscibles y el usuario ya agitó (mixingLevel >= 0.85), unificar capa
  const allMiscible = merged.every((l) => l.miscibleWater);
  if (merged.length > 1 && allMiscible && mix >= 0.85) {
    const weightedDensity = merged.reduce((s, l) => s + l.density * l.volumeMl, 0) / totalVol;
    const weightedViscosity = merged.reduce((s, l) => s + l.viscosity * l.volumeMl, 0) / totalVol;
    return [
      {
        id: 'homogeneous_mixture',
        name: 'Mezcla homogénea',
        volumeMl: totalVol,
        fraction: 1,
        density: weightedDensity,
        viscosity: weightedViscosity,
        color: blendedColorHex || merged[merged.length - 1].color,
        oily: merged.some((l) => l.oily),
        metallicLiquid: false,
        miscibleWater: true
      }
    ];
  }

  // Si hay inmiscibles pero se está mezclando vigorosamente, siguen estratificando más fino según densidad descendente
  // Orden descendente por densidad: índice 0 = fondo del recipiente, último índice = superficie
  merged.sort((a, b) => b.density - a.density);
  return merged.map((layer) => ({
    ...layer,
    fraction: Math.max(0.02, Math.min(1, layer.volumeMl / totalVol))
  }));
}

/**
 * Calcula la coordenada vertical Y de equilibrio por principio de Arquímedes (flotación vs sedimentación).
 * Nota: en Canvas 2D Y crece hacia abajo, por lo que `liqTopY < bottomY`.
 */
export function computeBuoyancyTargetY(bodyDensity, liquidDensity, liqTopY, bottomY, solidPileTopY) {
  const bDens = Number(bodyDensity);
  const lDens = Number(liquidDensity);
  const top = Number(liqTopY);
  const pile = Number.isFinite(Number(solidPileTopY)) ? Number(solidPileTopY) : Number(bottomY) - 4;
  if (!Number.isFinite(bDens) || !Number.isFinite(lDens) || lDens <= 0) {
    return Math.max(top, pile - 2);
  }
  if (bDens < lDens) {
    // Flota parcialmente sumergido en el menisco según la razón ρ_cuerpo / ρ_líquido
    const submergence = Math.max(0.15, Math.min(0.85, bDens / lDens));
    return top + submergence * 6;
  }
  return Math.max(top + 4, pile - 2);
}

/**
 * Calcula una cantidad válida y segura para llenar el recipiente (tanto con líquidos como con sólidos)
 * hasta una fracción objetivo (por defecto 75% de `maxCapacityMl`) sin exceder la capacidad máxima.
 */
export function computeFillAmountForVessel(vessel, substance, presentation = null, requestedUnit = null, targetFillFraction = 0.75) {
  if (!vessel || typeof vessel.maxCapacityMl !== 'number') {
    return { amount: 10, unit: requestedUnit || 'mL', plannedVolumeMl: 10 };
  }

  const maxCap = Math.max(1, Number(vessel.maxCapacityMl) || 250);
  const currentVol = Math.max(0, Number(vessel.currentVolumeMl) || 0);
  const remainingMl = Math.max(0, maxCap - currentVol);
  const fractionGoalMl = Math.max(0, maxCap * Math.min(0.95, Math.max(0.1, Number(targetFillFraction) || 0.75)) - currentVol);
  const targetAddMl = remainingMl <= 0.1
    ? 0
    : Math.min(remainingMl * 0.96, fractionGoalMl >= 1 ? fractionGoalMl : remainingMl * 0.9);

  const unit = requestedUnit || presentation?.defaultUnit || 'mL';
  const profile = getSubstancePhysicsProfile(substance || presentation);
  const catalogDensity = Number(substance?.properties?.density?.value) || Number(presentation?.densityGPerMl);
  const density = catalogDensity && catalogDensity > 0 ? catalogDensity : profile.density;

  if (targetAddMl <= 0.05) {
    return { amount: 0, unit, plannedVolumeMl: 0 };
  }

  if (unit === 'g' || unit === 'mg' || unit === 'kg') {
    const rawGrams = Math.max(0.5, targetAddMl * density * 0.96);
    if (unit === 'mg') {
      const amount = Math.max(100, Math.floor(rawGrams * 1000));
      return { amount, unit, plannedVolumeMl: (amount / 1000) / density };
    }
    if (unit === 'kg') {
      const amount = Math.max(0.001, Math.floor((rawGrams / 1000) * 1000) / 1000);
      return { amount, unit, plannedVolumeMl: (amount * 1000) / density };
    }
    const amount = Math.max(1, Math.floor(rawGrams * 10) / 10);
    return { amount, unit, plannedVolumeMl: amount / density };
  }

  if (unit === 'mol' || unit === 'mmol') {
    const molarMass = Number(substance?.properties?.molarMass?.value) || Number(substance?.molarMassGPerMol) || 50;
    const maxGrams = targetAddMl * density * 0.96;
    const moles = Math.max(0.001, Math.floor((maxGrams / molarMass) * 1000) / 1000);
    const amount = unit === 'mmol' ? Math.max(1, Math.floor(moles * 1000)) : moles;
    return { amount, unit, plannedVolumeMl: (unit === 'mmol' ? amount / 1000 : amount) * molarMass / density };
  }

  if (unit === 'L') {
    const liters = Math.max(0.001, Math.floor((targetAddMl / 1000) * 1000) / 1000);
    return { amount: liters, unit, plannedVolumeMl: liters * 1000 };
  }

  if (unit === 'drops') {
    const drops = Math.max(1, Math.floor((targetAddMl / 0.05)));
    return { amount: drops, unit, plannedVolumeMl: drops * 0.05 };
  }

  const mlAmount = Math.max(1, Math.floor(targetAddMl * 10) / 10);
  return { amount: mlAmount, unit: 'mL', plannedVolumeMl: mlAmount };
}
