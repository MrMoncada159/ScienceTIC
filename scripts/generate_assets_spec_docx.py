#!/usr/bin/env python3
"""
ScienceTIC — Generador de la Estructura de Assets y Especificación Maestra Word (.docx)
Crea las carpetas en assets/ y compila el documento Word exhaustivo con tablas profesionales,
especificaciones de formato, duración, paleta, módulos y disparadores para cada archivo.
"""

import os
from pathlib import Path
import docx
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_ALIGN_VERTICAL
from docx.oxml import OxmlElement, parse_xml
from docx.oxml.ns import nsdecls, qn

ROOT = Path(__file__).resolve().parent.parent

# 1. Definición de Carpetas a Crear
DIRECTORIES = [
    ROOT / 'assets',
    ROOT / 'assets' / 'audio',
    ROOT / 'assets' / 'audio' / 'sfx_reactions',
    ROOT / 'assets' / 'audio' / 'sfx_ui',
    ROOT / 'assets' / 'audio' / 'sfx_tools',
    ROOT / 'assets' / 'images',
    ROOT / 'assets' / 'images' / 'branding',
    ROOT / 'assets' / 'images' / 'instruments',
    ROOT / 'assets' / 'images' / 'textures',
    ROOT / 'assets' / 'icons',
    ROOT / 'assets' / 'icons' / 'pwa',
    ROOT / 'assets' / 'icons' / 'ui',
    ROOT / 'assets' / 'fonts',
]

def set_cell_background(cell, hex_color):
    """Aplica sombreado de fondo XML a una celda de tabla en Word."""
    tc_pr = cell._tc.get_or_add_tcPr()
    shd = parse_xml(f'<w:shd {nsdecls("w")} w:fill="{hex_color}"/>')
    tc_pr.append(shd)

def set_cell_margins(cell, top=100, bottom=100, left=150, right=150):
    """Aplica márgenes internos en dxa (1 pt = 20 dxa)."""
    tc_pr = cell._tc.get_or_add_tcPr()
    tc_mar = parse_xml(
        f'<w:tcMar {nsdecls("w")}>'
        f'<w:top w:w="{top}" w:type="dxa"/>'
        f'<w:bottom w:w="{bottom}" w:type="dxa"/>'
        f'<w:left w:w="{left}" w:type="dxa"/>'
        f'<w:right w:w="{right}" w:type="dxa"/>'
        f'</w:tcMar>'
    )
    tc_pr.append(tc_mar)

def set_table_borders(table, color="1C1B18", sz="4"):
    """Aplica bordes finos entintados a una tabla en Word."""
    tbl_pr = table._tbl.tblPr
    borders = parse_xml(
        f'<w:tblBorders {nsdecls("w")}>'
        f'<w:top w:val="single" w:sz="{sz}" w:space="0" w:color="{color}"/>'
        f'<w:bottom w:val="single" w:sz="{sz}" w:space="0" w:color="{color}"/>'
        f'<w:insideH w:val="single" w:sz="{sz}" w:space="0" w:color="E0DDD5"/>'
        f'<w:insideV w:val="none"/>'
        f'<w:left w:val="none"/>'
        f'<w:right w:val="none"/>'
        f'</w:tblBorders>'
    )
    tbl_pr.append(borders)

def style_row_header(row, col_widths, hex_bg="1C1B18", text_color=(244, 239, 230)):
    """Aplica estilo de cabecera a una fila de tabla."""
    for i, cell in enumerate(row.cells):
        set_cell_background(cell, hex_bg)
        set_cell_margins(cell, top=120, bottom=120, left=140, right=140)
        cell.width = Inches(col_widths[i])
        for p in cell.paragraphs:
            p.alignment = WD_ALIGN_PARAGRAPH.LEFT
            for run in p.runs:
                run.font.bold = True
                run.font.name = 'Segoe UI'
                run.font.size = Pt(9.5)
                run.font.color.rgb = RGBColor(*text_color)

def style_data_row(row, col_widths, is_even=False):
    """Aplica estilo de datos a una fila de tabla con cebra."""
    bg_color = "F4EFE6" if is_even else "FFFFFF"
    for i, cell in enumerate(row.cells):
        set_cell_background(cell, bg_color)
        set_cell_margins(cell, top=80, bottom=80, left=140, right=140)
        cell.width = Inches(col_widths[i])
        cell.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
        for p in cell.paragraphs:
            for run in p.runs:
                run.font.name = 'Segoe UI'
                run.font.size = Pt(8.5)
                run.font.color.rgb = RGBColor(28, 27, 24)

def build_docx(output_path: Path):
    doc = docx.Document()

    # Configuración de márgenes
    sections = doc.sections
    for section in sections:
        section.top_margin = Inches(0.8)
        section.bottom_margin = Inches(0.8)
        section.left_margin = Inches(0.8)
        section.right_margin = Inches(0.8)

    # Encabezado de página
    header = doc.sections[0].header
    hp = header.paragraphs[0]
    hp.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    hrun = hp.add_run("ScienceTIC 2.5D — Especificación Maestra de Assets Multimedia")
    hrun.font.name = 'Segoe UI'
    hrun.font.size = Pt(8)
    hrun.font.color.rgb = RGBColor(138, 184, 206)

    # Pie de página
    footer = doc.sections[0].footer
    fp = footer.paragraphs[0]
    fp.alignment = WD_ALIGN_PARAGRAPH.CENTER
    frun = fp.add_run("Documento Oficial de Especificación de Assets • Versión 1.2.0 • Confidencial / Uso Interno")
    frun.font.name = 'Segoe UI'
    frun.font.size = Pt(8)
    frun.font.color.rgb = RGBColor(120, 115, 105)

    # Título Principal
    title_p = doc.add_paragraph()
    title_p.paragraph_format.space_before = Pt(0)
    title_p.paragraph_format.space_after = Pt(4)
    run_title = title_p.add_run("ScienceTIC — ESPECIFICACIÓN MAESTRA DE ASSETS MULTIMEDIA Y GRÁFICOS")
    run_title.font.name = 'Segoe UI'
    run_title.font.size = Pt(20)
    run_title.font.bold = True
    run_title.font.color.rgb = RGBColor(28, 27, 24)

    # Subtítulo
    sub_p = doc.add_paragraph()
    sub_p.paragraph_format.space_after = Pt(14)
    run_sub = sub_p.add_run("Catálogo Exhaustivo de Archivos de Audio, Gráficos, Iconografía y Tipografías para Producción")
    run_sub.font.name = 'Segoe UI'
    run_sub.font.size = Pt(12)
    run_sub.font.italic = True
    run_sub.font.color.rgb = RGBColor(224, 60, 49)

    # Caja de Metadatos
    meta_table = doc.add_table(rows=1, cols=1)
    meta_table.alignment = WD_TABLE_ALIGNMENT.CENTER
    cell_meta = meta_table.cell(0, 0)
    set_cell_background(cell_meta, "F4EFE6")
    set_cell_margins(cell_meta, top=140, bottom=140, left=180, right=180)
    meta_p = cell_meta.paragraphs[0]
    meta_p.paragraph_format.space_after = Pt(2)
    
    r = meta_p.add_run("METADATOS DEL PROYECTO Y PARÁMETROS DE CALIDAD:\n")
    r.font.bold = True
    r.font.size = Pt(9.5)
    r.font.color.rgb = RGBColor(28, 27, 24)
    
    meta_lines = [
        ("Proyecto: ", "ScienceTIC — Simulador de Laboratorio Químico y Bioquímico 2.5D"),
        ("Versión de Referencia: ", "1.2.0-ScienceTIC (Producción Aprobada)"),
        ("Estética Canónica: ", "Neo-Vintage Arcade Ink (12 colores normalizados, tramas Ben-Day y bordes entintados)"),
        ("Arquitectura de Audio: ", "Híbrida: Archivos binarios (assets/audio/) con Fallback automático a Web Audio API procedural"),
        ("Compatibilidad Offline: ", "100 % precacheable en Service Worker (sw.js) sin dependencias de red"),
        ("Total de Archivos Especificados: ", "91 archivos individuales (32 Audio SFX, 28 Imágenes/Instrumentos, 25 Iconos/PWA, 6 Tipografías)")
    ]
    for lbl, val in meta_lines:
        p_line = cell_meta.add_paragraph()
        p_line.paragraph_format.space_after = Pt(2)
        r_lbl = p_line.add_run(lbl)
        r_lbl.font.bold = True
        r_lbl.font.size = Pt(8.5)
        r_val = p_line.add_run(val)
        r_val.font.size = Pt(8.5)

    doc.add_paragraph().paragraph_format.space_after = Pt(8)

    # --------------------------------------------------------------------------
    # SECCIÓN 1: ESTRUCTURA DE DIRECTORIOS
    # --------------------------------------------------------------------------
    h1 = doc.add_heading("1. Estructura Jerárquica de Carpetas en `assets/`", level=1)
    h1.paragraph_format.space_before = Pt(14)
    h1.paragraph_format.space_after = Pt(6)
    for run in h1.runs:
        run.font.name = 'Segoe UI'
        run.font.color.rgb = RGBColor(18, 9, 43)

    p_desc = doc.add_paragraph(
        "Para garantizar orden, modularidad y fácil localización, la carpeta `assets/` se estructura en cuatro subsistemas "
        "principales, cada uno subdividido por función operativa:"
    )
    p_desc.paragraph_format.space_after = Pt(6)

    tree_text = (
        "assets/\n"
        "├── audio/                   # Efectos de sonido (SFX) para reacciones, controles e instrumentos\n"
        "│   ├── sfx_reactions/       # Sonidos químicos: ebullición, precipitación, vertido, explosión, burbujeo\n"
        "│   ├── sfx_ui/              # Sonidos táctiles de interfaz: clics, modales, termostato, reloj, botones\n"
        "│   └── sfx_tools/           # Sonidos para minijuegos arcade, titulación y sintetizador molecular\n"
        "├── images/                  # Gráficos, identidades y elementos visuales\n"
        "│   ├── branding/            # Logotipos en diferentes versiones, fondos y banners\n"
        "│   ├── instruments/         # Ilustraciones 2.5D de instrumental de laboratorio (vaso, matraz, mechero)\n"
        "│   └── textures/            # Tramas mecánicas Ben-Day, papel crema envejecido y líneas CRT\n"
        "├── icons/                   # Iconografía de interfaz y paquetes de instalación PWA / Mobile\n"
        "│   ├── pwa/                 # Favicons multidispositivo, iconos de escritorio y pantalla de inicio móvil\n"
        "│   └── ui/                  # Iconos vectoriales de herramientas, acciones rápidas y sensores\n"
        "└── fonts/                   # Tipografías retro y de máquina de escribir para ejecución 100% offline"
    )
    p_tree = doc.add_paragraph()
    r_tree = p_tree.add_run(tree_text)
    r_tree.font.name = 'Consolas'
    r_tree.font.size = Pt(8.5)
    r_tree.font.color.rgb = RGBColor(28, 27, 24)
    p_tree.paragraph_format.space_after = Pt(14)

    # --------------------------------------------------------------------------
    # SECCIÓN 2: AUDIO (SFX)
    # --------------------------------------------------------------------------
    h2 = doc.add_heading("2. Subsistema de Audio: `assets/audio/` (32 Archivos)", level=1)
    h2.paragraph_format.space_before = Pt(16)
    h2.paragraph_format.space_after = Pt(6)
    for run in h2.runs:
        run.font.name = 'Segoe UI'
        run.font.color.rgb = RGBColor(18, 9, 43)

    p_audio_intro = doc.add_paragraph(
        "Norma de masterización de audio para ScienceTIC: Formato MP3 (estéreo a 192 kbps o 256 kbps, 44.1 kHz) "
        "con copia opcional en OGG/WAV. Normalización a -14 LUFS con picos máximos limitados a -1.0 dBFS para evitar distorsión "
        "en dispositivos móviles y altavoces integrados. En la tabla se detallan los 32 archivos requeridos:"
    )
    p_audio_intro.paragraph_format.space_after = Pt(8)

    audio_files = [
        # (Subcarpeta, Archivo, Formato, Duración, Disparador/Módulo, Descripción Sensorial)
        ("sfx_reactions", "liquid_pour_beaker.mp3", "MP3 44.1kHz", "0.8 - 1.2s", "Dosificar líquido (#lab)", "Sonido cristalino y limpio de líquido vertiéndose dentro de un vaso de vidrio pyrex."),
        ("sfx_reactions", "solid_drop_powder.mp3", "MP3 44.1kHz", "0.4 - 0.6s", "Dosificar sólido (#lab)", "Golpe suave de polvo granulado o cristales salinos cayendo al fondo del matraz."),
        ("sfx_reactions", "bubble_fizz_gentle.mp3", "MP3 44.1kHz", "1.2 - 2.0s", "Reacción efervescente suave", "Burbujeo continuo y delicado por desprendimiento de dióxido de carbono o gas leve."),
        ("sfx_reactions", "bubble_fizz_violent.mp3", "MP3 44.1kHz", "1.5 - 2.5s", "Reacción ácido-carbonato/metal", "Efervescencia rápida, intensa y rugiente con espuma activa en superficie."),
        ("sfx_reactions", "boiling_water_loop.mp3", "MP3 44.1kHz", "2.0s (loop)", "Termostato > 100 °C", "Burbujas gruesas de ebullición continua con resonancia de agua caliente."),
        ("sfx_reactions", "precipitation_settle.mp3", "MP3 44.1kHz", "0.6 - 0.9s", "Formación de precipitado", "Siseo sutil y sedimentación densa cuando se forma un precipitado insoluble (ej. PbI2)."),
        ("sfx_reactions", "neutralization_sizzle.mp3", "MP3 44.1kHz", "0.7 - 1.0s", "Neutralización ácido-base", "Chisporroteo térmico breve por liberación brusca de calor de neutralización."),
        ("sfx_reactions", "gas_pop_hydrogen.mp3", "MP3 44.1kHz", "0.3 - 0.4s", "Prueba de la astilla (H2)", "Característico 'pop' explosivo y rápido de deflagración de hidrógeno con la astilla."),
        ("sfx_reactions", "bunsen_spark_ignition.mp3", "MP3 44.1kHz", "0.4 - 0.6s", "Encender mechero Bunsen", "Chispazo mecánico de pedernal seguido de ignición de gas instantánea."),
        ("sfx_reactions", "bunsen_flame_active_loop.mp3", "MP3 44.1kHz", "2.0s (loop)", "Mechero Bunsen encendido", "Soplido suave, constante y seguro de la combustión del gas butano/propano."),
        ("sfx_reactions", "chemical_explosion_blast.mp3", "MP3 44.1kHz", "1.4 - 1.8s", "Reacción crítica / explosión", "Detonación violenta con impacto de graves estilo arcade retro y rotura de choque."),
        ("sfx_reactions", "glass_clink_soft.mp3", "MP3 44.1kHz", "0.2 - 0.4s", "Manejo de instrumentos", "Tintineo de vidrio de laboratorio fino (ej. varilla agitadora contra pared del vaso)."),
        ("sfx_reactions", "beaker_restore_chime.mp3", "MP3 44.1kHz", "1.0 - 1.4s", "Auto-restauración del vaso", "Acorde armónico de campanas sintetizadas que indica que el vaso ha sido limpiado y restaurado."),
        ("sfx_reactions", "alarm_critical_warning.mp3", "MP3 44.1kHz", "0.4 - 0.6s", "Termostato > 400 °C / Peligro", "Beep electrónico de alerta industrial advirtiendo proximidad al punto de ignición."),
        
        ("sfx_ui", "ui_button_click_arcade.mp3", "MP3 44.1kHz", "0.10 - 0.15s", "Botones principales / Navegación", "Clic mecánico tactile de pulsador arcade japonés Sanwa, nítido y de baja latencia."),
        ("sfx_ui", "ui_switch_metal_toggle.mp3", "MP3 44.1kHz", "0.12 - 0.18s", "Interruptor de audio / palancas", "Golpe metálico de conmutador de palanca industrial de dos posiciones."),
        ("sfx_ui", "ui_modal_open_tech.mp3", "MP3 44.1kHz", "0.20 - 0.25s", "Abrir Tabla / Sintetizador / Guiados", "Whoosh técnico de compresión neumática suave al desplegar tableros modales."),
        ("sfx_ui", "ui_modal_close_tap.mp3", "MP3 44.1kHz", "0.12 - 0.16s", "Cerrar modal / Esc", "Tap seco de cierre de ventana técnica sin reverberación prolongada."),
        ("sfx_ui", "ui_dial_thermostat_step.mp3", "MP3 44.1kHz", "0.06 - 0.09s", "Giro de termostato (-40 a 800 °C)", "Clic de rueda dentada analógica al rotar grados de temperatura."),
        ("sfx_ui", "ui_clock_speed_switch.mp3", "MP3 44.1kHz", "0.10 - 0.14s", "Botones de reloj (0x, 1x, 2x, 4x)", "Sonido de engranaje de reloj de precisión acelerando o desacelerando."),
        ("sfx_ui", "ui_tab_change_paper.mp3", "MP3 44.1kHz", "0.08 - 0.12s", "Pestañas catálogo / personalizadas", "Rozamiento de hoja de papel grueso de cuaderno de notas de laboratorio."),
        ("sfx_ui", "ui_dose_stepper_tick.mp3", "MP3 44.1kHz", "0.05 - 0.08s", "Incremento de dosis (1, 5, 20 mL)", "Tick seco de contador de micrométrica de dispensador automático."),
        ("sfx_ui", "ui_trash_empty_swoosh.mp3", "MP3 44.1kHz", "0.35 - 0.50s", "Botón 'Limpiar Vaso'", "Efecto de aspiración y enjuague rápido vaciando el contenedor."),

        ("sfx_tools", "arcade_game_fanfare_start.mp3", "MP3 44.1kHz", "1.0 - 1.5s", "Iniciar minijuego balanceo", "Fanfarria retro en arpegio ascendente de sintetizador FM estilo Neo-Geo."),
        ("sfx_tools", "arcade_equation_correct.mp3", "MP3 44.1kHz", "0.5 - 0.8s", "Ecuación balanceada con éxito", "Doble campana brillante en quinta justa con sensación de logro académico."),
        ("sfx_tools", "arcade_equation_wrong.mp3", "MP3 44.1kHz", "0.3 - 0.5s", "Error de balanceo estequiométrico", "Zumbador discreto de tono grave con textura de juego de los años 80."),
        ("sfx_tools", "arcade_level_victory.mp3", "MP3 44.1kHz", "1.8 - 2.4s", "Superación de desafío arcade", "Fanfarria triunfal de 8 compases con redoble y acordes triunfales."),
        ("sfx_tools", "arcade_timer_countdown_beep.mp3", "MP3 44.1kHz", "0.12 - 0.15s", "Últimos 5 segundos de reto", "Beep síncrono de cronómetro digital a 1000 Hz."),
        ("sfx_tools", "titration_single_drop.mp3", "MP3 44.1kHz", "0.15 - 0.22s", "Dosificación gota a gota bureta", "Gota única impactando en menisco de solución acuosa con tono cantarín."),
        ("sfx_tools", "titration_indicator_endpoint.mp3", "MP3 44.1kHz", "0.6 - 0.9s", "Viraje de color / neutralización", "Ding armónico cristalino al virar de transparente a rosa fenolftaleína."),
        ("sfx_tools", "salt_flame_crackle_spark.mp3", "MP3 44.1kHz", "0.8 - 1.2s", "Prueba a la llama de sales", "Chisporroteo de sales minerales sobre el hilo de platino en la llama."),
        ("sfx_tools", "synth_compound_created.mp3", "MP3 44.1kHz", "0.7 - 1.1s", "Síntesis molecular exitosa", "Acorde armónico espacial con sintetizador analógico al formar una molécula nueva.")
    ]

    audio_table = doc.add_table(rows=1, cols=6)
    audio_table.alignment = WD_TABLE_ALIGNMENT.CENTER
    set_table_borders(audio_table)

    col_widths_audio = [1.1, 1.4, 0.8, 0.7, 1.2, 1.8]
    headers_audio = ["Subcarpeta", "Nombre de Archivo", "Formato", "Duración", "Disparador / Evento", "Descripción Sensorial"]
    
    for i, h in enumerate(headers_audio):
        audio_table.cell(0, i).paragraphs[0].text = h
    style_row_header(audio_table.rows[0], col_widths_audio)

    for idx, (folder, fname, fmt, dur, disp, desc) in enumerate(audio_files):
        row = audio_table.add_row()
        row.cells[0].paragraphs[0].text = folder
        row.cells[1].paragraphs[0].text = fname
        row.cells[2].paragraphs[0].text = fmt
        row.cells[3].paragraphs[0].text = dur
        row.cells[4].paragraphs[0].text = disp
        row.cells[5].paragraphs[0].text = desc
        style_data_row(row, col_widths_audio, is_even=(idx % 2 == 1))

    doc.add_paragraph().paragraph_format.space_after = Pt(12)

    # --------------------------------------------------------------------------
    # SECCIÓN 3: IMÁGENES Y LOGOS
    # --------------------------------------------------------------------------
    h3 = doc.add_heading("3. Subsistema de Imágenes y Gráficos: `assets/images/` (28 Archivos)", level=1)
    h3.paragraph_format.space_before = Pt(16)
    h3.paragraph_format.space_after = Pt(6)
    for run in h3.runs:
        run.font.name = 'Segoe UI'
        run.font.color.rgb = RGBColor(18, 9, 43)

    p_img_intro = doc.add_paragraph(
        "Directrices de Arte para ScienceTIC: Las imágenes deben respetar la estética Neo-Vintage Arcade Ink. "
        "Líneas de contorno marcadas en carbón cálido (#1C1B18), sombras duras oblicuas, colores de relleno de la paleta canónica "
        "y tramas de semitono mecánicas. Formatos vectoriales SVG (con código optimizado SVGO) y PNG 32-bit con canal alfa. "
        "A continuación se especifican los 28 archivos que componen este catálogo:"
    )
    p_img_intro.paragraph_format.space_after = Pt(8)

    image_files = [
        # (Subcarpeta, Archivo, Formato, Dimensiones, Uso / Módulo, Descripción y Estilo Visual)
        ("branding", "logo_sciencetic_primary.svg", "SVG Vectorial", "Escalable (512x160)", "Header principal / Menú", "Logotipo completo con tipografía técnica, contorno grueso entintado y acento mostaza (#F5D033)."),
        ("branding", "logo_sciencetic_primary.png", "PNG 32-bit Alfa", "2048 x 640 px", "Prensa / Exportación HD", "Versión rasterizada de ultra alta definición sobre fondo 100% transparente."),
        ("branding", "logo_sciencetic_dark_mode.svg", "SVG Vectorial", "Escalable (512x160)", "Pantalla cósmica / Footer", "Logotipo adaptado para fondos oscuros (#12092B) con borde neón cian (#00F0FF)."),
        ("branding", "logo_sciencetic_dark_mode.png", "PNG 32-bit Alfa", "2048 x 640 px", "Splash screen / Standalone", "Rasterizado nocturno para pantallas de carga y manifiesto PWA."),
        ("branding", "logo_symbol_matraz_atom.svg", "SVG Vectorial", "Escalable (256x256)", "Favicon / Avatar / App Icon", "Isotipo oficial: Matraz cónico Erlenmeyer con núcleo atómico orbital y destello arcade."),
        ("branding", "logo_symbol_matraz_atom.png", "PNG 32-bit Alfa", "1024 x 1024 px", "Tiendas / Redes sociales", "Isotipo de alta resolución con sombreado de cómic estilo tinta china."),
        ("branding", "banner_arcade_retro_screen.png", "PNG 24-bit", "1920 x 480 px", "Cabecera del menú (#home)", "Banner panorámico con ilustración de mesa de laboratorio futurista de los 80."),

        ("instruments", "inst_beaker_250ml_empty.svg", "SVG Vectorial", "Escalable (300x400)", "Mesa de trabajo (#lab)", "Vaso de precipitados pyrex en isométrica 2.5D con graduación blanca de 50 a 250 mL."),
        ("instruments", "inst_beaker_glass_highlights.svg", "SVG Vectorial", "Escalable (300x400)", "Superposición en vaso", "Capa transparente de destellos y reflejos curvos de vidrio cilíndrico."),
        ("instruments", "inst_bunsen_burner_base.svg", "SVG Vectorial", "Escalable (200x350)", "Mesa de trabajo (#lab)", "Mechero Bunsen de fundición de hierro carbón (#1C1B18) con collarín de entrada de aire."),
        ("instruments", "inst_bunsen_flame_sheet.svg", "SVG Vectorial", "Escalable (200x250)", "Animación de llama", "Sprite vectorial de 4 estados de llama: piloto amarillo, neutra azulada, oxidante y reductora."),
        ("instruments", "inst_erlenmeyer_flask_250ml.svg", "SVG Vectorial", "Escalable (300x420)", "Titulación / Catálogo", "Matraz cónico Erlenmeyer con cuello esmerilado y líneas de nivel didácticas."),
        ("instruments", "inst_analytical_balance_case.svg", "SVG Vectorial", "Escalable (360x320)", "Balanza de precisión", "Balanza analítica digital con cámara de cristal transparente y display numérico."),
        ("instruments", "inst_digital_thermometer_pt100.svg", "SVG Vectorial", "Escalable (180x400)", "Sensor de temperatura", "Sonda metálica de acero inoxidable con cabezal indicador digital de 7 segmentos."),
        ("instruments", "inst_magnetic_stirrer_plate.svg", "SVG Vectorial", "Escalable (340x180)", "Base calefactora", "Placa calefactora de laboratorio con perillas analógicas graduadas de calor y RPM."),
        ("instruments", "inst_burette_titration_stand.svg", "SVG Vectorial", "Escalable (220x600)", "Módulo de titulación", "Bureta de vidrio de 50 mL suspendida en soporte universal con llave de teflón."),
        ("instruments", "inst_test_tubes_wooden_rack.svg", "SVG Vectorial", "Escalable (380x260)", "Marcha de sales", "Gradilla tradicional de madera entintada con 6 tubos de ensayo graduados."),
        ("instruments", "inst_pasteur_pipette_rubber.svg", "SVG Vectorial", "Escalable (120x350)", "Dosificación manual", "Pipeta cuentagotas de vidrio con pera de succión en color bermellón (#E03C31)."),
        ("instruments", "inst_chemical_spatula_steel.svg", "SVG Vectorial", "Escalable (100x380)", "Dosificación de sólidos", "Espátula doble con punta plana y acanalada para reactivos pulverulentos."),
        ("instruments", "inst_watch_glass_concave.svg", "SVG Vectorial", "Escalable (240x120)", "Pesada de sales", "Vidrio de reloj cóncavo con reflejo superior para depositar cristales químicos."),

        ("textures", "texture_vintage_cream_paper.png", "PNG Seamless", "1024 x 1024 px", "Fondo global (#F4EFE6)", "Textura continua de papel de celulosa antiguo con grano cálido sutil (tileable)."),
        ("textures", "texture_bended_halftone_dots.svg", "SVG Patrón", "Escalable (Tile 32x32)", "Sombras de modales y HUD", "Trama geométrica de puntos circulares de semitono cómic vintage (Ben-Day dots)."),
        ("textures", "texture_millimeter_grid_sheet.svg", "SVG Patrón", "Escalable (Tile 40x40)", "Mesa central / Gráficos", "Cuadrícula técnica de libreta de laboratorio con divisiones mayores y submétrizas."),
        ("textures", "texture_crt_scanlines_arcade.png", "PNG Seamless", "512 x 512 px", "Efecto filtro retro", "Líneas horizontales sutiles que emulan la fósforo-persistencia de un monitor arcade CRT."),
        ("textures", "diagram_ph_universal_scale.svg", "SVG Vectorial", "Escalable (600x120)", "Sensor pH / Telemetría", "Regleta continua de calibración cromática del indicador universal de pH (0 al 14)."),
        ("textures", "diagram_flame_spectra_guide.svg", "SVG Vectorial", "Escalable (700x200)", "Prueba a la llama", "Guía de emisión atómica cuántica de sales de Li, Na, K, Ca, Sr, Ba y Cu."),
        ("textures", "hazard_ghs_explosive.svg", "SVG Vectorial", "Escalable (150x150)", "Alertas de seguridad", "Pictograma romboidal GHS de bomba explotando en estilo entintado cómic."),
        ("textures", "hazard_ghs_corrosive.svg", "SVG Vectorial", "Escalable (150x150)", "Fichas de ácidos/bases", "Pictograma GHS de corrosión de metal y dérmica con trazo de tinta clásico.")
    ]

    img_table = doc.add_table(rows=1, cols=6)
    img_table.alignment = WD_TABLE_ALIGNMENT.CENTER
    set_table_borders(img_table)

    col_widths_img = [1.0, 1.5, 0.9, 1.0, 1.1, 1.5]
    headers_img = ["Subcarpeta", "Nombre de Archivo", "Formato", "Dimensiones", "Uso / Módulo", "Descripción y Estilo"]
    
    for i, h in enumerate(headers_img):
        img_table.cell(0, i).paragraphs[0].text = h
    style_row_header(img_table.rows[0], col_widths_img)

    for idx, (folder, fname, fmt, dims, uso, desc) in enumerate(image_files):
        row = img_table.add_row()
        row.cells[0].paragraphs[0].text = folder
        row.cells[1].paragraphs[0].text = fname
        row.cells[2].paragraphs[0].text = fmt
        row.cells[3].paragraphs[0].text = dims
        row.cells[4].paragraphs[0].text = uso
        row.cells[5].paragraphs[0].text = desc
        style_data_row(row, col_widths_img, is_even=(idx % 2 == 1))

    doc.add_paragraph().paragraph_format.space_after = Pt(12)

    # --------------------------------------------------------------------------
    # SECCIÓN 4: ICONOS Y PWA
    # --------------------------------------------------------------------------
    h4 = doc.add_heading("4. Subsistema de Iconografía y PWA: `assets/icons/` (25 Archivos)", level=1)
    h4.paragraph_format.space_before = Pt(16)
    h4.paragraph_format.space_after = Pt(6)
    for run in h4.runs:
        run.font.name = 'Segoe UI'
        run.font.color.rgb = RGBColor(18, 9, 43)

    p_ico_intro = doc.add_paragraph(
        "Iconografía del Sistema: Se divide en iconos de despliegue progresivo (PWA/Favicons para escritorio, tabletas y teléfonos) "
        "e iconos interactivos de la interfaz de usuario. Todos los iconos de interfaz deben diseñarse en un viewport base "
        "de 24x24 px (escalables por CSS a 44x44 px mínimos para garantizar accesibilidad WCAG AAA). A continuación se listan los 25 archivos:"
    )
    p_ico_intro.paragraph_format.space_after = Pt(8)

    icon_files = [
        # (Subcarpeta, Archivo, Formato, Dimensiones, Finalidad, Especificaciones Técnicas)
        ("pwa", "favicon.ico", "ICO Multi-capa", "16, 32, 48 px", "Pestaña de navegador", "Archivo binario estándar con 3 resoluciones empaquetadas para compatibilidad universal."),
        ("pwa", "favicon.svg", "SVG Vectorial", "Escalable (32x32)", "Navegadores modernos", "Vector ligero optimizado con contraste garantizado en temas claros y oscuros."),
        ("pwa", "icon-64x64.png", "PNG 32-bit", "64 x 64 px", "Marcadores / Atajos", "Icono compacto con isotipo entintado y fondo crema (#F4EFE6)."),
        ("pwa", "icon-192x192.png", "PNG 32-bit", "192 x 192 px", "Manifiesto PWA Android", "Icono estándar de instalación móvil para manifest.webmanifest."),
        ("pwa", "icon-512x512.png", "PNG 32-bit", "512 x 512 px", "Manifiesto PWA HD", "Icono principal de alta densidad para pantalla de bienvenida e instalación."),
        ("pwa", "icon-maskable-192.png", "PNG 32-bit", "192 x 192 px", "Android Adaptive Icon", "Icono con un 15% de margen de seguridad para recortes circulares o cuadrados."),
        ("pwa", "icon-maskable-512.png", "PNG 32-bit", "512 x 512 px", "Android Adaptive HD", "Icono maskable de alta densidad según especificación W3C Web App Manifest."),
        ("pwa", "apple-touch-icon.png", "PNG 32-bit", "180 x 180 px", "iOS Safari Web Clip", "Icono cuadrado sin canal alfa (fondo sólido #12092B) para dispositivos Apple."),

        ("ui", "icon_nav_home.svg", "SVG Monocromo", "24 x 24 px", "Navegación (Alt+1)", "Icono de portal / casa con chimenea de laboratorio entintado."),
        ("ui", "icon_nav_lab.svg", "SVG Monocromo", "24 x 24 px", "Laboratorio (Alt+2)", "Icono de matraz con efervescencia y soporte de trípode."),
        ("ui", "icon_nav_catalog.svg", "SVG Monocromo", "24 x 24 px", "Catálogo (Alt+3)", "Icono de libro de fórmulas químicas abierto con tabla periódica."),
        ("ui", "icon_nav_tools.svg", "SVG Monocromo", "24 x 24 px", "Herramientas (Alt+4)", "Icono de palanca arcade combinada con átomo de Bohr."),
        ("ui", "icon_nav_saved.svg", "SVG Monocromo", "24 x 24 px", "Bitácora (Alt+5)", "Icono de cuaderno de anillas con marcador y pluma de tinta."),
        ("ui", "icon_nav_help.svg", "SVG Monocromo", "24 x 24 px", "Ayuda (Alt+6)", "Icono de paleta de pintor y signo de interrogación técnico."),
        ("ui", "icon_nav_settings.svg", "SVG Monocromo", "24 x 24 px", "Ajustes (Alt+7)", "Icono de engranaje mecánico con perno central entintado."),
        ("ui", "icon_periodic_modal.svg", "SVG Monocromo", "24 x 24 px", "Acción rápida Lab", "Icono de cuadrícula de elementos periódicos en 3x3 celdas."),
        ("ui", "icon_synthesizer_modal.svg", "SVG Monocromo", "24 x 24 px", "Acción rápida Lab", "Icono de tres orbitales atómicos convergiendo en un enlace químico."),
        ("ui", "icon_guided_modal.svg", "SVG Monocromo", "24 x 24 px", "Acción rápida Lab", "Icono de manual con pluma y matraz estilizado."),
        ("ui", "icon_thermostat_dial.svg", "SVG Monocromo", "24 x 24 px", "Control térmico", "Icono de termómetro circular con arco de grados graduado."),
        ("ui", "icon_virtual_clock.svg", "SVG Monocromo", "24 x 24 px", "Reloj virtual", "Icono de cronómetro mecánico con botón superior y manecilla."),
        ("ui", "icon_audio_active.svg", "SVG Monocromo", "24 x 24 px", "Sonido Habilitado", "Altavoz clásico emitiendo tres ondas de sonido concéntricas."),
        ("ui", "icon_audio_muted.svg", "SVG Monocromo", "24 x 24 px", "Sonido Silenciado", "Altavoz con barra diagonal de cancelación en bermellón (#E03C31)."),
        ("ui", "icon_trash_empty.svg", "SVG Monocromo", "24 x 24 px", "Limpieza de vaso", "Cubo de residuos de laboratorio con tapa levantada."),
        ("ui", "icon_restore_sparkle.svg", "SVG Monocromo", "24 x 24 px", "Auto-restauración", "Matraz limpio emitiendo cuatro destellos estelares arcade."),
        ("ui", "icon_status_check.svg", "SVG Monocromo", "24 x 24 px", "Validación estricta", "Sello de tinta con tilde de verificación técnica aprobada.")
    ]

    ico_table = doc.add_table(rows=1, cols=6)
    ico_table.alignment = WD_TABLE_ALIGNMENT.CENTER
    set_table_borders(ico_table)

    col_widths_ico = [0.9, 1.5, 0.9, 1.0, 1.2, 1.5]
    headers_ico = ["Subcarpeta", "Nombre de Archivo", "Formato", "Dimensiones", "Finalidad", "Especificaciones"]
    
    for i, h in enumerate(headers_ico):
        ico_table.cell(0, i).paragraphs[0].text = h
    style_row_header(ico_table.rows[0], col_widths_ico)

    for idx, (folder, fname, fmt, dims, fin, esp) in enumerate(icon_files):
        row = ico_table.add_row()
        row.cells[0].paragraphs[0].text = folder
        row.cells[1].paragraphs[0].text = fname
        row.cells[2].paragraphs[0].text = fmt
        row.cells[3].paragraphs[0].text = dims
        row.cells[4].paragraphs[0].text = fin
        row.cells[5].paragraphs[0].text = esp
        style_data_row(row, col_widths_ico, is_even=(idx % 2 == 1))

    doc.add_paragraph().paragraph_format.space_after = Pt(12)

    # --------------------------------------------------------------------------
    # SECCIÓN 5: FUENTES
    # --------------------------------------------------------------------------
    h5 = doc.add_heading("5. Subsistema Tipográfico Offline: `assets/fonts/` (6 Archivos)", level=1)
    h5.paragraph_format.space_before = Pt(16)
    h5.paragraph_format.space_after = Pt(6)
    for run in h5.runs:
        run.font.name = 'Segoe UI'
        run.font.color.rgb = RGBColor(18, 9, 43)

    p_fnt_intro = doc.add_paragraph(
        "Políticas de Tipografía Local: Para mantener la autonomía 100% offline (sin llamadas a Google Fonts u otros CDN externos), "
        "los archivos tipográficos se empaquetan en formato ultra-comprimido WOFF2 con set de caracteres latinos completos "
        "(incluyendo acentos, subíndices químicos y caracteres de flecha estequiométrica). A continuación se especifican los 6 archivos:"
    )
    p_fnt_intro.paragraph_format.space_after = Pt(8)

    font_files = [
        # (Familia, Archivo, Formato, Peso / Estilo, Fallback de Sistema, Uso en la Aplicación)
        ("Courier Prime", "CourierPrime-Regular.woff2", "WOFF2", "Regular (400)", "monospace, 'Courier New'", "Cuerpo de fichas técnicas, balances estequiométricos y tablas de sustancias."),
        ("Courier Prime", "CourierPrime-Bold.woff2", "WOFF2", "Bold (700)", "monospace, 'Courier New'", "Encabezados de modales técnicos, fórmulas de productos y botones de acción."),
        ("VT323", "VT323-Regular.woff2", "WOFF2", "Regular (400 Pixel)", "'Lucida Console', monospace", "Display numérico de telemetría, cronómetro de reloj virtual y puntaje de minijuegos."),
        ("Share Tech Mono", "ShareTechMono-Regular.woff2", "WOFF2", "Regular (400)", "'Trebuchet MS', sans-serif", "Títulos del panel HUD, etiquetas de dosificación y selectores de escala."),
        ("Comic Relief / Ink", "ComicRelief-Regular.woff2", "WOFF2", "Regular (400)", "sans-serif", "Avisos didácticos, notas de advertencia pedagógica y bocadillos de ayuda."),
        ("Comic Relief / Ink", "ComicRelief-Bold.woff2", "WOFF2", "Bold (700)", "sans-serif", "Etiquetas de peligro químico y títulos de experimentos guiados.")
    ]

    fnt_table = doc.add_table(rows=1, cols=6)
    fnt_table.alignment = WD_TABLE_ALIGNMENT.CENTER
    set_table_borders(fnt_table)

    col_widths_fnt = [1.2, 1.6, 0.7, 1.0, 1.1, 1.4]
    headers_fnt = ["Familia", "Nombre de Archivo", "Formato", "Peso / Estilo", "Fallback", "Uso Previsto"]
    
    for i, h in enumerate(headers_fnt):
        fnt_table.cell(0, i).paragraphs[0].text = h
    style_row_header(fnt_table.rows[0], col_widths_fnt)

    for idx, (fam, fname, fmt, peso, fall, uso) in enumerate(font_files):
        row = fnt_table.add_row()
        row.cells[0].paragraphs[0].text = fam
        row.cells[1].paragraphs[0].text = fname
        row.cells[2].paragraphs[0].text = fmt
        row.cells[3].paragraphs[0].text = peso
        row.cells[4].paragraphs[0].text = fall
        row.cells[5].paragraphs[0].text = uso
        style_data_row(row, col_widths_fnt, is_even=(idx % 2 == 1))

    doc.add_paragraph().paragraph_format.space_after = Pt(14)

    # --------------------------------------------------------------------------
    # SECCIÓN 6: GUÍA TÉCNICA DE INTEGRACIÓN Y DESPLIEGUE
    # --------------------------------------------------------------------------
    h6 = doc.add_heading("6. Guía Técnica de Integración, Normalización y Service Worker", level=1)
    h6.paragraph_format.space_before = Pt(16)
    h6.paragraph_format.space_after = Pt(6)
    for run in h6.runs:
        run.font.name = 'Segoe UI'
        run.font.color.rgb = RGBColor(18, 9, 43)

    guide_steps = [
        ("A. Flujo de Carga de Audio en JavaScript: ", 
         "El módulo `src/lab/soundEffects.js` debe verificar primero la presencia del archivo de audio con un `Audio()` pre-cargado. "
         "Si el archivo no está presente o el navegador bloquea la reproducción binaria, conmuta de forma transparente e instantánea "
         "al motor de síntesis de osciladores Web Audio API, manteniendo el 100% de la funcionalidad sonora sin interrupciones."),
        ("B. Precaché del Service Worker (`sw.js`): ",
         "Los 25 iconos y los 8 archivos de sonido esenciales deben agregarse al array `PRECACHE_ASSETS` en `sw.js` con rutas relativas "
         "(`./assets/audio/...`, `./assets/icons/...`), garantizando que la aplicación continúe sonando y luciendo completa sin conexión a internet."),
        ("C. Optimización y Normalización de Archivos: ",
         "Para audio: 44.1 kHz, CBR o VBR 192 kbps, canales mono o estéreo equilibrado, normalizado a -14 LUFS con True Peak a -1.0 dB. "
         "Para gráficos SVG: pasar por optimizador SVGO eliminando metadatos de Illustrator o Inkscape sin suprimir viewbox. "
         "Para gráficos PNG: compresión lossless mediante oxipng o TinyPNG para mantener tamaños < 150 KB por ilustración.")
    ]
    for tit, desc in guide_steps:
        p_step = doc.add_paragraph()
        p_step.paragraph_format.space_after = Pt(4)
        r_t = p_step.add_run(tit)
        r_t.font.bold = True
        r_t.font.size = Pt(9.5)
        r_t.font.color.rgb = RGBColor(28, 27, 24)
        r_d = p_step.add_run(desc)
        r_d.font.size = Pt(9.0)

    # Guardar documento
    doc.save(str(output_path))
    print(f"Documento Word guardado exitosamente en: {output_path}")

def main():
    # 1. Crear directorios
    for directory in DIRECTORIES:
        directory.mkdir(parents=True, exist_ok=True)
        # Crear un archivo de referencia en cada subdirectorio
        readme_file = directory / ".gitkeep"
        if not readme_file.exists():
            readme_file.write_text("# Placeholder de carpeta de assets\n", encoding="utf-8")
        print(f"Directorio asegurado: {directory.relative_to(ROOT)}")

    # 2. Generar el documento Word en assets/ y en docs/
    word_output_assets = ROOT / "assets" / "ESPECIFICACION_ASSETS_MULTIMEDIA_SCIENCETIC.docx"
    word_output_docs = ROOT / "docs" / "ESPECIFICACION_ASSETS_MULTIMEDIA_SCIENCETIC.docx"

    build_docx(word_output_assets)
    build_docx(word_output_docs)

if __name__ == '__main__':
    main()
