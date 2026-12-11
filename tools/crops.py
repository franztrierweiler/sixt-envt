"""Recadre les photos de pics/ (non publiées) et en écrit des pixelisations PNG dans assets/ :
48 px de large, 24 couleurs saturées, contour sombre d'un pixel là où le contraste est fort.

Seules les photos où Sixtine apparaît seule (ou avec un animal) sont publiées :
les personnes des photos de groupe sont redessinées en silhouettes dans les scènes."""
import os
from PIL import Image, ImageEnhance

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PICS = os.path.join(ROOT, 'pics')
OUT = os.path.join(ROOT, 'assets')

# clé -> (fichier, boîte de recadrage PIL, correction de dominante)
CROPS = {
    'portrait': ('Sixtine_portrait.png', (70, 30, 490, 560), .35),
    'oraux':    ('Sixtine_oraux_3-2.png', (110, 0, 430, 380), 0),
    'tp':       ('ENVT_TP_vache.png', (0, 60, 520, 627), 0),
    'nash':     ('Sixtine_Nash_ENVT.png', (0, 0, 1048, 588), 0),
}
WIDTH, COLORS, EDGE = 48, 24, 70


def gray_world(img, strength):
    """Corrige partiellement une dominante de couleur (balance des blancs)."""
    px = list(img.get_flattened_data()) if hasattr(img, 'get_flattened_data') else list(img.getdata())
    n = len(px)
    avg = [sum(p[i] for p in px) / n for i in range(3)]
    g = sum(avg) / 3
    f = [1 + strength * (g / a - 1) for a in avg]
    img = img.copy()
    img.putdata([tuple(min(255, round(p[i] * f[i])) for i in range(3)) for p in px])
    return img


def pixelize(img):
    """Réduit, sature, quantifie à COLORS couleurs, puis assombrit le pixel le plus sombre de chaque paire contrastée."""
    img = img.resize((WIDTH, round(WIDTH * img.height / img.width)), Image.LANCZOS)
    img = ImageEnhance.Color(ImageEnhance.Contrast(img).enhance(1.15)).enhance(1.35)
    img = img.quantize(COLORS, method=Image.Quantize.MEDIANCUT).convert('RGB')
    w, h = img.size
    px = img.load()
    lum = lambda p: 0.3 * p[0] + 0.59 * p[1] + 0.11 * p[2]
    out = img.copy()
    po = out.load()
    for y in range(h):
        for x in range(w):
            for dx, dy in ((1, 0), (0, 1)):
                if x + dx < w and y + dy < h:
                    a, b = px[x, y], px[x + dx, y + dy]
                    if abs(lum(a) - lum(b)) > EDGE:
                        qx, qy = (x, y) if lum(a) < lum(b) else (x + dx, y + dy)
                        po[qx, qy] = tuple(int(c * 0.45) for c in px[qx, qy])
    return out


def main():
    os.makedirs(OUT, exist_ok=True)
    for key, (fname, box, warm) in CROPS.items():
        img = Image.open(os.path.join(PICS, fname)).convert('RGB').crop(box)
        if warm:
            img = gray_world(img, warm)
        img = pixelize(img)
        path = os.path.join(OUT, key + '.png')
        img.save(path, 'PNG', optimize=True)
        old = os.path.join(OUT, key + '.jpg')
        if os.path.exists(old):
            os.remove(old)
        print(path, img.size, os.path.getsize(path), 'o')


if __name__ == '__main__':
    main()
