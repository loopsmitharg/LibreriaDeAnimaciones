"""Brasa · la bolita de carne y la espátula de la sección "La casa" (index.html). Uso:
   blender -b -P smash.py -- <carpeta> <px por unidad> bolita|espatula
Misma cámara y escala que burger.py. Después: python armar.py <carpeta> smash"""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from base import *
arg = sys.argv[sys.argv.index('--') + 1:]; SAL, PX, CUAL = arg[0], int(arg[1]), arg[2]; pi = math.pi
TAM = {'bolita': (2.8, 2.8, .9), 'espatula': (5.6, 6.4, 2.7)}[CUAL]
escena(TAM[0], TAM[1], PX, TAM[2], 180 if PX > 120 else 48)
def plano(P, col): return np.broadcast_to(hx(col), P.shape).copy()

def bolita():
    # Carne picada cruda, apenas aplastada donde apoya. Hebras cortas en vez de una esfera lisa.
    M = material('cruda', sss=.22, rad=(1, .25, .15), coat=.35, coat_r=.25, bump=.45, bump_esc=16, bump2=.3, bump2_esc=55)
    a = np.linspace(0, pi, 90); R = 1.06
    P, th = torno([(R * math.sin(x) ** .95, max(0, .92 + .94 * math.cos(x))) for x in a], 620, 1100)
    N = normales(P); P = P + N * (.05 * fbm(P, 1.1, 2, 3))[..., None]
    W = P * np.array([1, 1, 1.5]) + .22 * np.stack([ruido(P, 2.4, k) for k in range(3)], -1)
    d1, d2, idc = celdas(W, 4.6, 7); e1, e2, id2 = celdas(W, 10, 21)
    P2 = P + N * (.11 * (.5 - d1) + .035 * (.5 - e1) + .01 * fbm(P, 20, 3, 5))[..., None]; P2[..., 2] = np.maximum(P2[..., 2], 0)
    C = rampa(.5 + .5 * fbm(W, 3, 4, 8) + .4 * (idc - .5), (.1, '#8e2019'), (.45, '#b5352b'), (.75, '#cc5145'), (1., '#dd7464'))
    C = mezcla(C, hx('#f1c3b0'), .85 * (id2 > .86) * paso(.5, .25, e1))          # grasa
    C = mezcla(C, hx('#5c100d'), .75 * (1 - paso(.02, .22, d2 - d1)))
    malla('bo', P2, C, M, rug=np.clip(.4 + .2 * fbm(P, 6, 3, 5), .2, .8))

def espatula():
    acero = material('acero', bump=.03, bump_esc=5, spec=.6); acero.node_tree.nodes['Principled BSDF'].inputs['Metallic'].default_value = 1
    goma = material('mango', coat=.5, coat_r=.18, spec=.5)
    # Hoja: chapa con esquinas redondeadas, z=0 en la cara que aplasta
    th = np.linspace(0, 2 * pi, 900, endpoint=False); e = 7
    r = 1 / (np.abs(np.cos(th)) ** e + np.abs(np.sin(th)) ** e) ** (1 / e)
    u = np.r_[np.linspace(0, .985, 40), 1, 1, np.linspace(.985, 0, 40)][:, None]; z = np.r_[np.full(41, .11), np.full(41, 0.)][:, None]
    P = np.stack([2.08 * u * r * np.cos(th), 1.5 * u * r * np.sin(th), z + 0 * u * th], -1)
    malla('ho', P[::-1], plano(P, '#c9ccd0'), acero, rug=.24)
    # Cuello y mango: sección barrida a lo largo de una curva que sube hacia la derecha
    def barrer(c, rx, ry, col, mat, rug, n=48):
        c = np.array(c, float); t = np.gradient(c, axis=0); t /= np.linalg.norm(t, axis=1, keepdims=True)
        y = np.array([0, 1., 0]); nn = np.cross(t, y); v = np.linspace(0, 2 * pi, n, endpoint=False)[None, :, None]
        P = c[:, None] + rx[:, None, None] * np.cos(v) * nn[:, None] + ry[:, None, None] * np.sin(v) * y
        malla('b', P, plano(P, col), mat, rug=rug)
    s = np.linspace(0, 1, 160); k = lambda a, b, c, d: (1 - s) ** 3 * a + 3 * (1 - s) ** 2 * s * b + 3 * (1 - s) * s ** 2 * c + s ** 3 * d
    barrer(np.stack([k(-.5, .7, .75, 1.12), 0 * s, k(.14, .10, .75, 2.5)], -1), np.full(160, .06), .30 - .14 * s, '#c9ccd0', acero, .28)
    s2 = np.linspace(0, 1, 220); f = np.sqrt(np.clip(np.minimum(s2 / .035, (1 - s2) / .05), 0, 1))
    barrer(np.stack([1.08 + .62 * s2, 0 * s2, 2.36 + 2.75 * s2], -1), f * (.17 + .05 * np.sin(s2 * pi)), f * .24, '#e0301e', goma, .35)
    q = [.13, .16]; barrer(np.stack([1.08 + .62 * np.linspace(*q, 20), np.zeros(20), 2.36 + 2.75 * np.linspace(*q, 20)], -1), np.full(20, .225), np.full(20, .26), '#fff4e2', goma, .4)

globals()[CUAL](); render(os.path.join(SAL, f'{CUAL}.png'))
json.dump({'px': PX, 'ancho': TAM[0], 'alto': TAM[1], 'centro': TAM[2], 'incl': INCL}, open(os.path.join(SAL, f'{CUAL}.json'), 'w'))
