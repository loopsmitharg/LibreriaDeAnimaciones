"""Brasa · ingredientes de la hamburguesa. Uso:
   blender -b -P burger.py -- <carpeta> <px por unidad>                       modela y guarda burger.blend
   blender -b burger.blend -P burger.py -- <carpeta> <px> todo|carne,queso    rinde (se pueden correr varios a la vez)
Rinde cada ingrediente dos veces: solo, y con el resto de la pila haciéndole sombra. armar.py las mezcla y recorta."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from base import *
arg = sys.argv[sys.argv.index('--') + 1:]; SAL = arg[0]; PX = int(arg[1]) if len(arg) > 1 else 250; FILTRO = arg[2] if len(arg) > 2 else ''
ANCHO, ALTO = 4.8, 5.6
def rendir():
    grupos = {}
    for o in bpy.data.objects:
        if 'capa' in o: grupos.setdefault(o['capa'], []).append(o)
    if FILTRO == 'todo': return render(os.path.join(SAL, 'todo.png'))
    for n in FILTRO.split(','):
        for modo in ('solo', 'pila'):
            if n == 'palillo' and modo == 'pila': continue
            for m, obs in grupos.items():
                for o in obs: o.visible_camera = m == n; o.hide_render = m != n and (modo == 'solo' or m == 'palillo')
            render(os.path.join(SAL, f'{n}.{modo}.png'))
if FILTRO: usar_gpu(); rendir(); sys.exit()
sc = escena(ANCHO, ALTO, PX, 2.1, 200 if PX > 150 else 48)
pi = math.pi

# ---------- Materiales ----------
M_pan = material('pan', sss=.12, rad=(1, .5, .2), coat=.18, coat_r=.42, bump=.10, bump_esc=5, bump2=.14, bump2_esc=60)
M_sem = material('sem', sss=.25, bump=.1, bump_esc=20)
M_carne = material('carne', coat=.35, coat_r=.22, bump=.5, bump_esc=22, bump2=.35, bump2_esc=70)
M_queso = material('queso', sss=.35, rad=(1, .55, .1), esc_sss=.15, coat=.08, coat_r=.18, spec=.16, bump=.03, bump_esc=6)
M_salsa = material('salsa', sss=.3, rad=(1, .3, .1), coat=.22, coat_r=.08, spec=.2)
M_lech = material('lech', bump=.5, bump_esc=7, bump2=.3, bump2_esc=26, coat=0, spec=.2, transl=.42)
M_toma = material('toma', sss=.3, rad=(1, .2, .1), coat=.25, coat_r=.1, spec=.2, bump=.12, bump_esc=14)
M_cebo = material('cebo', sss=.35, rad=(1, .7, .9), coat=.5, coat_r=.12, bump=.05, bump_esc=12)
M_pepi = material('pepi', sss=.4, rad=(.6, 1, .2), coat=.8, coat_r=.08, bump=.15, bump_esc=16)
M_panc = material('panc', sss=.15, rad=(1, .3, .2), coat=.55, coat_r=.12, bump=.3, bump_esc=14, transl=.12)
M_mad = material('mad', bump=.2, bump_esc=30)
M_pap = material('pap', bump=.05, bump_esc=20, transl=.15)

# ---------- Ingredientes: cada uno apoya en z=0 y devuelve (objetos, grosor) ----------
def pan_top():
    R = 1.96; a = np.linspace(0, pi / 2, 60)
    pts = [(R * math.sin(x) ** .92, .46 + .94 * math.cos(x) ** 1.0) for x in a]
    b = np.linspace(0, pi / 2, 20)[1:]; pts += [(1.80 + .16 * math.cos(x) ** .8, .46 - .40 * math.sin(x)) for x in b]
    pts += [(1.70, .0), (0, .02)]
    P, th = torno(pts, 420, 900, lambda t: 1 + .012 * fbm(ang(t, 1.2, 3), 1, 2))
    N = normales(P); u = np.linspace(0, 1, 420)[:, None]
    P = P + N * (.035 * fbm(P, 1.1, 2, 4))[..., None] + N * (.008 * fbm(P, 6, 3, 8))[..., None]
    z = P[..., 2] + .10 * fbm(P, 1.6, 4, 2)
    C = rampa(z, (.02, '#f8dca0'), (.22, '#f3c06a'), (.5, '#e8973a'), (.9, '#d87722'), (1.35, '#c9621a'))
    C = mezcla(C, hx('#f0aa4c'), .35 * paso(.15, .7, fbm(P, 3.2, 4, 30)))
    C = mezcla(C, hx('#b34f12'), .35 * paso(.2, .8, fbm(P, 9, 3, 50)) * paso(.6, 1.2, z))
    corte = (N[..., 2] < -.8) & (P[..., 2] < .15); C = np.where(corte[..., None], mezcla(np.broadcast_to(hx('#f9e4b4'), C.shape), hx('#dba055'), paso(-.1, .6, fbm(P, 7, 4, 3))), C)
    o = [malla('pt', P, C, M_pan, rug=.42 + .1 * fbm(P, 5, 2, 9))]
    # Sésamo: gotitas apoyadas en la superficie, sin encimarse
    rng = np.random.default_rng(11); puestas = []; V = []; CC = []
    un, vn = 14, 18; uu = np.linspace(0, pi, un)[:, None]; vv = np.linspace(0, 2 * pi, vn, endpoint=False)[None]
    w = np.sin(uu) * (1 - .32 * np.cos(uu)); S = np.stack([np.broadcast_to(np.cos(uu), (un, vn)) * .078, w * np.cos(vv) * .043, w * np.sin(vv) * .024], -1)
    for _ in range(9000):
        i = int(420 * .47 * math.sqrt(rng.random())); j = rng.integers(900); p = P[i, j]
        if p[2] < .74 + .1 * rng.random() or any(np.linalg.norm(p - q) < .165 for q in puestas): continue
        if rng.random() < .25: continue
        puestas.append(p); n = N[i, j]; t = np.cross(n, rng.normal(size=3)); t /= np.linalg.norm(t); b_ = np.cross(n, t)
        e = .85 + .35 * rng.random(); Q = p + n * .010 + (S[..., 0:1] * t + S[..., 1:2] * b_ + S[..., 2:3] * n) * e
        c = mezcla(hx('#fbe9bf'), hx('#eec27c'), np.array(rng.random() * .8)); o.append(malla('s', Q, np.broadcast_to(c, Q.shape), M_sem, rug=.38))
    return o, 1.4

def pan_base():
    pts = [(0, .56), (1.72, .57), (1.84, .53)] + [(1.72 + .19 * math.cos(x) ** .7, .06 + .42 * (.5 + .5 * math.sin(x))) for x in np.linspace(1.3, -1.3, 30)] + [(1.62, .0), (0, 0)]
    P, th = torno(pts, 360, 900, lambda t: 1 + .012 * fbm(ang(t, 1.2, 9), 1, 2))
    N = normales(P); P = P + N * (.022 * fbm(P, 1.6, 3, 4) + .006 * fbm(P, 8, 3, 1))[..., None]
    z = P[..., 2] + .05 * fbm(P, 2.4, 4, 2)
    C = rampa(z, (.0, '#d27a2a'), (.18, '#e59a40'), (.36, '#efb35c'), (.5, '#f8dca0'))
    C = mezcla(C, hx('#c96d20'), .3 * paso(.2, .7, fbm(P, 5, 4, 21)) * paso(.4, .1, z))
    arriba = N[..., 2] > .75; miga = mezcla(np.broadcast_to(hx('#f9e4b4'), C.shape), hx('#d99a4c'), paso(-.05, .6, fbm(P, 6, 5, 3)))
    C = np.where(arriba[..., None], miga, C); d1, _, _ = celdas(P, 14, 4)
    P = P - np.where(arriba, .03 * paso(.45, .1, d1), 0)[..., None] * N
    return [malla('pb', P, C, M_pan, rug=.5)], .56

def carne(s):
    def f():
        h = .19; a = np.linspace(pi / 2, -pi / 2, 60); R = 1.93
        pts = [(0, 2 * h)] + [(R - .24 + .24 * math.cos(x) ** .8, h + h * math.copysign(abs(math.sin(x)) ** .8, x)) for x in a] + [(0, 0)]
        P, th = torno(pts, 420, 1300, lambda t: 1 + .035 * fbm(ang(t, 2.2, s), 1, 3, s) + .012 * fbm(ang(t, 9, s), 1, 3, s + 1))
        N = normales(P); W = P + .12 * np.stack([ruido(P, 3, s + k) for k in range(3)], -1)
        d1, d2, idc = celdas(W, 5.2, s); e1, e2, _ = celdas(W, 11, s + 40)
        borde = paso(1.45, 1.9, np.hypot(P[..., 0], P[..., 1]))
        D = .085 * (.55 - d1) + .035 * (.5 - e1) + .05 * fbm(P, 2.2, 3, s + 3) + .012 * fbm(P, 24, 3, s)
        P2 = P + N * (D * (.2 + .8 * borde) - .03 * (1 - borde))[..., None]
        grieta = paso(.02, .28, d2 - d1)
        C = rampa(.5 + .5 * fbm(W, 3, 4, s + 8) + .25 * (idc - .5), (.15, '#5a1f12'), (.45, '#7d3219'), (.7, '#9c4622'), (.95, '#b8602f'))
        C = mezcla(C, hx('#2c0d08'), .75 * (1 - grieta)); C = mezcla(C, hx('#210b07'), .7 * paso(.1, .65, fbm(P, 4, 4, s + 60)) )
        return [malla('ca', P2, C, M_carne, rug=np.clip(.42 + .25 * fbm(P, 6, 3, s + 5), .18, .8))], .36
    return f

def drape(L, R, t0, bead, th, gota, ns=230, caida_out=.0):
    """Lámina que apoya hasta R y cuelga después, con el borde redondeado. L(th): largo desde el centro."""
    b = .13; s = np.linspace(0, 1, ns)[:, None] ** .8 * L[None]
    q = np.clip((s - R) / b, 0, pi / 2); r = np.where(s < R, s, R + b * np.sin(q)); z = np.where(s < R, 0, -b * (1 - np.cos(q)))
    r = r + np.where(q >= pi / 2, caida_out, 0) * (s - R - b * pi / 2); z = z - np.maximum(0, s - R - b * pi / 2)
    nr, nz = np.sin(q), np.cos(q); tr, tz = np.cos(q), -np.sin(q)
    falta = L[None] - s; t = t0 + bead * gota[None] * np.exp(-(falta / .10) ** 2)
    c, sn = np.cos(th)[None], np.sin(th)[None]
    def pto(rr, zz): return np.stack([rr * c, rr * sn, zz + 0 * c], -1)
    arriba = pto(r + nr * t, z + nz * t); abajo = pto(r - nr * t * .6, z - nz * t * .6)
    tapa = []
    for k in np.linspace(0, pi, 14)[1:-1]:
        kk = math.cos(k); f = np.where(kk > 0, 1, .6); tapa.append(pto(r[-1:] + nr[-1:] * t[-1:] * kk * f + tr[-1:] * t[-1:] * math.sin(k), z[-1:] + nz[-1:] * t[-1:] * kk * f + tz[-1:] * t[-1:] * math.sin(k)))
    return np.concatenate([arriba] + tapa + [abajo[::-1]], 0)

def gotas(th, centros):
    g = np.zeros_like(th)
    for a, largo, an in centros:
        d = np.abs((th - a + pi) % (2 * pi) - pi); g = g + largo * np.exp(-(d / an) ** 2)
    return g

def queso(s, giro):
    def f():
        rng = np.random.default_rng(s); th = np.linspace(0, 2 * pi, 1500, endpoint=False); x = th - giro
        lado = 1.80 / (np.abs(np.cos(x)) ** 7 + np.abs(np.sin(x)) ** 7) ** (1 / 7)
        cs = [(giro + k * pi / 2 + pi / 4 + rng.normal() * .05, .10 + .1 * rng.random(), .07) for k in range(4)]
        cs += [(rng.random() * 2 * pi, .10 + .20 * rng.random(), .045 + .03 * rng.random()) for _ in range(13)]
        g = gotas(th, cs); L = np.minimum(lado, 2.34) + .05 + g + .03 * fbm(ang(th, 3, s), 1, 3, s)
        P = drape(L, 1.93, .034, .030, th, .5 + np.clip(g / .2, 0, 1.2), caida_out=.03)
        P[..., 2] += .018 * fbm(P, 1.7, 2, s); rad = 1 + .018 * fbm(P, 2.4, 2, s + 3); P[..., 0] *= rad; P[..., 1] *= rad
        C = mezcla(np.broadcast_to(hx('#ffab12'), P.shape), hx('#ff8f06'), .5 + .5 * fbm(P, 1.4, 3, s))
        return [malla('q', P, C, M_queso, rug=.3 + .06 * fbm(P, 4, 2, s))], .07
    return f

def salsa():
    rng = np.random.default_rng(4); th = np.linspace(0, 2 * pi, 1500, endpoint=False)
    cs = [(-pi / 2 + a, l, w) for a, l, w in ((-1.05, .24, .06), (-.62, .10, .05), (-.30, .36, .055), (.16, .14, .05), (.47, .28, .06), (.95, .16, .06))] + [(rng.random() * pi, .2 * rng.random(), .06) for _ in range(6)]
    g = gotas(th, cs); L = 1.66 + .07 * fbm(ang(th, 3, 1), 1, 3, 5) + g
    P = drape(L, 1.66, .05, .035, th, .6 + np.clip(g / .2, 0, 1.3), caida_out=.05); P[..., 2] += .02 * fbm(P, 2.2, 2, 5)
    C = np.broadcast_to(hx('#e8481a'), P.shape); C = mezcla(C, hx('#f4712c'), .5 + .5 * fbm(P, 2, 3, 6))
    return [malla('sa', P, C, M_salsa, rug=.2)], .06

def lechuga():
    o = []
    for k, (s, zz, amp) in enumerate(((3, .02, 1.), (8, .10, .85))):
        th = np.linspace(0, 2 * pi, 1800, endpoint=False); u = np.linspace(0, 1, 170)[:, None]; A = ang(th, 1.7, s * 3)
        L = 2.02 + .09 * fbm(A, 1.6, 3, s) + .02 * fbm(A, 14, 2, s); r = u * L[None]; f = paso(.62, 1., u)
        fase = 2.5 * fbm(A, 1.4, 2, s + 1)
        o1 = np.sin(13 * th + fase * 2 + s); o2 = np.sin(31 * th + fase * 4 + 2 * s); o3 = np.sin(67 * th + fase * 5)
        am = 1 + .5 * fbm(A, 2.4, 2, s + 6)
        z = zz + amp * am * f * (.10 * o1 + .055 * o2 * f + .02 * o3 * f ** 2) - .13 * paso(.86, 1, u) + .01
        dr = f * (.05 * np.cos(13 * th + fase * 2 + s) + .04 * np.cos(31 * th + fase * 4 + 2 * s)); tt = th[None] + f * .035 * np.cos(31 * th + fase * 4 + 2 * s)
        P = np.stack([(r - dr) * np.cos(tt), (r - dr) * np.sin(tt), z], -1); P[..., 2] += .02 * fbm(P, 5, 3, s) * f
        vena = np.abs(np.sin(19 * th[None] + 3 * fbm(P, 1.6, 2, s + 2))); ve = paso(.22, .0, vena) * paso(1.0, .7, u)
        C = rampa(u + .12 * fbm(P, 3, 3, s), (.6, '#eaf4c0'), (.84, '#bfe272'), (.98, '#84c93c'), (1.08, '#5cab24')); C = mezcla(C, hx('#dff0b4'), .55 * ve)
        o.append(malla('le', P, C, M_lech, rug=.45, grosor=.012))
    return o, .15

def rodaja(R, h, colorf, mat, cx, cy, giro, s, inc=(0, 0), cr=0, nu=200, nt=500, rug=.25, z0=0):
    b = h * .42; pts = [(0, h)] + [(R - b + b * math.cos(x), h / 2 + (h / 2) * math.sin(x)) for x in np.linspace(pi / 2, -pi / 2, 24)] + [(0, 0)]
    P, th = torno(pts, nu, nt, lambda t: 1 + .02 * fbm(ang(t, 1.3, s), 1, 2, s)); C = colorf(P, th, R, h)
    if cr: P[..., 2] += cr * np.sin(P[..., 0] * 34) * paso(R, R * .9, np.hypot(P[..., 0], P[..., 1]) * .97)
    c, sn = math.cos(giro), math.sin(giro); X, Y, Z = P[..., 0] * c - P[..., 1] * sn, P[..., 0] * sn + P[..., 1] * c, P[..., 2]
    Z = Z + X * inc[0] + Y * inc[1] + z0; return malla('ro', np.stack([X + cx, Y + cy, Z], -1), C, mat, rug=rug)

def tomate():
    def col(P, th, R, h):
        r = np.hypot(P[..., 0], P[..., 1]) / R; a = np.arctan2(P[..., 1], P[..., 0])
        C = np.broadcast_to(hx('#e8321c'), P.shape); C = mezcla(C, hx('#f4694a'), .5 + .6 * fbm(P, 5, 3, 1))
        loc = paso(.15, .5, np.cos(6 * a + .5 * np.sin(2 * a))) * paso(.3, .42, r) * paso(.84, .74, r); C = mezcla(C, hx('#d3260d'), loc)
        d1, _, _ = celdas(P, 8, 3); C = mezcla(C, hx('#ffc766'), loc * paso(.27, .18, d1))
        C = mezcla(C, hx('#f79a7c'), .6 * paso(.22, .05, r)); return mezcla(C, hx('#d01c0c'), paso(.93, .975, r))
    return [rodaja(1.04, .16, col, M_toma, *a) for a in ((.05, .72, .3, 1, (0, -.02), 0, 160, 400, .25, .03), (-.90, -.52, 1.1, 2, (.0, .015)), (.90, -.56, 2.2, 5, (-.03, .02), 0, 200, 500, .25, .05))], .19

def cebolla():
    o = []; rng = np.random.default_rng(2)
    for (cx, cy, giro), radios in (((-.92, -.50, .1), (.92, .70, .47)), ((.30, -.78, .6), (.86, .62)), ((1.05, -.35, .2), (.84, .66, .42)), ((.0, .6, 0), (1.0, .76))):
        for i, R in enumerate(radios):
            h = .13 - .012 * i; e = .042; k = np.linspace(0, 2 * pi, 40, endpoint=False)
            sec = [(R + e * math.copysign(abs(math.cos(x)) ** .7, math.cos(x)), h / 2 + h / 2 * math.copysign(abs(math.sin(x)) ** .6, math.sin(x))) for x in k]; sec.append(sec[0])
            s = int(rng.integers(99)); P, th = torno(sec, 60, 420, lambda t: 1 + .05 * fbm(ang(t, .9, s), 1, 2, s)); r = np.hypot(P[..., 0], P[..., 1]) / (1 + .05 * fbm(ang(th, .9, s), 1, 2, s))[None]
            C = rampa((r - R) / e + .25 * fbm(P, 6, 3, s), (-.7, '#f7ecf6'), (.1, '#f0d8ee'), (.6, '#c778bd'), (1., '#a03a92'))
            P[..., 2] += .03 * np.sin(2 * th + s) + i * .012; P[..., 0] += cx + .02 * i; P[..., 1] += cy; o.append(malla('ce', P[::-1], C[::-1], M_cebo, rug=.22))
    return o, .11

def pepinos():
    def col(P, th, R, h):
        r = np.hypot(P[..., 0], P[..., 1]) / R; a = np.arctan2(P[..., 1], P[..., 0])
        C = rampa(r + .05 * fbm(P, 6, 3, 2), (.2, '#c9d670'), (.6, '#a9c04a'), (.88, '#8dab36'), (.97, '#3f6a17'))
        d = np.abs(((a * 9 / (2 * pi)) % 1) - .5); return mezcla(C, hx('#eef0b4'), paso(.2, .1, d) * paso(.36, .44, r) * paso(.66, .58, r))
    o = []; rng = np.random.default_rng(8)
    for i, (a, d) in enumerate(((-2.75, 1.42), (-2.12, 1.44), (-1.55, 1.40), (-.98, 1.45), (-.38, 1.43), (.5, 1.2), (1.6, 1.2), (2.7, 1.2), (0, .1))):
        o.append(rodaja(.57, .115, col, M_pepi, d * math.cos(a), d * math.sin(a), rng.random() * 6, i, (rng.normal() * .03, rng.normal() * .03), .013, 130, 420, .2, .02 + .045 * (i % 2)))
    return o, .13

def panceta():
    o = []
    for i, (cy, giro, s, largo) in enumerate(((-1.18, .05, 1, 4.1), (-.45, -.10, 5, 4.2), (.5, .08, 9, 4.0))):
        u = np.linspace(-1, 1, 520)[:, None]; v = np.linspace(-1, 1, 110)[None]; x = u * largo / 2 + 0 * v
        A = np.stack([u + 0 * v, 0 * u + 0 * v + s, 0 * u + 0 * v], -1); w = .36 + .05 * fbm(A, 3, 2, s)
        y = v * w + .07 * fbm(A, 2, 2, s + 3)
        z = .10 + .075 * np.sin(u * 13 + s + .5 * v + 1.2 * fbm(A, 2, 2, s)) + .03 * np.sin(u * 29 + v * 1.5 + s) + .03 * v * np.sin(u * 7 + s); z = z - .22 * paso(.86, 1.02, np.abs(u)) ** 1.5
        Q = np.stack([x * .5, v * 1.0 + .22 * fbm(np.stack([x, 0 * x + s, 0 * x], -1), 1.1, 3, s), 0 * x], -1)
        b = Q[..., 1] + .10 * fbm(np.stack([x * .8, v * 3 + 0 * x, 0 * x + s], -1), 1, 3, s)
        grasa = np.maximum.reduce([paso(.13, .03, np.abs(b - c) / k) for c, k in ((-.78, 1.6), (-.22, 1.), (.30, 1.3), (.82, 1.2))])
        P = np.stack([x, y, z], -1); C = rampa(.5 + .5 * fbm(P, 4, 4, s), (.2, '#7a1610'), (.5, '#a82a1a'), (.8, '#c8432a')); C = mezcla(C, hx('#f0b48c'), .88 * grasa); C = mezcla(C, hx('#6e1a0e'), .5 * paso(.86, 1, np.abs(v) + 0 * u))
        P[..., 2] += .02 * grasa; c, sn = math.cos(giro), math.sin(giro); P = np.stack([P[..., 0] * c - P[..., 1] * sn, P[..., 0] * sn + P[..., 1] * c + cy, P[..., 2]], -1)
        o.append(malla('pa', P, C, M_panc, cierra=False, rug=np.clip(.3 + .2 * fbm(P, 6, 3, s), .15, .7), grosor=.045))
    return o, .15

def palillo():
    P, th = torno([(0, 0), (.012, .04), (.028, .16), (.03, 1.75), (0, 1.76)], 80, 40); C = mezcla(np.broadcast_to(hx('#f0d090'), P.shape), hx('#dcae62'), .5 + .5 * fbm(P * np.array([8, 8, 1.]), 4, 3, 1)); o = [malla('p', P, C, M_mad, rug=.5)]
    a = np.linspace(0, pi, 30); P, th = torno([(.075 * math.sin(x), 1.79 + .075 * math.cos(x)) for x in a], 40, 50); o.append(malla('b', P, np.broadcast_to(hx('#ffb81c'), P.shape), M_salsa, rug=.25))
    u = np.linspace(0, 1, 90)[:, None]; v = np.linspace(-1, 1, 40)[None]; muesca = .12 * (1 - np.abs(v)); x = .03 + u * (.66 - muesca)
    P = np.stack([x, .05 * np.sin(u * 6) * u + 0 * v, 1.50 + v * .17 - .03 * u], -1); C = np.broadcast_to(hx('#dd2413'), P.shape); C = np.where((np.abs(np.abs(v) - .72) < .07)[..., None] & np.ones_like(u, bool)[..., None], hx('#fff4e2'), C)
    o.append(malla('f', P, C, M_pap, cierra=False, rug=.6, grosor=.008)); return o, 0

# ---------- Pila ----------
ORDEN = [('pan-base', pan_base), ('lechuga', lechuga), ('carne', carne(3)), ('queso', queso(5, .72)), ('carne-2', carne(17)), ('queso-2', queso(12, .98)), ('panceta', panceta), ('tomate', tomate), ('cebolla', cebolla), ('pepinos', pepinos), ('salsa', salsa), ('pan-top', pan_top), ('palillo', palillo)]
z = 0; grupos = {}; info = {}
for n, f in ORDEN:
    obs, g = f(); zz = z
    if n == 'palillo': zz = z - .55
    for o in obs: o.location.z = zz; o.location.x = .12 if n == 'palillo' else 0
    grupos[n] = obs; info[n] = {'z': zz, 'g': g}; z += g
json.dump({'px': PX, 'ancho': ANCHO, 'alto': ALTO, 'centro': 2.1, 'incl': INCL, 'capas': info}, open(os.path.join(SAL, 'burger.json'), 'w'), indent=1)
print('ALTURA', z)
for n, obs in grupos.items():
    for o in obs: o['capa'] = n
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(SAL, 'burger.blend'))
