"""Écrit build/assets.json (pixels RGB des images de assets/) pour tools/preview.js,
puis, avec --sheet <dossier>, assemble les PPM du dossier en une planche PNG agrandie."""
import glob, json, os, sys
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def dump():
    out = {}
    for f in [f for e in ('*.png', '*.jpg') for f in glob.glob(os.path.join(ROOT, 'assets', e))]:
        im = Image.open(f).convert('RGB')
        out[os.path.splitext(os.path.basename(f))[0]] = {'w': im.width, 'h': im.height, 'data': list(im.tobytes())}
    os.makedirs(os.path.join(ROOT, 'build'), exist_ok=True)
    json.dump(out, open(os.path.join(ROOT, 'build', 'assets.json'), 'w'))


def sheet(folder, cols=3):
    files = sorted(glob.glob(os.path.join(folder, '*.ppm')), key=lambda f: float(os.path.basename(f)[1:-4]))
    ims = [Image.open(f) for f in files]
    w, h = ims[0].size
    rows = (len(ims) + cols - 1) // cols
    s = Image.new('RGB', (cols * w + (cols - 1) * 6, rows * h + (rows - 1) * 6), (60, 60, 60))
    for i, im in enumerate(ims):
        s.paste(im, ((i % cols) * (w + 6), (i // cols) * (h + 6)))
    s.save(os.path.join(folder, 'sheet.png'))
    print(os.path.join(folder, 'sheet.png'))


if __name__ == '__main__':
    if len(sys.argv) > 2 and sys.argv[1] == '--sheet':
        sheet(sys.argv[2])
    else:
        dump()
