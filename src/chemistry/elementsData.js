/**
 * ScienceTIC 2.5D — 118 Chemical Elements Master Catalog (Fase B)
 * IUPAC / CIAAW 2021 Reference Data with physical states, flame colors, and grid coordinates.
 */

export const RAW_ELEMENTS = Object.freeze([
  [1, 'H', 'Hidrógeno', 1.008, 'No Metal', 'gas', '#e0f2fe', 3, '#f97316', 'Naranja pálido', 1, 1],
  [2, 'He', 'Helio', 4.0026, 'Gas Noble', 'gas', '#f3e8ff', 0, null, null, 18, 1],
  [3, 'Li', 'Litio', 6.94, 'Metal Alcalino', 'solido', '#cbd5e1', 4, '#e11d48', 'Rojo Carmín', 1, 2],
  [4, 'Be', 'Berilio', 9.0122, 'Alcalinotérreo', 'solido', '#94a3b8', 2, '#ffffff', 'Blanco', 2, 2],
  [5, 'B', 'Boro', 10.81, 'Metaloide', 'solido', '#475569', 2, '#22c55e', 'Verde Brillante', 13, 2],
  [6, 'C', 'Carbono', 12.011, 'No Metal', 'solido', '#1e293b', 2, '#f59e0b', 'Chispas Doradas', 14, 2],
  [7, 'N', 'Nitrógeno', 14.007, 'No Metal', 'gas', '#dbeafe', 1, null, null, 15, 2],
  [8, 'O', 'Oxígeno', 15.999, 'No Metal', 'gas', '#bae6fd', 4, null, null, 16, 2],
  [9, 'F', 'Flúor', 18.998, 'Halógeno', 'gas', '#fef08a', 5, null, null, 17, 2],
  [10, 'Ne', 'Neón', 20.18, 'Gas Noble', 'gas', '#fed7aa', 0, '#ef4444', 'Rojo Neón', 18, 2],
  [11, 'Na', 'Sodio', 22.99, 'Metal Alcalino', 'solido', '#e2e8f0', 5, '#facc15', 'Amarillo Intenso', 1, 3],
  [12, 'Mg', 'Magnesio', 24.305, 'Alcalinotérreo', 'solido', '#cbd5e1', 3, '#ffffff', 'Blanco Cegador', 2, 3],
  [13, 'Al', 'Aluminio', 26.982, 'Otro Metal', 'solido', '#cbd5e1', 3, '#e2e8f0', 'Blanco Plateado', 13, 3],
  [14, 'Si', 'Silicio', 28.085, 'Metaloide', 'solido', '#64748b', 2, null, null, 14, 3],
  [15, 'P', 'Fósforo', 30.974, 'No Metal', 'solido', '#f87171', 4, '#bef264', 'Verde Pálido', 15, 3],
  [16, 'S', 'Azufre', 32.06, 'No Metal', 'solido', '#fde047', 3, '#3b82f6', 'Azul Violeta', 16, 3],
  [17, 'Cl', 'Cloro', 35.45, 'Halógeno', 'gas', '#bef264', 4, null, null, 17, 3],
  [18, 'Ar', 'Argón', 39.948, 'Gas Noble', 'gas', '#e9d5ff', 0, null, null, 18, 3],
  [19, 'K', 'Potasio', 39.098, 'Metal Alcalino', 'solido', '#cbd5e1', 5, '#c084fc', 'Violeta / Lila', 1, 4],
  [20, 'Ca', 'Calcio', 40.078, 'Alcalinotérreo', 'solido', '#e2e8f0', 4, '#ea580c', 'Rojo Ladrillo', 2, 4],
  [21, 'Sc', 'Escandio', 44.956, 'Metal de Transición', 'solido', '#cbd5e1', 2, null, null, 3, 4],
  [22, 'Ti', 'Titanio', 47.867, 'Metal de Transición', 'solido', '#94a3b8', 2, '#ffffff', 'Chispas Blancas', 4, 4],
  [23, 'V', 'Vanadio', 50.942, 'Metal de Transición', 'solido', '#94a3b8', 2, '#84cc16', 'Verde Amarillento', 5, 4],
  [24, 'Cr', 'Cromo', 51.996, 'Metal de Transición', 'solido', '#cbd5e1', 2, null, null, 6, 4],
  [25, 'Mn', 'Manganeso', 54.938, 'Metal de Transición', 'solido', '#94a3b8', 3, '#bef264', 'Verde Amarillento', 7, 4],
  [26, 'Fe', 'Hierro', 55.845, 'Metal de Transición', 'solido', '#78716c', 3, '#f59e0b', 'Dorado Chispeante', 8, 4],
  [27, 'Co', 'Cobalto', 58.933, 'Metal de Transición', 'solido', '#94a3b8', 2, null, null, 9, 4],
  [28, 'Ni', 'Níquel', 58.693, 'Metal de Transición', 'solido', '#cbd5e1', 2, null, null, 10, 4],
  [29, 'Cu', 'Cobre', 63.546, 'Metal de Transición', 'solido', '#d97706', 2, '#10b981', 'Verde Esmeralda', 11, 4],
  [30, 'Zn', 'Zinc', 65.38, 'Metal de Transición', 'solido', '#94a3b8', 3, '#6ee7b7', 'Verde Azulado', 12, 4],
  [31, 'Ga', 'Galio', 69.723, 'Otro Metal', 'solido', '#cbd5e1', 2, '#818cf8', 'Violeta', 13, 4],
  [32, 'Ge', 'Germanio', 72.63, 'Metaloide', 'solido', '#64748b', 1, null, null, 14, 4],
  [33, 'As', 'Arsénico', 74.922, 'Metaloide', 'solido', '#64748b', 2, '#60a5fa', 'Azul Pálido', 15, 4],
  [34, 'Se', 'Selenio', 78.971, 'No Metal', 'solido', '#475569', 2, '#3b82f6', 'Azul Intenso', 16, 4],
  [35, 'Br', 'Bromo', 79.904, 'Halógeno', 'liquido', '#991b1b', 4, null, null, 17, 4],
  [36, 'Kr', 'Kriptón', 83.798, 'Gas Noble', 'gas', '#e0e7ff', 0, null, null, 18, 4],
  [37, 'Rb', 'Rubidio', 85.468, 'Metal Alcalino', 'solido', '#cbd5e1', 5, '#d946ef', 'Rojo-Violeta', 1, 5],
  [38, 'Sr', 'Estroncio', 87.62, 'Alcalinotérreo', 'solido', '#e2e8f0', 4, '#dc2626', 'Rojo Escarlata', 2, 5],
  [39, 'Y', 'Itrio', 88.906, 'Metal de Transición', 'solido', '#cbd5e1', 2, '#ef4444', 'Rojo Carmesí', 3, 5],
  [40, 'Zr', 'Circonio', 91.224, 'Metal de Transición', 'solido', '#94a3b8', 2, null, null, 4, 5],
  [41, 'Nb', 'Niobio', 92.906, 'Metal de Transición', 'solido', '#94a3b8', 1, null, null, 5, 5],
  [42, 'Mo', 'Molibdeno', 95.95, 'Metal de Transición', 'solido', '#94a3b8', 2, '#84cc16', 'Verde Pálido', 6, 5],
  [43, 'Tc', 'Tecnecio', 98.0, 'Metal de Transición', 'solido', '#94a3b8', 2, null, null, 7, 5],
  [44, 'Ru', 'Rutenio', 101.07, 'Metal de Transición', 'solido', '#cbd5e1', 1, null, null, 8, 5],
  [45, 'Rh', 'Rodio', 102.91, 'Metal de Transición', 'solido', '#e2e8f0', 1, null, null, 9, 5],
  [46, 'Pd', 'Paladio', 106.42, 'Metal de Transición', 'solido', '#e2e8f0', 1, null, null, 10, 5],
  [47, 'Ag', 'Plata', 107.87, 'Metal de Transición', 'solido', '#f1f5f9', 1, null, null, 11, 5],
  [48, 'Cd', 'Cadmio', 112.41, 'Metal de Transición', 'solido', '#cbd5e1', 2, '#f97316', 'Rojo Ladrillo', 12, 5],
  [49, 'In', 'Indio', 114.82, 'Otro Metal', 'solido', '#cbd5e1', 2, '#4f46e5', 'Azul Índigo', 13, 5],
  [50, 'Sn', 'Estaño', 118.71, 'Otro Metal', 'solido', '#cbd5e1', 2, '#93c5fd', 'Blanco Azulado', 14, 5],
  [51, 'Sb', 'Antimonio', 121.76, 'Metaloide', 'solido', '#94a3b8', 2, '#6ee7b7', 'Verde Pálido', 15, 5],
  [52, 'Te', 'Telurio', 127.6, 'Metaloide', 'solido', '#64748b', 2, '#22c55e', 'Verde', 16, 5],
  [53, 'I', 'Yodo', 126.9, 'Halógeno', 'solido', '#4c1d95', 3, '#a855f7', 'Vapor Violeta', 17, 5],
  [54, 'Xe', 'Xenón', 131.29, 'Gas Noble', 'gas', '#dbeafe', 0, null, null, 18, 5],
  [55, 'Cs', 'Cesio', 132.91, 'Metal Alcalino', 'solido', '#fde68a', 5, '#818cf8', 'Azul Violeta', 1, 6],
  [56, 'Ba', 'Bario', 137.33, 'Alcalinotérreo', 'solido', '#cbd5e1', 4, '#4ade80', 'Verde Manzana', 2, 6],
  [57, 'La', 'Lantano', 138.91, 'Lantánido', 'solido', '#cbd5e1', 3, null, null, 3, 9],
  [58, 'Ce', 'Cerio', 140.12, 'Lantánido', 'solido', '#cbd5e1', 3, '#f59e0b', 'Chispas Amarillas', 4, 9],
  [59, 'Pr', 'Praseodimio', 140.91, 'Lantánido', 'solido', '#cbd5e1', 3, null, null, 5, 9],
  [60, 'Nd', 'Neodimio', 144.24, 'Lantánido', 'solido', '#cbd5e1', 3, null, null, 6, 9],
  [61, 'Pm', 'Prometio', 145.0, 'Lantánido', 'solido', '#cbd5e1', 3, null, null, 7, 9],
  [62, 'Sm', 'Samario', 150.36, 'Lantánido', 'solido', '#cbd5e1', 3, null, null, 8, 9],
  [63, 'Eu', 'Europio', 151.96, 'Lantánido', 'solido', '#cbd5e1', 4, '#ef4444', 'Rojo Brillante', 9, 9],
  [64, 'Gd', 'Gadolinio', 157.25, 'Lantánido', 'solido', '#cbd5e1', 3, null, null, 10, 9],
  [65, 'Tb', 'Terbio', 158.93, 'Lantánido', 'solido', '#cbd5e1', 3, null, null, 11, 9],
  [66, 'Dy', 'Disprosio', 162.5, 'Lantánido', 'solido', '#cbd5e1', 3, null, null, 12, 9],
  [67, 'Ho', 'Holmio', 164.93, 'Lantánido', 'solido', '#cbd5e1', 3, null, null, 13, 9],
  [68, 'Er', 'Erbio', 167.26, 'Lantánido', 'solido', '#cbd5e1', 3, null, null, 14, 9],
  [69, 'Tm', 'Tulio', 168.93, 'Lantánido', 'solido', '#cbd5e1', 3, null, null, 15, 9],
  [70, 'Yb', 'Iterbio', 173.05, 'Lantánido', 'solido', '#cbd5e1', 3, '#22c55e', 'Verde', 16, 9],
  [71, 'Lu', 'Lutecio', 174.97, 'Lantánido', 'solido', '#cbd5e1', 3, null, null, 17, 9],
  [72, 'Hf', 'Hafnio', 178.49, 'Metal de Transición', 'solido', '#94a3b8', 2, null, null, 4, 6],
  [73, 'Ta', 'Tantalio', 180.95, 'Metal de Transición', 'solido', '#94a3b8', 1, '#60a5fa', 'Azul', 5, 6],
  [74, 'W', 'Wolframio', 183.84, 'Metal de Transición', 'solido', '#64748b', 1, '#bef264', 'Verde', 6, 6],
  [75, 'Re', 'Renio', 186.21, 'Metal de Transición', 'solido', '#94a3b8', 1, null, null, 7, 6],
  [76, 'Os', 'Osmio', 190.23, 'Metal de Transición', 'solido', '#64748b', 1, null, null, 8, 6],
  [77, 'Ir', 'Iridio', 192.22, 'Metal de Transición', 'solido', '#e2e8f0', 0, null, null, 9, 6],
  [78, 'Pt', 'Platino', 195.08, 'Metal de Transición', 'solido', '#f8fafc', 0, null, null, 10, 6],
  [79, 'Au', 'Oro', 196.97, 'Metal de Transición', 'solido', '#fbbf24', 0, null, null, 11, 6],
  [80, 'Hg', 'Mercurio', 200.59, 'Metal de Transición', 'liquido', '#cbd5e1', 1, '#ef4444', 'Rojo Débil', 12, 6],
  [81, 'Tl', 'Talio', 204.38, 'Otro Metal', 'solido', '#94a3b8', 3, '#22c55e', 'Verde Puro', 13, 6],
  [82, 'Pb', 'Plomo', 207.2, 'Otro Metal', 'solido', '#475569', 2, '#93c5fd', 'Azul Grisáceo', 14, 6],
  [83, 'Bi', 'Bismuto', 208.98, 'Otro Metal', 'solido', '#cbd5e1', 1, '#60a5fa', 'Azul', 15, 6],
  [84, 'Po', 'Polonio', 209.0, 'Metaloide', 'solido', '#94a3b8', 3, null, null, 16, 6],
  [85, 'At', 'Astato', 210.0, 'Halógeno', 'solido', '#334155', 3, null, null, 17, 6],
  [86, 'Rn', 'Radón', 222.0, 'Gas Noble', 'gas', '#fae8ff', 0, null, null, 18, 6],
  [87, 'Fr', 'Francio', 223.0, 'Metal Alcalino', 'solido', '#cbd5e1', 5, '#a855f7', 'Violeta Extremo', 1, 7],
  [88, 'Ra', 'Radio', 226.0, 'Alcalinotérreo', 'solido', '#e2e8f0', 4, '#dc2626', 'Rojo Carmesí', 2, 7],
  [89, 'Ac', 'Actinio', 227.0, 'Actínido', 'solido', '#cbd5e1', 3, null, null, 3, 10],
  [90, 'Th', 'Torio', 232.04, 'Actínido', 'solido', '#94a3b8', 3, null, null, 4, 10],
  [91, 'Pa', 'Protactinio', 231.04, 'Actínido', 'solido', '#94a3b8', 3, null, null, 5, 10],
  [92, 'U', 'Uranio', 238.03, 'Actínido', 'solido', '#65a30d', 3, '#84cc16', 'Chispas Verdes', 6, 10],
  [93, 'Np', 'Neptunio', 237.0, 'Actínido', 'solido', '#94a3b8', 3, null, null, 7, 10],
  [94, 'Pu', 'Plutonio', 244.0, 'Actínido', 'solido', '#94a3b8', 4, '#ef4444', 'Brillo Térmico', 8, 10],
  [95, 'Am', 'Americio', 243.0, 'Actínido', 'solido', '#cbd5e1', 3, null, null, 9, 10],
  [96, 'Cm', 'Curio', 247.0, 'Actínido', 'solido', '#cbd5e1', 3, null, null, 10, 10],
  [97, 'Bk', 'Berkelio', 247.0, 'Actínido', 'solido', '#cbd5e1', 3, null, null, 11, 10],
  [98, 'Cf', 'Californio', 251.0, 'Actínido', 'solido', '#cbd5e1', 3, null, null, 12, 10],
  [99, 'Es', 'Einstenio', 252.0, 'Actínido', 'solido', '#cbd5e1', 3, null, null, 13, 10],
  [100, 'Fm', 'Fermio', 257.0, 'Actínido', 'solido', '#cbd5e1', 3, null, null, 14, 10],
  [101, 'Md', 'Mendelevio', 258.0, 'Actínido', 'solido', '#cbd5e1', 3, null, null, 15, 10],
  [102, 'No', 'Nobelio', 259.0, 'Actínido', 'solido', '#cbd5e1', 3, null, null, 16, 10],
  [103, 'Lr', 'Lawrencio', 266.0, 'Actínido', 'solido', '#cbd5e1', 3, null, null, 17, 10],
  [104, 'Rf', 'Rutherfordio', 267.0, 'Metal de Transición', 'solido', '#94a3b8', 2, null, null, 4, 7],
  [105, 'Db', 'Dubnio', 268.0, 'Metal de Transición', 'solido', '#94a3b8', 2, null, null, 5, 7],
  [106, 'Sg', 'Seaborgio', 269.0, 'Metal de Transición', 'solido', '#94a3b8', 2, null, null, 6, 7],
  [107, 'Bh', 'Bohrio', 270.0, 'Metal de Transición', 'solido', '#94a3b8', 2, null, null, 7, 7],
  [108, 'Hs', 'Hassio', 277.0, 'Metal de Transición', 'solido', '#94a3b8', 2, null, null, 8, 7],
  [109, 'Mt', 'Meitnerio', 278.0, 'Metal de Transición', 'solido', '#94a3b8', 1, null, null, 9, 7],
  [110, 'Ds', 'Darmstadtio', 281.0, 'Metal de Transición', 'solido', '#94a3b8', 1, null, null, 10, 7],
  [111, 'Rg', 'Roentgenio', 282.0, 'Metal de Transición', 'solido', '#94a3b8', 1, null, null, 11, 7],
  [112, 'Cn', 'Copernicio', 285.0, 'Metal de Transición', 'liquido', '#cbd5e1', 1, null, null, 12, 7],
  [113, 'Nh', 'Nihonio', 286.0, 'Otro Metal', 'solido', '#94a3b8', 2, null, null, 13, 7],
  [114, 'Fl', 'Flerovio', 289.0, 'Otro Metal', 'solido', '#94a3b8', 1, null, null, 14, 7],
  [115, 'Mc', 'Moscovio', 290.0, 'Otro Metal', 'solido', '#94a3b8', 2, null, null, 15, 7],
  [116, 'Lv', 'Livermorio', 293.0, 'Otro Metal', 'solido', '#94a3b8', 2, null, null, 16, 7],
  [117, 'Ts', 'Teneso', 294.0, 'Halógeno', 'solido', '#475569', 3, null, null, 17, 7],
  [118, 'Og', 'Oganesón', 294.0, 'Gas Noble', 'gas', '#e9d5ff', 1, null, null, 18, 7],
]);

export const ELEMENTS_LIST = Object.freeze(
  RAW_ELEMENTS.map((e) => {
    const category = e[4];
    const estimatedPh =
      category === 'Metal Alcalino'
        ? 13.5
        : category === 'Alcalinotérreo'
        ? 11.5
        : category === 'Halógeno'
        ? 2.0
        : 7.0;

    return Object.freeze({
      z: e[0],
      id: e[1],
      symbol: e[1],
      formula: e[1],
      name: e[2],
      mass: e[3],
      category: e[4],
      state: e[5],
      color: e[6],
      reactivity: e[7],
      flameColor: e[8],
      flameName: e[9],
      col: e[10],
      row: e[11],
      isElement: true,
      pH: estimatedPh
    });
  })
);

export const ELEMENTS_BY_SYM = Object.freeze(
  ELEMENTS_LIST.reduce((acc, el) => {
    acc[el.id] = el;
    acc[el.id.toLowerCase()] = el;
    return acc;
  }, {})
);

export const ELEMENTS_BY_Z = Object.freeze(
  ELEMENTS_LIST.reduce((acc, el) => {
    acc[el.z] = el;
    return acc;
  }, {})
);

export const TOTAL_ELEMENTS_COUNT = 118;

export function findElementBySymbol(sym) {
  if (!sym || typeof sym !== 'string') return null;
  return ELEMENTS_BY_SYM[sym.trim()] || ELEMENTS_BY_SYM[sym.trim().toLowerCase()] || null;
}

export function findElementByZ(z) {
  const num = Number(z);
  return Number.isFinite(num) ? ELEMENTS_BY_Z[num] || null : null;
}
