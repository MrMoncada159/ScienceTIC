"""
ScienceTIC — Icon & PWA Assets Generator
Genera los 25 archivos de iconografía y PWA especificados en ESPECIFICACION_ASSETS_MULTIMEDIA_SCIENCETIC.docx
Estricto cumplimiento de los 12 colores canónicos Neo-Vintage Arcade Ink.
"""

import os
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

def render_matraz_icon(size, is_maskable=False, is_apple=False):
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)

    margin = int(size * 0.18) if is_maskable else int(size * 0.08)
    if is_apple:
        draw.rectangle([0, 0, size, size], fill="#12092B")
    elif is_maskable:
        draw.rectangle([0, 0, size, size], fill="#F4EFE6")
    else:
        draw.rounded_rectangle([margin, margin, size - margin, size - margin], radius=int(size * 0.15), fill="#F4EFE6", outline="#1C1B18", width=max(2, int(size * 0.035)))

    # Coordenadas relativas del matraz
    cx = size // 2
    cy = size // 2 + (size // 25)
    scale = (size - margin * 2) / 100.0

    # Matraz cuerpo
    neck_w = int(14 * scale)
    neck_top = cy - int(28 * scale)
    neck_bot = cy - int(10 * scale)
    base_w = int(52 * scale)
    base_bot = cy + int(28 * scale)

    # Líquido en el fondo del matraz
    liq_top = cy + int(4 * scale)
    draw.polygon([
        (cx - int(20 * scale), liq_top),
        (cx + int(20 * scale), liq_top),
        (cx + base_w // 2 - int(4 * scale), base_bot - int(4 * scale)),
        (cx - base_w // 2 + int(4 * scale), base_bot - int(4 * scale))
    ], fill="#8AB8CE")

    # Contorno del matraz
    pts = [
        (cx - neck_w // 2, neck_top),
        (cx + neck_w // 2, neck_top),
        (cx + neck_w // 2, neck_bot),
        (cx + base_w // 2, base_bot),
        (cx - base_w // 2, base_bot),
        (cx - neck_w // 2, neck_bot),
    ]
    draw.polygon(pts, outline="#1C1B18", fill=None, width=max(2, int(size * 0.035)))
    # Borde labial del matraz
    draw.rectangle([cx - neck_w // 2 - int(4 * scale), neck_top - int(4 * scale), cx + neck_w // 2 + int(4 * scale), neck_top], fill="#F5D033", outline="#1C1B18", width=max(1, int(size * 0.02)))

    # Núcleo atómico en el centro
    atom_r = max(3, int(7 * scale))
    draw.ellipse([cx - atom_r, cy - atom_r + int(6 * scale), cx + atom_r, cy + atom_r + int(6 * scale)], fill="#FF1E8E", outline="#1C1B18", width=max(1, int(size * 0.02)))

    # Órbitas atómicas elípticas
    orbit_w = int(36 * scale)
    orbit_h = int(12 * scale)
    draw.arc([cx - orbit_w // 2, cy - orbit_h // 2 + int(6 * scale), cx + orbit_w // 2, cy + orbit_h // 2 + int(6 * scale)], 0, 360, fill="#00F0FF", width=max(1, int(size * 0.02)))

    # Destello arcade
    star_x = cx + int(18 * scale)
    star_y = cy - int(18 * scale)
    sr = max(2, int(5 * scale))
    draw.polygon([(star_x, star_y - sr), (star_x + sr // 2, star_y), (star_x, star_y + sr), (star_x - sr // 2, star_y)], fill="#FFEE00")

    return img

def generate_pwa_icons(root_pwa):
    os.makedirs(root_pwa, exist_ok=True)

    # 1. Favicon SVG
    fav_svg = '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">
  <rect width="32" height="32" rx="6" fill="#F4EFE6" stroke="#1C1B18" stroke-width="2"/>
  <path d="M13 6 h6 v5 l6 12 a2 2 0 0 1 -1.8 3 h-18.4 a2 2 0 0 1 -1.8 -3 l6 -12 v-5 z" fill="#8AB8CE" stroke="#1C1B18" stroke-width="1.5"/>
  <circle cx="16" cy="18" r="2.5" fill="#FF1E8E" stroke="#1C1B18" stroke-width="0.8"/>
  <path d="M12 5 h8 v2 h-8 z" fill="#F5D033" stroke="#1C1B18" stroke-width="0.8"/>
</svg>'''
    with open(os.path.join(root_pwa, "favicon.svg"), "w", encoding="utf-8") as f:
        f.write(fav_svg)
    print(f"[ICON] Creado: {os.path.join(root_pwa, 'favicon.svg')}")

    # 2. PNGs
    im_64 = render_matraz_icon(64)
    im_64.save(os.path.join(root_pwa, "icon-64x64.png"))

    im_192 = render_matraz_icon(192)
    im_192.save(os.path.join(root_pwa, "icon-192x192.png"))

    im_512 = render_matraz_icon(512)
    im_512.save(os.path.join(root_pwa, "icon-512x512.png"))

    im_mask_192 = render_matraz_icon(192, is_maskable=True)
    im_mask_192.save(os.path.join(root_pwa, "icon-maskable-192.png"))

    im_mask_512 = render_matraz_icon(512, is_maskable=True)
    im_mask_512.save(os.path.join(root_pwa, "icon-maskable-512.png"))

    im_apple = render_matraz_icon(180, is_apple=True)
    im_apple.save(os.path.join(root_pwa, "apple-touch-icon.png"))

    # 3. Favicon ICO multi-capa (16, 32, 48)
    ico_16 = render_matraz_icon(16)
    ico_32 = render_matraz_icon(32)
    ico_48 = render_matraz_icon(48)
    ico_48.save(os.path.join(root_pwa, "favicon.ico"), format="ICO", sizes=[(16, 16), (32, 32), (48, 48)], append_images=[ico_32, ico_16])
    print(f"[ICON] Creado: {os.path.join(root_pwa, 'favicon.ico')} (16, 32, 48 px)")

def generate_ui_icons(root_ui):
    os.makedirs(root_ui, exist_ok=True)

    icons = {
        "icon_nav_home.svg": '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#1C1B18" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
  <path d="M3 10.5 L12 3 L21 10.5 V20 A1 1 0 0 1 20 21 H4 A1 1 0 0 1 3 20 Z" fill="#F4EFE6"/>
  <path d="M9 21 V14 H15 V21" fill="#F5D033"/>
  <rect x="15" y="4" width="3" height="4" fill="#E03C31" stroke="#1C1B18" stroke-width="1.5"/>
</svg>''',

        "icon_nav_lab.svg": '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#1C1B18" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
  <path d="M10 3 H14 V7 L19 17 A2 2 0 0 1 17.2 20 H6.8 A2 2 0 0 1 5 17 L10 7 Z" fill="#F4EFE6"/>
  <path d="M7 15 Q12 13 17 15 L17.2 20 H6.8 Z" fill="#8AB8CE"/>
  <circle cx="12" cy="16" r="1.5" fill="#FFEE00"/>
</svg>''',

        "icon_nav_catalog.svg": '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#1C1B18" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
  <path d="M4 19.5 A2.5 2.5 0 0 1 6.5 17 H20" />
  <path d="M4 4.5 A2.5 2.5 0 0 1 6.5 2 H20 V22 H6.5 A2.5 2.5 0 0 1 4 19.5 Z" fill="#F4EFE6"/>
  <rect x="8" y="6" width="4" height="4" fill="#F5D033" stroke="#1C1B18" stroke-width="1.2"/>
  <line x1="14" y1="7" x2="17" y2="7"/>
  <line x1="14" y1="9" x2="17" y2="9"/>
  <line x1="8" y1="13" x2="17" y2="13"/>
</svg>''',

        "icon_nav_tools.svg": '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#1C1B18" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
  <rect x="4" y="14" width="16" height="7" rx="2" fill="#F4EFE6"/>
  <line x1="12" y1="14" x2="12" y2="6"/>
  <circle cx="12" cy="5" r="3" fill="#E03C31"/>
  <circle cx="7" cy="17.5" r="1.5" fill="#00F0FF"/>
  <circle cx="17" cy="17.5" r="1.5" fill="#F5D033"/>
</svg>''',

        "icon_nav_saved.svg": '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#1C1B18" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
  <rect x="5" y="3" width="14" height="18" rx="2" fill="#F4EFE6"/>
  <line x1="3" y1="6" x2="6" y2="6"/>
  <line x1="3" y1="10" x2="6" y2="10"/>
  <line x1="3" y1="14" x2="6" y2="14"/>
  <line x1="3" y1="18" x2="6" y2="18"/>
  <path d="M13 3 V10 L15.5 8 L18 10 V3" fill="#74B743"/>
</svg>''',

        "icon_nav_help.svg": '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#1C1B18" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
  <circle cx="12" cy="12" r="9" fill="#F4EFE6"/>
  <path d="M9.09 9 A3 3 0 0 1 14.8 10.5 C14.8 12.5 12 13 12 15" stroke="#E03C31"/>
  <circle cx="12" cy="18" r="1" fill="#E03C31" stroke="none"/>
</svg>''',

        "icon_nav_settings.svg": '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#1C1B18" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
  <circle cx="12" cy="12" r="3" fill="#F5D033"/>
  <path d="M19.4 15 A1.65 1.65 0 0 0 19.7 16.7 L20.5 18 A2 2 0 0 1 18 20.5 L16.7 19.7 A1.65 1.65 0 0 0 15 19.4 A1.65 1.65 0 0 0 13.7 20.6 L13.5 22 H10.5 L10.3 20.6 A1.65 1.65 0 0 0 9 19.4 A1.65 1.65 0 0 0 7.3 19.7 L6 20.5 A2 2 0 0 1 3.5 18 L4.3 16.7 A1.65 1.65 0 0 0 4.6 15 A1.65 1.65 0 0 0 3.4 13.7 L2 13.5 V10.5 L3.4 10.3 A1.65 1.65 0 0 0 4.6 9 A1.65 1.65 0 0 0 4.3 7.3 L3.5 6 A2 2 0 0 1 6 3.5 L7.3 4.3 A1.65 1.65 0 0 0 9 4.6 A1.65 1.65 0 0 0 10.3 3.4 L10.5 2 H13.5 L13.7 3.4 A1.65 1.65 0 0 0 15 4.6 A1.65 1.65 0 0 0 16.7 4.3 L18 3.5 A2 2 0 0 1 20.5 6 L19.7 7.3 A1.65 1.65 0 0 0 19.4 9 A1.65 1.65 0 0 0 20.6 10.3 L22 10.5 V13.5 L20.6 13.7 A1.65 1.65 0 0 0 19.4 15 Z" fill="#F4EFE6"/>
</svg>''',

        "icon_periodic_modal.svg": '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#1C1B18" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
  <rect x="3" y="3" width="5" height="5" fill="#E03C31"/>
  <rect x="9.5" y="3" width="5" height="5" fill="#F5D033"/>
  <rect x="16" y="3" width="5" height="5" fill="#00F0FF"/>
  <rect x="3" y="9.5" width="5" height="5" fill="#74B743"/>
  <rect x="9.5" y="9.5" width="5" height="5" fill="#8AB8CE"/>
  <rect x="16" y="9.5" width="5" height="5" fill="#FF1E8E"/>
  <rect x="3" y="16" width="5" height="5" fill="#FF6B00"/>
  <rect x="9.5" y="16" width="5" height="5" fill="#FFEE00"/>
  <rect x="16" y="16" width="5" height="5" fill="#F4EFE6"/>
</svg>''',

        "icon_synthesizer_modal.svg": '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#1C1B18" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
  <circle cx="12" cy="12" r="3" fill="#FF1E8E"/>
  <ellipse cx="12" cy="12" rx="9" ry="3.5" transform="rotate(30 12 12)" stroke="#00F0FF"/>
  <ellipse cx="12" cy="12" rx="9" ry="3.5" transform="rotate(-30 12 12)" stroke="#FFEE00"/>
  <circle cx="19" cy="8" r="1.5" fill="#00F0FF" stroke="none"/>
  <circle cx="5" cy="8" r="1.5" fill="#FFEE00" stroke="none"/>
</svg>''',

        "icon_guided_modal.svg": '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#1C1B18" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
  <path d="M4 19.5 A2.5 2.5 0 0 1 6.5 17 H20" />
  <path d="M4 4.5 A2.5 2.5 0 0 1 6.5 2 H20 V22 H6.5 A2.5 2.5 0 0 1 4 19.5 Z" fill="#F4EFE6"/>
  <path d="M12 7 L14 12 H10 Z" fill="#F5D033"/>
  <circle cx="12" cy="15" r="1" fill="#1C1B18"/>
</svg>''',

        "icon_thermostat_dial.svg": '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#1C1B18" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
  <circle cx="12" cy="12" r="8" fill="#F4EFE6"/>
  <path d="M12 7 V12 L15 15" stroke="#E03C31"/>
  <circle cx="12" cy="12" r="1.5" fill="#1C1B18"/>
  <line x1="12" y1="2" x2="12" y2="4"/>
  <line x1="20" y1="12" x2="22" y2="12"/>
  <line x1="4" y1="12" x2="2" y2="12"/>
</svg>''',

        "icon_virtual_clock.svg": '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#1C1B18" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
  <circle cx="12" cy="13" r="8" fill="#F4EFE6"/>
  <line x1="12" y1="2" x2="12" y2="5"/>
  <line x1="10" y1="2" x2="14" y2="2"/>
  <polyline points="12 9 12 13 15 13" stroke="#74B743"/>
</svg>''',

        "icon_audio_active.svg": '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#1C1B18" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
  <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="#74B743"/>
  <path d="M15.54 8.46 a5 5 0 0 1 0 7.07"/>
  <path d="M19.07 4.93 a10 10 0 0 1 0 14.14"/>
</svg>''',

        "icon_audio_muted.svg": '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#1C1B18" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
  <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="#F4EFE6"/>
  <line x1="23" y1="9" x2="17" y2="15" stroke="#E03C31"/>
  <line x1="17" y1="9" x2="23" y2="15" stroke="#E03C31"/>
</svg>''',

        "icon_trash_empty.svg": '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#1C1B18" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
  <polyline points="3 6 5 6 21 6" />
  <path d="M19 6 L18 20 A2 2 0 0 1 16 22 H8 A2 2 0 0 1 6 20 L5 6" fill="#F4EFE6"/>
  <path d="M10 11 V17" />
  <path d="M14 11 V17" />
  <path d="M9 6 V4 A1 1 0 0 1 10 3 H14 A1 1 0 0 1 15 4 V6" fill="#F5D033"/>
</svg>''',

        "icon_restore_sparkle.svg": '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#1C1B18" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
  <path d="M12 2 L13.5 7 L18 8.5 L13.5 10 L12 15 L10.5 10 L6 8.5 L10.5 7 Z" fill="#FFEE00"/>
  <path d="M19 14 L19.8 16.5 L22 17.2 L19.8 18 L19 20.5 L18.2 18 L16 17.2 L18.2 16.5 Z" fill="#00F0FF"/>
  <path d="M6 16 L6.6 17.8 L8.5 18.5 L6.6 19.2 L6 21 L5.4 19.2 L3.5 18.5 L5.4 17.8 Z" fill="#FF1E8E"/>
</svg>''',

        "icon_status_check.svg": '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#1C1B18" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
  <circle cx="12" cy="12" r="10" fill="#74B743"/>
  <polyline points="7 12 10.5 15.5 17 9" stroke="#F4EFE6" stroke-width="2.5"/>
</svg>'''
    }

    for name, content in icons.items():
        path = os.path.join(root_ui, name)
        with open(path, "w", encoding="utf-8") as f:
            f.write(content.strip())
        print(f"[ICON UI] Creado: {path}")

def main():
    root_icons = os.path.abspath("assets/icons")
    generate_pwa_icons(os.path.join(root_icons, "pwa"))
    generate_ui_icons(os.path.join(root_icons, "ui"))
    print("--- 25 ICONOS Y ACTIVOS PWA GENERADOS EXITOSAMENTE ---")

if __name__ == '__main__':
    main()
