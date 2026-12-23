"""Brasa · recorta los renders y los pasa a WebP. Uso: python armar.py <carpeta de renders>
Cada ingrediente sale dos veces con el mismo recorte: limpio (carne.webp) y con la sombra que le hacen los
de arriba (carne-s.webp); la página funde de una a la otra cuando cae la capa siguiente. Escribe ../img/*.webp + ../img/medidas.json con la caja de cada uno en unidades del dibujo (1 unidad 3D = 100)."""
import sys, json, math, os
from PIL import Image
SAL = sys.argv[1]; IMG = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'img'); os.makedirs(IMG, exist_ok=True)
if sys.argv[2:] == ['smash']:       # bolita y espátula (smash.py): se suman a medidas.json sin tocar el resto
    M = os.path.join(IMG, 'medidas.json'); med = json.load(open(M))
    for n in ('bolita', 'espatula'):
        J = json.load(open(os.path.join(SAL, n + '.json'))); px = J['px']; k = 100 / px; a = Image.open(os.path.join(SAL, n + '.png')).convert('RGBA')
        x0, y0, x1, y1 = a.getchannel('A').point(lambda v: 255 if v > 6 else 0).getbbox(); fila = J['alto'] * px / 2 + J['centro'] * math.cos(J['incl']) * px
        med[n] = {'x': round((x0 - a.width / 2) * k + 200, 1), 'y': round((y0 - fila) * k, 1), 'w': round((x1 - x0) * k, 1), 'h': round((y1 - y0) * k, 1)}
        a.crop((x0, y0, x1, y1)).save(os.path.join(IMG, n + '.webp'), quality=86, method=6, alpha_quality=90); print(n, med[n])
    json.dump(med, open(M, 'w'), indent=1); sys.exit()
J = json.load(open(os.path.join(SAL, 'burger.json'))); px = J['px']; c = math.cos(J['incl']); med = {}
SOMBRA = {'salsa': .35}     # cuánto de la sombra real se usa (el resto, .7)
def guardar(im, n, q=86): im.save(os.path.join(IMG, n + '.webp'), quality=q, method=6, alpha_quality=90); print(n, im.size, os.path.getsize(os.path.join(IMG, n + '.webp')) // 1024, 'KB')
for n, d in J['capas'].items():
    a = Image.open(os.path.join(SAL, n + '.solo.png')).convert('RGBA'); p = os.path.join(SAL, n + '.pila.png')
    b = None
    if os.path.exists(p) and n != 'pan-top': b = Image.blend(a.convert('RGB'), Image.open(p).convert('RGB'), SOMBRA.get(n, .7)); b.putalpha(a.getchannel('A'))
    x0, y0, x1, y1 = a.getchannel('A').point(lambda v: 255 if v > 6 else 0).getbbox(); x0 -= 2; y0 -= 2; x1 += 2; y1 += 2; a = a.crop((x0, y0, x1, y1))
    # Fila del centro de apoyo (x=0, y=0, z de la capa) dentro de la imagen completa
    fila = J['alto'] * px / 2 - (d['z'] - J['centro']) * c * px
    k = 100 / px; med[n] = {'x': round(x0 * k - J['ancho'] * 50 + 200, 1), 'y': round((y0 - fila) * k, 1), 'w': round((x1 - x0) * k, 1), 'h': round((y1 - y0) * k, 1), 'g': round(d['g'] * c * 100, 1)}
    guardar(a, n)
    if b: guardar(b.crop((x0, y0, x1, y1)), n + '-s')
for n in ('papas', 'aros', 'shake', 'salsas'):
    p = os.path.join(SAL, n + '.png')
    if os.path.exists(p):
        a = Image.open(p).convert('RGBA'); a = a.crop(a.getchannel('A').point(lambda v: 255 if v > 6 else 0).getbbox()); med[n] = {'w': a.width, 'h': a.height}; guardar(a, n)
json.dump(med, open(os.path.join(IMG, 'medidas.json'), 'w'), indent=1); print(json.dumps(med))
