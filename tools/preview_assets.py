"""Écrit build/assets.json (pixels RGB des images de assets/) pour tools/preview.js,
puis, avec --sheet <dossier>, assemble les PPM du dossier en une planche PNG agrandie."""
import glob, json, os, sys
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def dump():
    out = {}
    for f in glob.glob(os.path.join(ROOT, 'assets', '*.png')):
        im = Image.open(f).convert('RGB')
        out[os.path.splitext(os.path.basename(f))[0]] = {'w': im.width, 'h': im.height, 'data': [c for p in im.getdata() for c in p]}
    os.makedirs(os.path.join(ROOT, 'build'), exist_ok=True)
    json.dump(out, open(os.path.join(ROOT, 'build', 'assets.json'), 'w'))


def sheet(folder, cols=3, k=2):
    files = sorted(glob.glob(os.path.join(folder, '*.ppm')), key=lambda f: float(os.path.basename(f)[1:-4]))
    ims = [Image.open(f).resize((320 * k, 180 * k), Image.NEAREST) for f in files]
    rows = (len(ims) + cols - 1) // cols
    s = Image.new('RGB', (cols * 320 * k + (cols - 1) * 6, rows * 180 * k + (rows - 1) * 6), (60, 60, 60))
    for i, im in enumerate(ims):
        s.paste(im, ((i % cols) * (320 * k + 6), (i // cols) * (180 * k + 6)))
    s.save(os.path.join(folder, 'sheet.png'))
    print(os.path.join(folder, 'sheet.png'))


if __name__ == '__main__':
    if len(sys.argv) > 2 and sys.argv[1] == '--sheet':
        sheet(sys.argv[2])
    else:
        dump()
