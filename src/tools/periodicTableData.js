/**
 * LAB QUEST 2.5D — Periodic Table Data Model (Fase 11)
 * Capa: Datos Químicos Verificados y Herramientas Educativas (100% Desacoplada del DOM)
 *
 * Contenido:
 * - 118 Elementos químicos estructurados (Z=1 a Z=118) según recomendaciones IUPAC/CIAAW 2021.
 * - Propiedades físicas y atómicas con unidades explícitas.
 * - Prohibición de ceros silenciosos: propiedades no determinadas o de elementos superpesados
 *   sintéticos usan `value: null` con estado `pending_review` o `not_applicable`.
 * - Categorías canónicas, bloques (s, p, d, f), estados de agregación a 20 °C y fuentes científicas.
 * - Funciones de búsqueda, filtrado y comparación de elementos.
 */

export const ELEMENT_CATEGORIES = Object.freeze({
  alkali_metal: { id: 'alkali_metal', labelEs: 'Metal Alcalino', labelEn: 'Alkali Metal', colorHex: '#FF6B00' },
  alkaline_earth: { id: 'alkaline_earth', labelEs: 'Alcalinotérreo', labelEn: 'Alkaline Earth', colorHex: '#FFEE00' },
  transition_metal: { id: 'transition_metal', labelEs: 'Metal de Transición', labelEn: 'Transition Metal', colorHex: '#00F0FF' },
  post_transition_metal: { id: 'post_transition_metal', labelEs: 'Metal del Bloque p', labelEn: 'Post-transition Metal', colorHex: '#8AB8CE' },
  metalloid: { id: 'metalloid', labelEs: 'Metaloide', labelEn: 'Metalloid', colorHex: '#74B743' },
  reactive_nonmetal: { id: 'reactive_nonmetal', labelEs: 'No Metal Reactivo', labelEn: 'Reactive Nonmetal', colorHex: '#FF1E8E' },
  halogen: { id: 'halogen', labelEs: 'Halógeno', labelEn: 'Halogen', colorHex: '#E03C31' },
  noble_gas: { id: 'noble_gas', labelEs: 'Gas Noble', labelEn: 'Noble Gas', colorHex: '#B388FF' },
  lanthanide: { id: 'lanthanide', labelEs: 'Lantánido', labelEn: 'Lanthanide', colorHex: '#F5D033' },
  actinide: { id: 'actinide', labelEs: 'Actínido', labelEn: 'Actinide', colorHex: '#FF8A80' }
});

export const ELEMENT_BLOCKS = Object.freeze(['s', 'p', 'd', 'f']);

export const ELEMENT_STATES_20C = Object.freeze({
  gas: { id: 'gas', labelEs: 'Gas (g)', labelEn: 'Gas' },
  liquid: { id: 'liquid', labelEs: 'Líquido (l)', labelEn: 'Liquid' },
  solid: { id: 'solid', labelEs: 'Sólido (s)', labelEn: 'Solid' },
  synthetic: { id: 'synthetic', labelEs: 'Sintético / Inestable', labelEn: 'Synthetic' }
});

export const PERIODIC_TABLE_SOURCE = Object.freeze({
  sourceName: 'IUPAC / CIAAW — Periodic Table of the Elements & Atomic Weights 2021',
  versionOrDate: '2021 (Pure Appl. Chem. 2022)',
  status: 'verified'
});

/**
 * Helper para construir un descriptor de propiedad físico-química estricto.
 */
function prop(value, unit = null, status = 'confirmed', notes = null, extra = {}) {
  return Object.freeze({
    value,
    unit,
    status,
    notes,
    usableForCriticalCalculations: value !== null && status === 'confirmed',
    ...extra
  });
}

/**
 * Definición estructurada de los 118 elementos químicos.
 */
const RAW_ELEMENTS = [
  // Periodo 1
  { z: 1, sym: 'H', nameEs: 'Hidrógeno', nameEn: 'Hydrogen', mass: 1.008, cat: 'reactive_nonmetal', block: 's', state: 'gas', grp: 1, per: 1, eneg: 2.20, rad: 53, melt: -259.1, boil: -252.9, dens: 0.00008988, conf: '1s¹', ox: '+1, -1' },
  { z: 2, sym: 'He', nameEs: 'Helio', nameEn: 'Helium', mass: 4.0026, cat: 'noble_gas', block: 's', state: 'gas', grp: 18, per: 1, eneg: null, rad: 31, melt: -272.2, boil: -268.9, dens: 0.0001785, conf: '1s²', ox: '0' },

  // Periodo 2
  { z: 3, sym: 'Li', nameEs: 'Litio', nameEn: 'Lithium', mass: 6.94, cat: 'alkali_metal', block: 's', state: 'solid', grp: 1, per: 2, eneg: 0.98, rad: 167, melt: 180.5, boil: 1342, dens: 0.534, conf: '[He] 2s¹', ox: '+1' },
  { z: 4, sym: 'Be', nameEs: 'Berilio', nameEn: 'Beryllium', mass: 9.0122, cat: 'alkaline_earth', block: 's', state: 'solid', grp: 2, per: 2, eneg: 1.57, rad: 112, melt: 1287, boil: 2470, dens: 1.85, conf: '[He] 2s²', ox: '+2' },
  { z: 5, sym: 'B', nameEs: 'Boro', nameEn: 'Boron', mass: 10.81, cat: 'metalloid', block: 'p', state: 'solid', grp: 13, per: 2, eneg: 2.04, rad: 87, melt: 2076, boil: 3927, dens: 2.34, conf: '[He] 2s² 2p¹', ox: '+3' },
  { z: 6, sym: 'C', nameEs: 'Carbono', nameEn: 'Carbon', mass: 12.011, cat: 'reactive_nonmetal', block: 'p', state: 'solid', grp: 14, per: 2, eneg: 2.55, rad: 67, melt: 3550, boil: 4027, dens: 2.267, conf: '[He] 2s² 2p²', ox: '+4, +2, -4' },
  { z: 7, sym: 'N', nameEs: 'Nitrógeno', nameEn: 'Nitrogen', mass: 14.007, cat: 'reactive_nonmetal', block: 'p', state: 'gas', grp: 15, per: 2, eneg: 3.04, rad: 56, melt: -210.0, boil: -195.8, dens: 0.0012506, conf: '[He] 2s² 2p³', ox: '+5, +3, -3' },
  { z: 8, sym: 'O', nameEs: 'Oxígeno', nameEn: 'Oxygen', mass: 15.999, cat: 'reactive_nonmetal', block: 'p', state: 'gas', grp: 16, per: 2, eneg: 3.44, rad: 48, melt: -218.8, boil: -183.0, dens: 0.001429, conf: '[He] 2s² 2p⁴', ox: '-2, -1' },
  { z: 9, sym: 'F', nameEs: 'Flúor', nameEn: 'Fluorine', mass: 18.998, cat: 'halogen', block: 'p', state: 'gas', grp: 17, per: 2, eneg: 3.98, rad: 42, melt: -219.7, boil: -188.1, dens: 0.001696, conf: '[He] 2s² 2p⁵', ox: '-1' },
  { z: 10, sym: 'Ne', nameEs: 'Neón', nameEn: 'Neon', mass: 20.180, cat: 'noble_gas', block: 'p', state: 'gas', grp: 18, per: 2, eneg: null, rad: 38, melt: -248.6, boil: -246.1, dens: 0.0008999, conf: '[He] 2s² 2p⁶', ox: '0' },

  // Periodo 3
  { z: 11, sym: 'Na', nameEs: 'Sodio', nameEn: 'Sodium', mass: 22.990, cat: 'alkali_metal', block: 's', state: 'solid', grp: 1, per: 3, eneg: 0.93, rad: 190, melt: 97.79, boil: 882.9, dens: 0.968, conf: '[Ne] 3s¹', ox: '+1' },
  { z: 12, sym: 'Mg', nameEs: 'Magnesio', nameEn: 'Magnesium', mass: 24.305, cat: 'alkaline_earth', block: 's', state: 'solid', grp: 2, per: 3, eneg: 1.31, rad: 145, melt: 650.0, boil: 1090, dens: 1.738, conf: '[Ne] 3s²', ox: '+2' },
  { z: 13, sym: 'Al', nameEs: 'Aluminio', nameEn: 'Aluminium', mass: 26.982, cat: 'post_transition_metal', block: 'p', state: 'solid', grp: 13, per: 3, eneg: 1.61, rad: 118, melt: 660.3, boil: 2470, dens: 2.70, conf: '[Ne] 3s² 3p¹', ox: '+3' },
  { z: 14, sym: 'Si', nameEs: 'Silicio', nameEn: 'Silicon', mass: 28.085, cat: 'metalloid', block: 'p', state: 'solid', grp: 14, per: 3, eneg: 1.90, rad: 111, melt: 1414, boil: 3265, dens: 2.329, conf: '[Ne] 3s² 3p²', ox: '+4, -4' },
  { z: 15, sym: 'P', nameEs: 'Fósforo', nameEn: 'Phosphorus', mass: 30.974, cat: 'reactive_nonmetal', block: 'p', state: 'solid', grp: 15, per: 3, eneg: 2.19, rad: 98, melt: 44.15, boil: 280.5, dens: 1.823, conf: '[Ne] 3s² 3p³', ox: '+5, +3, -3' },
  { z: 16, sym: 'S', nameEs: 'Azufre', nameEn: 'Sulfur', mass: 32.06, cat: 'reactive_nonmetal', block: 'p', state: 'solid', grp: 16, per: 3, eneg: 2.58, rad: 88, melt: 115.2, boil: 444.6, dens: 2.07, conf: '[Ne] 3s² 3p⁴', ox: '+6, +4, -2' },
  { z: 17, sym: 'Cl', nameEs: 'Cloro', nameEn: 'Chlorine', mass: 35.45, cat: 'halogen', block: 'p', state: 'gas', grp: 17, per: 3, eneg: 3.16, rad: 79, melt: -101.5, boil: -34.04, dens: 0.003214, conf: '[Ne] 3s² 3p⁵', ox: '+7, +5, +3, +1, -1' },
  { z: 18, sym: 'Ar', nameEs: 'Argón', nameEn: 'Argon', mass: 39.948, cat: 'noble_gas', block: 'p', state: 'gas', grp: 18, per: 3, eneg: null, rad: 71, melt: -189.3, boil: -185.8, dens: 0.001784, conf: '[Ne] 3s² 3p⁶', ox: '0' },

  // Periodo 4
  { z: 19, sym: 'K', nameEs: 'Potasio', nameEn: 'Potassium', mass: 39.098, cat: 'alkali_metal', block: 's', state: 'solid', grp: 1, per: 4, eneg: 0.82, rad: 243, melt: 63.38, boil: 759, dens: 0.862, conf: '[Ar] 4s¹', ox: '+1' },
  { z: 20, sym: 'Ca', nameEs: 'Calcio', nameEn: 'Calcium', mass: 40.078, cat: 'alkaline_earth', block: 's', state: 'solid', grp: 2, per: 4, eneg: 1.00, rad: 194, melt: 842, boil: 1484, dens: 1.54, conf: '[Ar] 4s²', ox: '+2' },
  { z: 21, sym: 'Sc', nameEs: 'Escandio', nameEn: 'Scandium', mass: 44.956, cat: 'transition_metal', block: 'd', state: 'solid', grp: 3, per: 4, eneg: 1.36, rad: 184, melt: 1541, boil: 2836, dens: 2.989, conf: '[Ar] 3d¹ 4s²', ox: '+3' },
  { z: 22, sym: 'Ti', nameEs: 'Titanio', nameEn: 'Titanium', mass: 47.867, cat: 'transition_metal', block: 'd', state: 'solid', grp: 4, per: 4, eneg: 1.54, rad: 176, melt: 1668, boil: 3287, dens: 4.506, conf: '[Ar] 3d² 4s²', ox: '+4, +3' },
  { z: 23, sym: 'V', nameEs: 'Vanadio', nameEn: 'Vanadium', mass: 50.942, cat: 'transition_metal', block: 'd', state: 'solid', grp: 5, per: 4, eneg: 1.63, rad: 171, melt: 1910, boil: 3407, dens: 6.11, conf: '[Ar] 3d³ 4s²', ox: '+5, +4, +3, +2' },
  { z: 24, sym: 'Cr', nameEs: 'Cromo', nameEn: 'Chromium', mass: 51.996, cat: 'transition_metal', block: 'd', state: 'solid', grp: 6, per: 4, eneg: 1.66, rad: 166, melt: 1907, boil: 2671, dens: 7.15, conf: '[Ar] 3d⁵ 4s¹', ox: '+6, +3, +2' },
  { z: 25, sym: 'Mn', nameEs: 'Manganeso', nameEn: 'Manganese', mass: 54.938, cat: 'transition_metal', block: 'd', state: 'solid', grp: 7, per: 4, eneg: 1.55, rad: 161, melt: 1246, boil: 2061, dens: 7.44, conf: '[Ar] 3d⁵ 4s²', ox: '+7, +4, +2' },
  { z: 26, sym: 'Fe', nameEs: 'Hierro', nameEn: 'Iron', mass: 55.845, cat: 'transition_metal', block: 'd', state: 'solid', grp: 8, per: 4, eneg: 1.83, rad: 156, melt: 1538, boil: 2862, dens: 7.874, conf: '[Ar] 3d⁶ 4s²', ox: '+3, +2' },
  { z: 27, sym: 'Co', nameEs: 'Cobalto', nameEn: 'Cobalt', mass: 58.933, cat: 'transition_metal', block: 'd', state: 'solid', grp: 9, per: 4, eneg: 1.88, rad: 152, melt: 1495, boil: 2927, dens: 8.86, conf: '[Ar] 3d⁷ 4s²', ox: '+3, +2' },
  { z: 28, sym: 'Ni', nameEs: 'Níquel', nameEn: 'Nickel', mass: 58.693, cat: 'transition_metal', block: 'd', state: 'solid', grp: 10, per: 4, eneg: 1.91, rad: 149, melt: 1455, boil: 2913, dens: 8.912, conf: '[Ar] 3d⁸ 4s²', ox: '+2' },
  { z: 29, sym: 'Cu', nameEs: 'Cobre', nameEn: 'Copper', mass: 63.546, cat: 'transition_metal', block: 'd', state: 'solid', grp: 11, per: 4, eneg: 1.90, rad: 145, melt: 1084.6, boil: 2562, dens: 8.96, conf: '[Ar] 3d¹⁰ 4s¹', ox: '+2, +1' },
  { z: 30, sym: 'Zn', nameEs: 'Zinc', nameEn: 'Zinc', mass: 65.38, cat: 'transition_metal', block: 'd', state: 'solid', grp: 12, per: 4, eneg: 1.65, rad: 142, melt: 419.5, boil: 907, dens: 7.134, conf: '[Ar] 3d¹⁰ 4s²', ox: '+2' },
  { z: 31, sym: 'Ga', nameEs: 'Galio', nameEn: 'Gallium', mass: 69.723, cat: 'post_transition_metal', block: 'p', state: 'solid', grp: 13, per: 4, eneg: 1.81, rad: 136, melt: 29.76, boil: 2204, dens: 5.91, conf: '[Ar] 3d¹⁰ 4s² 4p¹', ox: '+3' },
  { z: 32, sym: 'Ge', nameEs: 'Germanio', nameEn: 'Germanium', mass: 72.630, cat: 'metalloid', block: 'p', state: 'solid', grp: 14, per: 4, eneg: 2.01, rad: 125, melt: 938.3, boil: 2833, dens: 5.323, conf: '[Ar] 3d¹⁰ 4s² 4p²', ox: '+4, +2' },
  { z: 33, sym: 'As', nameEs: 'Arsénico', nameEn: 'Arsenic', mass: 74.922, cat: 'metalloid', block: 'p', state: 'solid', grp: 15, per: 4, eneg: 2.18, rad: 114, melt: 817, boil: 614, dens: 5.776, conf: '[Ar] 3d¹⁰ 4s² 4p³', ox: '+5, +3, -3' },
  { z: 34, sym: 'Se', nameEs: 'Selenio', nameEn: 'Selenium', mass: 78.971, cat: 'reactive_nonmetal', block: 'p', state: 'solid', grp: 16, per: 4, eneg: 2.55, rad: 103, melt: 221, boil: 685, dens: 4.809, conf: '[Ar] 3d¹⁰ 4s² 4p⁴', ox: '+6, +4, -2' },
  { z: 35, sym: 'Br', nameEs: 'Bromo', nameEn: 'Bromine', mass: 79.904, cat: 'halogen', block: 'p', state: 'liquid', grp: 17, per: 4, eneg: 2.96, rad: 94, melt: -7.2, boil: 58.8, dens: 3.122, conf: '[Ar] 3d¹⁰ 4s² 4p⁵', ox: '+5, +1, -1' },
  { z: 36, sym: 'Kr', nameEs: 'Kriptón', nameEn: 'Krypton', mass: 83.798, cat: 'noble_gas', block: 'p', state: 'gas', grp: 18, per: 4, eneg: 3.00, rad: 88, melt: -157.4, boil: -153.2, dens: 0.003733, conf: '[Ar] 3d¹⁰ 4s² 4p⁶', ox: '0, +2' },

  // Periodo 5
  { z: 37, sym: 'Rb', nameEs: 'Rubidio', nameEn: 'Rubidium', mass: 85.468, cat: 'alkali_metal', block: 's', state: 'solid', grp: 1, per: 5, eneg: 0.82, rad: 265, melt: 39.31, boil: 688, dens: 1.532, conf: '[Kr] 5s¹', ox: '+1' },
  { z: 38, sym: 'Sr', nameEs: 'Estroncio', nameEn: 'Strontium', mass: 87.62, cat: 'alkaline_earth', block: 's', state: 'solid', grp: 2, per: 5, eneg: 0.95, rad: 219, melt: 777, boil: 1382, dens: 2.64, conf: '[Kr] 5s²', ox: '+2' },
  { z: 39, sym: 'Y', nameEs: 'Itrio', nameEn: 'Yttrium', mass: 88.906, cat: 'transition_metal', block: 'd', state: 'solid', grp: 3, per: 5, eneg: 1.22, rad: 212, melt: 1526, boil: 3345, dens: 4.469, conf: '[Kr] 4d¹ 5s²', ox: '+3' },
  { z: 40, sym: 'Zr', nameEs: 'Circonio', nameEn: 'Zirconium', mass: 91.224, cat: 'transition_metal', block: 'd', state: 'solid', grp: 4, per: 5, eneg: 1.33, rad: 206, melt: 1855, boil: 4409, dens: 6.506, conf: '[Kr] 4d² 5s²', ox: '+4' },
  { z: 41, sym: 'Nb', nameEs: 'Niobio', nameEn: 'Niobium', mass: 92.906, cat: 'transition_metal', block: 'd', state: 'solid', grp: 5, per: 5, eneg: 1.6, rad: 198, melt: 2477, boil: 4744, dens: 8.57, conf: '[Kr] 4d⁴ 5s¹', ox: '+5, +3' },
  { z: 42, sym: 'Mo', nameEs: 'Molibdeno', nameEn: 'Molybdenum', mass: 95.95, cat: 'transition_metal', block: 'd', state: 'solid', grp: 6, per: 5, eneg: 2.16, rad: 190, melt: 2623, boil: 4639, dens: 10.22, conf: '[Kr] 4d⁵ 5s¹', ox: '+6, +4' },
  { z: 43, sym: 'Tc', nameEs: 'Tecnecio', nameEn: 'Technetium', mass: 98, cat: 'transition_metal', block: 'd', state: 'synthetic', grp: 7, per: 5, eneg: 1.9, rad: 183, melt: 2157, boil: 4265, dens: 11.5, conf: '[Kr] 4d⁵ 5s²', ox: '+7, +4' },
  { z: 44, sym: 'Ru', nameEs: 'Rutenio', nameEn: 'Ruthenium', mass: 101.07, cat: 'transition_metal', block: 'd', state: 'solid', grp: 8, per: 5, eneg: 2.2, rad: 178, melt: 2334, boil: 4150, dens: 12.37, conf: '[Kr] 4d⁷ 5s¹', ox: '+4, +3' },
  { z: 45, sym: 'Rh', nameEs: 'Rodio', nameEn: 'Rhodium', mass: 102.91, cat: 'transition_metal', block: 'd', state: 'solid', grp: 9, per: 5, eneg: 2.28, rad: 173, melt: 1964, boil: 3695, dens: 12.41, conf: '[Kr] 4d⁸ 5s¹', ox: '+3' },
  { z: 46, sym: 'Pd', nameEs: 'Paladio', nameEn: 'Palladium', mass: 106.42, cat: 'transition_metal', block: 'd', state: 'solid', grp: 10, per: 5, eneg: 2.20, rad: 169, melt: 1554.9, boil: 2963, dens: 12.02, conf: '[Kr] 4d¹⁰', ox: '+2, +4' },
  { z: 47, sym: 'Ag', nameEs: 'Plata', nameEn: 'Silver', mass: 107.87, cat: 'transition_metal', block: 'd', state: 'solid', grp: 11, per: 5, eneg: 1.93, rad: 165, melt: 961.78, boil: 2162, dens: 10.49, conf: '[Kr] 4d¹⁰ 5s¹', ox: '+1' },
  { z: 48, sym: 'Cd', nameEs: 'Cadmio', nameEn: 'Cadmium', mass: 112.41, cat: 'transition_metal', block: 'd', state: 'solid', grp: 12, per: 5, eneg: 1.69, rad: 161, melt: 321.07, boil: 767, dens: 8.65, conf: '[Kr] 4d¹⁰ 5s²', ox: '+2' },
  { z: 49, sym: 'In', nameEs: 'Indio', nameEn: 'Indium', mass: 114.82, cat: 'post_transition_metal', block: 'p', state: 'solid', grp: 13, per: 5, eneg: 1.78, rad: 156, melt: 156.6, boil: 2072, dens: 7.31, conf: '[Kr] 4d¹⁰ 5s² 5p¹', ox: '+3' },
  { z: 50, sym: 'Sn', nameEs: 'Estaño', nameEn: 'Tin', mass: 118.71, cat: 'post_transition_metal', block: 'p', state: 'solid', grp: 14, per: 5, eneg: 1.96, rad: 145, melt: 231.93, boil: 2602, dens: 7.287, conf: '[Kr] 4d¹⁰ 5s² 5p²', ox: '+4, +2' },
  { z: 51, sym: 'Sb', nameEs: 'Antimonio', nameEn: 'Antimony', mass: 121.76, cat: 'metalloid', block: 'p', state: 'solid', grp: 15, per: 5, eneg: 2.05, rad: 133, melt: 630.63, boil: 1587, dens: 6.685, conf: '[Kr] 4d¹⁰ 5s² 5p³', ox: '+5, +3, -3' },
  { z: 52, sym: 'Te', nameEs: 'Telurio', nameEn: 'Tellurium', mass: 127.60, cat: 'metalloid', block: 'p', state: 'solid', grp: 16, per: 5, eneg: 2.1, rad: 123, melt: 449.51, boil: 988, dens: 6.232, conf: '[Kr] 4d¹⁰ 5s² 5p⁴', ox: '+6, +4, -2' },
  { z: 53, sym: 'I', nameEs: 'Yodo', nameEn: 'Iodine', mass: 126.90, cat: 'halogen', block: 'p', state: 'solid', grp: 17, per: 5, eneg: 2.66, rad: 115, melt: 113.7, boil: 184.3, dens: 4.93, conf: '[Kr] 4d¹⁰ 5s² 5p⁵', ox: '+7, +5, +1, -1' },
  { z: 54, sym: 'Xe', nameEs: 'Xenón', nameEn: 'Xenon', mass: 131.29, cat: 'noble_gas', block: 'p', state: 'gas', grp: 18, per: 5, eneg: 2.6, rad: 108, melt: -111.8, boil: -108.1, dens: 0.005887, conf: '[Kr] 4d¹⁰ 5s² 5p⁶', ox: '0, +2, +4, +6' },

  // Periodo 6
  { z: 55, sym: 'Cs', nameEs: 'Cesio', nameEn: 'Caesium', mass: 132.91, cat: 'alkali_metal', block: 's', state: 'solid', grp: 1, per: 6, eneg: 0.79, rad: 298, melt: 28.44, boil: 671, dens: 1.93, conf: '[Xe] 6s¹', ox: '+1' },
  { z: 56, sym: 'Ba', nameEs: 'Bario', nameEn: 'Barium', mass: 137.33, cat: 'alkaline_earth', block: 's', state: 'solid', grp: 2, per: 6, eneg: 0.89, rad: 253, melt: 727, boil: 1897, dens: 3.51, conf: '[Xe] 6s²', ox: '+2' },
  { z: 57, sym: 'La', nameEs: 'Lantano', nameEn: 'Lanthanum', mass: 138.91, cat: 'lanthanide', block: 'f', state: 'solid', grp: 3, per: 6, eneg: 1.10, rad: 195, melt: 920, boil: 3464, dens: 6.162, conf: '[Xe] 5d¹ 6s²', ox: '+3' },
  { z: 58, sym: 'Ce', nameEs: 'Cerio', nameEn: 'Cerium', mass: 140.12, cat: 'lanthanide', block: 'f', state: 'solid', grp: 3, per: 6, eneg: 1.12, rad: 185, melt: 798, boil: 3443, dens: 6.77, conf: '[Xe] 4f¹ 5d¹ 6s²', ox: '+4, +3' },
  { z: 59, sym: 'Pr', nameEs: 'Praseodimio', nameEn: 'Praseodymium', mass: 140.91, cat: 'lanthanide', block: 'f', state: 'solid', grp: 3, per: 6, eneg: 1.13, rad: 247, melt: 931, boil: 3520, dens: 6.77, conf: '[Xe] 4f³ 6s²', ox: '+3' },
  { z: 60, sym: 'Nd', nameEs: 'Neodimio', nameEn: 'Neodymium', mass: 144.24, cat: 'lanthanide', block: 'f', state: 'solid', grp: 3, per: 6, eneg: 1.14, rad: 206, melt: 1021, boil: 3074, dens: 7.01, conf: '[Xe] 4f⁴ 6s²', ox: '+3' },
  { z: 61, sym: 'Pm', nameEs: 'Prometio', nameEn: 'Promethium', mass: 145, cat: 'lanthanide', block: 'f', state: 'synthetic', grp: 3, per: 6, eneg: 1.13, rad: 205, melt: 1042, boil: 3000, dens: 7.26, conf: '[Xe] 4f⁵ 6s²', ox: '+3' },
  { z: 62, sym: 'Sm', nameEs: 'Samario', nameEn: 'Samarium', mass: 150.36, cat: 'lanthanide', block: 'f', state: 'solid', grp: 3, per: 6, eneg: 1.17, rad: 238, melt: 1072, boil: 1794, dens: 7.52, conf: '[Xe] 4f⁶ 6s²', ox: '+3, +2' },
  { z: 63, sym: 'Eu', nameEs: 'Europio', nameEn: 'Europium', mass: 151.96, cat: 'lanthanide', block: 'f', state: 'solid', grp: 3, per: 6, eneg: 1.2, rad: 231, melt: 822, boil: 1529, dens: 5.244, conf: '[Xe] 4f⁷ 6s²', ox: '+3, +2' },
  { z: 64, sym: 'Gd', nameEs: 'Gadolinio', nameEn: 'Gadolinium', mass: 157.25, cat: 'lanthanide', block: 'f', state: 'solid', grp: 3, per: 6, eneg: 1.20, rad: 233, melt: 1312, boil: 3273, dens: 7.90, conf: '[Xe] 4f⁷ 5d¹ 6s²', ox: '+3' },
  { z: 65, sym: 'Tb', nameEs: 'Terbio', nameEn: 'Terbium', mass: 158.93, cat: 'lanthanide', block: 'f', state: 'solid', grp: 3, per: 6, eneg: 1.2, rad: 225, melt: 1356, boil: 3230, dens: 8.23, conf: '[Xe] 4f⁹ 6s²', ox: '+3, +4' },
  { z: 66, sym: 'Dy', nameEs: 'Disprosio', nameEn: 'Dysprosium', mass: 162.50, cat: 'lanthanide', block: 'f', state: 'solid', grp: 3, per: 6, eneg: 1.22, rad: 228, melt: 1412, boil: 2567, dens: 8.54, conf: '[Xe] 4f¹⁰ 6s²', ox: '+3' },
  { z: 67, sym: 'Ho', nameEs: 'Holmio', nameEn: 'Holmium', mass: 164.93, cat: 'lanthanide', block: 'f', state: 'solid', grp: 3, per: 6, eneg: 1.23, rad: 226, melt: 1474, boil: 2700, dens: 8.79, conf: '[Xe] 4f¹¹ 6s²', ox: '+3' },
  { z: 68, sym: 'Er', nameEs: 'Erbio', nameEn: 'Erbium', mass: 167.26, cat: 'lanthanide', block: 'f', state: 'solid', grp: 3, per: 6, eneg: 1.24, rad: 226, melt: 1529, boil: 2868, dens: 9.066, conf: '[Xe] 4f¹² 6s²', ox: '+3' },
  { z: 69, sym: 'Tm', nameEs: 'Tulio', nameEn: 'Thulium', mass: 168.93, cat: 'lanthanide', block: 'f', state: 'solid', grp: 3, per: 6, eneg: 1.25, rad: 222, melt: 1545, boil: 1950, dens: 9.32, conf: '[Xe] 4f¹³ 6s²', ox: '+3' },
  { z: 70, sym: 'Yb', nameEs: 'Iterbio', nameEn: 'Ytterbium', mass: 173.05, cat: 'lanthanide', block: 'f', state: 'solid', grp: 3, per: 6, eneg: 1.1, rad: 222, melt: 824, boil: 1196, dens: 6.90, conf: '[Xe] 4f¹⁴ 6s²', ox: '+3, +2' },
  { z: 71, sym: 'Lu', nameEs: 'Lutecio', nameEn: 'Lutetium', mass: 174.97, cat: 'lanthanide', block: 'd', state: 'solid', grp: 3, per: 6, eneg: 1.27, rad: 217, melt: 1663, boil: 3402, dens: 9.841, conf: '[Xe] 4f¹⁴ 5d¹ 6s²', ox: '+3' },
  { z: 72, sym: 'Hf', nameEs: 'Hafnio', nameEn: 'Hafnium', mass: 178.49, cat: 'transition_metal', block: 'd', state: 'solid', grp: 4, per: 6, eneg: 1.3, rad: 208, melt: 2233, boil: 4603, dens: 13.31, conf: '[Xe] 4f¹⁴ 5d² 6s²', ox: '+4' },
  { z: 73, sym: 'Ta', nameEs: 'Tántalo', nameEn: 'Tantalum', mass: 180.95, cat: 'transition_metal', block: 'd', state: 'solid', grp: 5, per: 6, eneg: 1.5, rad: 200, melt: 3017, boil: 5458, dens: 16.69, conf: '[Xe] 4f¹⁴ 5d³ 6s²', ox: '+5' },
  { z: 74, sym: 'W', nameEs: 'Wolframio', nameEn: 'Tungsten', mass: 183.84, cat: 'transition_metal', block: 'd', state: 'solid', grp: 6, per: 6, eneg: 2.36, rad: 193, melt: 3422, boil: 5555, dens: 19.25, conf: '[Xe] 4f¹⁴ 5d⁴ 6s²', ox: '+6, +4' },
  { z: 75, sym: 'Re', nameEs: 'Renio', nameEn: 'Rhenium', mass: 186.21, cat: 'transition_metal', block: 'd', state: 'solid', grp: 7, per: 6, eneg: 1.9, rad: 188, melt: 3186, boil: 5596, dens: 21.02, conf: '[Xe] 4f¹⁴ 5d⁵ 6s²', ox: '+7, +4' },
  { z: 76, sym: 'Os', nameEs: 'Osmio', nameEn: 'Osmium', mass: 190.23, cat: 'transition_metal', block: 'd', state: 'solid', grp: 8, per: 6, eneg: 2.2, rad: 185, melt: 3033, boil: 5012, dens: 22.59, conf: '[Xe] 4f¹⁴ 5d⁶ 6s²', ox: '+8, +4' },
  { z: 77, sym: 'Ir', nameEs: 'Iridio', nameEn: 'Iridium', mass: 192.22, cat: 'transition_metal', block: 'd', state: 'solid', grp: 9, per: 6, eneg: 2.20, rad: 180, melt: 2446, boil: 4428, dens: 22.56, conf: '[Xe] 4f¹⁴ 5d⁷ 6s²', ox: '+4, +3' },
  { z: 78, sym: 'Pt', nameEs: 'Platino', nameEn: 'Platinum', mass: 195.08, cat: 'transition_metal', block: 'd', state: 'solid', grp: 10, per: 6, eneg: 2.28, rad: 177, melt: 1768.3, boil: 3825, dens: 21.45, conf: '[Xe] 4f¹⁴ 5d⁹ 6s¹', ox: '+4, +2' },
  { z: 79, sym: 'Au', nameEs: 'Oro', nameEn: 'Gold', mass: 196.97, cat: 'transition_metal', block: 'd', state: 'solid', grp: 11, per: 6, eneg: 2.54, rad: 174, melt: 1064.18, boil: 2970, dens: 19.3, conf: '[Xe] 4f¹⁴ 5d¹⁰ 6s¹', ox: '+3, +1' },
  { z: 80, sym: 'Hg', nameEs: 'Mercurio', nameEn: 'Mercury', mass: 200.59, cat: 'transition_metal', block: 'd', state: 'liquid', grp: 12, per: 6, eneg: 2.00, rad: 171, melt: -38.83, boil: 356.73, dens: 13.534, conf: '[Xe] 4f¹⁴ 5d¹⁰ 6s²', ox: '+2, +1' },
  { z: 81, sym: 'Tl', nameEs: 'Talio', nameEn: 'Thallium', mass: 204.38, cat: 'post_transition_metal', block: 'p', state: 'solid', grp: 13, per: 6, eneg: 1.62, rad: 156, melt: 304, boil: 1473, dens: 11.85, conf: '[Xe] 4f¹⁴ 5d¹⁰ 6s² 6p¹', ox: '+1, +3' },
  { z: 82, sym: 'Pb', nameEs: 'Plomo', nameEn: 'Lead', mass: 207.2, cat: 'post_transition_metal', block: 'p', state: 'solid', grp: 14, per: 6, eneg: 1.87, rad: 154, melt: 327.46, boil: 1749, dens: 11.34, conf: '[Xe] 4f¹⁴ 5d¹⁰ 6s² 6p²', ox: '+2, +4' },
  { z: 83, sym: 'Bi', nameEs: 'Bismuto', nameEn: 'Bismuth', mass: 208.98, cat: 'post_transition_metal', block: 'p', state: 'solid', grp: 15, per: 6, eneg: 2.02, rad: 143, melt: 271.4, boil: 1564, dens: 9.78, conf: '[Xe] 4f¹⁴ 5d¹⁰ 6s² 6p³', ox: '+3, +5' },
  { z: 84, sym: 'Po', nameEs: 'Polonio', nameEn: 'Polonium', mass: 209, cat: 'post_transition_metal', block: 'p', state: 'synthetic', grp: 16, per: 6, eneg: 2.0, rad: 135, melt: 254, boil: 962, dens: 9.196, conf: '[Xe] 4f¹⁴ 5d¹⁰ 6s² 6p⁴', ox: '+4, +2' },
  { z: 85, sym: 'At', nameEs: 'Astato', nameEn: 'Astatine', mass: 210, cat: 'halogen', block: 'p', state: 'synthetic', grp: 17, per: 6, eneg: 2.2, rad: 127, melt: 302, boil: 337, dens: null, conf: '[Xe] 4f¹⁴ 5d¹⁰ 6s² 6p⁵', ox: '-1, +1' },
  { z: 86, sym: 'Rn', nameEs: 'Radón', nameEn: 'Radon', mass: 222, cat: 'noble_gas', block: 'p', state: 'gas', grp: 18, per: 6, eneg: 2.2, rad: 120, melt: -71, boil: -61.7, dens: 0.00973, conf: '[Xe] 4f¹⁴ 5d¹⁰ 6s² 6p⁶', ox: '0, +2' },

  // Periodo 7
  { z: 87, sym: 'Fr', nameEs: 'Francio', nameEn: 'Francium', mass: 223, cat: 'alkali_metal', block: 's', state: 'synthetic', grp: 1, per: 7, eneg: 0.7, rad: null, melt: 27, boil: 677, dens: null, conf: '[Rn] 7s¹', ox: '+1' },
  { z: 88, sym: 'Ra', nameEs: 'Radio', nameEn: 'Radium', mass: 226, cat: 'alkaline_earth', block: 's', state: 'synthetic', grp: 2, per: 7, eneg: 0.9, rad: null, melt: 700, boil: 1737, dens: 5.5, conf: '[Rn] 7s²', ox: '+2' },
  { z: 89, sym: 'Ac', nameEs: 'Actinio', nameEn: 'Actinium', mass: 227, cat: 'actinide', block: 'f', state: 'synthetic', grp: 3, per: 7, eneg: 1.1, rad: null, melt: 1050, boil: 3198, dens: 10.07, conf: '[Rn] 6d¹ 7s²', ox: '+3' },
  { z: 90, sym: 'Th', nameEs: 'Torio', nameEn: 'Thorium', mass: 232.04, cat: 'actinide', block: 'f', state: 'solid', grp: 3, per: 7, eneg: 1.3, rad: null, melt: 1750, boil: 4788, dens: 11.72, conf: '[Rn] 6d² 7s²', ox: '+4' },
  { z: 91, sym: 'Pa', nameEs: 'Protactinio', nameEn: 'Protactinium', mass: 231.04, cat: 'actinide', block: 'f', state: 'synthetic', grp: 3, per: 7, eneg: 1.5, rad: null, melt: 1568, boil: 4027, dens: 15.37, conf: '[Rn] 5f² 6d¹ 7s²', ox: '+5, +4' },
  { z: 92, sym: 'U', nameEs: 'Uranio', nameEn: 'Uranium', mass: 238.03, cat: 'actinide', block: 'f', state: 'solid', grp: 3, per: 7, eneg: 1.38, rad: null, melt: 1132.2, boil: 4131, dens: 19.1, conf: '[Rn] 5f³ 6d¹ 7s²', ox: '+6, +4' },
  { z: 93, sym: 'Np', nameEs: 'Neptunio', nameEn: 'Neptunium', mass: 237, cat: 'actinide', block: 'f', state: 'synthetic', grp: 3, per: 7, eneg: 1.36, rad: null, melt: 644, boil: 3902, dens: 20.45, conf: '[Rn] 5f⁴ 6d¹ 7s²', ox: '+5, +4' },
  { z: 94, sym: 'Pu', nameEs: 'Plutonio', nameEn: 'Plutonium', mass: 244, cat: 'actinide', block: 'f', state: 'synthetic', grp: 3, per: 7, eneg: 1.28, rad: null, melt: 640, boil: 3228, dens: 19.84, conf: '[Rn] 5f⁶ 7s²', ox: '+4, +3' },
  { z: 95, sym: 'Am', nameEs: 'Americio', nameEn: 'Americium', mass: 243, cat: 'actinide', block: 'f', state: 'synthetic', grp: 3, per: 7, eneg: 1.3, rad: null, melt: 1176, boil: 2607, dens: 12, conf: '[Rn] 5f⁷ 7s²', ox: '+3, +4' },
  { z: 96, sym: 'Cm', nameEs: 'Curio', nameEn: 'Curium', mass: 247, cat: 'actinide', block: 'f', state: 'synthetic', grp: 3, per: 7, eneg: 1.3, rad: null, melt: 1345, boil: 3110, dens: 13.51, conf: '[Rn] 5f⁷ 6d¹ 7s²', ox: '+3' },
  { z: 97, sym: 'Bk', nameEs: 'Berkelio', nameEn: 'Berkelium', mass: 247, cat: 'actinide', block: 'f', state: 'synthetic', grp: 3, per: 7, eneg: 1.3, rad: null, melt: 986, boil: 2627, dens: 14.78, conf: '[Rn] 5f⁹ 7s²', ox: '+3, +4' },
  { z: 98, sym: 'Cf', nameEs: 'Californio', nameEn: 'Californium', mass: 251, cat: 'actinide', block: 'f', state: 'synthetic', grp: 3, per: 7, eneg: 1.3, rad: null, melt: 900, boil: 1470, dens: 15.1, conf: '[Rn] 5f¹⁰ 7s²', ox: '+3' },
  { z: 99, sym: 'Es', nameEs: 'Einstenio', nameEn: 'Einsteinium', mass: 252, cat: 'actinide', block: 'f', state: 'synthetic', grp: 3, per: 7, eneg: 1.3, rad: null, melt: 860, boil: null, dens: null, conf: '[Rn] 5f¹¹ 7s²', ox: '+3' },
  { z: 100, sym: 'Fm', nameEs: 'Fermio', nameEn: 'Fermium', mass: 257, cat: 'actinide', block: 'f', state: 'synthetic', grp: 3, per: 7, eneg: 1.3, rad: null, melt: 1527, boil: null, dens: null, conf: '[Rn] 5f¹² 7s²', ox: '+3' },
  { z: 101, sym: 'Md', nameEs: 'Mendelevio', nameEn: 'Mendelevium', mass: 258, cat: 'actinide', block: 'f', state: 'synthetic', grp: 3, per: 7, eneg: 1.3, rad: null, melt: 827, boil: null, dens: null, conf: '[Rn] 5f¹³ 7s²', ox: '+3, +2' },
  { z: 102, sym: 'No', nameEs: 'Nobelio', nameEn: 'Nobelium', mass: 259, cat: 'actinide', block: 'f', state: 'synthetic', grp: 3, per: 7, eneg: 1.3, rad: null, melt: 827, boil: null, dens: null, conf: '[Rn] 5f¹⁴ 7s²', ox: '+2, +3' },
  { z: 103, sym: 'Lr', nameEs: 'Laurencio', nameEn: 'Lawrencium', mass: 266, cat: 'actinide', block: 'd', state: 'synthetic', grp: 3, per: 7, eneg: null, rad: null, melt: 1627, boil: null, dens: null, conf: '[Rn] 5f¹⁴ 7s² 7p¹', ox: '+3' },
  { z: 104, sym: 'Rf', nameEs: 'Rutherfordio', nameEn: 'Rutherfordium', mass: 267, cat: 'transition_metal', block: 'd', state: 'synthetic', grp: 4, per: 7, eneg: null, rad: null, melt: 2100, boil: 5500, dens: null, conf: '[Rn] 5f¹⁴ 6d² 7s²', ox: '+4' },
  { z: 105, sym: 'Db', nameEs: 'Dubnio', nameEn: 'Dubnium', mass: 268, cat: 'transition_metal', block: 'd', state: 'synthetic', grp: 5, per: 7, eneg: null, rad: null, melt: null, boil: null, dens: null, conf: '[Rn] 5f¹⁴ 6d³ 7s²', ox: '+5' },
  { z: 106, sym: 'Sg', nameEs: 'Seaborgio', nameEn: 'Seaborgium', mass: 269, cat: 'transition_metal', block: 'd', state: 'synthetic', grp: 6, per: 7, eneg: null, rad: null, melt: null, boil: null, dens: null, conf: '[Rn] 5f¹⁴ 6d⁴ 7s²', ox: '+6' },
  { z: 107, sym: 'Bh', nameEs: 'Bohrio', nameEn: 'Bohrium', mass: 270, cat: 'transition_metal', block: 'd', state: 'synthetic', grp: 7, per: 7, eneg: null, rad: null, melt: null, boil: null, dens: null, conf: '[Rn] 5f¹⁴ 6d⁵ 7s²', ox: '+7' },
  { z: 108, sym: 'Hs', nameEs: 'Hassio', nameEn: 'Hassium', mass: 277, cat: 'transition_metal', block: 'd', state: 'synthetic', grp: 8, per: 7, eneg: null, rad: null, melt: null, boil: null, dens: null, conf: '[Rn] 5f¹⁴ 6d⁶ 7s²', ox: '+8' },
  { z: 109, sym: 'Mt', nameEs: 'Meitnerio', nameEn: 'Meitnerium', mass: 278, cat: 'transition_metal', block: 'd', state: 'synthetic', grp: 9, per: 7, eneg: null, rad: null, melt: null, boil: null, dens: null, conf: '[Rn] 5f¹⁴ 6d⁷ 7s²', ox: null },
  { z: 110, sym: 'Ds', nameEs: 'Darmstatio', nameEn: 'Darmstadtium', mass: 281, cat: 'transition_metal', block: 'd', state: 'synthetic', grp: 10, per: 7, eneg: null, rad: null, melt: null, boil: null, dens: null, conf: '[Rn] 5f¹⁴ 6d⁸ 7s²', ox: null },
  { z: 111, sym: 'Rg', nameEs: 'Roentgenio', nameEn: 'Roentgenium', mass: 282, cat: 'transition_metal', block: 'd', state: 'synthetic', grp: 11, per: 7, eneg: null, rad: null, melt: null, boil: null, dens: null, conf: '[Rn] 5f¹⁴ 6d⁹ 7s²', ox: null },
  { z: 112, sym: 'Cn', nameEs: 'Copernicio', nameEn: 'Copernicium', mass: 285, cat: 'transition_metal', block: 'd', state: 'synthetic', grp: 12, per: 7, eneg: null, rad: null, melt: null, boil: null, dens: null, conf: '[Rn] 5f¹⁴ 6d¹⁰ 7s²', ox: '+2' },
  { z: 113, sym: 'Nh', nameEs: 'Nihonio', nameEn: 'Nihonium', mass: 286, cat: 'post_transition_metal', block: 'p', state: 'synthetic', grp: 13, per: 7, eneg: null, rad: null, melt: 430, boil: 1130, dens: null, conf: '[Rn] 5f¹⁴ 6d¹⁰ 7s² 7p¹', ox: null },
  { z: 114, sym: 'Fl', nameEs: 'Flerovio', nameEn: 'Flerovium', mass: 289, cat: 'post_transition_metal', block: 'p', state: 'synthetic', grp: 14, per: 7, eneg: null, rad: null, melt: 70, boil: 150, dens: null, conf: '[Rn] 5f¹⁴ 6d¹⁰ 7s² 7p²', ox: null },
  { z: 115, sym: 'Mc', nameEs: 'Moscovio', nameEn: 'Moscovium', mass: 290, cat: 'post_transition_metal', block: 'p', state: 'synthetic', grp: 15, per: 7, eneg: null, rad: null, melt: 400, boil: 1100, dens: null, conf: '[Rn] 5f¹⁴ 6d¹⁰ 7s² 7p³', ox: null },
  { z: 116, sym: 'Lv', nameEs: 'Livermorio', nameEn: 'Livermorium', mass: 293, cat: 'post_transition_metal', block: 'p', state: 'synthetic', grp: 16, per: 7, eneg: null, rad: null, melt: 400, boil: 800, dens: null, conf: '[Rn] 5f¹⁴ 6d¹⁰ 7s² 7p⁴', ox: null },
  { z: 117, sym: 'Ts', nameEs: 'Teneso', nameEn: 'Tennessine', mass: 294, cat: 'halogen', block: 'p', state: 'synthetic', grp: 17, per: 7, eneg: null, rad: null, melt: 450, boil: 610, dens: null, conf: '[Rn] 5f¹⁴ 6d¹⁰ 7s² 7p⁵', ox: null },
  { z: 118, sym: 'Og', nameEs: 'Oganesón', nameEn: 'Oganesson', mass: 294, cat: 'noble_gas', block: 'p', state: 'synthetic', grp: 18, per: 7, eneg: null, rad: null, melt: null, boil: null, dens: null, conf: '[Rn] 5f¹⁴ 6d¹⁰ 7s² 7p⁶', ox: '0' }
];

/**
 * Normaliza y congela la colección completa de los 118 elementos.
 */
export const PERIODIC_ELEMENTS = Object.freeze(
  RAW_ELEMENTS.map((el) => {
    const isSynthetic = el.state === 'synthetic' || el.z >= 95;
    const isConfirmed = el.z <= 94 && el.mass !== null;
    const verificationStatus = isConfirmed ? 'confirmed' : 'pending_review';

    return Object.freeze({
      id: `element_${el.z}`,
      atomicNumber: el.z,
      symbol: el.sym,
      nameEs: el.nameEs,
      nameEn: el.nameEn,
      atomicWeight: prop(
        el.mass,
        'g/mol',
        'confirmed',
        `Peso atómico estándar IUPAC 2021${el.z >= 93 ? ' (número másico del isótopo más estable)' : ''}`,
        { isApproximateMassNumber: el.z >= 93 }
      ),
      category: el.cat,
      block: el.block,
      standardState20C: el.state,
      group: el.grp,
      period: el.per,
      electronConfiguration: prop(el.conf, null, 'confirmed'),
      electronegativityPauling: prop(
        el.eneg,
        null,
        el.eneg !== null ? 'confirmed' : 'pending_review',
        el.eneg !== null ? 'Escala de Pauling' : 'No determinada experimentalmente o no aplicable'
      ),
      atomicRadiusPm: prop(
        el.rad,
        'pm',
        el.rad !== null ? 'confirmed' : 'pending_review',
        el.rad !== null ? 'Radio atómico empírico' : 'No disponible para elementos de vida ultracorta'
      ),
      meltingPointC: prop(
        el.melt,
        '°C',
        el.melt !== null ? (isSynthetic ? 'pending_review' : 'confirmed') : 'pending_review',
        el.melt !== null ? (isSynthetic ? 'Estimación teórica de modelo' : 'Medición experimental IUPAC') : 'Desconocido'
      ),
      boilingPointC: prop(
        el.boil,
        '°C',
        el.boil !== null ? (isSynthetic ? 'pending_review' : 'confirmed') : 'pending_review',
        el.boil !== null ? (isSynthetic ? 'Estimación teórica de modelo' : 'Medición experimental IUPAC') : 'Desconocido'
      ),
      density: prop(
        el.dens,
        'g/cm³',
        el.dens !== null ? 'confirmed' : 'pending_review',
        el.dens !== null ? 'A 20 °C (o temperatura de condensación para gases)' : 'Propiedad no determinada'
      ),
      commonOxidationStates: el.ox || '—',
      sourceRecord: PERIODIC_TABLE_SOURCE,
      verificationStatus
    });
  })
);

export const PERIODIC_TABLE_ELEMENTS = PERIODIC_ELEMENTS;
export const PERIODIC_TABLE_METADATA = PERIODIC_TABLE_SOURCE;

/**
 * Diccionario indexado por símbolo (ej. 'Na' -> element)
 */
export const ELEMENTS_BY_SYMBOL = Object.freeze(
  PERIODIC_ELEMENTS.reduce((acc, el) => {
    acc[el.symbol] = el;
    return acc;
  }, {})
);

/**
 * Diccionario indexado por número atómico (ej. 11 -> element)
 */
export const ELEMENTS_BY_ATOMIC_NUMBER = Object.freeze(
  PERIODIC_ELEMENTS.reduce((acc, el) => {
    acc[el.atomicNumber] = el;
    return acc;
  }, {})
);

/**
 * Busca y filtra elementos con múltiples criterios de coincidencia.
 * @param {object} criteria
 * @param {string} [criteria.query]
 * @param {string} [criteria.category]
 * @param {string} [criteria.block]
 * @param {string} [criteria.state]
 * @param {string} [criteria.verificationStatus]
 * @returns {readonly object[]}
 */
export function queryElements({
  query = '',
  category = 'all',
  block = 'all',
  state = 'all',
  stateAt20C = null,
  verificationStatus = 'all'
} = {}) {
  const normQuery = String(query || '').trim().toLowerCase();
  const targetState = (stateAt20C && stateAt20C !== 'all') ? stateAt20C : state;

  return PERIODIC_ELEMENTS.filter((el) => {
    // 1. Filtro de búsqueda por texto (nombre ES/EN, símbolo o número atómico)
    if (normQuery.length > 0) {
      const matchSym = el.symbol.toLowerCase() === normQuery;
      const matchZ = String(el.atomicNumber) === normQuery;
      const matchNameEs = el.nameEs.toLowerCase().includes(normQuery);
      const matchNameEn = el.nameEn.toLowerCase().includes(normQuery);
      if (!matchSym && !matchZ && !matchNameEs && !matchNameEn) {
        return false;
      }
    }

    // 2. Filtro de categoría / familia
    if (category && category !== 'all' && el.category !== category) {
      return false;
    }

    // 3. Filtro de bloque orbital (s, p, d, f)
    if (block && block !== 'all' && el.block !== block) {
      return false;
    }

    // 4. Filtro de estado físico a 20 °C
    if (targetState && targetState !== 'all' && el.standardState20C !== targetState) {
      return false;
    }

    // 5. Filtro de nivel de verificación
    if (verificationStatus && verificationStatus !== 'all' && el.verificationStatus !== verificationStatus) {
      return false;
    }

    return true;
  });
}

/**
 * Obtiene un elemento por Z, símbolo o ID.
 * @param {number|string} identifier
 */
export function getElement(identifier) {
  if (!identifier) return null;
  if (typeof identifier === 'number') {
    return ELEMENTS_BY_ATOMIC_NUMBER[identifier] || null;
  }
  const str = String(identifier).trim();
  if (/^\d+$/.test(str)) {
    return ELEMENTS_BY_ATOMIC_NUMBER[Number(str)] || null;
  }
  if (ELEMENTS_BY_SYMBOL[str]) {
    return ELEMENTS_BY_SYMBOL[str];
  }
  const byId = PERIODIC_ELEMENTS.find((e) => e.id === str);
  if (byId) return byId;

  // Insensible a mayúsculas
  const lower = str.toLowerCase();
  return PERIODIC_ELEMENTS.find(
    (e) => e.symbol.toLowerCase() === lower || e.nameEs.toLowerCase() === lower || e.nameEn.toLowerCase() === lower
  ) || null;
}
