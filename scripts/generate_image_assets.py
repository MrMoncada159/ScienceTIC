"""
ScienceTIC — Image & Instrument Assets Generator
Genera los 28 archivos de imágenes, instrumental y texturas especificados en ESPECIFICACION_ASSETS_MULTIMEDIA_SCIENCETIC.docx
Estricto cumplimiento de los 12 colores canónicos Neo-Vintage Arcade Ink.
"""

import math
import os
import random
from PIL import Image, ImageDraw

PALETTE = {
    "carbon": "#1C1B18",
    "cream": "#F4EFE6",
    "mustard": "#F5D033",
    "vermilion": "#E03C31",
    "sky": "#8AB8CE",
    "leaf": "#74B743",
    "abyss": "#12092B",
    "night": "#1F1147",
    "neon_magenta": "#FF1E8E",
    "neon_cyan": "#00F0FF",
    "orange": "#FF6B00",
    "laser_yellow": "#FFEE00",
}

def generate_branding(root_branding):
    os.makedirs(root_branding, exist_ok=True)

    # 1. Primary SVG
    primary_svg = '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 160" width="512" height="160">
  <defs>
    <filter id="inkShadow" x="-10%" y="-10%" width="130%" height="130%">
      <feDropShadow dx="3" dy="4" stdDeviation="0" flood-color="#1C1B18"/>
    </filter>
  </defs>
  <rect x="8" y="8" width="496" height="144" rx="12" fill="#F4EFE6" stroke="#1C1B18" stroke-width="4" filter="url(#inkShadow)"/>
  
  <!-- Isotipo Matraz + Átomo -->
  <g transform="translate(24, 20)">
    <path d="M40 10 h16 v18 l22 46 a6 6 0 0 1 -5.4 9 h-49.2 a6 6 0 0 1 -5.4 -9 l22 -46 v-18 z" fill="#8AB8CE" stroke="#1C1B18" stroke-width="3"/>
    <path d="M36 7 h24 v6 h-24 z" fill="#F5D033" stroke="#1C1B18" stroke-width="2"/>
    <ellipse cx="48" cy="54" rx="28" ry="10" transform="rotate(-25 48 54)" fill="none" stroke="#00F0FF" stroke-width="2"/>
    <ellipse cx="48" cy="54" rx="28" ry="10" transform="rotate(25 48 54)" fill="none" stroke="#FF1E8E" stroke-width="2"/>
    <circle cx="48" cy="54" r="8" fill="#FFEE00" stroke="#1C1B18" stroke-width="2"/>
    <circle cx="48" cy="54" r="3.5" fill="#E03C31"/>
  </g>

  <!-- Tipografía ScienceTIC -->
  <g transform="translate(136, 44)">
    <text x="0" y="44" font-family="'Courier New', monospace" font-size="44" font-weight="900" fill="#1C1B18" letter-spacing="1">Science<tspan fill="#E03C31">TIC</tspan></text>
    <text x="2" y="74" font-family="'Courier New', monospace" font-size="14" font-weight="700" fill="#74B743" letter-spacing="4">LABORATORIO 2.5D</text>
  </g>
</svg>'''
    with open(os.path.join(root_branding, "logo_sciencetic_primary.svg"), "w", encoding="utf-8") as f:
        f.write(primary_svg)

    # 2. Dark Mode SVG
    dark_svg = '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 160" width="512" height="160">
  <defs>
    <filter id="neonGlow" x="-10%" y="-10%" width="130%" height="130%">
      <feDropShadow dx="0" dy="0" stdDeviation="4" flood-color="#00F0FF"/>
    </filter>
  </defs>
  <rect x="8" y="8" width="496" height="144" rx="12" fill="#12092B" stroke="#00F0FF" stroke-width="3" filter="url(#neonGlow)"/>
  
  <g transform="translate(24, 20)">
    <path d="M40 10 h16 v18 l22 46 a6 6 0 0 1 -5.4 9 h-49.2 a6 6 0 0 1 -5.4 -9 l22 -46 v-18 z" fill="#1F1147" stroke="#00F0FF" stroke-width="3"/>
    <path d="M36 7 h24 v6 h-24 z" fill="#FF1E8E" stroke="#FFEE00" stroke-width="2"/>
    <ellipse cx="48" cy="54" rx="28" ry="10" transform="rotate(-25 48 54)" fill="none" stroke="#FFEE00" stroke-width="2"/>
    <ellipse cx="48" cy="54" rx="28" ry="10" transform="rotate(25 48 54)" fill="none" stroke="#FF1E8E" stroke-width="2"/>
    <circle cx="48" cy="54" r="8" fill="#00F0FF" stroke="#F4EFE6" stroke-width="2"/>
    <circle cx="48" cy="54" r="3.5" fill="#FFEE00"/>
  </g>

  <g transform="translate(136, 44)">
    <text x="0" y="44" font-family="'Courier New', monospace" font-size="44" font-weight="900" fill="#F4EFE6" letter-spacing="1">Science<tspan fill="#FF1E8E">TIC</tspan></text>
    <text x="2" y="74" font-family="'Courier New', monospace" font-size="14" font-weight="700" fill="#00F0FF" letter-spacing="4">LABORATORIO 2.5D</text>
  </g>
</svg>'''
    with open(os.path.join(root_branding, "logo_sciencetic_dark_mode.svg"), "w", encoding="utf-8") as f:
        f.write(dark_svg)

    # 3. Symbol SVG
    symbol_svg = '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" width="256" height="256">
  <defs>
    <filter id="comicShadow">
      <feDropShadow dx="4" dy="6" stdDeviation="0" flood-color="#1C1B18"/>
    </filter>
  </defs>
  <rect x="12" y="12" width="232" height="232" rx="36" fill="#F4EFE6" stroke="#1C1B18" stroke-width="6" filter="url(#comicShadow)"/>
  <g transform="translate(38, 32)">
    <path d="M72 16 h36 v32 l42 88 a10 10 0 0 1 -9 15 h-102 a10 10 0 0 1 -9 -15 l42 -88 v-32 z" fill="#8AB8CE" stroke="#1C1B18" stroke-width="6"/>
    <path d="M64 10 h52 v14 h-52 z" fill="#F5D033" stroke="#1C1B18" stroke-width="4"/>
    <ellipse cx="90" cy="105" rx="54" ry="18" transform="rotate(-30 90 105)" fill="none" stroke="#00F0FF" stroke-width="4"/>
    <ellipse cx="90" cy="105" rx="54" ry="18" transform="rotate(30 90 105)" fill="none" stroke="#FF1E8E" stroke-width="4"/>
    <circle cx="90" cy="105" r="16" fill="#FFEE00" stroke="#1C1B18" stroke-width="4"/>
    <circle cx="90" cy="105" r="7" fill="#E03C31"/>
  </g>
</svg>'''
    with open(os.path.join(root_branding, "logo_symbol_matraz_atom.svg"), "w", encoding="utf-8") as f:
        f.write(symbol_svg)

    # 4. Raster PNGs
    # Primary PNG (2048 x 640)
    im_prim = Image.new("RGBA", (2048, 640), (0, 0, 0, 0))
    d_prim = ImageDraw.Draw(im_prim)
    d_prim.rounded_rectangle([32, 32, 2016, 608], radius=48, fill="#F4EFE6", outline="#1C1B18", width=16)
    # Matraz grande
    d_prim.polygon([(260, 160), (380, 160), (520, 480), (120, 480)], fill="#8AB8CE", outline="#1C1B18", width=12)
    d_prim.rectangle([230, 130, 410, 165], fill="#F5D033", outline="#1C1B18", width=8)
    d_prim.ellipse([270, 290, 370, 390], fill="#FFEE00", outline="#1C1B18", width=8)
    d_prim.ellipse([300, 320, 340, 360], fill="#E03C31")
    # Texto
    d_prim.text((640, 200), "ScienceTIC", fill="#1C1B18", font_size=160)
    d_prim.text((650, 400), "LABORATORIO 2.5D", fill="#74B743", font_size=60)
    im_prim.save(os.path.join(root_branding, "logo_sciencetic_primary.png"))

    # Dark Mode PNG (2048 x 640)
    im_dark = Image.new("RGBA", (2048, 640), (0, 0, 0, 0))
    d_dark = ImageDraw.Draw(im_dark)
    d_dark.rounded_rectangle([32, 32, 2016, 608], radius=48, fill="#12092B", outline="#00F0FF", width=14)
    d_dark.polygon([(260, 160), (380, 160), (520, 480), (120, 480)], fill="#1F1147", outline="#00F0FF", width=12)
    d_dark.rectangle([230, 130, 410, 165], fill="#FF1E8E", outline="#FFEE00", width=8)
    d_dark.ellipse([270, 290, 370, 390], fill="#00F0FF", outline="#F4EFE6", width=8)
    d_dark.ellipse([300, 320, 340, 360], fill="#FFEE00")
    d_dark.text((640, 200), "ScienceTIC", fill="#F4EFE6", font_size=160)
    d_dark.text((650, 400), "LABORATORIO 2.5D", fill="#00F0FF", font_size=60)
    im_dark.save(os.path.join(root_branding, "logo_sciencetic_dark_mode.png"))

    # Symbol PNG (1024 x 1024)
    im_sym = Image.new("RGBA", (1024, 1024), (0, 0, 0, 0))
    d_sym = ImageDraw.Draw(im_sym)
    d_sym.rounded_rectangle([48, 48, 976, 976], radius=140, fill="#F4EFE6", outline="#1C1B18", width=24)
    d_sym.polygon([(430, 240), (594, 240), (790, 720), (234, 720)], fill="#8AB8CE", outline="#1C1B18", width=18)
    d_sym.rectangle([390, 200, 634, 245], fill="#F5D033", outline="#1C1B18", width=12)
    d_sym.ellipse([442, 452, 582, 592], fill="#FFEE00", outline="#1C1B18", width=14)
    d_sym.ellipse([487, 497, 537, 547], fill="#E03C31")
    im_sym.save(os.path.join(root_branding, "logo_symbol_matraz_atom.png"))

    # Banner Arcade Retro Screen (1920 x 480)
    im_banner = Image.new("RGB", (1920, 480), "#12092B")
    d_ban = ImageDraw.Draw(im_banner)
    # Cuadrícula perspectiva synthwave
    horizon = 220
    for x in range(0, 1920, 60):
        d_ban.line([(x, horizon), (960 + (x - 960) * 3.2, 480)], fill="#1F1147", width=2)
    for y in range(horizon, 480, 25):
        d_ban.line([(0, y), (1920, y)], fill="#1F1147", width=2)
    # Marco arcade
    d_ban.rectangle([20, 20, 1900, 460], outline="#FF1E8E", width=4)
    # Acentos
    d_ban.text((120, 80), "SCIENCETIC LAB 2.5D", fill="#FFEE00", font_size=72)
    d_ban.text((124, 170), "SIMULADOR QUIMICO & BIOQUIMICO DETERMINISTA", fill="#00F0FF", font_size=28)
    # Estrellas de 4 puntas
    for sx, sy in [(1600, 100), (1750, 140), (1450, 80), (1820, 220)]:
        d_ban.polygon([(sx, sy-14), (sx+4, sy), (sx, sy+14), (sx-4, sy)], fill="#FFEE00")
    im_banner.save(os.path.join(root_branding, "banner_arcade_retro_screen.png"))

    print("[BRANDING] 7 activos de identidad generados.")

def generate_instruments(root_inst):
    os.makedirs(root_inst, exist_ok=True)

    instruments = {
        # 1. Beaker 250ml
        "inst_beaker_250ml_empty.svg": '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 400" width="300" height="400">
  <defs>
    <linearGradient id="glassGrad" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#8AB8CE" stop-opacity="0.25"/>
      <stop offset="50%" stop-color="#F4EFE6" stop-opacity="0.1"/>
      <stop offset="100%" stop-color="#8AB8CE" stop-opacity="0.3"/>
    </linearGradient>
  </defs>
  <path d="M42 40 h-12 v8 h12 v290 a24 24 0 0 0 24 24 h168 a24 24 0 0 0 24 -24 v-290 h12 v-8 h-12 z" fill="url(#glassGrad)" stroke="#1C1B18" stroke-width="4"/>
  <ellipse cx="150" cy="40" rx="108" ry="12" fill="none" stroke="#1C1B18" stroke-width="3"/>
  <!-- Graduaciones -->
  <line x1="210" y1="120" x2="245" y2="120" stroke="#1C1B18" stroke-width="2"/>
  <text x="175" y="125" font-family="'Courier New', monospace" font-size="14" font-weight="700" fill="#1C1B18">250mL</text>
  <line x1="210" y1="180" x2="245" y2="180" stroke="#1C1B18" stroke-width="2"/>
  <text x="175" y="185" font-family="'Courier New', monospace" font-size="14" font-weight="700" fill="#1C1B18">200mL</text>
  <line x1="210" y1="240" x2="245" y2="240" stroke="#1C1B18" stroke-width="2"/>
  <text x="175" y="245" font-family="'Courier New', monospace" font-size="14" font-weight="700" fill="#1C1B18">100mL</text>
  <line x1="210" y1="300" x2="245" y2="300" stroke="#1C1B18" stroke-width="2"/>
  <text x="185" y="305" font-family="'Courier New', monospace" font-size="14" font-weight="700" fill="#1C1B18">50mL</text>
</svg>''',

        # 2. Beaker glass highlights
        "inst_beaker_glass_highlights.svg": '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 400" width="300" height="400">
  <path d="M54 60 v270" stroke="#F4EFE6" stroke-width="4" stroke-linecap="round" opacity="0.6"/>
  <path d="M64 80 v180" stroke="#F4EFE6" stroke-width="2" stroke-linecap="round" opacity="0.4"/>
  <path d="M246 60 v270" stroke="#8AB8CE" stroke-width="3" stroke-linecap="round" opacity="0.5"/>
</svg>''',

        # 3. Bunsen burner base
        "inst_bunsen_burner_base.svg": '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 350" width="200" height="350">
  <!-- Base de fundición pesada -->
  <polygon points="30 330 170 330 150 290 50 290" fill="#1C1B18" stroke="#1C1B18" stroke-width="3"/>
  <rect x="85" y="120" width="30" height="170" fill="#8AB8CE" stroke="#1C1B18" stroke-width="3"/>
  <!-- Collarín de aire -->
  <rect x="75" y="220" width="50" height="35" rx="4" fill="#F5D033" stroke="#1C1B18" stroke-width="3"/>
  <circle cx="100" cy="237" r="8" fill="#1C1B18"/>
  <!-- Llave de gas lateral -->
  <path d="M60 270 h25 v12 h-25 z" fill="#E03C31" stroke="#1C1B18" stroke-width="2"/>
  <circle cx="50" cy="276" r="12" fill="#E03C31" stroke="#1C1B18" stroke-width="2"/>
</svg>''',

        # 4. Bunsen flame sheet
        "inst_bunsen_flame_sheet.svg": '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 250" width="200" height="250">
  <!-- Llama de 4 estados -->
  <g transform="translate(10, 10)">
    <!-- 1. Piloto amarillo -->
    <path d="M35 110 Q45 50 35 10 Q25 50 35 110 Z" fill="#F5D033" stroke="#FF6B00" stroke-width="2"/>
    <!-- 2. Neutra azulada -->
    <path d="M85 110 Q95 30 85 5 Q75 30 85 110 Z" fill="#00F0FF" stroke="#1F1147" stroke-width="2"/>
    <path d="M85 110 Q91 55 85 30 Q79 55 85 110 Z" fill="#F4EFE6"/>
    <!-- 3. Oxidante -->
    <path d="M135 110 Q145 20 135 0 Q125 20 135 110 Z" fill="#FF1E8E" stroke="#12092B" stroke-width="2"/>
    <!-- 4. Reductora -->
    <path d="M185 110 Q195 40 185 15 Q175 40 185 110 Z" fill="#74B743" stroke="#1C1B18" stroke-width="2"/>
  </g>
</svg>''',

        # 5. Erlenmeyer flask 250ml
        "inst_erlenmeyer_flask_250ml.svg": '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 420" width="300" height="420">
  <path d="M120 40 h60 v70 l95 240 a16 16 0 0 1 -14 22 h-222 a16 16 0 0 1 -14 -22 l95 -240 v-70 z" fill="#8AB8CE" fill-opacity="0.15" stroke="#1C1B18" stroke-width="4"/>
  <rect x="110" y="32" width="80" height="14" rx="2" fill="#F4EFE6" stroke="#1C1B18" stroke-width="3"/>
  <line x1="160" y1="210" x2="200" y2="210" stroke="#1C1B18" stroke-width="2"/>
  <text x="115" y="215" font-family="'Courier New', monospace" font-size="14" font-weight="700" fill="#1C1B18">250mL</text>
  <line x1="175" y1="260" x2="220" y2="260" stroke="#1C1B18" stroke-width="2"/>
  <text x="130" y="265" font-family="'Courier New', monospace" font-size="14" font-weight="700" fill="#1C1B18">150mL</text>
  <line x1="190" y1="310" x2="240" y2="310" stroke="#1C1B18" stroke-width="2"/>
  <text x="145" y="315" font-family="'Courier New', monospace" font-size="14" font-weight="700" fill="#1C1B18">50mL</text>
</svg>''',

        # 6. Analytical balance
        "inst_analytical_balance_case.svg": '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 320" width="360" height="320">
  <rect x="30" y="240" width="300" height="60" rx="8" fill="#F4EFE6" stroke="#1C1B18" stroke-width="4"/>
  <rect x="50" y="40" width="260" height="200" fill="#8AB8CE" fill-opacity="0.2" stroke="#1C1B18" stroke-width="3"/>
  <!-- Platillo pesas -->
  <rect x="130" y="180" width="100" height="12" rx="3" fill="#1C1B18"/>
  <line x1="180" y1="192" x2="180" y2="240" stroke="#1C1B18" stroke-width="6"/>
  <!-- Display digital -->
  <rect x="120" y="255" width="120" height="30" fill="#12092B" stroke="#00F0FF" stroke-width="2"/>
  <text x="180" y="276" text-anchor="middle" font-family="'Courier New', monospace" font-size="16" font-weight="700" fill="#FFEE00">0.0000 g</text>
</svg>''',

        # 7. Digital thermometer pt100
        "inst_digital_thermometer_pt100.svg": '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 400" width="180" height="400">
  <!-- Cabezal digital -->
  <rect x="40" y="30" width="100" height="80" rx="8" fill="#F5D033" stroke="#1C1B18" stroke-width="3"/>
  <rect x="55" y="45" width="70" height="30" fill="#12092B" stroke="#1C1B18" stroke-width="2"/>
  <text x="90" y="66" text-anchor="middle" font-family="'Courier New', monospace" font-size="15" font-weight="700" fill="#00F0FF">25.0°C</text>
  <!-- Vástago sonda -->
  <rect x="85" y="110" width="10" height="260" fill="#F4EFE6" stroke="#1C1B18" stroke-width="2"/>
  <path d="M85 370 L95 370 L90 390 Z" fill="#E03C31" stroke="#1C1B18" stroke-width="2"/>
</svg>''',

        # 8. Magnetic stirrer plate
        "inst_magnetic_stirrer_plate.svg": '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 340 180" width="340" height="180">
  <rect x="20" y="50" width="300" height="100" rx="10" fill="#F4EFE6" stroke="#1C1B18" stroke-width="4"/>
  <ellipse cx="170" cy="50" rx="130" ry="22" fill="#8AB8CE" stroke="#1C1B18" stroke-width="3"/>
  <!-- Perillas analógicas -->
  <circle cx="90" cy="105" r="22" fill="#F5D033" stroke="#1C1B18" stroke-width="3"/>
  <line x1="90" y1="105" x2="90" y2="88" stroke="#1C1B18" stroke-width="3"/>
  <circle cx="250" cy="105" r="22" fill="#E03C31" stroke="#1C1B18" stroke-width="3"/>
  <line x1="250" y1="105" x2="265" y2="95" stroke="#1C1B18" stroke-width="3"/>
</svg>''',

        # 9. Burette titration stand
        "inst_burette_titration_stand.svg": '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 600" width="220" height="600">
  <!-- Soporte base -->
  <rect x="20" y="550" width="180" height="30" rx="4" fill="#1C1B18"/>
  <rect x="40" y="30" width="10" height="520" fill="#8AB8CE" stroke="#1C1B18" stroke-width="2"/>
  <!-- Nuez y pinza -->
  <rect x="40" y="160" width="60" height="14" fill="#1C1B18"/>
  <!-- Tubo bureta -->
  <rect x="95" y="40" width="16" height="420" fill="#8AB8CE" fill-opacity="0.25" stroke="#1C1B18" stroke-width="2"/>
  <!-- Llave de paso -->
  <polygon points="85 470 120 470 102 485" fill="#E03C31" stroke="#1C1B18" stroke-width="2"/>
  <path d="M100 485 L103 520 L100 520 Z" fill="#8AB8CE" stroke="#1C1B18" stroke-width="1.5"/>
</svg>''',

        # 10. Test tubes wooden rack
        "inst_test_tubes_wooden_rack.svg": '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 380 260" width="380" height="260">
  <!-- Gradilla madera -->
  <rect x="20" y="120" width="340" height="18" fill="#F5D033" stroke="#1C1B18" stroke-width="3"/>
  <rect x="20" y="210" width="340" height="22" fill="#F5D033" stroke="#1C1B18" stroke-width="3"/>
  <rect x="30" y="60" width="16" height="170" fill="#F5D033" stroke="#1C1B18" stroke-width="3"/>
  <rect x="334" y="60" width="16" height="170" fill="#F5D033" stroke="#1C1B18" stroke-width="3"/>
  <!-- 6 tubos -->
  <g fill="#8AB8CE" fill-opacity="0.3" stroke="#1C1B18" stroke-width="2">
    <path d="M68 60 v140 a10 10 0 0 0 20 0 v-140 z"/>
    <path d="M116 60 v140 a10 10 0 0 0 20 0 v-140 z"/>
    <path d="M164 60 v140 a10 10 0 0 0 20 0 v-140 z"/>
    <path d="M212 60 v140 a10 10 0 0 0 20 0 v-140 z"/>
    <path d="M260 60 v140 a10 10 0 0 0 20 0 v-140 z"/>
    <path d="M308 60 v140 a10 10 0 0 0 20 0 v-140 z"/>
  </g>
</svg>''',

        # 11. Pasteur pipette rubber
        "inst_pasteur_pipette_rubber.svg": '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 350" width="120" height="350">
  <!-- Pera de goma bermellón -->
  <ellipse cx="60" cy="50" rx="30" ry="40" fill="#E03C31" stroke="#1C1B18" stroke-width="3"/>
  <rect x="52" y="85" width="16" height="15" fill="#E03C31" stroke="#1C1B18" stroke-width="2"/>
  <!-- Tubo vidrio y capilar -->
  <rect x="54" y="100" width="12" height="160" fill="#8AB8CE" fill-opacity="0.3" stroke="#1C1B18" stroke-width="2"/>
  <path d="M54 260 L58 330 L62 330 L66 260 Z" fill="#8AB8CE" fill-opacity="0.3" stroke="#1C1B18" stroke-width="1.8"/>
</svg>''',

        # 12. Chemical spatula steel
        "inst_chemical_spatula_steel.svg": '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 380" width="100" height="380">
  <!-- Espátula plana -->
  <path d="M44 30 L56 30 L54 160 L46 160 Z" fill="#8AB8CE" stroke="#1C1B18" stroke-width="2"/>
  <!-- Mango central -->
  <rect x="42" y="160" width="16" height="100" fill="#F4EFE6" stroke="#1C1B18" stroke-width="3"/>
  <!-- Cuchara acanalada -->
  <path d="M46 260 L54 260 L58 350 A10 10 0 0 1 42 350 Z" fill="#8AB8CE" stroke="#1C1B18" stroke-width="2"/>
</svg>''',

        # 13. Watch glass concave
        "inst_watch_glass_concave.svg": '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 120" width="240" height="120">
  <path d="M20 50 Q120 105 220 50 Q120 70 20 50 Z" fill="#8AB8CE" fill-opacity="0.25" stroke="#1C1B18" stroke-width="3"/>
  <ellipse cx="120" cy="50" rx="100" ry="18" fill="none" stroke="#1C1B18" stroke-width="2"/>
  <ellipse cx="105" cy="46" rx="60" ry="8" fill="none" stroke="#F4EFE6" stroke-width="2" opacity="0.6"/>
</svg>'''
    }

    for name, content in instruments.items():
        path = os.path.join(root_inst, name)
        with open(path, "w", encoding="utf-8") as f:
            f.write(content.strip())
        print(f"[INSTRUMENT] Creado: {path}")

def generate_textures(root_text):
    os.makedirs(root_text, exist_ok=True)

    # 1. Vintage Cream Paper (1024 x 1024 Seamless PNG)
    im_paper = Image.new("RGB", (1024, 1024), "#F4EFE6")
    d_paper = ImageDraw.Draw(im_paper)
    # Grano cálido sutil
    random.seed(42)
    for _ in range(12000):
        gx = random.randint(0, 1023)
        gy = random.randint(0, 1023)
        tone = random.choice(["#EADDC8", "#FAF6ED", "#EDE3D2"])
        d_paper.point((gx, gy), fill=tone)
    im_paper.save(os.path.join(root_text, "texture_vintage_cream_paper.png"))

    # 2. Ben-Day Halftone Dots (SVG Tile 32x32)
    halftone_svg = '''<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">
  <rect width="32" height="32" fill="none"/>
  <circle cx="8" cy="8" r="3.5" fill="#1C1B18" opacity="0.25"/>
  <circle cx="24" cy="24" r="3.5" fill="#1C1B18" opacity="0.25"/>
  <circle cx="24" cy="8" r="2" fill="#1C1B18" opacity="0.15"/>
  <circle cx="8" cy="24" r="2" fill="#1C1B18" opacity="0.15"/>
</svg>'''
    with open(os.path.join(root_text, "texture_bended_halftone_dots.svg"), "w", encoding="utf-8") as f:
        f.write(halftone_svg.strip())

    # 3. Millimeter Grid Sheet (SVG Tile 40x40)
    grid_svg = '''<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 40 40">
  <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#8AB8CE" stroke-width="1.2" opacity="0.45"/>
  <path d="M 8 0 L 8 40 M 16 0 L 16 40 M 24 0 L 24 40 M 32 0 L 32 40" stroke="#8AB8CE" stroke-width="0.5" opacity="0.25"/>
  <path d="M 0 8 L 40 8 M 0 16 L 40 16 M 0 24 L 40 24 M 0 32 L 40 32" stroke="#8AB8CE" stroke-width="0.5" opacity="0.25"/>
</svg>'''
    with open(os.path.join(root_text, "texture_millimeter_grid_sheet.svg"), "w", encoding="utf-8") as f:
        f.write(grid_svg.strip())

    # 4. CRT Scanlines (512 x 512 Seamless PNG)
    im_crt = Image.new("RGBA", (512, 512), (0, 0, 0, 0))
    d_crt = ImageDraw.Draw(im_crt)
    for y in range(0, 512, 4):
        d_crt.line([(0, y), (512, y)], fill=(18, 9, 43, 40), width=1)
    im_crt.save(os.path.join(root_text, "texture_crt_scanlines_arcade.png"))

    # 5. Diagram pH Universal Scale (600x120 SVG)
    ph_svg = '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 120" width="600" height="120">
  <rect x="10" y="10" width="580" height="100" rx="8" fill="#F4EFE6" stroke="#1C1B18" stroke-width="3"/>
  <text x="300" y="32" text-anchor="middle" font-family="'Courier New', monospace" font-size="14" font-weight="700" fill="#1C1B18">ESCALA DE INDICADOR UNIVERSAL DE pH</text>
  <!-- 15 bloques de pH (0 al 14) -->
  <g transform="translate(20, 45)">
    <rect x="0" y="0" width="37" height="35" fill="#E03C31"/><text x="18" y="24" text-anchor="middle" font-weight="700" fill="#F4EFE6">0</text>
    <rect x="37" y="0" width="37" height="35" fill="#E03C31"/><text x="55" y="24" text-anchor="middle" font-weight="700" fill="#F4EFE6">1</text>
    <rect x="74" y="0" width="37" height="35" fill="#FF6B00"/><text x="92" y="24" text-anchor="middle" font-weight="700" fill="#1C1B18">2</text>
    <rect x="111" y="0" width="37" height="35" fill="#FF6B00"/><text x="129" y="24" text-anchor="middle" font-weight="700" fill="#1C1B18">3</text>
    <rect x="148" y="0" width="37" height="35" fill="#F5D033"/><text x="166" y="24" text-anchor="middle" font-weight="700" fill="#1C1B18">4</text>
    <rect x="185" y="0" width="37" height="35" fill="#FFEE00"/><text x="203" y="24" text-anchor="middle" font-weight="700" fill="#1C1B18">5</text>
    <rect x="222" y="0" width="37" height="35" fill="#74B743"/><text x="240" y="24" text-anchor="middle" font-weight="700" fill="#1C1B18">6</text>
    <rect x="259" y="0" width="37" height="35" fill="#74B743"/><text x="277" y="24" text-anchor="middle" font-weight="700" fill="#1C1B18">7</text>
    <rect x="296" y="0" width="37" height="35" fill="#8AB8CE"/><text x="314" y="24" text-anchor="middle" font-weight="700" fill="#1C1B18">8</text>
    <rect x="333" y="0" width="37" height="35" fill="#8AB8CE"/><text x="351" y="24" text-anchor="middle" font-weight="700" fill="#1C1B18">9</text>
    <rect x="370" y="0" width="37" height="35" fill="#00F0FF"/><text x="388" y="24" text-anchor="middle" font-weight="700" fill="#1C1B18">10</text>
    <rect x="407" y="0" width="37" height="35" fill="#FF1E8E"/><text x="425" y="24" text-anchor="middle" font-weight="700" fill="#F4EFE6">11</text>
    <rect x="444" y="0" width="37" height="35" fill="#FF1E8E"/><text x="462" y="24" text-anchor="middle" font-weight="700" fill="#F4EFE6">12</text>
    <rect x="481" y="0" width="37" height="35" fill="#1F1147"/><text x="499" y="24" text-anchor="middle" font-weight="700" fill="#F4EFE6">13</text>
    <rect x="518" y="0" width="38" height="35" fill="#12092B"/><text x="537" y="24" text-anchor="middle" font-weight="700" fill="#00F0FF">14</text>
  </g>
  <text x="30" y="100" font-family="'Courier New', monospace" font-size="11" font-weight="700" fill="#E03C31">← ÁCIDO FUERTE</text>
  <text x="300" y="100" text-anchor="middle" font-family="'Courier New', monospace" font-size="11" font-weight="700" fill="#74B743">NEUTRO (7.0)</text>
  <text x="570" y="100" text-anchor="end" font-family="'Courier New', monospace" font-size="11" font-weight="700" fill="#00F0FF">BASE FUERTE →</text>
</svg>'''
    with open(os.path.join(root_text, "diagram_ph_universal_scale.svg"), "w", encoding="utf-8") as f:
        f.write(ph_svg.strip())

    # 6. Diagram Flame Spectra Guide (700x200 SVG)
    spectra_svg = '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 700 200" width="700" height="200">
  <rect x="10" y="10" width="680" height="180" rx="10" fill="#12092B" stroke="#00F0FF" stroke-width="3"/>
  <text x="350" y="38" text-anchor="middle" font-family="'Courier New', monospace" font-size="16" font-weight="900" fill="#FFEE00">ESPECTROS DE EMISIÓN ATÓMICA A LA LLAMA</text>
  <!-- 7 elementos -->
  <g transform="translate(30, 60)" font-family="'Courier New', monospace" font-size="13" font-weight="700">
    <g transform="translate(0, 0)"><circle cx="40" cy="40" r="28" fill="#E03C31"/><text x="40" y="90" text-anchor="middle" fill="#F4EFE6">Li</text><text x="40" y="105" text-anchor="middle" font-size="10" fill="#E03C31">Carmín</text></g>
    <g transform="translate(90, 0)"><circle cx="40" cy="40" r="28" fill="#F5D033"/><text x="40" y="90" text-anchor="middle" fill="#F4EFE6">Na</text><text x="40" y="105" text-anchor="middle" font-size="10" fill="#F5D033">Amarillo</text></g>
    <g transform="translate(180, 0)"><circle cx="40" cy="40" r="28" fill="#FF1E8E"/><text x="40" y="90" text-anchor="middle" fill="#F4EFE6">K</text><text x="40" y="105" text-anchor="middle" font-size="10" fill="#FF1E8E">Lila</text></g>
    <g transform="translate(270, 0)"><circle cx="40" cy="40" r="28" fill="#FF6B00"/><text x="40" y="90" text-anchor="middle" fill="#F4EFE6">Ca</text><text x="40" y="105" text-anchor="middle" font-size="10" fill="#FF6B00">Naranja</text></g>
    <g transform="translate(360, 0)"><circle cx="40" cy="40" r="28" fill="#E03C31"/><text x="40" y="90" text-anchor="middle" fill="#F4EFE6">Sr</text><text x="40" y="105" text-anchor="middle" font-size="10" fill="#E03C31">Escarlata</text></g>
    <g transform="translate(450, 0)"><circle cx="40" cy="40" r="28" fill="#74B743"/><text x="40" y="90" text-anchor="middle" fill="#F4EFE6">Ba</text><text x="40" y="105" text-anchor="middle" font-size="10" fill="#74B743">Manzana</text></g>
    <g transform="translate(540, 0)"><circle cx="40" cy="40" r="28" fill="#00F0FF"/><text x="40" y="90" text-anchor="middle" fill="#F4EFE6">Cu</text><text x="40" y="105" text-anchor="middle" font-size="10" fill="#00F0FF">Esmeralda</text></g>
  </g>
</svg>'''
    with open(os.path.join(root_text, "diagram_flame_spectra_guide.svg"), "w", encoding="utf-8") as f:
        f.write(spectra_svg.strip())

    # 7. Hazard GHS Explosive (150x150 SVG)
    ghs_exp = '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 150 150" width="150" height="150">
  <polygon points="75 6 144 75 75 144 6 75" fill="#F4EFE6" stroke="#E03C31" stroke-width="8"/>
  <circle cx="75" cy="78" r="16" fill="#1C1B18"/>
  <path d="M75 52 L75 36 M90 60 L104 50 M98 78 L114 78 M90 96 L104 106 M75 104 L75 120 M60 96 L46 106 M52 78 L36 78 M60 60 L46 50" stroke="#1C1B18" stroke-width="4" stroke-linecap="round"/>
</svg>'''
    with open(os.path.join(root_text, "hazard_ghs_explosive.svg"), "w", encoding="utf-8") as f:
        f.write(ghs_exp.strip())

    # 8. Hazard GHS Corrosive (150x150 SVG)
    ghs_corr = '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 150 150" width="150" height="150">
  <polygon points="75 6 144 75 75 144 6 75" fill="#F4EFE6" stroke="#E03C31" stroke-width="8"/>
  <!-- Dos tubos vertiendo líquido corrosivo sobre barra y mano -->
  <rect x="52" y="104" width="46" height="10" fill="#1C1B18"/>
  <path d="M42 42 L58 58 L52 64 L36 48 Z" fill="#1C1B18"/>
  <circle cx="58" cy="80" r="3" fill="#1C1B18"/>
  <circle cx="58" cy="94" r="3.5" fill="#1C1B18"/>
  <path d="M108 42 L92 58 L98 64 L114 48 Z" fill="#1C1B18"/>
  <circle cx="92" cy="80" r="3" fill="#1C1B18"/>
  <circle cx="92" cy="94" r="3.5" fill="#1C1B18"/>
</svg>'''
    with open(os.path.join(root_text, "hazard_ghs_corrosive.svg"), "w", encoding="utf-8") as f:
        f.write(ghs_corr.strip())

    print("[TEXTURES] 8 texturas, diagramas y pictogramas GHS generados.")

def main():
    root_images = os.path.abspath("assets/images")
    generate_branding(os.path.join(root_images, "branding"))
    generate_instruments(os.path.join(root_images, "instruments"))
    generate_textures(os.path.join(root_images, "textures"))
    print("--- 28 ACTIVOS DE IMÁGENES, INSTRUMENTOS Y TEXTURAS GENERADOS EXITOSAMENTE ---")

if __name__ == '__main__':
    main()
