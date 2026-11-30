"""Recorta las fuentes de la interfaz (ADR-0020) desde google/fonts fijado por commit.

Uso: python3 scripts/design/build_fonts.py <carpeta-de-descargas>
Necesita fonttools y brotli (pip install fonttools brotli). Verifica el SHA-256 de cada archivo
de origen, fija los ejes variables que no se usan, recorta a los glifos de MemoZi y escribe
src/ui/tema/fuentes/<id>.woff2 y public/licencias/fuentes/<id>-OFL.txt.
"""
import hashlib, json, sys, urllib.parse, urllib.request
from pathlib import Path
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

ROOT = Path(__file__).resolve().parents[2]
SPEC = json.loads((ROOT / 'design' / 'fuentes' / 'fuentes.json').read_text())
OUT = ROOT / 'src' / 'ui' / 'tema' / 'fuentes'
LIC = ROOT / 'public' / 'licencias' / 'fuentes'

# Texto de la interfaz en español y pinyin con tonos, también los compuestos (ǎ ǐ ǒ ǔ ǖ ǘ ǚ ǜ).
LATINO = [
    *range(0x20, 0x7F), *range(0xA0, 0x100), *range(0x100, 0x180), *range(0x1CD, 0x1DD),
    0x300, 0x301, 0x304, 0x308, 0x30C, *range(0x2010, 0x2028), *range(0x2030, 0x203B), 0x2192, 0x2212, 0x20AC,
]


def fetch(cache: Path, path: str, sha: str) -> Path:
    target = cache / path
    if not target.exists():
        target.parent.mkdir(parents=True, exist_ok=True)
        url = f"{SPEC['repositorio']}/{SPEC['commit']}/{urllib.parse.quote(path)}"
        with urllib.request.urlopen(url, timeout=120) as r:
            target.write_bytes(r.read())
    digest = hashlib.sha256(target.read_bytes()).hexdigest()
    if digest != sha:
        sys.exit(f'SHA-256 distinto en {path}: {digest}')
    return target


def build(cache: Path) -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    LIC.mkdir(parents=True, exist_ok=True)
    for fam in SPEC['familias']:
        font = TTFont(fetch(cache, fam['ruta'], fam['sha256']))
        if fam['ejes']:
            limits = {k: tuple(v) if isinstance(v, list) else v for k, v in fam['ejes'].items()}
            font = instancer.instantiateVariableFont(font, limits)
        unicodes = LATINO if fam['glifos'] == 'latino' else [ord(c) for c in SPEC['selloTexto']]
        options = subset.Options()
        options.flavor = 'woff2'
        options.layout_features = ['kern', 'liga', 'mark', 'mkmk', 'ccmp', 'locl', 'tnum', 'lnum']
        options.name_IDs = [0, 1, 2, 3, 4, 5, 6, 13, 14]
        sub = subset.Subsetter(options)
        sub.populate(unicodes=unicodes)
        sub.subset(font)
        subset.save_font(font, str(OUT / f"{fam['id']}.woff2"), options)
        lic = fetch(cache, fam['licencia'], fam['licenciaSha256'])
        (LIC / f"{fam['id']}-OFL.txt").write_bytes(lic.read_bytes())


if __name__ == '__main__':
    build(Path(sys.argv[1]))
