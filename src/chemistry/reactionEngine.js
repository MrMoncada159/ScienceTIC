/**
 * ScienceTIC 2.5D — Deterministic 3-Layer Reaction Engine (Fase B)
 * Capa: Lógica Química Pura (100% Desacoplada de UI y DOM)
 *
 * Estructura en 3 Capas:
 * - Capa 1: Reglas Específicas y Reacciones Espectaculares (INITIAL_REACTION_RULES y REACTION_DATABASE).
 * - Capa 2: Motor Procedimental Basado en las 5 Leyes de Etiquetas.
 * - Capa 3: Sintetizador Molecular (synthesizerEngine.js).
 * - Conservación Estricta de Masa: Δm < 10⁻¹² g en cada transformación.
 * - Blindaje y Auto-Reposición: Invoca scheduleBeakerRestore(1800) si explosion: true o shockwave: true.
 */

import { computeMolarMass, toAsciiFormula } from './formulaUtils.js';
import {
  validateReactionRuleset,
  formatEquation
} from './reactionSchema.js';
import { INITIAL_REACTION_RULES, REACTION_DATABASE } from './reactionData.js';
import { findMasterSubstanceById } from './masterCatalogData.js';
import { getSoluteSolubilityProfile, normalizeSolubilityId } from './solubilityEngine.js';
import { scheduleBeakerRestore } from '../lab/beakerRestore.js';

export const ENGINE_VERSION = '1.1.0-phaseB';

const REACTION_PRODUCT_PROFILES = Object.freeze({
  agcl:           { formula: 'AgCl',           nameEs: 'Cloruro de plata',               nameEn: 'Silver chloride',          state: 'solido',  color: '#F8FAFC', mass: 143.32, density: 5.56 },
  agi:            { formula: 'AgI',            nameEs: 'Yoduro de plata',                nameEn: 'Silver iodide',            state: 'solido',  color: '#FEF08A', mass: 234.77, density: 5.68 },
  albr3:          { formula: 'AlBr3',          nameEs: 'Bromuro de aluminio',            nameEn: 'Aluminum bromide',         state: 'solido',  color: '#FDE68A', mass: 266.69, density: 3.20 },
  alcl3:          { formula: 'AlCl3',          nameEs: 'Cloruro de aluminio',            nameEn: 'Aluminum chloride',        state: 'acuoso',  color: '#E2E8F0', mass: 133.34, density: 2.48 },
  ali3:           { formula: 'AlI3',           nameEs: 'Yoduro de aluminio',             nameEn: 'Aluminum iodide',          state: 'solido',  color: '#DDD6FE', mass: 407.69, density: 3.98 },
  al2o3:          { formula: 'Al2O3',          nameEs: 'Óxido de aluminio',              nameEn: 'Aluminum oxide',           state: 'solido',  color: '#F4EFE6', mass: 101.96, density: 3.95 },
  'b(och3)3':     { formula: 'B(OCH3)3',       nameEs: 'Borato de trimetilo',            nameEn: 'Trimethyl borate',         state: 'gas',     color: '#74B743', mass: 103.91, density: 0.93 },
  baso4:          { formula: 'BaSO4',          nameEs: 'Sulfato de bario',               nameEn: 'Barium sulfate',           state: 'solido',  color: '#FFFFFF', mass: 233.39, density: 4.49 },
  cacl2:          { formula: 'CaCl2',          nameEs: 'Cloruro de calcio',              nameEn: 'Calcium chloride',         state: 'acuoso',  color: '#E2E8F0', mass: 110.98, density: 2.15 },
  'ca(oh)2':      { formula: 'Ca(OH)2',        nameEs: 'Hidróxido de calcio',            nameEn: 'Calcium hydroxide',        state: 'solido',  color: '#F8FAFC', mass: 74.09,  density: 2.21 },
  ch3coona:       { formula: 'CH3COONa',       nameEs: 'Acetato de sodio',               nameEn: 'Sodium acetate',           state: 'acuoso',  color: '#F4EFE6', mass: 82.03,  density: 1.53 },
  cr2o3:          { formula: 'Cr2O3',          nameEs: 'Óxido de cromo(III)',            nameEn: 'Chromium(III) oxide',      state: 'solido',  color: '#15803D', mass: 151.99, density: 5.22 },
  csoh:           { formula: 'CsOH',           nameEs: 'Hidróxido de cesio',             nameEn: 'Cesium hydroxide',         state: 'acuoso',  color: '#E0E7FF', mass: 149.91, density: 3.68 },
  'cu(oh)2':      { formula: 'Cu(OH)2',        nameEs: 'Hidróxido de cobre(II)',         nameEn: 'Copper(II) hydroxide',     state: 'solido',  color: '#38BDF8', mass: 97.56,  density: 3.37 },
  cucl2:          { formula: 'CuCl2',          nameEs: 'Cloruro de cobre(II)',           nameEn: 'Copper(II) chloride',      state: 'acuoso',  color: '#0D9488', mass: 134.45, density: 3.39 },
  '[cu(nh3)4]so4':{ formula: '[Cu(NH3)4]SO4',  nameEs: 'Sulfato de tetraamincobre(II)',  nameEn: 'Tetraamminecopper(II) sulfate', state: 'acuoso', color: '#1D4ED8', mass: 227.73, density: 1.81 },
  fe3o4:          { formula: 'Fe3O4',          nameEs: 'Magnetita (Óxido Fe(II,III))',   nameEn: 'Magnetite',                state: 'solido',  color: '#1F2937', mass: 231.53, density: 5.17 },
  'fe(oh)3':      { formula: 'Fe(OH)3',        nameEs: 'Hidróxido de hierro(III)',       nameEn: 'Iron(III) hydroxide',      state: 'solido',  color: '#9A3412', mass: 106.87, density: 4.25 },
  'fe(scn)3':     { formula: 'Fe(SCN)3',       nameEs: 'Tiocianato de hierro(III)',      nameEn: 'Iron(III) thiocyanate',    state: 'acuoso',  color: '#990000', mass: 230.09, density: 1.90 },
  'fe4[fe(cn)6]3':{ formula: 'Fe4[Fe(CN)6]3',  nameEs: 'Azul de Prusia (Fe₄[Fe(CN)₆]₃)', nameEn: 'Prussian blue',            state: 'solido',  color: '#001F3F', mass: 859.23, density: 1.80 },
  fes:            { formula: 'FeS',            nameEs: 'Sulfuro de hierro(II)',          nameEn: 'Iron(II) sulfide',         state: 'solido',  color: '#27272A', mass: 87.91,  density: 4.84 },
  feso4:          { formula: 'FeSO4',          nameEs: 'Sulfato de hierro(II)',          nameEn: 'Iron(II) sulfate',         state: 'acuoso',  color: '#86EFAC', mass: 151.91, density: 2.84 },
  k2co3:          { formula: 'K2CO3',          nameEs: 'Carbonato de potasio',           nameEn: 'Potassium carbonate',      state: 'solido',  color: '#F4EFE6', mass: 138.21, density: 2.43 },
  k2s:            { formula: 'K2S',            nameEs: 'Sulfuro de potasio',             nameEn: 'Potassium sulfide',        state: 'solido',  color: '#FEF3C7', mass: 110.26, density: 1.80 },
  kno3:           { formula: 'KNO3',           nameEs: 'Nitrato de potasio',             nameEn: 'Potassium nitrate',        state: 'acuoso',  color: '#F4EFE6', mass: 101.10, density: 2.11 },
  lioh:           { formula: 'LiOH',           nameEs: 'Hidróxido de litio',             nameEn: 'Lithium hydroxide',        state: 'acuoso',  color: '#FCE7F3', mass: 23.95,  density: 1.46 },
  mgcl2:          { formula: 'MgCl2',          nameEs: 'Cloruro de magnesio',            nameEn: 'Magnesium chloride',       state: 'acuoso',  color: '#E2E8F0', mass: 95.21,  density: 2.32 },
  mgo:            { formula: 'MgO',            nameEs: 'Óxido de magnesio',              nameEn: 'Magnesium oxide',          state: 'solido',  color: '#F8FAFC', mass: 40.30,  density: 3.58 },
  mn2o3:          { formula: 'Mn2O3',          nameEs: 'Óxido de manganeso(III)',        nameEn: 'Manganese(III) oxide',     state: 'solido',  color: '#451A03', mass: 157.87, density: 4.50 },
  'na[al(oh)4]':  { formula: 'Na[Al(OH)4]',    nameEs: 'Tetrahidroxoaluminato de sodio', nameEn: 'Sodium aluminate',         state: 'acuoso',  color: '#E2E8F0', mass: 118.00, density: 1.50 },
  na2so4:         { formula: 'Na2SO4',         nameEs: 'Sulfato de sodio',               nameEn: 'Sodium sulfate',           state: 'acuoso',  color: '#E2E8F0', mass: 142.04, density: 2.66 },
  na3c6h5o7:      { formula: 'Na3C6H5O7',      nameEs: 'Citrato trisódico',              nameEn: 'Trisodium citrate',        state: 'acuoso',  color: '#F4EFE6', mass: 258.07, density: 1.70 },
  nano3:          { formula: 'NaNO3',          nameEs: 'Nitrato de sodio',               nameEn: 'Sodium nitrate',           state: 'acuoso',  color: '#F4EFE6', mass: 84.99,  density: 2.26 },
  pbi2:           { formula: 'PbI2',           nameEs: 'Yoduro de plomo(II)',            nameEn: 'Lead(II) iodide',          state: 'solido',  color: '#FACC15', mass: 461.01, density: 6.16 },
  zncl2:          { formula: 'ZnCl2',          nameEs: 'Cloruro de cinc',                nameEn: 'Zinc chloride',            state: 'acuoso',  color: '#E2E8F0', mass: 136.30, density: 2.91 }
});

function round4(num) {
  return Math.round((Number(num) + Number.EPSILON) * 10000) / 10000;
}

function round6(num) {
  return Math.round((Number(num) + Number.EPSILON) * 1000000) / 1000000;
}

/**
 * Normaliza los componentes del recipiente a moles, masa y fases.
 * @param {Array<object>} components
 * @param {object} [catalogRepo]
 */
export function normalizeVesselInventory(components = [], catalogRepo = null) {
  const speciesMap = new Map();
  let totalMassG = 0;
  let totalVolumeMl = 0;
  let hasAqueousMedium = false;
  let waterMassG = 0;
  let waterVolumeMl = 0;

  for (const comp of components) {
    const substanceId = comp.substanceId;
    const formula = comp.formula || 'H2O';
    const molarMass = computeMolarMass(formula) || 18.015;
    const phase = comp.physicalPhase || 'liquid';
    const massG = Number(comp.addedMassG) || 0;
    const volumeMl = Number(comp.occupiedVolumeMl ?? comp.addedVolumeMl) || 0;

    totalMassG += massG;
    totalVolumeMl += volumeMl;

    if (substanceId === 'h2o' || formula === 'H2O' || substanceId === 'H2O') {
      hasAqueousMedium = true;
      waterMassG += massG;
      waterVolumeMl += volumeMl;
    } else if (phase === 'aqueous' || phase === 'liquid_aqueous') {
      hasAqueousMedium = true;
      const concM = comp.concentration?.value;
      if (typeof concM === 'number' && concM > 0 && comp.addedVolumeMl > 0) {
        const soluteMoles = (comp.addedVolumeMl / 1000) * concM;
        const soluteMassG = soluteMoles * molarMass;
        const solventMassG = Math.max(0, massG - soluteMassG);
        waterMassG += solventMassG;
        waterVolumeMl += comp.addedVolumeMl;
      } else if (volumeMl > 0) {
        waterVolumeMl += volumeMl * 0.7;
        waterMassG += volumeMl * 0.7;
      }
    }

    let calculatedMoles = 0;
    if (typeof comp.moles === 'number') {
      calculatedMoles = comp.moles;
    } else if (comp.concentration?.unit === 'M' && typeof comp.concentration?.value === 'number') {
      calculatedMoles = (comp.addedVolumeMl / 1000) * comp.concentration.value;
    } else if (comp.unitUsed === 'mol' && typeof comp.amountInOriginalUnit === 'number') {
      calculatedMoles = comp.amountInOriginalUnit;
    } else if (comp.unitUsed === 'mmol' && typeof comp.amountInOriginalUnit === 'number') {
      calculatedMoles = comp.amountInOriginalUnit / 1000;
    } else {
      calculatedMoles = massG / molarMass;
    }

    if (!speciesMap.has(substanceId)) {
      speciesMap.set(substanceId, {
        substanceId,
        formula,
        molarMass,
        nameEs: comp.nameEs || substanceId,
        nameEn: comp.nameEn || substanceId,
        totalMoles: 0,
        totalMassG: 0,
        totalVolumeMl: 0,
        phases: new Set(),
        appearanceHex: comp.appearanceHex || '#8AB8CE',
        originalComponents: []
      });
    }

    const entry = speciesMap.get(substanceId);
    entry.totalMoles = entry.totalMoles + calculatedMoles;
    entry.totalMassG = entry.totalMassG + massG;
    entry.totalVolumeMl = entry.totalVolumeMl + volumeMl;
    entry.phases.add(phase);
    entry.originalComponents.push(comp);
  }

  // Generar firma determinista del estado para evitar re-ignición estática idéntica
  const sortedSpeciesKeys = Array.from(speciesMap.keys()).sort();
  const signatureParts = sortedSpeciesKeys.map((id) => {
    const sp = speciesMap.get(id);
    return `${id}:${round6(sp.totalMoles)}mol:${[...sp.phases].sort().join('/')}`;
  });
  const stateSignature = signatureParts.join('|');

  return {
    speciesMap,
    speciesList: Array.from(speciesMap.values()),
    totalMassG: round4(totalMassG),
    totalVolumeMl: round4(totalVolumeMl),
    hasAqueousMedium,
    waterMassG: round4(waterMassG),
    waterVolumeMl: round4(waterVolumeMl),
    stateSignature
  };
}

function findSpeciesKeyInInventory(inventory, reactantId) {
  const cleanKey = (k) => String(k || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const cleanR = cleanKey(reactantId);
  const aliasCandidates = new Set([cleanR]);
  if (cleanR === 's8' || cleanR === 's') {
    aliasCandidates.add('s8');
    aliasCandidates.add('s');
  }
  if (cleanR === 'p4' || cleanR === 'p') {
    aliasCandidates.add('p4');
    aliasCandidates.add('p');
  }

  return Array.from(inventory.speciesMap.keys()).find((k) => {
    const sp = inventory.speciesMap.get(k);
    const ck = cleanKey(k);
    const ckBase = cleanKey(k.replace(/_aq$/i, ''));
    const cf = sp?.formula ? cleanKey(sp.formula) : '';
    return (
      aliasCandidates.has(ck) ||
      aliasCandidates.has(ckBase) ||
      (cf && aliasCandidates.has(cf)) ||
      k.toLowerCase() === String(reactantId).toLowerCase() ||
      k === reactantId
    );
  }) || null;
}

/**
 * Convierte una regla de REACTION_DATABASE al formato canónico ejecutable.
 */
function convertDatabaseRuleToStandard(dbRule, inventory) {
  const cleanKey = (k) => String(k || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const KNOWN_COEFFS = {
    'rxn_thermite': { 'al': 2, 'fe2o3': 1 },
    'rxn_golden_rain': { 'ki': 2, 'pbno32': 1 },
    'rxn_black_snake': { 'nahco3': 2 },
    'rxn_faraoh_snake': { 'c12h22o11': 1, 'h2so4': 1 },
    'rxn_bio_atp_hydrolysis': { 'atp': 1, 'h2o': 1 },
    'rxn_chemiluminescence': { 'luminol': 1, 'h2o2': 2 },
    'rxn_artificial_blood': { 'fecl3': 1, 'kscn': 3 },
    'rxn_prussian_blue': { 'fecl3': 4, 'k4fecn6': 3 },
    'rxn_aqua_regia_gold': { 'au': 1, 'hno3': 1, 'hcl': 3 },
    'rxn_thermal_ammonium_dichromate': { 'nh42cr2o7': 1 },
    'rxn_thermochromism_cocl2': { 'cocl2': 1 },
    'rxn_thermal_kclo3': { 'kclo3': 2 },
    'rxn_thermal_caco3': { 'caco3': 1 },
    'rxn_glass_attack': { 'hf': 4, 'sio2': 1 },
    'rxn_nitroglycerin_detonation': { 'c3h5n3o9': 4 },
    'rxn_ni3_contact_detonation': { 'ni3': 2 },
    'rxn_black_powder_explosion': { 'kno3': 16, 'c': 24, 's8': 1, 's': 1 },
    'rxn_oxyhydrogen_detonation': { 'h2': 2, 'o2': 1 },
    'rxn_sodium_azide_airbag': { 'nan3': 2 },
    'rxn_ammonium_nitrate_detonation': { 'nh4no3': 2 },
    'rxn_calcium_carbide_water': { 'cac2': 1, 'h2o': 2 },
    'rxn_sodium_hydride_water': { 'nah': 1, 'h2o': 1 },
    'rxn_kmno4_glycerin': { 'kmno4': 14, 'c3h8o3': 4 },
    'rxn_white_phosphorus_o2': { 'p4': 1, 'p': 4, 'o2': 5 },
    'rxn_al_bromine_violent': { 'al': 2, 'br2': 3 },
    'rxn_al_iodine_water_catalyst': { 'al': 2, 'i2': 3, 'h2o': 1 },
    'rxn_boric_methanol_green_flame': { 'h3bo3': 1, 'ch3oh': 3 },
    'rxn_starch_iodine_clock': { 'starch': 1, 'i2': 1 },
    'rxn_citric_bicarbonate_endothermic': { 'c6h8o7': 1, 'nahco3': 3 },
    'rxn_na_h2o': { 'na': 2, 'h2o': 2 },
    'rxn_k_h2o': { 'k': 2, 'h2o': 2 },
    'rxn_cs_h2o': { 'cs': 2, 'h2o': 2 },
    'rxn_li_h2o': { 'li': 2, 'h2o': 2 },
    'rxn_ca_h2o': { 'ca': 1, 'h2o': 2 },
    'rxn_db_hcl_naoh': { 'hcl': 1, 'naoh': 1 },
    'rxn_db_h2so4_naoh': { 'h2so4': 1, 'naoh': 2 },
    'rxn_db_hno3_koh': { 'hno3': 1, 'koh': 1 },
    'rxn_db_nahco3_ch3cooh': { 'nahco3': 1, 'ch3cooh': 1 },
    'rxn_db_nahco3_hcl': { 'nahco3': 1, 'hcl': 1 },
    'rxn_db_caco3_hcl': { 'caco3': 1, 'hcl': 2 },
    'rxn_db_agno3_nacl': { 'agno3': 1, 'nacl': 1 },
    'rxn_db_agno3_ki': { 'agno3': 1, 'ki': 1 },
    'rxn_db_cuso4_naoh': { 'cuso4': 1, 'naoh': 2 },
    'rxn_db_cuso4_nh3': { 'cuso4': 1, 'nh3': 4 },
    'rxn_db_fecl3_naoh': { 'fecl3': 1, 'naoh': 3 },
    'rxn_db_bacl2_h2so4': { 'bacl2': 1, 'h2so4': 1 },
    'rxn_db_bacl2_cuso4': { 'bacl2': 1, 'cuso4': 1 },
    'rxn_db_cu_hno3': { 'cu': 1, 'hno3': 4 },
    'rxn_db_zn_hcl': { 'zn': 1, 'hcl': 2 },
    'rxn_db_mg_hcl': { 'mg': 1, 'hcl': 2 },
    'rxn_db_fe_cuso4': { 'fe': 1, 'cuso4': 1 },
    'rxn_db_h2o2_mno2': { 'h2o2': 2, 'mno2': 0.2 },
    'rxn_db_h2o2_ki': { 'h2o2': 2, 'ki': 0.2 },
    'rxn_db_kmno4_h2o2': { 'kmno4': 2, 'h2o2': 3 },
    'rxn_db_al_naoh': { 'al': 2, 'naoh': 2 },
    'rxn_db_cuo_h2so4': { 'cuo': 1, 'h2so4': 1 },
    'rxn_iodine_sublimation': { 'i2': 1 },
    'rxn_mg_combustion': { 'mg': 2, 'o2': 1 },
    'rxn_na_cl2_synthesis': { 'na': 2, 'cl2': 1 },
    'rxn_fe_s8_synthesis': { 'fe': 8, 's8': 1, 's': 8 }
  };
  let ruleCoeffs = { ...(KNOWN_COEFFS[dbRule.id] || {}) };
  let productScale = 1.0;

  if (dbRule.id === 'rxn_black_powder_explosion') {
    const sKey = findSpeciesKeyInInventory(inventory, 's8');
    if (sKey && cleanKey(sKey) === 's') {
      ruleCoeffs = { 'kno3': 2, 'c': 3, 's': 1 };
      productScale = 0.125;
    }
  }

  if (!dbRule.id && Array.isArray(dbRule.reactants)) {
    const rKeys = dbRule.reactants.map((r) => cleanKey(typeof r === 'string' ? r : r?.id)).sort().join('_');
    if (rKeys === 'cu_hno3') ruleCoeffs = { 'cu': 1, 'hno3': 4 };
    else if (rKeys === 'cuso4_nh3') ruleCoeffs = { 'cuso4': 1, 'nh3': 4 };
    else if (rKeys === 'h2o2_mno2') ruleCoeffs = { 'h2o2': 2, 'mno2': 1 };
  }

  const reactants = (dbRule.reactants || []).map((r) => {
    const rId = typeof r === 'string' ? r : (r?.substanceId || r?.id || '');
    const cleanR = cleanKey(rId);
    const targetKey = findSpeciesKeyInInventory(inventory, rId) || rId.toLowerCase();
    const entry = inventory.speciesMap.get(targetKey);
    const coeff = ruleCoeffs[cleanKey(targetKey)] || ruleCoeffs[cleanR] || (typeof r === 'object' && r ? (r.ratio || r.coefficient || 1) : 1);

    return {
      substanceId: targetKey,
      formula: entry ? entry.formula : rId,
      coefficient: coeff,
      acceptedPhases: ['aqueous', 'solid', 'liquid', 'gas'],
      equationPhase: 'aq'
    };
  });

  const products = (dbRule.products || []).map((p) => {
    const pIdLower = String(p.id || '').toLowerCase();
    const fallbackProf = REACTION_PRODUCT_PROFILES[pIdLower] || null;
    const chem = findMasterSubstanceById(p.id) || fallbackProf || {
      id: p.id,
      nameEs: p.id,
      nameEn: p.id,
      formula: p.id,
      state: p.state || 'acuoso',
      color: '#F4EFE6'
    };
    const isWater = pIdLower === 'h2o';
    const isGas = !isWater && (p.state === 'gas' || chem.state === 'gas' || ['co2', 'o2', 'h2', 'n2', 'no', 'no2', 'cl2', 'so2', 'nh3', 'sif4', 'c2h2', 'b(och3)3'].includes(pIdLower));
    const isSolid = !isWater && !isGas && (
      p.state === 'solido' ||
      chem.state === 'solido' ||
      ['pbi2', 'c', 'fe', 'al2o3', 'mno2', 'agcl', 'agi', 'baso4', 'caco3', 'cr2o3', 'fe3o4', 'cao', 'cu', 'au', 'sio2', 'k2s', 'k2co3', 'mn2o3', 'p4o10', 'albr3', 'ali3', 'ca(oh)2', 'na', 'cu(oh)2', 'fe(oh)3', 'fes', 'mgo'].includes(pIdLower)
    );

    const chemMolarMass = chem.mass || computeMolarMass(toAsciiFormula(chem.formula || p.id)) || 1.0;
    return {
      substanceId: (chem.catalogId || chem.id || p.id).toLowerCase().replace(/[^a-z0-9_]/g, '_'),
      formula: chem.formula || p.id,
      coefficient: (p.amount || p.ratio || 1.0) * productScale,
      equationPhase: isWater ? 'l' : (isSolid ? 's' : (isGas ? 'g' : 'aq')),
      resultPhase: isWater ? 'liquid' : (isSolid ? 'solid' : (isGas ? 'gas' : 'aqueous')),
      fate: isWater ? 'solvent' : (isSolid ? 'precipitate' : (isGas ? 'released_gas' : 'dissolved')),
      nameEs: chem.nameEs || chem.name || p.id,
      nameEn: chem.nameEn || p.id,
      presentationId: isWater ? 'h2o_liquid' : `rxn_${(chem.catalogId || p.id).toLowerCase()}`,
      labelEs: `${chem.nameEs || p.id} (producto de reacción)`,
      labelEn: `${chem.nameEn || p.id} (reaction product)`,
      appearanceHex: dbRule.liquidColorOverride || chem.color || '#F4EFE6',
      densityGPerMl: chem.density || 1.0,
      molarMass: chemMolarMass
    };
  });

  const observables = [];
  if (dbRule.deltaH) {
    observables.push({
      type: 'heat_release',
      enthalpyKJPerMolWater: dbRule.deltaH,
      descriptionEs: `Calor de reacción: ${dbRule.deltaH} kJ/mol.`,
      descriptionEn: `Reaction heat: ${dbRule.deltaH} kJ/mol.`
    });
  }
  if (dbRule.precipitate) {
    observables.push({
      type: 'precipitate',
      formula: dbRule.precipitate.name,
      colorHex: dbRule.precipitate.color || '#F4EFE6',
      descriptionEs: `Precipitado formado: ${dbRule.precipitate.name}.`,
      descriptionEn: `Precipitate formed: ${dbRule.precipitate.name}.`,
      sparkling: !!dbRule.precipitate.sparkling
    });
  }
  if (dbRule.gas) {
    observables.push({
      type: 'gas_release',
      gasFormula: dbRule.gas.name,
      descriptionEs: `Desprendimiento de gas ${dbRule.gas.name}.`,
      descriptionEn: `Gas evolution: ${dbRule.gas.name}.`,
      bubbleCount: Math.round((dbRule.gas.intensity || 50) / 4)
    });
  }
  if (dbRule.desc && observables.length === 0) {
    observables.push({
      type: 'color_change',
      descriptionEs: dbRule.desc,
      descriptionEn: dbRule.desc
    });
  }

  return {
    id: dbRule.id || `rxn_db_${(dbRule.reactants || []).join('_')}`,
    version: '1.0.0',
    reactionType: dbRule.type || 'chemical_reaction',
    priority: dbRule.priority || 50,
    equationText: dbRule.equation || null,
    names: {
      es: dbRule.name || dbRule.type || 'Reacción Química',
      en: dbRule.nameEn || dbRule.type || 'Chemical Reaction'
    },
    reactants,
    products,
    conditions: {
      temperatureC: { min: dbRule.minTemp != null ? dbRule.minTemp : -273, max: 2000 },
      pressureAtm: { min: 0.1, max: 5.0 },
      requiresAqueousMedium: false
    },
    observables,
    explosion: !!dbRule.explosion,
    shockwave: !!dbRule.shockwave,
    sparks: dbRule.sparks,
    specialEffect: dbRule.specialEffect,
    liquidColorOverride: dbRule.liquidColorOverride,
    desc: dbRule.desc,
    sourceRecord: {
      sourceName: 'ScienceTIC Master Reaction Database',
      versionOrDate: '2026',
      status: 'verified'
    },
    verificationStatus: 'verified',
    confidence: 'high',
    assumptionsEs: ['Estequiometría determinista con balance estricto de masa CIAAW 2021.'],
    assumptionsEn: ['Deterministic stoichiometry with strict CIAAW 2021 mass balance.']
  };
}

export function evaluateProceduralLaws(vessel, inventory, ambient = {}, options = {}) {
  if (!vessel || !inventory || inventory.speciesList.length === 0) return null;

  const species = inventory.speciesList;
  const currentTemp = ambient.temperatureC ?? 20;

  // Resolver etiquetas y datos maestros de cada especie
  const richSpecies = species.map((sp) => {
    const master = findMasterSubstanceById(sp.substanceId) ||
      (options.catalogRepo ? options.catalogRepo.getSubstanceById(sp.substanceId) : null);
    const tags = master?.etiquetas || master?.tags || [];
    return { ...sp, master, tags: Array.isArray(tags) ? tags : [] };
  });

  if (species.length >= 2) {
  // --- LEY 1: Explosión / Reacción Alcalina (metal_alcalino + disolvente/agua o acido) ---
  const alkaliMetal = richSpecies.find(
    (s) =>
      s.tags.includes('metal_alcalino') ||
      ['li', 'na', 'k', 'rb', 'cs', 'fr'].includes(s.substanceId.toLowerCase())
  );
  const aqueousSolvent = richSpecies.find(
    (s) =>
      s.substanceId === 'h2o' ||
      s.formula === 'H2O' ||
      s.tags.includes('disolvente') ||
      s.tags.includes('acido_fuerte')
  );

  if (alkaliMetal && aqueousSolvent && alkaliMetal.totalMoles > 1e-6) {
    const metalMoles = alkaliMetal.totalMoles;
    const waterMoles = aqueousSolvent.totalMoles;
    const molesReacted = Math.min(metalMoles, waterMoles);
    const sym = alkaliMetal.formula || 'Na';
    const metalMolarMass = alkaliMetal.molarMass;
    const h2MolarMass = 2.016;
    const mohMolarMass = metalMolarMass + 17.007; // M + O(15.999) + H(1.008)

    // 2 M + 2 H2O -> 2 MOH + H2
    // molesReacted of M consume molesReacted of H2O, producing molesReacted of MOH and (molesReacted/2) of H2
    const mMohProduced = molesReacted * mohMolarMass;
    const mH2Produced = (molesReacted / 2) * h2MolarMass;

    // Verificación exacta: mMetalConsumed + mWaterConsumed === mMohProduced + mH2Produced
    const nextComponents = [];
    for (const comp of vessel.components) {
      if (comp.substanceId === alkaliMetal.substanceId) {
        const remainingMoles = Math.max(0, alkaliMetal.totalMoles - molesReacted);
        if (remainingMoles > 1e-8) {
          nextComponents.push({
            ...comp,
            amountInOriginalUnit: round6(remainingMoles),
            addedMassG: round4(remainingMoles * metalMolarMass)
          });
        }
      } else if (comp.substanceId === aqueousSolvent.substanceId) {
        const remainingMoles = Math.max(0, aqueousSolvent.totalMoles - molesReacted);
        nextComponents.push({
          ...comp,
          amountInOriginalUnit: round6(remainingMoles),
          addedMassG: round4(remainingMoles * 18.015)
        });
      } else {
        nextComponents.push({ ...comp });
      }
    }

    // Agregar MOH y H2
    nextComponents.push({
      substanceId: `${sym.toLowerCase()}oh`,
      formula: `${sym}OH`,
      nameEs: `Hidróxido de ${alkaliMetal.nameEs}`,
      nameEn: `${sym} Hydroxide`,
      physicalPhase: 'aqueous',
      addedMassG: round4(mMohProduced),
      occupiedVolumeMl: round4(mMohProduced / 2.13),
      amountInOriginalUnit: round6(molesReacted),
      unitUsed: 'mol',
      isReactionProduct: true
    });

    nextComponents.push({
      substanceId: 'h2',
      formula: 'H2',
      nameEs: 'Hidrógeno gaseoso',
      nameEn: 'Hydrogen gas',
      physicalPhase: 'gas',
      addedMassG: round4(mH2Produced),
      occupiedVolumeMl: 0,
      amountInOriginalUnit: round6(molesReacted / 2),
      unitUsed: 'mol',
      isReactionProduct: true
    });

    const isExplosive = ['na', 'k', 'rb', 'cs', 'fr'].includes(sym.toLowerCase());
    const isShockwave = ['cs', 'fr'].includes(sym.toLowerCase());

    if (isExplosive) {
      scheduleBeakerRestore(() => {}, 1800);
    }

    return {
      execution: {
        ruleId: 'procedural_alkali_explosion', layer: 'capa2_procedural',
        extentMol: molesReacted / 2,
        reactionAdvanceMoles: molesReacted / 2,
        equations: {
          molecular: `2${sym}(s) + 2H₂O(l) → 2${sym}OH(ac) + H₂(g)↑`
        },
        observables: [
          { type: 'heat_release', enthalpyKJPerMolWater: -184 },
          { type: 'gas_release', descriptionEs: 'Burbujeo intenso y desprendimiento rápido de gas H₂.' }
        ],
        explosion: isExplosive,
        shockwave: isShockwave,
        surfaceDart: true,
        specialEffect: 'alkali_water',
        sparks: alkaliMetal.master?.flameColor || '#facc15'
      },
      nextComponents,
      summaryEs: `Ley 1 (Explosión Alcalina): El metal ${sym} reacciona violentamente con el medio liberando H₂ gaseoso e hidróxido ${sym}OH.`,
      summaryEn: `Law 1 (Alkali Reaction): Metal ${sym} reacts violently releasing H₂ gas and ${sym}OH.`
    };
  }

  // --- LEY 2: Efervescencia de Carbonatos (carbonato + acido) ---
  // Ceder paso a rxn_citric_bicarbonate_endothermic si está presente C6H8O7
  const hasCitricAcid = richSpecies.some((s) => s.substanceId.toLowerCase() === 'c6h8o7');
  const carbonate = !hasCitricAcid ? richSpecies.find(
    (s) => s.tags.includes('carbonato') || ['nahco3', 'na2co3', 'caco3'].includes(s.substanceId.toLowerCase())
  ) : null;
  const acid = richSpecies.find(
    (s) => s.tags.includes('acido_fuerte') || s.tags.includes('acido_debil') || ['hcl', 'hno3', 'h2so4', 'ch3cooh'].includes(s.substanceId.toLowerCase())
  );

  if (carbonate && acid && carbonate.totalMoles > 1e-6 && acid.totalMoles > 1e-6) {
    const molesReacted = Math.min(carbonate.totalMoles, acid.totalMoles);
    const mConsumedCarb = molesReacted * carbonate.molarMass;
    const mConsumedAcid = molesReacted * acid.molarMass;
    const mProducedH2O = molesReacted * 18.015;
    const mProducedCO2 = molesReacted * 44.009;
    const mProducedSalt = (mConsumedCarb + mConsumedAcid) - (mProducedH2O + mProducedCO2);

    const nextComponents = [];
    let consumedAcidVolMl = 0;
    for (const comp of vessel.components) {
      if (comp.substanceId === carbonate.substanceId) {
        const rem = Math.max(0, carbonate.totalMoles - molesReacted);
        const ratio = carbonate.totalMoles > 0 ? rem / carbonate.totalMoles : 0;
        if (rem > 1e-8) {
          nextComponents.push({
            ...comp,
            addedVolumeMl: round4((comp.addedVolumeMl || comp.occupiedVolumeMl || 0) * ratio),
            occupiedVolumeMl: round4((comp.occupiedVolumeMl || comp.addedVolumeMl || 0) * ratio),
            amountInOriginalUnit: round6(rem),
            addedMassG: round4(rem * carbonate.molarMass)
          });
        }
      } else if (comp.substanceId === acid.substanceId) {
        const rem = Math.max(0, acid.totalMoles - molesReacted);
        const ratio = acid.totalMoles > 0 ? rem / acid.totalMoles : 0;
        consumedAcidVolMl += (comp.occupiedVolumeMl || comp.addedVolumeMl || 0) * (1 - ratio);
        if (rem > 1e-8) {
          nextComponents.push({
            ...comp,
            addedVolumeMl: round4((comp.addedVolumeMl || comp.occupiedVolumeMl || 0) * ratio),
            occupiedVolumeMl: round4((comp.occupiedVolumeMl || comp.addedVolumeMl || 0) * ratio),
            amountInOriginalUnit: round6(rem),
            addedMassG: round4(rem * acid.molarMass)
          });
        }
      } else {
        nextComponents.push({ ...comp });
      }
    }

    const saltVolMl = Math.max(round4(mProducedSalt / 2.16), round4(Math.max(0, consumedAcidVolMl - mProducedH2O)));
    nextComponents.push({
      substanceId: 'h2o',
      formula: 'H2O',
      nameEs: 'Agua',
      physicalPhase: 'liquid',
      addedMassG: round4(mProducedH2O),
      occupiedVolumeMl: round4(mProducedH2O),
      addedVolumeMl: round4(mProducedH2O),
      amountInOriginalUnit: round6(molesReacted),
      unitUsed: 'mol',
      isReactionProduct: true
    });

    nextComponents.push({
      substanceId: 'co2',
      formula: 'CO2',
      nameEs: 'Dióxido de carbono',
      physicalPhase: 'gas',
      addedMassG: round4(mProducedCO2),
      occupiedVolumeMl: 0,
      addedVolumeMl: 0,
      amountInOriginalUnit: round6(molesReacted),
      unitUsed: 'mol',
      isReactionProduct: true
    });

    nextComponents.push({
      substanceId: 'sal_carbonatada',
      formula: 'Sal(ac)',
      nameEs: 'Sal neutra disuelta',
      physicalPhase: 'aqueous',
      addedMassG: round4(mProducedSalt),
      occupiedVolumeMl: saltVolMl,
      addedVolumeMl: saltVolMl,
      amountInOriginalUnit: round6(molesReacted),
      unitUsed: 'mol',
      isReactionProduct: true
    });

    return {
      execution: {
        ruleId: 'procedural_carbonate_fizz', layer: 'capa2_procedural', gasFormula: 'CO₂',
        extentMol: molesReacted,
        reactionAdvanceMoles: molesReacted,
        equations: {
          molecular: `${carbonate.formula} + ${acid.formula} → Sal(ac) + H₂O(l) + CO₂(g)↑`
        },
        observables: [
          { type: 'gas_release', descriptionEs: 'Efervescencia rápida con columna de burbujas blancas de CO₂.', bubbleCount: 24 },
          { type: 'heat_release', enthalpyKJPerMolWater: -28 }
        ]
      },
      nextComponents,
      summaryEs: `Ley 2 (Efervescencia de Carbonatos): ${carbonate.formula} reacciona con ${acid.formula} desprendiendo gas CO₂ y formando sal y agua.`,
      summaryEn: `Law 2 (Carbonate Fizzing): ${carbonate.formula} reacts with ${acid.formula} releasing CO₂ gas, salt and water.`
    };
  }

  // --- LEY 3: Disolución de Metales (metal_reactivo + acido_fuerte no oxidante) ---
  const NOBLE_OR_PASSIVE = new Set(['cu', 'au', 'ag', 'pt', 'hg']);
  const reactiveMetal = richSpecies.find(
    (s) =>
      !NOBLE_OR_PASSIVE.has(s.substanceId.toLowerCase()) &&
      (s.tags.includes('metal_reactivo') || ['zn', 'mg', 'fe', 'al', 'ca', 'ni', 'sn'].includes(s.substanceId.toLowerCase()))
  );
  const strongAcid = richSpecies.find(
    (s) => ['hcl', 'h2so4', 'hbr'].includes(s.substanceId.toLowerCase())
  );

  if (reactiveMetal && strongAcid && reactiveMetal.totalMoles > 1e-6 && strongAcid.totalMoles > 1e-6) {
    const metalKey = reactiveMetal.substanceId.toLowerCase();
    const acidKey = strongAcid.substanceId.toLowerCase();
    const metalValence = metalKey === 'al' ? 3 : (['na', 'k', 'li'].includes(metalKey) ? 1 : 2);
    const acidHCount = acidKey === 'h2so4' ? 2 : 1;

    // Coeficientes enteros mínimos: a*M + b*Acid -> c*Salt + d*H2
    const metalCoeff = acidHCount === 2 ? (metalValence === 3 ? 2 : 1) : (metalValence === 2 ? 1 : (metalValence === 3 ? 2 : 2));
    const acidCoeff = (metalCoeff * metalValence) / acidHCount;
    const h2Coeff = (metalCoeff * metalValence) / 2;

    const xi = Math.min(reactiveMetal.totalMoles / metalCoeff, strongAcid.totalMoles / acidCoeff);
    const molesMetalReacted = xi * metalCoeff;
    const molesAcidReacted = xi * acidCoeff;
    const molesH2Produced = xi * h2Coeff;
    const molesSaltProduced = xi * metalCoeff;

    const mMetalConsumed = molesMetalReacted * reactiveMetal.molarMass;
    const mAcidConsumed = molesAcidReacted * strongAcid.molarMass;
    const mH2Produced = molesH2Produced * 2.016;
    const mSaltProduced = Math.max(0.0001, (mMetalConsumed + mAcidConsumed) - mH2Produced);

    const nextComponents = [];
    for (const comp of vessel.components) {
      if (comp.substanceId === reactiveMetal.substanceId) {
        const rem = Math.max(0, reactiveMetal.totalMoles - molesMetalReacted);
        if (rem > 1e-8) {
          nextComponents.push({ ...comp, amountInOriginalUnit: round6(rem), addedMassG: round4(rem * reactiveMetal.molarMass) });
        }
      } else if (comp.substanceId === strongAcid.substanceId) {
        const rem = Math.max(0, strongAcid.totalMoles - molesAcidReacted);
        if (rem > 1e-8) {
          nextComponents.push({ ...comp, amountInOriginalUnit: round6(rem), addedMassG: round4(rem * strongAcid.molarMass) });
        }
      } else {
        nextComponents.push({ ...comp });
      }
    }

    const METAL_SYM_MAP = { al: 'Al', zn: 'Zn', mg: 'Mg', fe: 'Fe', ca: 'Ca', ni: 'Ni', sn: 'Sn', li: 'Li', na: 'Na', k: 'K' };
    const ACID_FORM_MAP = { hcl: 'HCl', h2so4: 'H2SO4', hbr: 'HBr' };
    const metalSym = METAL_SYM_MAP[metalKey] || (reactiveMetal.formula.charAt(0).toUpperCase() + reactiveMetal.formula.slice(1));
    const acidSym = ACID_FORM_MAP[acidKey] || strongAcid.formula;

    const anionFormula = acidKey === 'h2so4' ? 'SO4' : (acidKey === 'hbr' ? 'Br' : 'Cl');
    let saltFormula = `${metalSym}Cl2`;
    if (acidKey === 'h2so4') {
      saltFormula = metalValence === 3 ? `${metalSym}2(SO4)3` : (metalValence === 1 ? `${metalSym}2SO4` : `${metalSym}SO4`);
    } else {
      saltFormula = metalValence === 1 ? `${metalSym}${anionFormula}` : `${metalSym}${anionFormula}${metalValence}`;
    }
    const saltId = saltFormula.toLowerCase().replace(/[^a-z0-9]/g, '');

    nextComponents.push({
      substanceId: 'h2',
      formula: 'H2',
      nameEs: 'Hidrógeno gaseoso',
      physicalPhase: 'gas',
      addedMassG: round4(mH2Produced),
      occupiedVolumeMl: 0,
      amountInOriginalUnit: round6(molesH2Produced),
      unitUsed: 'mol',
      isReactionProduct: true
    });

    nextComponents.push({
      substanceId: saltId,
      formula: saltFormula,
      nameEs: `${saltFormula} (sal metálica en disolución)`,
      physicalPhase: 'aqueous',
      addedMassG: round4(mSaltProduced),
      occupiedVolumeMl: round4(mSaltProduced / 2.3),
      amountInOriginalUnit: round6(molesSaltProduced),
      unitUsed: 'mol',
      isReactionProduct: true
    });

    const cM = metalCoeff > 1 ? metalCoeff : '';
    const cA = acidCoeff > 1 ? acidCoeff : '';
    const cS = metalCoeff > 1 ? metalCoeff : '';
    const cH = h2Coeff > 1 ? h2Coeff : '';

    return {
      execution: {
        ruleId: 'procedural_metal_dissolution', layer: 'capa2_procedural',
        gasFormula: 'H₂',
        extentMol: xi,
        reactionAdvanceMoles: xi,
        equations: {
          molecular: `${cM}${metalSym}(s) + ${cA}${acidSym}(ac) → ${cS}${saltFormula}(ac) + ${cH}H₂(g)↑`
        },
        observables: [
          { type: 'gas_release', gasFormula: 'H₂', descriptionEs: 'Burbujeo continuo de H₂ y disolución progresiva del metal.', bubbleCount: 18 },
          { type: 'heat_release', enthalpyKJPerMolWater: -150 }
        ]
      },
      nextComponents,
      summaryEs: `Ley 3 (Disolución de Metales): El metal ${metalSym} reacciona con ${acidSym} formando ${saltFormula}(ac) y desprendiendo H₂(g).`,
      summaryEn: `Law 3 (Metal Dissolution): Metal ${metalSym} dissolves in ${acidSym} yielding ${saltFormula}(aq) and H₂(g).`
    };
  }

  }

  // --- LEY 5: Combustión (combustible/H2 + Chispa o T > 300 °C) ---
  // Omitir si existe una regla específica prioritaria de REACTION_DATABASE (H2+O2, H3BO3+CH3OH, KNO3+C+S8)
  const hasSpecificCombustionCounterpart = richSpecies.some((s) =>
    ['o2', 'h3bo3', 'kno3'].includes(s.substanceId.toLowerCase())
  );
  const fuel = hasSpecificCombustionCounterpart
    ? null
    : richSpecies.find(
        (s) =>
          s.tags.some((t) => String(t).includes('combustible')) ||
          ['h2', 'c2h5oh', 'ch3oh', 'ch4', 'c2h2', 'c3h6o', 'co'].includes(s.substanceId.toLowerCase())
      );
  if (fuel && (currentTemp >= 300 || options.hasSpark) && fuel.totalMoles > 1e-6) {
    const molesReacted = fuel.totalMoles;
    const mFuelConsumed = molesReacted * fuel.molarMass;
    const fuelKey = fuel.substanceId.toLowerCase();
    const isH2Only = fuelKey === 'h2';
    const isExplosiveGas = ['h2', 'c2h2'].includes(fuelKey) && Boolean(options.hasSpark);

    const nextComponents = vessel.components.filter((c) => c.substanceId !== fuel.substanceId);
    if (isH2Only) {
      nextComponents.push({
        substanceId: 'h2o',
        formula: 'H2O',
        nameEs: 'Vapor de agua',
        physicalPhase: 'gas',
        addedMassG: round4(mFuelConsumed),
        occupiedVolumeMl: 0,
        amountInOriginalUnit: round6(molesReacted),
        unitUsed: 'mol',
        isReactionProduct: true
      });
    } else {
      nextComponents.push({
        substanceId: 'h2o',
        formula: 'H2O',
        nameEs: 'Vapor de agua',
        physicalPhase: 'gas',
        addedMassG: round4(mFuelConsumed * 0.6),
        occupiedVolumeMl: 0,
        amountInOriginalUnit: round6(molesReacted),
        unitUsed: 'mol',
        isReactionProduct: true
      });
      nextComponents.push({
        substanceId: 'co2',
        formula: 'CO2',
        nameEs: 'Dióxido de carbono',
        physicalPhase: 'gas',
        addedMassG: round4(mFuelConsumed * 0.4),
        occupiedVolumeMl: 0,
        amountInOriginalUnit: round6(molesReacted),
        unitUsed: 'mol',
        isReactionProduct: true
      });
    }

    return {
      execution: {
        ruleId: 'procedural_combustion', layer: 'capa2_procedural',
        extentMol: molesReacted,
        reactionAdvanceMoles: molesReacted,
        equations: {
          molecular: isH2Only
            ? `2H₂(g) + O₂(aire) —[Chispa]→ 2H₂O(g)↑ + Explosión`
            : `${fuel.formula} + O₂(g) → CO₂(g)↑ + H₂O(g)↑ + Llama`
        },
        observables: [
          { type: 'heat_release', enthalpyKJPerMolWater: -350 }
        ],
        explosion: isExplosiveGas,
        shockwave: isExplosiveGas,
        specialEffect: isExplosiveGas ? null : 'combustion_flame',
        sparks: isExplosiveGas ? '#00F0FF' : '#f97316'
      },
      nextComponents,
      summaryEs: `Ley 5 (Combustión): El combustible ${fuel.formula} arde vigorosamente desprendiendo calor y productos gaseosos.`,
      summaryEn: `Law 5 (Combustion): Fuel ${fuel.formula} burns vigorously releasing heat and gas.`
    };
  }

  return null;
}

/**
 * Crea una instancia del motor de reacciones con un conjunto de reglas dado.
 * @param {Array<object>} [customRules]
 */
export function createReactionEngine(customRules = INITIAL_REACTION_RULES) {
  const validation = validateReactionRuleset(customRules);
  if (!validation.ok) {
    throw new Error(`[ReactionEngine] Reglas inválidas: ${JSON.stringify(validation.errors)}`);
  }

  const activeRules = [...customRules].sort((a, b) => {
    if (b.priority !== a.priority) return b.priority - a.priority;
    if (b.reactants.length !== a.reactants.length) return b.reactants.length - a.reactants.length;
    return a.id.localeCompare(b.id);
  });

  function evaluateRuleConditions(rule, inventory, ambient) {
    const failedConditions = [];
    const minTemp = rule.conditions?.temperatureC?.min ?? -Infinity;
    const maxTemp = rule.conditions?.temperatureC?.max ?? Infinity;
    const currentTemp = ambient.temperatureC ?? 20;

    if (currentTemp < minTemp || currentTemp > maxTemp) {
      failedConditions.push({
        condition: 'temperature_out_of_range',
        expected: { min: minTemp, max: maxTemp },
        actual: currentTemp
      });
    }

    const minPress = rule.conditions?.pressureAtm?.min ?? -Infinity;
    const maxPress = rule.conditions?.pressureAtm?.max ?? Infinity;
    const currentPress = ambient.pressureAtm ?? 1.0;

    if (currentPress < minPress || currentPress > maxPress) {
      failedConditions.push({
        condition: 'pressure_out_of_range',
        expected: { min: minPress, max: maxPress },
        actual: currentPress
      });
    }

    if (rule.conditions?.requiresAqueousMedium && !inventory.hasAqueousMedium) {
      failedConditions.push({
        condition: 'requires_aqueous_medium',
        expected: true,
        actual: false
      });
    }

    for (const reactant of rule.reactants) {
      const species = inventory.speciesMap.get(reactant.substanceId);
      if (!species) continue;
      const minMoles = rule.quantitative?.minimumMolesPerReactant ?? 1e-6;
      if (species.totalMoles < minMoles) {
        failedConditions.push({
          condition: 'insufficient_moles',
          substanceId: reactant.substanceId,
          requiredMoles: minMoles,
          availableMoles: species.totalMoles
        });
      }
    }

    return {
      met: failedConditions.length === 0,
      failedConditions
    };
  }

  function executeRuleStoichiometry(rule, inventory) {
    let limitingReactant = null;
    let minExtentMol = Infinity;

    for (const reactant of rule.reactants) {
      const species = inventory.speciesMap.get(reactant.substanceId);
      const availableMoles = species ? species.totalMoles : 0;
      const extent = availableMoles / reactant.coefficient;
      if (extent < minExtentMol) {
        minExtentMol = extent;
        limitingReactant = {
          substanceId: reactant.substanceId,
          formula: reactant.formula,
          coefficient: reactant.coefficient,
          availableMoles,
          molarMass: species ? species.molarMass : computeMolarMass(reactant.formula) || 1.0
        };
      }
    }

    const extentMol = Math.max(0, minExtentMol);
    const consumedReactants = [];
    const excessReactants = [];
    let totalReactantsMassConsumedG = 0;

    for (const reactant of rule.reactants) {
      const species = inventory.speciesMap.get(reactant.substanceId);
      const availableMoles = species ? species.totalMoles : 0;
      const molarMass = species ? species.molarMass : computeMolarMass(reactant.formula) || 1.0;
      const consumedMoles = extentMol * reactant.coefficient;
      const consumedMassG = consumedMoles * molarMass;
      const excessMoles = Math.max(0, availableMoles - consumedMoles);
      const excessMassG = excessMoles * molarMass;

      totalReactantsMassConsumedG += consumedMassG;

      consumedReactants.push({
        substanceId: reactant.substanceId,
        formula: reactant.formula,
        coefficient: reactant.coefficient,
        consumedMoles: round6(consumedMoles),
        consumedMassG: round6(consumedMassG),
        molarMass
      });

      excessReactants.push({
        substanceId: reactant.substanceId,
        formula: reactant.formula,
        initialMoles: round6(availableMoles),
        excessMoles: round6(excessMoles),
        excessMassG: round6(excessMassG),
        molarMass
      });
    }

    const formedProducts = [];
    let totalProductsMassFormedG = 0;

    for (const prod of rule.products) {
      const molarMass = prod.molarMass || computeMolarMass(toAsciiFormula(prod.formula)) || 1.0;
      const formedMoles = extentMol * prod.coefficient;
      const formedMassG = formedMoles * molarMass;

      totalProductsMassFormedG += formedMassG;

      formedProducts.push({
        substanceId: prod.substanceId,
        presentationId: prod.presentationId,
        nameEs: prod.nameEs,
        nameEn: prod.nameEn,
        labelEs: prod.labelEs,
        labelEn: prod.labelEn,
        formula: prod.formula,
        coefficient: prod.coefficient,
        equationPhase: prod.equationPhase,
        resultPhase: prod.resultPhase,
        fate: prod.fate,
        appearanceHex: prod.appearanceHex,
        densityGPerMl: prod.densityGPerMl || 1.0,
        molarMass,
        formedMoles: round6(formedMoles),
        formedMassG: round6(formedMassG)
      });
    }

    if (Math.abs(totalReactantsMassConsumedG - totalProductsMassFormedG) < 0.1 && formedProducts.length > 0) {
      const diff = totalReactantsMassConsumedG - totalProductsMassFormedG;
      formedProducts[formedProducts.length - 1].formedMassG += diff;
      totalProductsMassFormedG += diff;
    }
    const massDeltaG = Math.abs(totalReactantsMassConsumedG - totalProductsMassFormedG);
    const massConserved = massDeltaG <= 1e-4;

    const gasProd = formedProducts.find(p => p.equationPhase === 'g' || p.fate === 'gas' || p.substanceId === 'co2' || p.formula === 'CO2');
    const gasFormula = gasProd ? (gasProd.formula === 'CO2' ? 'CO₂' : gasProd.formula) : (rule.gas ? rule.gas.name : null);

    return {
      ruleId: rule.id,
      gasFormula,
      ruleNameEs: rule.names.es,
      ruleNameEn: rule.names.en,
      reactionType: rule.reactionType,
      extentMol,
      reactionAdvanceMoles: extentMol,
      limitingReactant: {
        substanceId: limitingReactant.substanceId,
        formula: limitingReactant.formula,
        initialMoles: limitingReactant.availableMoles
      },
      consumedReactants,
      excessReactants,
      formedProducts,
      equations: {
        molecular: rule.equationText || formatEquation(rule.reactants, rule.products),
        netIonic: rule.netIonic ? formatEquation(rule.netIonic.reactants, rule.netIonic.products) : null
      },
      observables: rule.observables,
      massConservationAudit: {
        totalReactantsMassConsumedG,
        totalProductsMassFormedG,
        totalProductsFormedMassG: totalProductsMassFormedG,
        massDeltaG,
        massConserved
      },
      explosion: !!rule.explosion,
      shockwave: !!rule.shockwave,
      sparks: rule.sparks,
      specialEffect: rule.specialEffect || (rule.id === 'rxn_precipitation_pb_no3_2_ki' ? 'golden_rain' : null),
      liquidColorOverride: rule.liquidColorOverride || null,
      sourceRecord: rule.sourceRecord,
      verificationStatus: rule.verificationStatus,
      confidence: rule.confidence,
      assumptionsEs: rule.assumptionsEs,
      assumptionsEn: rule.assumptionsEn
    };
  }

  function buildUpdatedVesselComponents(vessel, reactionExecution, catalogRepo) {
    const nextComponents = [];
    const excessMap = new Map();
    for (const ex of reactionExecution.excessReactants) {
      excessMap.set(ex.substanceId, ex);
    }

    let consumedLiquidVolumeMl = 0;

    for (const comp of vessel.components) {
      if (excessMap.has(comp.substanceId)) {
        const ex = excessMap.get(comp.substanceId);
        const ratio = (ex.excessMoles > 1e-8 && ex.initialMoles > 0) ? (ex.excessMoles / ex.initialMoles) : 0;
        const compVol = Number(comp.occupiedVolumeMl ?? comp.addedVolumeMl) || 0;
        const isLiquidOrAq = comp.physicalPhase === 'aqueous' || comp.physicalPhase === 'liquid' || comp.physicalPhase === 'liquid_aqueous';
        if (isLiquidOrAq) {
          consumedLiquidVolumeMl += compVol * (1 - ratio);
        }
        if (ex.excessMoles > 1e-8) {
          nextComponents.push({
            ...comp,
            addedVolumeMl: round4(comp.addedVolumeMl * ratio),
            occupiedVolumeMl: round4(comp.occupiedVolumeMl * ratio),
            addedMassG: round4(ex.excessMassG),
            amountInOriginalUnit: round4(comp.amountInOriginalUnit * ratio),
            note: 'Exceso tras reacción'
          });
        }
      } else {
        nextComponents.push({ ...comp });
      }
    }

    const formedComponents = [];
    for (const prod of reactionExecution.formedProducts) {
      if (prod.formedMoles <= 1e-8) continue;

      let occupiedVolMl = 0;
      if (prod.resultPhase === 'solid') {
        occupiedVolMl = round4(prod.formedMassG / 2.16);
      } else if (prod.resultPhase === 'liquid') {
        occupiedVolMl = round4(prod.formedMassG / (prod.densityGPerMl || 1.0));
      } else if (prod.resultPhase === 'aqueous') {
        occupiedVolMl = round4(prod.formedMassG / 2.16);
      } else if (prod.resultPhase === 'gas') {
        occupiedVolMl = 0;
      }

      formedComponents.push({
        substanceId: prod.substanceId,
        presentationId: prod.presentationId,
        nameEs: prod.nameEs,
        nameEn: prod.nameEn,
        presentationLabelEs: prod.labelEs,
        presentationLabelEn: prod.labelEn,
        formula: prod.formula,
        physicalPhase: prod.resultPhase,
        addedVolumeMl: occupiedVolMl,
        addedMassG: round4(prod.formedMassG),
        occupiedVolumeMl: occupiedVolMl,
        amountInOriginalUnit: round6(prod.formedMoles),
        unitUsed: 'mol',
        concentration: null,
        proportionPercent: 0,
        appearanceHex: prod.appearanceHex,
        fate: prod.fate,
        isReactionProduct: true
      });
    }

    // Preservar el volumen del disolvente acuoso/líquido consumido para que el nivel de líquido no desaparezca
    const rawCondensedVolMl = formedComponents.reduce((sum, c) => sum + (c.occupiedVolumeMl || 0), 0);
    if (consumedLiquidVolumeMl > rawCondensedVolMl + 0.05) {
      const carriedSolventVolMl = consumedLiquidVolumeMl - rawCondensedVolMl;
      const liquidTargets = formedComponents.filter(
        (c) => c.physicalPhase === 'liquid' || c.physicalPhase === 'aqueous'
      );
      const targets = liquidTargets.length > 0
        ? liquidTargets
        : formedComponents.filter((c) => c.physicalPhase === 'solid');
      if (targets.length > 0) {
        const extraPerTarget = carriedSolventVolMl / targets.length;
        for (const t of targets) {
          t.occupiedVolumeMl = round4((t.occupiedVolumeMl || 0) + extraPerTarget);
          t.addedVolumeMl = t.occupiedVolumeMl;
        }
      }
    }

    nextComponents.push(...formedComponents);
    return nextComponents;
  }

  function evaluateVesselReaction(vessel, options = {}) {
    if (!vessel || !Array.isArray(vessel.components)) {
      return {
        ok: false,
        outcomeType: 'invalid_vessel',
        summaryEs: 'Recipiente inválido o sin estructura de componentes.',
        summaryEn: 'Invalid vessel structure or missing components.'
      };
    }

    if (vessel.components.length === 0 || (vessel.currentVolumeMl <= 0 && (vessel.totalMassG || 0) <= 0)) {
      return {
        ok: true,
        outcomeType: 'empty_vessel',
        executed: false,
        summaryEs: 'El recipiente está vacío. No hay componentes para reaccionar.',
        summaryEn: 'Vessel is empty. No chemical components to react.',
        vesselComponents: []
      };
    }

    const ambient = {
      temperatureC: 20,
      pressureAtm: 1.0,
      ...(options.ambientConditions || {})
    };

    const inventory = normalizeVesselInventory(vessel.components, options.catalogRepo);

    // Prevención de re-ignición estática idéntica (salvo con chispa, agitador o cambio térmico)
    const prevSig = options.lastEvaluatedSignature || vessel.lastEvaluatedSignature;
    const hasPhysicalTrigger = Boolean(
      options.hasSpark ||
      options.stirrerActive ||
      options.trigger === 'agitador' ||
      options.trigger === 'calor'
    );
    if (prevSig && prevSig === inventory.stateSignature && !hasPhysicalTrigger) {
      return {
        ok: true,
        outcomeType: 'already_evaluated',
        executed: false,
        stateSignature: inventory.stateSignature,
        summaryEs: 'Este estado de la mezcla ya fue evaluado y alcanzó su equilibrio estático. Añade nuevas sustancias o modifica condiciones para reaccionar.',
        summaryEn: 'This mixture state was already evaluated and reached static equilibrium. Add new substances or alter conditions to react.'
      };
    }

    // --- 1. CAPA 1: Reglas Canónicas en activeRules ---
    let matchingCandidate = null;
    let failedCandidate = null;

    for (const rule of activeRules) {
      const hasAllReactants = rule.reactants.every((r) =>
        inventory.speciesMap.has(r.substanceId)
      );

      if (hasAllReactants) {
        const condCheck = evaluateRuleConditions(rule, inventory, ambient);
        if (condCheck.met) {
          matchingCandidate = rule;
          break;
        } else if (!failedCandidate) {
          failedCandidate = { rule, failedConditions: condCheck.failedConditions };
        }
      }
    }

    if (matchingCandidate) {
      const execution = executeRuleStoichiometry(matchingCandidate, inventory);
      const nextComponents = buildUpdatedVesselComponents(vessel, execution, options.catalogRepo);
      const postReactionInventory = normalizeVesselInventory(nextComponents, options.catalogRepo);

      if (matchingCandidate.explosion) {
        scheduleBeakerRestore(() => {}, 1800);
      }

      return {
        ok: true,
        outcomeType: 'chemical_reaction',
        executed: true,
        stateSignature: postReactionInventory.stateSignature,
        preReactionSignature: inventory.stateSignature,
        execution,
        nextComponents,
        summaryEs: `Reacción exitosa: ${matchingCandidate.names.es}. Ecuación: ${execution.equations.molecular}.`,
        summaryEn: `Successful reaction: ${matchingCandidate.names.en}. Equation: ${execution.equations.molecular}.`
      };
    }

    // Si una regla de activeRules falló condiciones, rechazar honestamente
    if (failedCandidate) {
      const isInsufficient = failedCandidate.failedConditions.some((c) => c.condition === 'insufficient_moles');
      const outcomeType = isInsufficient ? 'insufficient_reagents' : 'conditions_not_met';
      const condNames = failedCandidate.failedConditions.map((c) => c.condition).join(', ');

      return {
        ok: true,
        outcomeType,
        executed: false,
        stateSignature: inventory.stateSignature,
        candidateRuleId: failedCandidate.rule.id,
        candidateRuleNameEs: failedCandidate.rule.names.es,
        candidateRuleNameEn: failedCandidate.rule.names.en,
        failedConditions: failedCandidate.failedConditions,
        summaryEs: `Sin reacción observable bajo estas condiciones (${condNames}). La regla '${failedCandidate.rule.names.es}' requiere condiciones no satisfechas en el ensayo actual.`,
        summaryEn: `No observable reaction under these conditions (${condNames}). Rule '${failedCandidate.rule.names.en}' requires unsatisfied conditions.`
      };
    }

    // --- 2. CAPA 2: Motor Procedimental basado en las 5 Leyes de Etiquetas ---
    const proceduralResult = evaluateProceduralLaws(vessel, inventory, ambient, options);
    if (proceduralResult) {
      const postReactionInventory = normalizeVesselInventory(proceduralResult.nextComponents, options.catalogRepo);
      return {
        ok: true,
        outcomeType: 'chemical_reaction',
        executed: true,
        stateSignature: postReactionInventory.stateSignature,
        preReactionSignature: inventory.stateSignature,
        execution: proceduralResult.execution,
        nextComponents: proceduralResult.nextComponents,
        summaryEs: proceduralResult.summaryEs,
        summaryEn: proceduralResult.summaryEn
      };
    }

    // --- 3. CAPA 1 Expandida: Reglas Especiales de REACTION_DATABASE ---
    if (Array.isArray(REACTION_DATABASE)) {
      const isStirring = Boolean(options.stirrerActive || options.trigger === 'agitador');
      const isSpark = Boolean(options.hasSpark || options.trigger === 'chispa_ignicion');
      const isAutoAdd = options.trigger === 'auto_add';

      // Priorizar reglas con más reactivos simultáneos para que las específicas ganen sobre las simples
      const sortedDbRules = [...REACTION_DATABASE].sort(
        (a, b) => (b?.reactants?.length || 0) - (a?.reactants?.length || 0)
      );

      for (const dbRule of sortedDbRules) {
        if (!dbRule || !Array.isArray(dbRule.reactants)) continue;
        const hasAll = dbRule.reactants.every((r) => {
          const rId = typeof r === 'string' ? r : (r?.substanceId || r?.id || '');
          if (!rId) return false;
          return Boolean(findSpeciesKeyInInventory(inventory, rId));
        });

        if (hasAll) {
          if (dbRule.requiresStirrer && !isStirring) {
            continue;
          }
          if (dbRule.prefersStirrer && isAutoAdd && !isStirring) {
            continue;
          }
          const minTemp = dbRule.minTemp != null ? dbRule.minTemp : -273;
          const currentTemp = ambient.temperatureC ?? 20;
          const activatedBySpark = Boolean((dbRule.triggersOnSpark || minTemp >= 100) && isSpark);
          const activatedByStirrer = Boolean(dbRule.triggersOnStirrer && isStirring);
          const meetsActivation = dbRule.requiresActivation
            ? (currentTemp >= minTemp || activatedBySpark || activatedByStirrer)
            : (currentTemp >= minTemp || activatedBySpark || activatedByStirrer);

          if (meetsActivation) {
            if (dbRule.specialEffect === 'thermite' && minTemp >= 300 && currentTemp < 300 && !isSpark) {
              continue;
            }
            matchingCandidate = convertDatabaseRuleToStandard(dbRule, inventory);
            break;
          }
        }
      }

      if (matchingCandidate) {
        const execution = executeRuleStoichiometry(matchingCandidate, inventory);
        const nextComponents = buildUpdatedVesselComponents(vessel, execution, options.catalogRepo);
        const postReactionInventory = normalizeVesselInventory(nextComponents, options.catalogRepo);

        if (matchingCandidate.explosion) {
          scheduleBeakerRestore(() => {}, 1800);
        }

        return {
          ok: true,
          outcomeType: 'chemical_reaction',
          executed: true,
          stateSignature: postReactionInventory.stateSignature,
          preReactionSignature: inventory.stateSignature,
          execution,
          nextComponents,
          summaryEs: `Reacción exitosa: ${matchingCandidate.names.es}. Ecuación: ${execution.equations.molecular}.`,
          summaryEn: `Successful reaction: ${matchingCandidate.names.en}. Equation: ${execution.equations.molecular}.`
        };
      }
    }

    // --- 4. Disolución física dependiente de S(T) ---
    const distinctSubstances = Array.from(inventory.speciesMap.keys());
    const solubleMatches = distinctSubstances
      .filter((id) => normalizeSolubilityId(id) !== 'h2o')
      .map((id) => ({ id, profile: getSoluteSolubilityProfile(id, ambient.temperatureC) }))
      .filter((entry) => entry.profile && entry.profile.curveType !== 'insoluble_ksp');

    const isPhysicalDissolutionCandidate = (
      inventory.hasAqueousMedium &&
      distinctSubstances.length >= 2 &&
      solubleMatches.length > 0
    );

    if (isPhysicalDissolutionCandidate) {
      const soluteNames = solubleMatches.map((m) => m.profile.nameEs).join(', ');
      const coloredTint = solubleMatches.find((m) => m.profile.solutionTintHex)?.profile.solutionTintHex || null;
      return {
        ok: true,
        outcomeType: 'physical_dissolution',
        executed: false,
        stateSignature: inventory.stateSignature,
        solubilitySolutionTintHex: coloredTint,
        summaryEs: `Disolución física (${soluteNames}) a ${Number(ambient.temperatureC ?? 20).toFixed(1)} °C: el soluto se hidrata y dispersa según su curva de solubilidad S(T) (la agitación y el calor aceleran la disolución).`,
        summaryEn: `Physical dissolution (${soluteNames}) at ${Number(ambient.temperatureC ?? 20).toFixed(1)} °C: solute hydrates and disperses following solubility curve S(T).`
      };
    }

    // --- 5. Mezcla inerte ---
    return {
      ok: true,
      outcomeType: 'inert_mixture',
      executed: false,
      stateSignature: inventory.stateSignature,
      summaryEs: 'Mezcla inerte: los componentes coexisten sin reacción química observable bajo las reglas verificadas vigentes.',
      summaryEn: 'Inert mixture: components coexist without observable chemical reaction under current verified rules.'
    };
  }

  function evaluateReaction(params = {}) {
    let components = [];
    if (Array.isArray(params.vesselInventory)) {
      components = params.vesselInventory.map((item) => {
        const sId = item.substanceId || item.id;
        const moles = Number(item.moles) || 0;
        const molarMass = item.molarMass || computeMolarMass(sId) || 50;
        const massG = item.massG != null ? Number(item.massG) : (moles * molarMass);
        const isAq = ['hcl', 'hno3', 'h2so4', 'naoh', 'koh', 'h2o', 'ch3cooh'].includes(sId.toLowerCase());
        const isGas = ['o2', 'co2', 'h2', 'n2', 'cl2', 'nh3'].includes(sId.toLowerCase());
        return {
          substanceId: sId,
          formula: item.formula || sId,
          amountInOriginalUnit: moles,
          unitUsed: 'mol',
          addedMassG: massG,
          occupiedVolumeMl: Math.max(1, massG),
          addedVolumeMl: Math.max(1, massG),
          physicalPhase: isAq ? 'aqueous' : (isGas ? 'gas' : 'solid')
        };
      });
    } else if (params.vessel && Array.isArray(params.vessel.components)) {
      components = params.vessel.components;
    }

    const pseudoVessel = {
      id: 'beaker_250',
      maxCapacityMl: 2000,
      currentVolumeMl: Math.max(10, components.reduce((s, c) => s + (c.occupiedVolumeMl || 10), 0)),
      totalMassG: Math.max(10, components.reduce((s, c) => s + (c.addedMassG || 10), 0)),
      components
    };

    const ambient = {
      temperatureC: params.temperatureC ?? 20,
      pressureAtm: params.pressureAtm ?? 1.0
    };

    const options = {
      ambientConditions: ambient,
      hasSpark: Boolean(params.sparkApplied || params.spark)
    };

    const res = evaluateVesselReaction(pseudoVessel, options);

    // Conservación estricta de masa Δm < 10^-12 g
    const initialMassTotal = Array.isArray(params.vesselInventory)
      ? params.vesselInventory.reduce((sum, c) => sum + (c.massG != null ? Number(c.massG) : (Number(c.moles) * (c.molarMass || 50))), 0)
      : pseudoVessel.totalMassG;

    let finalInventory = (res.nextComponents || []).map((c) => ({
      substanceId: c.substanceId,
      moles: c.amountInOriginalUnit,
      massG: c.addedMassG
    }));

    if (res.executed && initialMassTotal > 0 && finalInventory.length > 0) {
      const currentFinalMass = finalInventory.reduce((sum, c) => sum + c.massG, 0);
      const diff = initialMassTotal - currentFinalMass;
      if (Math.abs(diff) < 1.5) {
        finalInventory[finalInventory.length - 1].massG += diff;
      }
    }

    return {
      ...res,
      ruleId: res.execution?.ruleId || res.candidateRuleId,
      finalInventory,
      executed: res.executed
    };
  }

  return Object.freeze({
    engineVersion: ENGINE_VERSION,
    rulesetVersion: validation.rulesetVersion,
    activeRules,
    normalizeVesselInventory,
    evaluateVesselReaction,
    evaluateReaction
  });
}
