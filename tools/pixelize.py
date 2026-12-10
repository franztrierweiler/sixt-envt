"""Pixelise les photos de pics/ (non publiées) et écrit les PNG publiés dans assets/.

Seules les photos où Sixtine apparaît seule (ou avec un animal) sont pixelisées :
les personnes des photos de groupe sont redessinées en silhouettes dans les scènes.
Les PNG sont en double définition : la scène les affiche à demi-taille."""
import os
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PICS = os.path.join(ROOT, 'pics')
OUT = os.path.join(ROOT, 'assets')

# clé -> (fichier, boîte de recadrage PIL, largeur en pixels, nombre de couleurs, correction de dominante)
CROPS = {
    'portrait': ('Sixtine_portrait.png', (70, 30, 490, 560), 112, 24, .35),
    'oraux':    ('Sixtine_oraux_3-2.png', (110, 0, 430, 380), 96, 24, 0),
    'tp':       ('ENVT_TP_vache.png', (0, 60, 520, 627), 112, 24, 0),
    'nash':     ('Sixtine_Nash_ENVT.png', (0, 0, 1048, 588), 144, 28, 0),
    'bridget':  ('Bridget_1.png', (140, 10, 420, 330), 56, 16, 0),
    'bebe':     ('Bebe-chat_1.png', (80, 20, 440, 420), 56, 16, 0),
}


def _dist(p, q):
    return 2 * (p[0] - q[0]) ** 2 + 4 * (p[1] - q[1]) ** 2 + 3 * (p[2] - q[2]) ** 2


def _nearest(p, pal):
    best, bd = 0, None
    for i, q in enumerate(pal):
        d = _dist(p, q)
        if bd is None or d < bd:
            best, bd = i, d
    return best


def kmeans(pixels, k, iters=12):
    srt = sorted(pixels, key=lambda p: p[0] + p[1] + p[2])
    cent = [srt[int((i + .5) * len(srt) / k)] for i in range(k)]
    for _ in range(iters):
        acc = [[0, 0, 0, 0] for _ in cent]
        for p in pixels:
            a = acc[_nearest(p, cent)]
            a[0] += p[0]; a[1] += p[1]; a[2] += p[2]; a[3] += 1
        cent = [(a[0] / a[3], a[1] / a[3], a[2] / a[3]) if a[3] else c for a, c in zip(acc, cent)]
    return [tuple(round(v) for v in c) for c in cent]


def gray_world(img, strength):
    """Corrige partiellement une dominante de couleur (balance des blancs)."""
    px = list(img.getdata())
    n = len(px)
    avg = [sum(p[i] for p in px) / n for i in range(3)]
    g = sum(avg) / 3
    f = [1 + strength * (g / a - 1) for a in avg]
    img = img.copy()
    img.putdata([tuple(min(255, round(p[i] * f[i])) for i in range(3)) for p in px])
    return img


def pixelize(img, width, k):
    img = img.convert('RGB')
    h = round(width * img.height / img.width)
    small = img.resize((width, h), Image.BOX)
    px = list(small.getdata())
    pal = kmeans(px[::3], k)
    small.putdata([pal[_nearest(p, pal)] for p in px])
    return small


def main():
    os.makedirs(OUT, exist_ok=True)
    for key, (fname, box, width, k, warm) in CROPS.items():
        img = Image.open(os.path.join(PICS, fname)).convert('RGB').crop(box)
        if warm:
            img = gray_world(img, warm)
        pix = pixelize(img, width, k)
        path = os.path.join(OUT, key + '.png')
        pix.save(path, optimize=True)
        print(path, pix.size)


if __name__ == '__main__':
    main()
