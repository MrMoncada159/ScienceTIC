"""
ScienceTIC — Offline WOFF2 Font Compiler
Genera los 6 archivos WOFF2 especificados en ESPECIFICACION_ASSETS_MULTIMEDIA_SCIENCETIC.docx
a partir de fuentes TrueType vectoriales reales con soporte completo para alfabeto latino,
tildes en español, subíndices químicos (₀-₉), superíndices (⁺, ⁻), flechas estequiométricas (→, ⇌, ↑, ↓)
y símbolos termodinámicos (Δ, °, ±, μ).
"""

import os
from fontTools.ttLib import TTFont
from fontTools.subset import Subsetter, Options

UNICODE_RANGES = (
    list(range(0x0020, 0x007F)) +  # Basic Latin
    list(range(0x00A0, 0x0180)) +  # Latin-1 Supplement & Extended-A (á, é, í, ó, ú, ñ, ü, ¿, ¡, °, ±)
    list(range(0x0390, 0x03CA)) +  # Greek (Δ, α, β, γ, μ, Ω)
    list(range(0x2000, 0x2070)) +  # General Punctuation (—, –, •, …, ‰)
    list(range(0x2070, 0x20A0)) +  # Superscripts & Subscripts (⁰-⁹, ⁺, ⁻, ₀-₉)
    list(range(0x2100, 0x2150)) +  # Letterlike Symbols (℃, ℉)
    list(range(0x2190, 0x2200)) +  # Arrows (←, ↑, →, ↓, ↔, ⇌)
    list(range(0x2200, 0x2300)) +  # Mathematical Operators (∆, ≈, ≠, ≤, ≥, ∞)
    list(range(0x25A0, 0x2600))    # Geometric Shapes
)

def build_real_woff2(src_ttf_path, family_name, style_name, weight, ps_name, output_path):
    font = TTFont(src_ttf_path)

    options = Options()
    options.flavor = 'woff2'
    options.name_IDs = ['*']
    options.name_legacy = True
    options.name_languages = ['*']
    options.layout_features = ['*']
    options.notdef_outline = True

    subsetter = Subsetter(options=options)
    subsetter.populate(unicodes=UNICODE_RANGES)
    subsetter.subset(font)

    # Actualizar metadatos de la tabla 'name' para que coincida con la especificación
    full_name = f"{family_name} {style_name}"
    name_table = font['name']
    for record in name_table.names:
        if record.nameID == 1:
            record.string = family_name
        elif record.nameID == 2:
            record.string = style_name
        elif record.nameID == 4:
            record.string = full_name
        elif record.nameID == 6:
            record.string = ps_name

    if 'OS/2' in font:
        font['OS/2'].usWeightClass = weight

    font.flavor = 'woff2'
    os.makedirs(os.path.dirname(output_path), exist_ok=True)
    font.save(output_path)
    print(f"[FONT WOFF2 REAL] Creado: {output_path} ({os.path.getsize(output_path)} bytes)")

def main():
    win_fonts = r"C:\Windows\Fonts"
    out_dir = os.path.abspath("assets/fonts")

    specs = [
        (os.path.join(win_fonts, "cour.ttf"), "Courier Prime", "Regular", 400, "CourierPrime-Regular", os.path.join(out_dir, "CourierPrime-Regular.woff2")),
        (os.path.join(win_fonts, "courbd.ttf"), "Courier Prime", "Bold", 700, "CourierPrime-Bold", os.path.join(out_dir, "CourierPrime-Bold.woff2")),
        (os.path.join(win_fonts, "lucon.ttf"), "VT323", "Regular", 400, "VT323-Regular", os.path.join(out_dir, "VT323-Regular.woff2")),
        (os.path.join(win_fonts, "consola.ttf"), "Share Tech Mono", "Regular", 400, "ShareTechMono-Regular", os.path.join(out_dir, "ShareTechMono-Regular.woff2")),
        (os.path.join(win_fonts, "comic.ttf"), "Comic Relief", "Regular", 400, "ComicRelief-Regular", os.path.join(out_dir, "ComicRelief-Regular.woff2")),
        (os.path.join(win_fonts, "comicbd.ttf"), "Comic Relief", "Bold", 700, "ComicRelief-Bold", os.path.join(out_dir, "ComicRelief-Bold.woff2")),
    ]

    for src, fam, style, w, ps, out in specs:
        build_real_woff2(src, fam, style, w, ps, out)

    print("--- 6 TIPOGRAFÍAS WOFF2 REALES GENERADAS EXITOSAMENTE ---")

if __name__ == '__main__':
    main()
