#!/usr/bin/env python3
"""
LAB QUEST 2.5D — Build & Static Integrity Checker (Fase 1 + Fase 2)
Equivalente de compilación/lint para arquitectura ES Modules sin bundler.
Verifica:
1. Existencia y codificación UTF-8 de todos los módulos HTML, CSS, JS y los 8 documentos en docs/.
2. Ausencia de archivos de documentación duplicados sueltos en la raíz del proyecto.
3. Resolución estática de todos los imports ES Modules (`import ... from '...'`).
4. Presencia exacta de los 12 colores canónicos de la Biblia Neo-Vintage Arcade Ink en tokens.css y defaults.js.
5. Cuarentena intacta del prototipo heredado (SHA-256 sin cambios).
6. Ausencia de marcas registradas prohibidas en los textos de interfaz de LAB QUEST 2.5D.
"""

import hashlib
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

REQUIRED_FILES = [
    'README.md',
    'index.html',
    'tests.html',
    'manifest.webmanifest',
    'sw.js',
    'styles/tokens.css',
    'styles/base.css',
    'styles/layout.css',
    'styles/components.css',
    'src/main.js',
    'src/app.js',
    'src/api/client.js',
    'src/config/defaults.js',
    'src/i18n/messages.js',
    'src/persistence/storage.js',
    'src/errors/errorBoundary.js',
    'src/state/labModel.js',
    'src/state/store.js',
    'src/state/virtualClock.js',
    'src/chemistry/index.js',
    'src/chemistry/elementsData.js',
    'src/chemistry/synthesizerEngine.js',
    'src/chemistry/masterCatalogData.js',
    'src/chemistry/catalogSchema.js',
    'src/chemistry/catalogData.js',
    'src/chemistry/catalogService.js',
    'src/chemistry/formulaUtils.js',
    'src/chemistry/reactionSchema.js',
    'src/chemistry/reactionData.js',
    'src/chemistry/reactionEngine.js',
    'src/chemistry/unitSystem.js',
    'src/chemistry/temperatureModel.js',
    'src/chemistry/indicatorData.js',
    'src/chemistry/phEngine.js',
    'src/chemistry/solubilityEngine.js',
    'src/chemistry/flameEmissionData.js',
    'src/chemistry/gasTestingData.js',
    'src/chemistry/guidedExperimentsData.js',
    'src/lab/index.js',
    'src/lab/beakerRestore.js',
    'src/lab/soundEffects.js',
    'src/lab/instrumentRegistry.js',
    'src/plugins/index.js',
    'src/plugins/pluginManager.js',
    'src/plugins/equationBalancerPlugin.js',
    'src/plugins/equationBalancerToolPlugin.js',
    'src/plugins/periodicTablePlugin.js',
    'src/plugins/titrationPlugin.js',
    'src/plugins/saltAnalysisPlugin.js',
    'src/plugins/diagnosticPlugin.js',
    'src/tools/index.js',
    'src/tools/periodicTableData.js',
    'src/tools/equationSolver.js',
    'src/tools/titrationEngine.js',
    'src/tools/saltAnalysisEngine.js',
    'src/storage/index.js',
    'src/storage/experimentSchema.js',
    'src/storage/experimentStorage.js',
    'src/storage/preferencesStorage.js',
    'src/visuals/stage25d.js',
    'src/visuals/labCanvasRenderer.js',
    'src/visuals/inkArt.js',
    'src/visuals/reactionVisuals.js',
    'src/visuals/gameFeel.js',
    'src/ui/components.js',
    'src/ui/views.js',
    'src/ui/modals.js',
    'src/ui/juice.js',
    'src/tests/testSuites.js',
    'docs/PROJECT_STATUS.md',
    'docs/ARCHITECTURE.md',
    'docs/REQUIREMENTS.md',
    'docs/ROADMAP.md',
    'docs/CHANGELOG.md',
    'docs/MODULES.md',
    'docs/TESTING.md',
    'docs/DECISIONS.md',
]

FORBIDDEN_ROOT_DOCS = [
    'PROJECT_STATUS.md',
    'ARCHITECTURE.md',
    'REQUIREMENTS.md',
    'ROADMAP.md',
    'CHANGELOG.md',
    'MODULES.md',
    'TESTING.md',
    'DECISIONS.md',
]

CANONICAL_HEX_COLORS = [
    '#1C1B18',
    '#F4EFE6',
    '#F5D033',
    '#E03C31',
    '#8AB8CE',
    '#74B743',
    '#12092B',
    '#1F1147',
    '#FF1E8E',
    '#00F0FF',
    '#FF6B00',
    '#FFEE00',
]

IMPORT_REGEX = re.compile(r"""(?:import|export)\s+(?:[\s\S]*?\s+from\s+)?['"](\.[^'"]+)['"]""")
LEGACY_SHA_PREFIXES = ('3F6A03D60D2B5FA8', '9B8463CD0946C874')


def main() -> int:
    errors = []

    # 1. Verificar archivos requeridos y lectura UTF-8
    for rel in REQUIRED_FILES:
        p = ROOT / rel
        if not p.is_file():
            errors.append(f'Falta archivo obligatorio: {rel}')
            continue
        try:
            content = p.read_text(encoding='utf-8')
            if len(content.strip()) == 0:
                errors.append(f'Archivo vacío: {rel}')
        except Exception as exc:
            errors.append(f'Error de codificación UTF-8 en {rel}: {exc}')

    # 2. Verificar que no existan duplicados de documentación en la raíz
    for doc_name in FORBIDDEN_ROOT_DOCS:
        if (ROOT / doc_name).exists():
            errors.append(f'Documento duplicado suelto en la raíz (debe residir solo en docs/): {doc_name}')

    # 3. Verificar grafo de importaciones ES Modules
    js_files = list((ROOT / 'src').rglob('*.js'))
    for js_file in js_files:
        text = js_file.read_text(encoding='utf-8')
        for match in IMPORT_REGEX.finditer(text):
            spec = match.group(1)
            resolved = (js_file.parent / spec).resolve()
            if not resolved.is_file():
                errors.append(f'Import roto en {js_file.relative_to(ROOT)}: "{spec}" -> no existe {resolved}')

    # 4. Verificar los 12 colores exactos de la paleta Neo-Vintage Arcade Ink
    tokens_text = (ROOT / 'styles/tokens.css').read_text(encoding='utf-8').upper()
    defaults_text = (ROOT / 'src/config/defaults.js').read_text(encoding='utf-8').upper()
    for hex_code in CANONICAL_HEX_COLORS:
        if hex_code not in tokens_text:
            errors.append(f'Falta color canónico {hex_code} en styles/tokens.css')
        if hex_code not in defaults_text:
            errors.append(f'Falta color canónico {hex_code} en src/config/defaults.js')

    # 5. Verificar prototipo en cuarentena si existe en el directorio raíz
    legacy_files = list(ROOT.glob('unreal_chemist_web_simulador*.html')) + list(ROOT.glob('simulador.html'))
    legacy_status = 'repositorio limpio sin prototipo legado'
    if legacy_files:
        digest = hashlib.sha256(legacy_files[0].read_bytes()).hexdigest().upper()
        if not any(digest.startswith(prefix) for prefix in LEGACY_SHA_PREFIXES):
            errors.append(f'El prototipo en cuarentena fue modificado (SHA actual: {digest[:16]}).')
        else:
            legacy_status = 'prototipo en cuarentena intacto'

    # 6. Verificar que la nueva UI no expone marcas de terceros
    ui_check_files = [
        ROOT / 'index.html',
        ROOT / 'src/config/defaults.js',
        ROOT / 'src/i18n/messages.js',
        ROOT / 'src/ui/components.js',
        ROOT / 'src/ui/views.js',
        ROOT / 'src/ui/modals.js',
        ROOT / 'src/visuals/stage25d.js',
        ROOT / 'src/visuals/inkArt.js',
    ]
    forbidden_ui_terms = ['unreal chemist', 'snoopy', 'charlie brown', 'peanuts']
    for fpath in ui_check_files:
        if fpath.is_file():
            low = fpath.read_text(encoding='utf-8').lower()
            for term in forbidden_ui_terms:
                if term in low:
                    errors.append(f'Término de marca prohibido "{term}" detectado en {fpath.relative_to(ROOT)}')

    if errors:
        print('CHECK_BUILD: FAIL')
        for e in errors:
            print(f'  - {e}')
        return 1

    print(
        f'CHECK_BUILD: PASS ({len(REQUIRED_FILES)} archivos verificados, {len(js_files)} módulos ES válidos, '
        f'{len(CANONICAL_HEX_COLORS)} colores canónicos verificados, sin duplicados en raíz, {legacy_status})'
    )
    return 0


if __name__ == '__main__':
    sys.exit(main())
