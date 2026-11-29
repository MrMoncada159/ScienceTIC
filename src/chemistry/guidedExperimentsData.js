/**
 * ScienceTIC 2.5D — Libro de Experimentos Químicos Guiados
 * 18 Experimentos Curados (3 Páginas × 6 Experimentos por Página) con rigor estequiométrico,
 * ilustración visual, fenómeno observable y seguridad para el Laboratorio 2.5D.
 */

export const GUIDED_EXPERIMENTS = Object.freeze([
  // --- PÁGINA 1 (1–6) ---
  {
    id: 'exp_golden_rain',
    title: 'Lluvia de Oro (Precipitación Cristalina)',
    category: 'Precipitación',
    categoryColor: '#F5D033',
    vesselTint: '#FACC15',
    effectType: 'crystals',
    phenomenon: 'Escamas laminares doradas centelleantes de PbI₂',
    equation: 'Pb(NO₃)₂ + 2KI → PbI₂(s)↓ + 2KNO₃',
    description: 'Reacción clásica de doble sustitución en la que el yoduro de plomo cristaliza como finas escamas doradas brillantes suspendidas en disolución incolora.',
    safetyNote: 'El plomo es un metal pesado tóxico en el laboratorio presencial; el simulador permite explorar su estequiometría de forma completamente segura.',
    icon: '✨',
    steps: [
      { substanceId: 'h2o', presentationId: 'h2o_liquid', amount: 50, unit: 'mL', label: '50 mL Agua Destilada' },
      { substanceId: 'pb_no3_2', presentationId: 'pb_no3_2_aq_05m', amount: 20, unit: 'mL', label: '20 mL Nitrato de Plomo(II) 0.5 M' },
      { substanceId: 'ki', presentationId: 'ki_aq_05m', amount: 40, unit: 'mL', label: '40 mL Yoduro de Potasio 0.5 M' }
    ],
    thermalTarget: 25.0
  },
  {
    id: 'exp_potassium_water',
    title: 'Explosión Alcalina de Potasio en Agua',
    category: 'Oxidación Violenta',
    categoryColor: '#E03C31',
    vesselTint: '#FF4F9A',
    effectType: 'explosion',
    phenomenon: 'Llama violeta de H₂ y viraje fucsia por KOH formado',
    equation: '2K(s) + 2H₂O(l) → 2KOH(ac) + H₂(g)↑',
    description: 'El potasio metálico reacciona exotérmicamente con agua fundiéndose en una esfera que desliza sobre la superficie, ignita el hidrógeno generado con una llama violeta característica y vira la fenolftaleína a fucsia.',
    safetyNote: 'Reacción fuertemente exotérmica con riesgo de deflagración en atmósfera abierta.',
    icon: '💥',
    steps: [
      { substanceId: 'h2o', presentationId: 'h2o_liquid', amount: 50, unit: 'mL', label: '50 mL Agua Destilada' },
      { indicator: 'Fenolftaleína', label: 'Indicador Fenolftaleína' },
      { substanceId: 'k', presentationId: 'k_solid', amount: 2, unit: 'g', label: '2 g Potasio Metálico' }
    ],
    thermalTarget: 20.0
  },
  {
    id: 'exp_copper_nitric',
    title: 'Nube Tóxica: Cobre y Ácido Nítrico',
    category: 'Redox Ácida',
    categoryColor: '#FF6B00',
    vesselTint: '#15803D',
    effectType: 'bubbles',
    phenomenon: 'Solución verde esmeralda y vapor pardo-rojizo de NO₂',
    equation: 'Cu + 4HNO₃ → Cu(NO₃)₂ + 2NO₂(g)↑ + 2H₂O',
    description: 'El ácido nítrico concentrado oxida al cobre metálico generando una disolución verde/azul brillante y una densa nube parda rojiza de dióxido de nitrógeno.',
    safetyNote: 'El dióxido de nitrógeno (NO₂) es un gas pardo sumamente irritante y tóxico para las vías respiratorias.',
    icon: '☁️',
    steps: [
      { substanceId: 'hno3', presentationId: 'hno3_liquid', amount: 40, unit: 'mL', label: '40 mL Ácido Nítrico' },
      { substanceId: 'cu', presentationId: 'cu_solid', amount: 5, unit: 'g', label: '5 g Virutas de Cobre' }
    ],
    thermalTarget: 25.0
  },
  {
    id: 'exp_hydrogen_peroxide_mno2',
    title: 'Genio en la Botella (Catálisis de H₂O₂)',
    category: 'Descomposición Catalítica',
    categoryColor: '#8AB8CE',
    vesselTint: '#BAE6FD',
    effectType: 'foam',
    phenomenon: 'Columna densa de vapor de agua y O₂ exotérmico',
    equation: '2H₂O₂ → 2H₂O + O₂(g)↑',
    description: 'El dióxido de manganeso actúa como catalizador heterogéneo acelerando drásticamente la descomposición del peróxido de hidrógeno en agua y oxígeno gaseoso a alta temperatura.',
    safetyNote: 'La liberación súbita de calor y vapor a presión requiere distanciamiento en laboratorio real.',
    icon: '💨',
    steps: [
      { substanceId: 'h2o2', presentationId: 'h2o2_liquid', amount: 40, unit: 'mL', label: '40 mL Peróxido de Hidrógeno' },
      { substanceId: 'mno2', presentationId: 'mno2_solid', amount: 2, unit: 'g', label: '2 g Dióxido de Manganeso' }
    ],
    thermalTarget: 25.0
  },
  {
    id: 'exp_titration_hcl_naoh',
    title: 'Titulación Ácido-Base con Fenolftaleína',
    category: 'Neutralización',
    categoryColor: '#FF1E8E',
    vesselTint: '#F472B6',
    effectType: 'glow',
    phenomenon: 'Punto de equivalencia exacto a pH 7.0 sin exceso',
    equation: 'HCl(ac) + NaOH(ac) → NaCl(ac) + H₂O(l)',
    description: 'Neutralización estequiométrica 1:1 entre un ácido fuerte y una base fuerte. El indicador fenolftaleína vira nítidamente de fucsia alcalino a incoloro en el punto de equivalencia (pH 7).',
    safetyNote: 'Manejo de reactivos corrosivos con monitorización continua de temperatura y pH.',
    icon: '🧪',
    steps: [
      { substanceId: 'h2o', presentationId: 'h2o_liquid', amount: 50, unit: 'mL', label: '50 mL Agua Destilada' },
      { indicator: 'Fenolftaleína', label: 'Indicador Fenolftaleína' },
      { substanceId: 'naoh', presentationId: 'naoh_aq_01m', amount: 20, unit: 'mL', label: '20 mL NaOH 0.1 M' },
      { substanceId: 'hcl', presentationId: 'hcl_aq_01m', amount: 20, unit: 'mL', label: '20 mL HCl 0.1 M' }
    ],
    thermalTarget: 20.0
  },
  {
    id: 'exp_copper_ammonia',
    title: 'Complejo Zafiro de Cobre y Amoníaco',
    category: 'Complejos de Coordinación',
    categoryColor: '#00F0FF',
    vesselTint: '#1D4ED8',
    effectType: 'glow',
    phenomenon: 'Cambio instantáneo de celeste a azul zafiro intenso',
    equation: 'CuSO₄ + 4NH₃ → [Cu(NH₃)₄]SO₄',
    description: 'Al agregar amoníaco acuoso sobre una disolución azul pálida de sulfato de cobre se forma un catión tetraamincobre(II) de intenso color azul zafiro/ultramar.',
    safetyNote: 'El amoníaco emite vapores alcalinos penetrantes y volátiles.',
    icon: '💎',
    steps: [
      { substanceId: 'h2o', presentationId: 'h2o_liquid', amount: 50, unit: 'mL', label: '50 mL Agua Destilada' },
      { substanceId: 'cuso4', presentationId: 'cuso4_solid', amount: 10, unit: 'g', label: '10 g Sulfato de Cobre(II)' },
      { substanceId: 'nh3', presentationId: 'nh3_liquid', amount: 20, unit: 'mL', label: '20 mL Amoníaco Acuoso' }
    ],
    thermalTarget: 25.0
  },

  // --- PÁGINA 2 (7–12) ---
  {
    id: 'exp_black_snake_sugar',
    title: 'Serpiente Negra del Faraón (Deshidratación)',
    category: 'Deshidratación Exotérmica',
    categoryColor: '#1C1B18',
    vesselTint: '#334155',
    effectType: 'snake',
    phenomenon: 'Columna porosa de carbono sólido negro ascendente',
    equation: 'C₁₂H₂₂O₁₁ + H₂SO₄ → 12C(s) + 11H₂O(g)↑ + H₂SO₄(ac)',
    description: 'El ácido sulfúrico concentrado sustrae ávidamente el agua de la estructura de la sacarosa, dejando una columna cilíndrica de carbono poroso negro que se eleva del matraz.',
    safetyNote: 'Reacción extremadamente exotérmica y corrosiva que genera proyecciones de carbono caliente.',
    icon: '🐍',
    steps: [
      { substanceId: 'c12h22o11', presentationId: 'c12h22o11_solid', amount: 25, unit: 'g', label: '25 g Sacarosa (Azúcar)' },
      { substanceId: 'h2so4', presentationId: 'h2so4_liquid', amount: 20, unit: 'mL', label: '20 mL Ácido Sulfúrico Concentrado' }
    ],
    thermalTarget: 25.0
  },
  {
    id: 'exp_thermite_al_fe2o3',
    title: 'Reacción Termita Aluminotérmica',
    category: 'Aluminotermia Pirotécnica',
    categoryColor: '#FF6B00',
    vesselTint: '#F97316',
    effectType: 'sparks',
    phenomenon: 'Lluvia de chispas a >950 °C y hierro fundido brillante',
    equation: 'Fe₂O₃ + 2Al → Al₂O₃ + 2Fe(l)',
    description: 'Proceso pirometalúrgico donde el polvo de aluminio reduce al óxido de hierro(III) alcanzando temperaturas superiores a 2500 °C con hierro fundido incandescente.',
    safetyNote: 'Emite radiación infrarroja y chispas de metal líquido capaces de perforar superficies sólidas.',
    icon: '🔥',
    steps: [
      { substanceId: 'fe2o3', presentationId: 'fe2o3_solid', amount: 20, unit: 'g', label: '20 g Óxido de Hierro(III)' },
      { substanceId: 'al', presentationId: 'al_solid', amount: 10, unit: 'g', label: '10 g Polvo de Aluminio' }
    ],
    sparkTrigger: true,
    thermalTarget: 800.0
  },
  {
    id: 'exp_luminol_glow',
    title: 'Quimioluminiscencia Forense de Luminol',
    category: 'Quimioluminiscencia',
    categoryColor: '#00F0FF',
    vesselTint: '#00F0FF',
    effectType: 'glow',
    phenomenon: 'Emisión de luz azul neón fría (425 nm) en oscuridad',
    equation: 'Luminol + H₂O₂ + Catalizador Fe(III) → 3-APA* → Luz Azul Neón',
    description: 'Oxidación catalizada de la molécula de luminol que libera energía directamente en forma de fotones azul eléctrico frío (~425 nm) sin desprender calor perceptible.',
    safetyNote: 'Utilizado en criminalística forense para detectar trazas hemáticas invisibles.',
    icon: '💡',
    steps: [
      { substanceId: 'h2o', presentationId: 'h2o_liquid', amount: 50, unit: 'mL', label: '50 mL Agua Destilada' },
      { substanceId: 'luminol', presentationId: 'luminol_solid', amount: 2, unit: 'g', label: '2 g Luminol' },
      { substanceId: 'h2o2', presentationId: 'h2o2_liquid', amount: 20, unit: 'mL', label: '20 mL Peróxido de Hidrógeno' },
      { substanceId: 'fecl3', presentationId: 'fecl3_solid', amount: 2, unit: 'g', label: '2 g Cloruro Férrico (Catalizador)' }
    ],
    thermalTarget: 22.0
  },
  {
    id: 'exp_atp_hydrolysis',
    title: 'Bioenergética Celular (Hidrólisis de ATP)',
    category: 'Bioquímica Celular',
    categoryColor: '#74B743',
    vesselTint: '#38BDF8',
    effectType: 'bubbles',
    phenomenon: 'Liberación metabólica de 30.5 kJ/mol de energía libre',
    equation: 'ATP + H₂O → ADP + Pᵢ + Energía',
    description: 'Ruptura hidrolítica del enlace fosfoanhídrido gamma del trifosfato de adenosina para liberar fosfato inorgánico y la energía metabólica fundamental que impulsa los procesos vitales.',
    safetyNote: 'La moneda energética universal de los seres vivos modelada con fidelidad estequiométrica.',
    icon: '⚡',
    steps: [
      { substanceId: 'h2o', presentationId: 'h2o_liquid', amount: 50, unit: 'mL', label: '50 mL Agua Destilada' },
      { substanceId: 'ATP', presentationId: 'ATP_solid', amount: 5, unit: 'g', label: '5 g ATP (Adenosín Trifosfato)' }
    ],
    thermalTarget: 37.0
  },
  {
    id: 'exp_artificial_blood',
    title: 'Sangre Artificial (Complejo Tiocianato Férrico)',
    category: 'Complejos de Coordinación',
    categoryColor: '#E03C31',
    vesselTint: '#990000',
    effectType: 'glow',
    phenomenon: 'Complejo rojo sangre intenso por coordinación de SCN⁻',
    equation: 'FeCl₃(ac) + 3KSCN(ac) → [Fe(SCN)₃](ac) + 3KCl(ac)',
    description: 'Los iones tiocianato desplazan ligantes de agua alrededor del catión hierro(III), formando un complejo de absorción intensa de color rojo escarlata idéntico a la sangre venosa.',
    safetyNote: 'No ingerir ni desechar tiocianatos con ácidos concentrados para evitar trazas de gases tóxicos.',
    icon: '🩸',
    steps: [
      { substanceId: 'h2o', presentationId: 'h2o_liquid', amount: 40, unit: 'mL', label: '40 mL Agua Destilada' },
      { substanceId: 'fecl3', presentationId: 'fecl3_aq_05m', amount: 15, unit: 'mL', label: '15 mL Cloruro de Hierro(III) 0.5 M' },
      { substanceId: 'KSCN', presentationId: 'standard', amount: 3, unit: 'g', label: '3 g Tiocianato de Potasio (KSCN)' }
    ],
    thermalTarget: 20.0
  },
  {
    id: 'exp_prussian_blue',
    title: 'Síntesis del Pigmento Azul de Prusia',
    category: 'Pigmentos e Inorgánica',
    categoryColor: '#1572B6',
    vesselTint: '#001F3F',
    effectType: 'crystals',
    phenomenon: 'Precipitado coloidal azul ultramar profundo (Fe₄[Fe(CN)₆]₃)',
    equation: '4FeCl₃(ac) + 3K₄[Fe(CN)₆](ac) → Fe₄[Fe(CN)₆]₃(s)↓ + 12KCl(ac)',
    description: 'Transferencia de carga entre centros Fe(II) y Fe(III) unidos por puentes cianuro que origina el primer pigmento sintético moderno usado en pintura clásica y cianotipia.',
    safetyNote: 'En el laboratorio el grupo cianuro permanece fuertemente coordinado al hierro; evitar ácidos fuertes en caliente.',
    icon: '🎨',
    steps: [
      { substanceId: 'h2o', presentationId: 'h2o_liquid', amount: 40, unit: 'mL', label: '40 mL Agua Destilada' },
      { substanceId: 'fecl3', presentationId: 'fecl3_aq_05m', amount: 15, unit: 'mL', label: '15 mL Cloruro de Hierro(III) 0.5 M' },
      { substanceId: 'K4[Fe(CN)6]', presentationId: 'standard', amount: 3, unit: 'g', label: '3 g Ferrocianuro de Potasio' }
    ],
    thermalTarget: 20.0
  },

  // --- PÁGINA 3 (13–18) ---
  {
    id: 'exp_silver_chloride',
    title: 'Halogenuros de Plata (Nube Blanca de AgCl)',
    category: 'Precipitación Analítica',
    categoryColor: '#8AB8CE',
    vesselTint: '#E2E8F0',
    effectType: 'crystals',
    phenomenon: 'Precipitado blanco cuajado insoluble en agua (Kps 1.8×10⁻¹⁰)',
    equation: 'AgNO₃(ac) + NaCl(ac) → AgCl(s)↓ + NaNO₃(ac)',
    description: 'Ensayo cualitativo clásico para detectar iones cloruro en muestras de agua: la baja solubilidad del cloruro de plata produce instantáneamente un precipitado blanco opaco.',
    safetyNote: 'El nitrato de plata mancha piel y textiles de negro al oxidarse bajo la luz ultravioleta.',
    icon: '⚪',
    steps: [
      { substanceId: 'h2o', presentationId: 'h2o_liquid', amount: 30, unit: 'mL', label: '30 mL Agua Destilada' },
      { substanceId: 'agno3', presentationId: 'agno3_aq_01m', amount: 20, unit: 'mL', label: '20 mL Nitrato de Plata 0.1 M' },
      { substanceId: 'nacl', presentationId: 'nacl_solid_crystals', amount: 2, unit: 'g', label: '2 g Cloruro de Sodio' }
    ],
    thermalTarget: 20.0
  },
  {
    id: 'exp_elephant_toothpaste',
    title: 'Pasta de Dientes de Elefante (Catálisis KI)',
    category: 'Descomposición Catalítica',
    categoryColor: '#F5D033',
    vesselTint: '#FACC15',
    effectType: 'foam',
    phenomenon: 'Efervescencia explosiva de oxígeno y calor de reacción',
    equation: '2H₂O₂(ac) —[I⁻]→ 2H₂O(l) + O₂(g)↑ + Calor',
    description: 'Los iones yoduro ofrecen un camino de menor energía de activación para descomponer velozmente el peróxido de hidrógeno, liberando enormes volúmenes de O₂ y vapor tibio.',
    safetyNote: 'El peróxido concentrado provoca quemaduras oxidativas cutáneas y altas temperaturas locales.',
    icon: '🐘',
    steps: [
      { substanceId: 'H2O2', presentationId: 'standard', amount: 40, unit: 'mL', label: '40 mL Peróxido de Hidrógeno' },
      { substanceId: 'ki', presentationId: 'ki_solid_crystals', amount: 3, unit: 'g', label: '3 g Yoduro de Potasio (Catalizador)' }
    ],
    thermalTarget: 25.0
  },
  {
    id: 'exp_dichromate_volcano',
    title: 'Volcán Químico de Dicromato de Amonio',
    category: 'Termólisis Autocatalítica',
    categoryColor: '#FF6B00',
    vesselTint: '#15803D',
    effectType: 'sparks',
    phenomenon: 'Chispas anaranjadas y cono volcánico de Cr₂O₃ verde oliva',
    equation: '(NH₄)₂Cr₂O₇(s) —[Δ]→ Cr₂O₃(s)↓ + N₂(g)↑ + 4H₂O(g)↑',
    description: 'Redox intramolecular al calentar por encima de 180 °C: el anión dicromato oxida al catión amonio proyectando un penacho de vapor, nitrógeno y ceniza verde voluminosa.',
    safetyNote: 'El dicromato de amonio contiene cromo hexavalente tóxico; requiere vitrina de extracción en laboratorio.',
    icon: '🌋',
    steps: [
      { substanceId: '(NH4)2Cr2O7', presentationId: 'standard', amount: 15, unit: 'g', label: '15 g Dicromato de Amonio Cristalino' }
    ],
    thermalTarget: 220.0
  },
  {
    id: 'exp_aqua_regia_gold',
    title: 'Agua Regia: Disolución del Oro Noble',
    category: 'Metalurgia y Rédox',
    categoryColor: '#F5D033',
    vesselTint: '#EAB308',
    effectType: 'bubbles',
    phenomenon: 'Complejación auriclorada dorada con gases nitrosos NO/NO₂',
    equation: 'Au(s) + HNO₃(ac) + 3HCl(ac) → AuCl₃(ac) + NO(g)↑ + 2H₂O',
    description: 'Ninguno de los dos ácidos ataca el oro por separado, pero juntos el HNO₃ oxida trazas de Au⁰ y los cloruros del HCl capturan el Au³⁺ desplazando el equilibrio hasta disolver el metal noble.',
    safetyNote: 'Mezcla corrosiva fumante extremadamente oxidante; genera cloro y cloruro de nitrosilo.',
    icon: '👑',
    steps: [
      { substanceId: 'hno3', presentationId: 'hno3_aq_1m', amount: 15, unit: 'mL', label: '15 mL Ácido Nítrico' },
      { substanceId: 'hcl', presentationId: 'hcl_aq_01m', amount: 45, unit: 'mL', label: '45 mL Ácido Clorhídrico (1:3)' },
      { substanceId: 'Au', presentationId: 'standard', amount: 2, unit: 'g', label: '2 g Lámina de Oro Puro (Au)' }
    ],
    thermalTarget: 35.0
  },
  {
    id: 'exp_iron_copper_displacement',
    title: 'Cementación Galvánica: Hierro en CuSO₄',
    category: 'Rédox de Desplazamiento',
    categoryColor: '#74B743',
    vesselTint: '#2E7D32',
    effectType: 'crystals',
    phenomenon: 'Recubrimiento de cobre metálico rojizo y líquido verde Fe²⁺',
    equation: 'Fe(s) + CuSO₄(ac) → FeSO₄(ac) + Cu(s)↓',
    description: 'Al tener mayor potencial de oxidación que el cobre, el hierro metálico cede electrones al ion Cu²⁺, precipitando cobre metálico elemental mientras la disolución azul vira a verde pálido.',
    safetyNote: 'Proceso hidrometalúrgico clásico de recuperación industrial de cobre a partir de lixiviados.',
    icon: '🔩',
    steps: [
      { substanceId: 'h2o', presentationId: 'h2o_liquid', amount: 40, unit: 'mL', label: '40 mL Agua Destilada' },
      { substanceId: 'cuso4', presentationId: 'cuso4_solid_crystals', amount: 5, unit: 'g', label: '5 g Sulfato de Cobre(II)' },
      { substanceId: 'Fe', presentationId: 'standard', amount: 3, unit: 'g', label: '3 g Limaduras de Hierro' }
    ],
    thermalTarget: 25.0
  },
  {
    id: 'exp_cobalt_thermochromism',
    title: 'Termocromismo del Cloruro de Cobalto(II)',
    category: 'Equilibrio Termocrómico',
    categoryColor: '#3B82F6',
    vesselTint: '#2563EB',
    effectType: 'glow',
    phenomenon: 'Transición térmica reversible rosa hexahidratado ↔ azul anhidro',
    equation: '[Co(H₂O)₆]Cl₂(rosa) ⇌ CoCl₂(azul) + 6H₂O(g)↑',
    description: 'El ion cobalto(II) cambia su geometría de coordinación octaédrica (rosa pálido con 6 aguas) a tetraédrica (azul intenso) al elevar la temperatura por encima de 75 °C.',
    safetyNote: 'Fundamento de las tarjetas indicadoras de humedad y termómetros químicos reversibles.',
    icon: '🌡️',
    steps: [
      { substanceId: 'h2o', presentationId: 'h2o_liquid', amount: 30, unit: 'mL', label: '30 mL Agua Destilada' },
      { substanceId: 'CoCl2', presentationId: 'standard', amount: 4, unit: 'g', label: '4 g Cloruro de Cobalto(II)' }
    ],
    thermalTarget: 90.0
  }
]);

export function getGuidedExperimentById(id) {
  if (!id) return null;
  const target = String(id).trim().toLowerCase();
  return GUIDED_EXPERIMENTS.find((e) => e.id.toLowerCase() === target) || null;
}
