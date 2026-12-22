"""Brasa · acompañamientos (papas, aros, milkshake, salsas). Uso:
   blender -b -P costados.py -- <carpeta> <px por unidad> papas|aros|shake|salsas"""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from base import *
arg = sys.argv[sys.argv.index('--') + 1:]; SAL, PX, CUAL = arg[0], int(arg[1]), arg[2]; pi = math.pi
TAM = {'papas': (4.2, 5.4, 2.4), 'aros': (5.8, 4.8, 2.0), 'shake': (3.6, 6.6, 3.0), 'salsas': (5.2, 5.6, 2.5)}[CUAL]
escena(TAM[0], TAM[1], PX, TAM[2], 180 if PX > 120 else 48, math.radians(8))
def plano(P, col): return np.broadcast_to(hx(col), P.shape).copy()
def mover(P, giro=(0, 0, 0), t=(0, 0, 0)):
    from mathutils import Euler
    return P @ np.array(Euler(giro).to_matrix()).T + np.array(t)
def cuadros(P, th, z0, z1, filas, cols, rojo='#d9200f', crema='#fff3df'):
    k = (np.floor((P[..., 2] - z0) / (z1 - z0) * filas) + np.floor(th[None] / (2 * pi) * cols)) % 2
    return np.where(k[..., None] > .5, hx(rojo), hx(crema))

def papas():
    M = material('papa', sss=.25, rad=(1, .6, .2), coat=.15, coat_r=.3, bump=.35, bump_esc=9, bump2=.3, bump2_esc=45); Mp = material('vaso', bump=.04, bump_esc=30, spec=.35); Ms = material('sal', sss=.3)
    rng = np.random.default_rng(6); H = 2.35
    # Vaso de papel, más alto atrás que adelante
    nt = 1600; th = np.linspace(0, 2 * pi, nt, endpoint=False); alto = H + .32 * np.sin(th) + .035 * np.cos(th * 26)
    for dr in (0, -.045):
        u = np.linspace(0, 1, 500)[:, None]; r = 1.02 + dr + .36 * u; P = np.stack([r * np.cos(th), r * np.sin(th), u * alto], -1)
        C = cuadros(P, th, 0, H, 8, 28) if dr == 0 else plano(P, '#fff3df')
        malla('v', P if dr else P[::-1], C if dr else C[::-1], Mp, rug=.5)
    b, _ = torno([(1.0, .02), (0, .02)], 10, 200); malla('f', b, plano(b, '#fff3df'), Mp)
    # Papas: bastones con esquinas blandas, curvados, con piel en algunos bordes
    n = 0
    for i in range(96):
        q = ((i + .5) / 96) ** .5; a = i * 2.39996 + rng.normal() * .15; x0, y0 = .86 * q * math.cos(a), .86 * q * math.sin(a); L = 2.1 + rng.random() * .9; w = .098 + .026 * rng.random()
        t = np.linspace(-1, 1, 90)[:, None]; v = np.linspace(0, 2 * pi, 64, endpoint=False)[None]; ex = .28
        cx = np.sign(np.cos(v)) * np.abs(np.cos(v)) ** ex; cy = np.sign(np.sin(v)) * np.abs(np.sin(v)) ** ex
        punta = np.clip(1 - np.abs(t) ** 26, 0, 1) ** .5; s = i * 3
        P = np.stack([cx * w * punta, cy * w * punta, 0 * v + t * L / 2], -1); P[..., 0] += (.05 + .10 * rng.random()) * (t ** 2) * rng.choice([-1, 1]); N = normales(P)
        P = P + N * (.02 * fbm(P + s, 3, 3, s) + .010 * fbm(P + s, 12, 3, s))[..., None]
        esquina = paso(.80, 1.0, np.abs(cx * cy)) * np.ones_like(t); f = .5 + .5 * fbm(P + s, 2.2, 4, s)
        C = rampa(f, (.2, '#fbd673'), (.55, '#f5bd48'), (.9, '#e99a2a')); C = mezcla(C, hx('#d97e1c'), .55 * esquina + .5 * paso(.93, 1, np.abs(t)))
        if rng.random() < .55: piel = paso(.2, .85, cx) * (np.abs(cy) < 1.1) * paso(-.35, .1, fbm(P + s, 1.4, 3, s + 7)); C = mezcla(C, hx('#a5521a'), .85 * piel)
        alt = 1.05 + rng.random() * .45 + (1 - q) * .75 + .30 * y0; k = 1 - .55 * q
        P[..., 2] += L / 2; P = mover(mover(P, (0, 0, rng.random() * 6)), (-y0 * .17 + rng.normal() * .10 * k, x0 * .19 + rng.normal() * .12 * k, 0), (x0, y0, alt)); malla('p', P, C, M, rug=.42)
        for _ in range(16):
            j, k = rng.integers(45, 88), rng.integers(64); g = .012 + .012 * rng.random(); Q, _ = torno([(0, g), (g, .6 * g), (g, -.6 * g), (0, -g)], 6, 6); malla('s', Q + P[j, k], plano(Q, '#ffffff'), Ms, rug=.3)

def aros():
    M = material('aro', sss=.15, rad=(1, .5, .2), coat=.12, coat_r=.35, bump=.8, bump_esc=9, bump2=.7, bump2_esc=30)
    def aro(R, e, s, giro, t):
        k = np.linspace(0, 2 * pi, 260, endpoint=True); sec = [(R + e * .82 * math.cos(x), e * 1.12 * math.sin(x)) for x in k]
        P, th = torno(sec, 260, 1100, lambda q: 1 + .05 * fbm(ang(q, .9, s), 1, 2, s)); P = P[::-1]; N = normales(P); Q = P + s * 7.
        W = Q + .06 * np.stack([ruido(Q, 5, s + i) for i in range(3)], -1); d1, d2, idc = celdas(W, 6.5, s); e1, e2, _ = celdas(W, 14, s + 3)
        D = .055 * (.6 - d1) * (.4 + idc) + .032 * (.55 - e1) + .05 * fbm(Q, 2.5, 3, s) + .012 * fbm(Q, 22, 2, s); P = P + N * D[..., None]
        C = rampa(.5 + .42 * fbm(Q, 3.2, 4, s) + 4.2 * D, (.15, '#c4610f'), (.42, '#e58a1f'), (.68, '#f3ab3c'), (1.0, '#fccb6a')); C = mezcla(C, hx('#a8480c'), .5 * paso(.16, .0, d2 - d1))
        malla('a', mover(P, giro, t), C, M, rug=np.clip(.45 + .2 * fbm(Q, 8, 2, s), .2, .8))
    aro(1.42, .34, 1, (.02, .03, 0), (-.35, .1, .38)); aro(1.34, .33, 2, (-.03, -.05, 1), (-.22, .0, 1.08)); aro(1.24, .32, 3, (.04, .05, 2), (-.42, .08, 1.76)); aro(1.10, .31, 4, (-.05, -.07, 3), (-.26, .04, 2.42)); aro(.92, .29, 5, (.10, .10, 4), (-.36, .02, 3.05))
    aro(1.02, .30, 6, (1.30, .12, .35), (1.42, -1.25, 1.24))

def shake():
    Mb = material('batido', sss=.15, rad=(1, .7, .5), coat=.3, coat_r=.15, bump=.03, bump_esc=8); Mc = material('crema', sss=.35, rad=(1, .9, .8), coat=.1); Mg = material('guinda', sss=.2, rad=(1, .1, .05), coat=1, coat_r=.05); Mp = material('sorb', coat=.2)
    ext = [(0, 0), (.70, 0), (.82, .04), (.84, .14), (.60, .30), (.42, .42), (.46, .56), (.66, .78), (.78, 1.1), (.88, 1.9), (1.0, 3.0), (1.10, 3.75), (1.13, 3.82)]
    from numpy import interp
    # Copa: curva suavizada, con gajos verticales
    r, z = perfil(ext, 60); ks = np.ones(5) / 5; r = np.r_[r[:2], np.convolve(r, ks, 'valid'), r[-2:]]; z = np.r_[z[:2], np.convolve(z, ks, 'valid'), z[-2:]]
    P, th = torno(list(zip(r, z)), 420, 900); gajo = .018 * np.abs(np.sin(th * 9))[None] * paso(.75, 1.1, P[..., 2]) * paso(3.3, 3.0, P[..., 2]); N = normales(P); Pv = P + N * gajo[..., None]
    g = bpy.data.materials.new('vidrio'); g.use_nodes = True; b = g.node_tree.nodes['Principled BSDF']; b.inputs['Transmission Weight'].default_value = 1; b.inputs['Roughness'].default_value = .02; b.inputs['IOR'].default_value = 1.12; b.inputs['Coat Weight'].default_value = .4; b.inputs['Coat Roughness'].default_value = .03; b.inputs['Base Color'].default_value = (.97, .99, 1, 1)
    bpy.context.scene.cycles.film_transparent_glass = True; malla('vaso', Pv[::-1], plano(P, '#ffffff'), g, rug=.02)
    sel = [(0, .62)] + [(a - .05, b) for a, b in zip(r, z) if b > .66 and b < 3.7] + [(1.02, 3.72), (0, 3.78)]
    P, th = torno(sel, 420, 900); f = fbm(P * np.array([1, 1, .55]), 1.5, 2, 3); veta = np.abs(np.sin(th[None] * 2 + P[..., 2] * 2.3 + 2.2 * f))
    C = mezcla(plano(P, '#ffc2c0'), hx('#ffe3d8'), .5 + .5 * f); C = mezcla(C, hx('#d8283a'), .85 * paso(.20, .04, veta) * paso(3.7, 3.0, P[..., 2])); bs = Mb.node_tree.nodes['Principled BSDF']; bs.inputs['Emission Strength'].default_value = .16; Mb.node_tree.links.new(Mb.node_tree.nodes['Attribute'].outputs['Color'], bs.inputs['Emission Color']); malla('bat', P[::-1], C[::-1], Mb, rug=.3)
    # Crema batida: manga rizada en espiral
    u = np.linspace(0, 1, 1500)[:, None]; v = np.linspace(0, 2 * pi, 120, endpoint=False)[None]; vuelta = u * 2 * pi * 3.6; Rr = .74 * (1 - u) ** .85; tr = .40 * (1 - .72 * u); tr = tr * (1 + .14 * np.abs(np.sin(v * 4 + u * 40)) - .07); tr = tr * np.clip((1 - u) / .03, 0, 1) ** .5 * np.clip(u / .01, 0, 1) ** .5
    zc = 3.78 + 1.18 * u ** .9; rr = Rr + tr * np.cos(v); P = np.stack([rr * np.cos(vuelta), rr * np.sin(vuelta), zc + tr * np.sin(v)], -1); P = P + .015 * fbm(P, 4, 2, 1)[..., None]; malla('cr', P, plano(P, '#fffaf0'), Mc, rug=.45)
    # Guinda y sorbete
    a = np.linspace(0, pi, 60); P, th = torno([(.25 * math.sin(x), .25 * math.cos(x) - .07 * math.exp(-(x / .35) ** 2)) for x in a], 90, 120); malla('gu', P + np.array([.02, -.06, 5.13]), plano(P, '#cf0f1e'), Mg, rug=.15)
    u = np.linspace(0, 1, 60)[:, None]; v = np.linspace(0, 2 * pi, 16, endpoint=False)[None]; P = np.stack([.02 + .28 * u ** 1.6 + .016 * np.cos(v), -.06 + .016 * np.sin(v) + 0 * u, 5.32 + .62 * u + 0 * v], -1); malla('cabo', P, plano(P, '#5d8a2a'), Mp, rug=.5)
    u = np.linspace(0, 1, 500)[:, None]; v = np.linspace(0, 2 * pi, 60, endpoint=False)[None]; P = np.stack([.12 * np.cos(v) + 0 * u, .12 * np.sin(v) + 0 * u, u * 3.4 + 0 * v], -1); k = ((u * 3.4 * 2.6 + v / (2 * pi)) % 1) < .5
    malla('so', mover(P, (.08, -.27, 0), (-.30, .12, 3.0)), np.where(k[..., None], hx('#dd2413'), hx('#fff6e8')), Mp, rug=.35)

def salsas():
    M = material('plast', sss=.25, rad=(1, .4, .2), coat=.35, coat_r=.18, spec=.5); Me = material('eti', spec=.3)
    def pomo(x, y, k, col, tapa, giro):
        cu = [(0, 0), (.62, 0), (.70, .05), (.72, .14), (.72, 2.35), (.70, 2.5), (.60, 2.66), (.50, 2.74), (.48, 2.80)]
        P, th = torno([(a * k, b * k) for a, b in cu], 420, 500); C = plano(P, col); banda = (P[..., 2] > .75 * k) & (P[..., 2] < 1.85 * k); borde = (P[..., 2] > .69 * k) & (P[..., 2] < 1.91 * k) & (P[..., 0] ** 2 + P[..., 1] ** 2 > (.6 * k) ** 2)
        C = np.where(borde[..., None], hx('#fff3df'), C); aa = (th + giro) % (2 * pi); fila = np.floor((P[..., 2] - .75 * k) / (1.1 * k / 4)); ch = (fila + np.floor(aa / (2 * pi) * 18)[None]) % 2; C = np.where((banda & (ch > .5))[..., None], hx('#17171a'), C)
        malla('p', (P + np.array([x, y, 0]))[::-1], C[::-1], M, rug=.32)
        tp = [(.0, 2.76), (.56, 2.76), (.58, 2.80), (.58, 2.98), (.54, 3.04), (.34, 3.10), (.24, 3.35), (.13, 4.0), (.09, 4.06), (.05, 4.05), (.045, 3.9), (0, 3.9)]
        P, th = torno([(a * k, b * k) for a, b in tp], 300, 480); rr = np.hypot(P[..., 0], P[..., 1]); est = (P[..., 2] > 2.79 * k) & (P[..., 2] < 2.99 * k); e = 1 + .022 * np.sin(th * 40)[None] * est; P[..., 0] *= e; P[..., 1] *= e
        malla('t', (P + np.array([x, y, 0]))[::-1], plano(P, tapa)[::-1], M, rug=.34)
    pomo(-1.45, .15, 1.0, '#d81a0e', '#d81a0e', .3); pomo(.12, .55, 1.14, '#ffb400', '#ffb400', .1); pomo(1.58, .1, .94, '#fff3df', '#fff3df', .5)
    # Potecito de salsa Brasa adelante
    Ms = material('s', sss=.25, rad=(1, .3, .1), coat=.7, coat_r=.06); Mp = material('pote', coat=.5, coat_r=.1)
    P, th = torno([(0, 0), (.46, 0), (.50, .04), (.62, .46), (.655, .47), (.655, .50), (.61, .51), (.56, .42), (0, .42)], 260, 500); malla('po', (P + np.array([.78, -1.25, 0]))[::-1], plano(P, '#fffaf0'), Mp, rug=.25)
    P, th = torno([(0, .47), (.3, .465), (.5, .46), (.585, .47)], 160, 500); q = np.hypot(P[..., 0], P[..., 1]); P[..., 2] += .035 * np.sin(q * 26 - th[None] * 2) * paso(.55, .3, q) * paso(0, .12, q); malla('sa', (P + np.array([.78, -1.25, 0]))[::-1], mezcla(plano(P, '#e8481a'), hx('#f4712c'), .5 + .5 * fbm(P, 4, 3, 2)), Ms, rug=.2)

globals()[CUAL](); render(os.path.join(SAL, f'{CUAL}.png'))
