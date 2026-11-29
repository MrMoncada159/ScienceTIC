/**
 * LAB QUEST 2.5D — Custom Procedural SVG Illustrations (Neo-Vintage Arcade Ink)
 * Capa: Recursos Visuales Propios de Trabajo (Fase 2)
 *
 * NOTA DE TRAZABILIDAD DE ARTE (Regla 8):
 * Estas ilustraciones SVG son recursos vectoriales propios de trabajo diseñados
 * bajo las reglas de la Biblia Visual (papel #F4EFE6, tinta orgánica #1C1B18,
 * relleno desplazado Off-Register, achurado y Rim Light neón). No se presentan
 * como arte final definitivo ilustrado a mano ni copian propiedad intelectual ajena.
 */

/**
 * Ilustración de bienvenida para el Menú Principal: Matraz esférico sobre soporte en tinta y papel.
 */
export function renderHomeEmblemArt() {
  return `
    <svg class="ink-illustration" viewBox="0 0 280 160" role="img" aria-label="Ilustración en papel y tinta de mesa química 2.5D">
      <defs>
        <pattern id="homeHatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(40)">
          <line x1="0" y1="0" x2="0" y2="8" stroke="#1C1B18" stroke-width="1.5" stroke-opacity="0.22" />
        </pattern>
        <pattern id="homeDots" width="8" height="8" patternUnits="userSpaceOnUse">
          <circle cx="4" cy="4" r="1.1" fill="#1C1B18" fill-opacity="0.14" />
        </pattern>
      </defs>
      <!-- Placa de fondo en papel crema con desfase Off-Register -->
      <rect x="14" y="14" width="256" height="136" rx="12" fill="#1C1B18" />
      <rect x="10" y="10" width="256" height="136" rx="12" fill="#F4EFE6" stroke="#1C1B18" stroke-width="4" />
      <rect x="16" y="16" width="244" height="96" rx="8" fill="url(#homeDots)" />
      <!-- Sombra semitono / achurado de mesa -->
      <rect x="12" y="112" width="252" height="32" rx="6" fill="#F5D033" fill-opacity="0.55" />
      <rect x="12" y="112" width="252" height="32" rx="6" fill="url(#homeHatch)" />
      <line x1="12" y1="112" x2="264" y2="112" stroke="#1C1B18" stroke-width="4" />

      <!-- Destello y órbitas atómicas Rim Light Arcade -->
      <ellipse cx="140" cy="76" rx="66" ry="20" transform="rotate(-18 140 76)" fill="none" stroke="#00F0FF" stroke-width="3" stroke-dasharray="10 6" opacity="0.9" />
      <ellipse cx="140" cy="76" rx="66" ry="20" transform="rotate(18 140 76)" fill="none" stroke="#FF1E8E" stroke-width="2.5" stroke-dasharray="8 6" opacity="0.85" />

      <!-- Tubo de ensayo lateral en soporte -->
      <g>
        <rect x="44" y="54" width="18" height="58" rx="9" fill="#FFFFFF" stroke="#1C1B18" stroke-width="3.5" />
        <rect x="46" y="78" width="14" height="32" rx="7" fill="#74B743" fill-opacity="0.8" />
        <rect x="42" y="50" width="22" height="7" rx="2" fill="#E03C31" stroke="#1C1B18" stroke-width="2.5" />
      </g>

      <!-- Matraz de fondo redondo central (Relleno Off-Register +3px) -->
      <circle cx="143" cy="81" r="34" fill="#8AB8CE" fill-opacity="0.55" />
      <path d="M 111 84 Q 140 91 169 84 A 30 30 0 0 1 111 84 Z" fill="#F5D033" />
      <circle cx="132" cy="96" r="4" fill="#FFEE00" stroke="#1C1B18" stroke-width="2" />
      <circle cx="150" cy="92" r="5" fill="#F4EFE6" stroke="#1C1B18" stroke-width="2" />
      <path
        d="M 126 24 L 154 24 M 130 24 L 130 50 A 34 34 0 1 0 150 50 L 150 24"
        fill="none"
        stroke="#1C1B18"
        stroke-width="4.5"
        stroke-linecap="round"
        stroke-linejoin="round"
      />
      <rect x="120" y="68" width="40" height="16" rx="3" fill="#F4EFE6" stroke="#1C1B18" stroke-width="2" />
      <text x="140" y="79" text-anchor="middle" fill="#1C1B18" font-family="monospace" font-size="9.5" font-weight="bold">2.5D</text>

      <!-- Vaso de precipitados derecho -->
      <g>
        <path d="M 206 58 H 238 V108 A 4 4 0 0 1 234 112 H 210 A 4 4 0 0 1 206 108 Z" fill="#FFFFFF" stroke="#1C1B18" stroke-width="3.5" />
        <rect x="208" y="84" width="28" height="26" fill="#00F0FF" fill-opacity="0.45" />
        <line x1="226" y1="74" x2="235" y2="74" stroke="#1C1B18" stroke-width="2" />
        <line x1="226" y1="88" x2="235" y2="88" stroke="#1C1B18" stroke-width="2" />
      </g>

      <!-- Destellos cómic -->
      <path d="M 218 28 L 221 35 L 228 38 L 221 41 L 218 48 L 215 41 L 208 38 L 215 35 Z" fill="#FFEE00" stroke="#1C1B18" stroke-width="1.8" />
      <circle cx="82" cy="40" r="4.5" fill="#FF1E8E" stroke="#1C1B18" stroke-width="2" />
    </svg>
  `;
}

/**
 * Ilustración de estado vacío del Catálogo Químico (Fase 3): Estantería de frascos sellados en papel y tinta.
 */
export function renderCatalogEmptyShelfArt() {
  return `
    <svg class="ink-illustration" viewBox="0 0 420 140" role="img" aria-label="Ilustración en tinta de estantería de reactivos sellados">
      <defs>
        <pattern id="shelfHatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
          <line x1="0" y1="0" x2="0" y2="8" stroke="#1C1B18" stroke-width="1.5" stroke-opacity="0.25" />
        </pattern>
      </defs>

      <!-- Repisa de madera entintada con Off-Register -->
      <rect x="24" y="108" width="376" height="18" rx="4" fill="#F5D033" />
      <rect x="24" y="108" width="376" height="18" rx="4" fill="url(#shelfHatch)" />
      <line x1="22" y1="106" x2="398" y2="106" stroke="#00F0FF" stroke-width="3" />
      <rect x="20" y="106" width="376" height="18" rx="4" fill="none" stroke="#1C1B18" stroke-width="4" />

      <!-- Frasco 1 (Ácido - Bermellón #E03C31) -->
      <g>
        <rect x="68" y="46" width="52" height="60" rx="6" fill="#F4EFE6" />
        <rect x="71" y="68" width="48" height="36" rx="3" fill="#E03C31" fill-opacity="0.75" />
        <rect x="82" y="32" width="24" height="14" rx="2" fill="#8AB8CE" stroke="#1C1B18" stroke-width="3" />
        <rect x="66" y="44" width="52" height="62" rx="6" fill="none" stroke="#1C1B18" stroke-width="4" />
        <rect x="74" y="56" width="36" height="18" fill="#F4EFE6" stroke="#1C1B18" stroke-width="2" />
        <text x="92" y="68" text-anchor="middle" fill="#1C1B18" font-family="monospace" font-size="10" font-weight="bold">F3</text>
      </g>

      <!-- Frasco 2 (Base - Azul #8AB8CE) -->
      <g>
        <rect x="184" y="40" width="56" height="66" rx="8" fill="#F4EFE6" />
        <rect x="187" y="64" width="52" height="40" rx="4" fill="#8AB8CE" fill-opacity="0.8" />
        <rect x="198" y="26" width="24" height="14" rx="2" fill="#F5D033" stroke="#1C1B18" stroke-width="3" />
        <rect x="182" y="38" width="56" height="68" rx="8" fill="none" stroke="#1C1B18" stroke-width="4" />
        <rect x="192" y="52" width="36" height="18" fill="#F4EFE6" stroke="#1C1B18" stroke-width="2" />
        <text x="210" y="64" text-anchor="middle" fill="#1C1B18" font-family="monospace" font-size="10" font-weight="bold">F3</text>
      </g>

      <!-- Frasco 3 (Sal - Verde #74B743) -->
      <g>
        <rect x="302" y="48" width="50" height="58" rx="6" fill="#F4EFE6" />
        <rect x="305" y="72" width="46" height="32" rx="3" fill="#74B743" fill-opacity="0.8" />
        <rect x="315" y="34" width="22" height="14" rx="2" fill="#E03C31" stroke="#1C1B18" stroke-width="3" />
        <rect x="300" y="46" width="50" height="60" rx="6" fill="none" stroke="#1C1B18" stroke-width="4" />
        <rect x="309" y="58" width="34" height="18" fill="#F4EFE6" stroke="#1C1B18" stroke-width="2" />
        <text x="326" y="70" text-anchor="middle" fill="#1C1B18" font-family="monospace" font-size="10" font-weight="bold">F3</text>
      </g>
    </svg>
  `;
}

/**
 * Iconos ilustrados en tinta y papel para las 4 tarjetas de Herramientas / Minijuegos.
 * @param {'periodic'|'balancer'|'titration'|'salts'} toolId
 */
export function renderToolIconArt(toolId) {
  if (toolId === 'periodic') {
    return `
      <svg class="tool-ink-svg" viewBox="0 0 96 72" aria-hidden="true">
        <rect x="17" y="9" width="66" height="56" rx="6" fill="#F5D033" />
        <rect x="14" y="6" width="66" height="56" rx="6" fill="#F4EFE6" stroke="#1C1B18" stroke-width="3.5" />
        <text x="24" y="22" fill="#1C1B18" font-family="monospace" font-size="10" font-weight="bold">11</text>
        <text x="47" y="44" text-anchor="middle" fill="#1C1B18" font-family="monospace" font-size="22" font-weight="bold">Na</text>
        <line x1="82" y1="8" x2="82" y2="60" stroke="#00F0FF" stroke-width="3" />
      </svg>
    `;
  }
  if (toolId === 'balancer') {
    return `
      <svg class="tool-ink-svg" viewBox="0 0 96 72" aria-hidden="true">
        <rect x="12" y="54" width="72" height="10" rx="3" fill="#8AB8CE" stroke="#1C1B18" stroke-width="3" />
        <line x1="48" y1="16" x2="48" y2="54" stroke="#1C1B18" stroke-width="4" />
        <line x1="20" y1="26" x2="76" y2="26" stroke="#1C1B18" stroke-width="3.5" />
        <circle cx="24" cy="40" r="9" fill="#F5D033" stroke="#1C1B18" stroke-width="3" />
        <circle cx="72" cy="40" r="9" fill="#74B743" stroke="#1C1B18" stroke-width="3" />
      </svg>
    `;
  }
  if (toolId === 'titration') {
    return `
      <svg class="tool-ink-svg" viewBox="0 0 96 72" aria-hidden="true">
        <rect x="44" y="6" width="10" height="34" fill="#8AB8CE" stroke="#1C1B18" stroke-width="3" />
        <circle cx="49" cy="45" r="3" fill="#FF1E8E" />
        <path d="M 36 64 L 43 48 L 55 48 L 62 64 Z" fill="#F4EFE6" stroke="#1C1B18" stroke-width="3" />
      </svg>
    `;
  }
  return `
    <svg class="tool-ink-svg" viewBox="0 0 96 72" aria-hidden="true">
      <rect x="16" y="48" width="64" height="12" rx="3" fill="#F5D033" stroke="#1C1B18" stroke-width="3" />
      <rect x="26" y="14" width="12" height="40" rx="5" fill="#8AB8CE" stroke="#1C1B18" stroke-width="3" />
      <rect x="44" y="14" width="12" height="40" rx="5" fill="#E03C31" stroke="#1C1B18" stroke-width="3" />
      <rect x="62" y="14" width="12" height="40" rx="5" fill="#74B743" stroke="#1C1B18" stroke-width="3" />
    </svg>
  `;
}

/**
 * Ilustración de estado vacío para Experimentos Guardados (Fase 12): Bitácora encuadernada en papel y tinta.
 */
export function renderSavedLogbookArt() {
  return `
    <svg class="ink-illustration" viewBox="0 0 320 130" role="img" aria-label="Ilustración en tinta de bitácora de experimentos">
      <!-- Sombra desplazada Off-Register -->
      <rect x="66" y="18" width="194" height="98" rx="8" fill="#8AB8CE" />
      <!-- Cubierta de bitácora en papel crema -->
      <rect x="60" y="12" width="194" height="98" rx="8" fill="#F4EFE6" stroke="#1C1B18" stroke-width="4" />
      <!-- Lomo encuadernado -->
      <rect x="60" y="12" width="28" height="98" rx="4" fill="#E03C31" stroke="#1C1B18" stroke-width="4" />
      <!-- Cinta marcapáginas mostaza -->
      <polygon points="210,12 224,12 224,54 217,46 210,54" fill="#F5D033" stroke="#1C1B18" stroke-width="2.5" />
      <!-- Etiqueta frontal -->
      <rect x="106" y="38" width="124" height="44" rx="4" fill="#F5D033" stroke="#1C1B18" stroke-width="3" />
      <text x="168" y="58" text-anchor="middle" fill="#1C1B18" font-family="monospace" font-size="11" font-weight="bold">LAB LOGBOOK</text>
      <text x="168" y="74" text-anchor="middle" fill="#1C1B18" font-family="monospace" font-size="10" font-weight="bold">FASE 12</text>
      <!-- Rim light cian -->
      <line x1="256" y1="16" x2="256" y2="106" stroke="#00F0FF" stroke-width="3.5" />
    </svg>
  `;
}

/**
 * Ilustración SVG de frasco de reactivo en papel y tinta para la ficha técnica del Catálogo (Fase 3).
 * @param {string} category
 * @param {string} shortText
 */
export function renderSubstanceVialArt(category = 'solvent', shortText = 'H2O') {
  const fillMap = {
    acid: '#E03C31',
    base: '#8AB8CE',
    salt: '#74B743',
    solvent: '#8AB8CE',
    element_metal: '#F5D033',
    element_nonmetal: '#F5D033',
    oxide: '#E03C31',
    indicator: '#FF1E8E',
    gas: '#00F0FF',
    mixture: '#F5D033'
  };
  const liquidColor = fillMap[category] || '#8AB8CE';
  const safeText = String(shortText || 'CHEM').slice(0, 8);

  return `
    <svg class="tool-ink-svg" viewBox="0 0 96 76" role="img" aria-label="Ilustración en tinta de frasco de reactivo">
      <!-- Sombra Off-Register -->
      <rect x="27" y="21" width="46" height="48" rx="6" fill="#F4EFE6" />
      <rect x="29" y="41" width="42" height="26" rx="4" fill="${liquidColor}" fill-opacity="0.78" />
      <!-- Tapón -->
      <rect x="36" y="8" width="24" height="12" rx="2" fill="#F5D033" stroke="#1C1B18" stroke-width="3" />
      <!-- Contorno de botella -->
      <rect x="24" y="18" width="48" height="50" rx="6" fill="none" stroke="#1C1B18" stroke-width="3.5" />
      <!-- Rim Light Arcade -->
      <line x1="74" y1="22" x2="74" y2="64" stroke="#00F0FF" stroke-width="2.5" />
      <!-- Etiqueta adhesiva -->
      <rect x="29" y="28" width="38" height="16" rx="2" fill="#F4EFE6" stroke="#1C1B18" stroke-width="2" />
      <text x="48" y="39" text-anchor="middle" fill="#1C1B18" font-family="monospace" font-size="8.5" font-weight="bold">${safeText}</text>
    </svg>
  `;
}
