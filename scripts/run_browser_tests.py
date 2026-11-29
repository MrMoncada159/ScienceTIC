#!/usr/bin/env python3
"""
LAB QUEST 2.5D — Automated Browser Test Runner via Headless Microsoft Edge
Levanta un servidor HTTP efímero, ejecuta `tests.html` en resoluciones de
escritorio (1280x800) y móvil (390x844), extrae el DOM resultante y verifica
que todas las pruebas pasen con 0 errores de runtime.
"""

import http.server
import os
import re
import socket
import subprocess
import sys
import threading
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
EDGE_PATHS = [
    Path(os.environ.get('ProgramFiles(x86)', r'C:\Program Files (x86)')) / r'Microsoft\Edge\Application\msedge.exe',
    Path(os.environ.get('ProgramFiles', r'C:\Program Files')) / r'Microsoft\Edge\Application\msedge.exe',
]


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    extensions_map = {
        **http.server.SimpleHTTPRequestHandler.extensions_map,
        '.js': 'text/javascript; charset=utf-8',
        '.mjs': 'text/javascript; charset=utf-8',
        '.css': 'text/css; charset=utf-8',
        '.html': 'text/html; charset=utf-8',
        '.json': 'application/json; charset=utf-8',
        '.webmanifest': 'application/manifest+json; charset=utf-8',
        '.svg': 'image/svg+xml',
        '.woff2': 'font/woff2',
        '.mp3': 'audio/mpeg',
        '.png': 'image/png',
        '.ico': 'image/x-icon',
    }

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def log_message(self, format, *args):
        pass


def find_edge() -> Path:
    for p in EDGE_PATHS:
        if p.is_file():
            return p
    raise FileNotFoundError('No se encontró Microsoft Edge (msedge.exe).')


def get_free_port() -> int:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        s.bind(('127.0.0.1', 0))
        return s.getsockname()[1]


def build_viewport_flags(width: int, height: int) -> list[str]:
    flags = [f'--window-size={width},{height}', '--force-device-scale-factor=1']
    if width < 500:
        # En Windows, las ventanas top-level tienen un ancho mínimo de SO (~500px);
        # usar --enable-viewport y --autoplay-policy o emulación para respetar 390px
        flags.append('--enable-viewport')
    return flags


import tempfile

def run_dom_dump(edge_bin: Path, url: str, width: int, height: int) -> str:
    for attempt in range(2):
        with tempfile.TemporaryDirectory(prefix='sciencetic_edge_') as profile_dir:
            cmd = [
                str(edge_bin),
                '--headless=new',
                '--disable-gpu',
                '--no-first-run',
                '--no-default-browser-check',
                f'--user-data-dir={profile_dir}',
                *build_viewport_flags(width, height),
                '--virtual-time-budget=60000',
                '--dump-dom',
                url,
            ]
            proc = subprocess.run(cmd, capture_output=True, text=True, encoding='utf-8', errors='replace', timeout=90)
            if 'data-status="RUNNING"' not in proc.stdout or attempt == 1:
                return proc.stdout
    return ''


def capture_screenshot(edge_bin: Path, url: str, width: int, height: int, out_path: Path):
    abs_out = out_path.resolve()
    with tempfile.TemporaryDirectory(prefix='sciencetic_shot_') as profile_dir:
        cmd = [
            str(edge_bin),
            '--headless=new',
            '--disable-gpu',
            '--hide-scrollbars',
            '--no-first-run',
            '--no-default-browser-check',
            f'--user-data-dir={profile_dir}',
            *build_viewport_flags(width, height),
            '--virtual-time-budget=450',
            f'--screenshot={abs_out}',
            url,
        ]
        subprocess.run(cmd, capture_output=True, timeout=45)


def main() -> int:
    if hasattr(sys.stdout, 'reconfigure'):
        try:
            sys.stdout.reconfigure(encoding='utf-8', errors='replace')
        except Exception:
            pass

    edge_bin = find_edge()
    port = get_free_port()
    server = http.server.ThreadingHTTPServer(('127.0.0.1', port), QuietHandler)
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()

    try:
        viewports = [
            ('Desktop 1280x800', 1280, 800),
            ('Mobile 390x844', 390, 844),
        ]
        all_ok = True

        for label, w, h in viewports:
            test_url = f'http://127.0.0.1:{port}/tests.html'
            dom = run_dom_dump(edge_bin, test_url, w, h)
            summary_match = re.search(r'<p id="test-summary" data-status="([^"]+)">([^<]+)</p>', dom)
            if not summary_match:
                print(f'[{label}] FAIL: No se encontró #test-summary en el DOM renderizado.')
                all_ok = False
                continue

            status, summary_text = summary_match.group(1), summary_match.group(2)
            print(f'[{label}] {summary_text}')
            ul_match = re.search(r'<ul class="feature-list" id="test-results-list">(.*?)</ul>', dom, re.S)
            ul_body = ul_match.group(1) if ul_match else ''
            for item in re.finditer(r'<li class="feature-item" data-test-status="([^"]+)">\s*<span>(.*?)</span>', ul_body, re.S):
                clean_line = re.sub(r'<[^>]+>', '', item.group(2)).strip()
                print(f'   {clean_line}')

            if status != 'PASS':
                all_ok = False

        # Capturas opcionales si se pasa directorio de salida por argumento
        if len(sys.argv) > 1:
            out_dir = Path(sys.argv[1]).resolve()
            out_dir.mkdir(parents=True, exist_ok=True)
            capture_screenshot(edge_bin, f'http://127.0.0.1:{port}/index.html#catalog', 1280, 800, out_dir / 'phase3_desktop_catalog.png')
            capture_screenshot(edge_bin, f'http://127.0.0.1:{port}/index.html#catalog', 390, 844, out_dir / 'phase3_mobile_catalog.png')
            capture_screenshot(edge_bin, f'http://127.0.0.1:{port}/index.html#lab', 1280, 800, out_dir / 'phase2_desktop_lab.png')
            print(f'Capturas guardadas en: {out_dir}')

        return 0 if all_ok else 1
    finally:
        server.shutdown()


if __name__ == '__main__':
    sys.exit(main())
