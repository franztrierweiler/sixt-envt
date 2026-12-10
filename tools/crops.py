"""Recadre les photos de pics/ (non publiées) et écrit des JPEG nets dans assets/.

Seules les photos où Sixtine apparaît seule (ou avec un animal) sont publiées :
les personnes des photos de groupe sont redessinées en silhouettes dans les scènes."""
import os
from PIL import Image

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
WIDTH, QUALITY = 480, 85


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


def main():
    os.makedirs(OUT, exist_ok=True)
    for key, (fname, box, warm) in CROPS.items():
        img = Image.open(os.path.join(PICS, fname)).convert('RGB').crop(box)
        if warm:
            img = gray_world(img, warm)
        if img.width > WIDTH:
            img = img.resize((WIDTH, round(WIDTH * img.height / img.width)), Image.LANCZOS)
        path = os.path.join(OUT, key + '.jpg')
        img.save(path, 'JPEG', quality=QUALITY, optimize=True)
        print(path, img.size, os.path.getsize(path) // 1024, 'Ko')


if __name__ == '__main__':
    main()
