"""Brasa · utilidades de modelado y render (Blender 4.0, Cycles).
Las usan burger.py y costados.py. Unidades: 1 = 100 px del dibujo de la página."""
import bpy, math, json, os, sys
import numpy as np

# ---------- Ruido (numpy, con semilla) ----------
def _hash(ix, iy, iz, s):
    h = (ix.astype(np.int64) * 374761393 + iy.astype(np.int64) * 668265263 + iz.astype(np.int64) * 2147483647 + s * 1274126177) & 0xffffffff
    h = ((h ^ (h >> 13)) * 1274126177) & 0xffffffff
    return h ^ (h >> 16)
def _r(ix, iy, iz, s): return (_hash(ix, iy, iz, s) & 0xffffff) / float(0xffffff)
def ruido(P, esc=1., s=0):
    """Ruido de valor suavizado, -1..1"""
    Q = P * esc; I = np.floor(Q).astype(int); F = Q - I; F = F * F * F * (F * (F * 6 - 15) + 10)
    x, y, z = I[..., 0], I[..., 1], I[..., 2]; out = 0
    for dx in (0, 1):
        for dy in (0, 1):
            for dz in (0, 1):
                w = (F[..., 0] if dx else 1 - F[..., 0]) * (F[..., 1] if dy else 1 - F[..., 1]) * (F[..., 2] if dz else 1 - F[..., 2])
                out = out + w * _r(x + dx, y + dy, z + dz, s)
    return out * 2 - 1
def fbm(P, esc=1., oct=4, s=0):
    a, t, o = 1., 0., 0.
    for i in range(oct): o = o + a * ruido(P, esc * 2 ** i, s + i * 17); t += a; a *= .5
    return o / t
def celdas(P, esc=1., s=0):
    """Worley: distancia a los dos centros más cercanos y un azar por celda"""
    Q = P * esc; I = np.floor(Q).astype(int); d1 = np.full(Q.shape[:-1], 9.); d2 = d1.copy(); idc = np.zeros_like(d1)
    for dx in (-1, 0, 1):
        for dy in (-1, 0, 1):
            for dz in (-1, 0, 1):
                c = I + np.array([dx, dy, dz]); a = (c[..., 0], c[..., 1], c[..., 2])
                pt = c + np.stack([_r(*a, s), _r(*a, s + 5), _r(*a, s + 9)], -1)
                d = np.linalg.norm(Q - pt, axis=-1); r = _r(*a, s + 13)
                m = d < d1; d2 = np.where(m, d1, np.minimum(d2, d)); idc = np.where(m, r, idc); d1 = np.where(m, d, d1)
    return d1, d2, idc

# ---------- Color ----------
def hx(h):
    c = np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)]) / 255.
    return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
def mezcla(a, b, t): t = np.clip(t, 0, 1)[..., None]; return a * (1 - t) + b * t
def paso(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def rampa(x, *pares):
    out = np.broadcast_to(hx(pares[0][1]), x.shape + (3,)).copy()
    for (a, _), (b, cb) in zip(pares, pares[1:]): out = mezcla(out, hx(cb), paso(a, b, x))
    return out

# ---------- Mallas ----------
def normales(P, cierra=True):
    du = np.gradient(P, axis=0)
    dv = (np.roll(P, -1, 1) - np.roll(P, 1, 1)) if cierra else np.gradient(P, axis=1)
    n = np.cross(du, dv); l = np.linalg.norm(n, axis=-1, keepdims=True)
    return n / np.maximum(l, 1e-9)
def malla(nombre, P, C, mat, cierra=True, rug=None, grosor=0):
    """Grilla (nu, nv, 3) -> objeto con color por vértice"""
    nu, nv = P.shape[:2]; idx = np.arange(nu * nv).reshape(nu, nv)
    j = np.arange(nv if cierra else nv - 1); j2 = (j + 1) % nv
    F = np.stack([idx[:-1][:, j], idx[1:][:, j], idx[1:][:, j2], idx[:-1][:, j2]], -1).reshape(-1, 4)
    me = bpy.data.meshes.new(nombre); me.from_pydata(P.reshape(-1, 3).tolist(), [], F.tolist())
    ca = me.color_attributes.new('col', 'FLOAT_COLOR', 'POINT')
    ca.data.foreach_set('color', np.concatenate([np.clip(C, 0, 1), np.ones(C.shape[:-1] + (1,))], -1).reshape(-1).astype(np.float32))
    ra = me.attributes.new('rug', 'FLOAT', 'POINT')
    ra.data.foreach_set('value', np.broadcast_to(.4 if rug is None else rug, (nu, nv)).reshape(-1).astype(np.float32))
    me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); me.update()
    ob = bpy.data.objects.new(nombre, me); bpy.context.collection.objects.link(ob); ob.data.materials.append(mat)
    if grosor:
        m = ob.modifiers.new('g', 'SOLIDIFY'); m.thickness = grosor; m.offset = 0
    return ob
def perfil(pts, n):
    pts = np.array(pts, float); d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(pts, axis=0), axis=1))]
    t = np.linspace(0, d[-1], n); return np.interp(t, d, pts[:, 0]), np.interp(t, d, pts[:, 1])
def torno(pts, nu=260, nt=800, mod=None):
    """Sólido de revolución; mod(theta) escala el radio"""
    r, z = perfil(pts, nu); th = np.linspace(0, 2 * math.pi, nt, endpoint=False)
    k = 1 if mod is None else mod(th)[None]
    R = r[:, None] * k
    return np.stack([R * np.cos(th), R * np.sin(th), np.broadcast_to(z[:, None], (nu, nt))], -1), th
def ang(th, f=1., semilla=0): return np.stack([np.cos(th) * f + semilla, np.sin(th) * f, np.zeros_like(th)], -1)

def material(nombre, sss=0, rad=(1, .4, .15), esc_sss=.12, coat=0, coat_r=.2, bump=0, bump_esc=30, spec=.5, trans=0, transl=0, bump2=0, bump2_esc=90):
    m = bpy.data.materials.new(nombre); m.use_nodes = True; nt = m.node_tree; N, L = nt.nodes, nt.links
    b = N['Principled BSDF']; o = N['Material Output']
    c = N.new('ShaderNodeAttribute'); c.attribute_name = 'col'; r = N.new('ShaderNodeAttribute'); r.attribute_name = 'rug'
    L.new(c.outputs['Color'], b.inputs['Base Color']); L.new(r.outputs['Fac'], b.inputs['Roughness'])
    b.inputs['Subsurface Weight'].default_value = sss; b.inputs['Subsurface Radius'].default_value = rad; b.inputs['Subsurface Scale'].default_value = esc_sss
    b.inputs['Coat Weight'].default_value = coat; b.inputs['Coat Roughness'].default_value = coat_r
    b.inputs['Specular IOR Level'].default_value = spec; b.inputs['Transmission Weight'].default_value = trans
    co = N.new('ShaderNodeTexCoord'); previo = None
    for f, e in ((bump, bump_esc), (bump2, bump2_esc)):
        if not f: continue
        n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = e; n.inputs['Detail'].default_value = 6; L.new(co.outputs['Object'], n.inputs['Vector'])
        bu = N.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = f; bu.inputs['Distance'].default_value = .03
        L.new(n.outputs['Fac'], bu.inputs['Height'])
        if previo: L.new(previo.outputs['Normal'], bu.inputs['Normal'])
        previo = bu
    if previo: L.new(previo.outputs['Normal'], b.inputs['Normal']); L.new(previo.outputs['Normal'], b.inputs['Coat Normal'])
    if transl:
        t = N.new('ShaderNodeBsdfTranslucent'); mx = N.new('ShaderNodeMixShader'); mx.inputs[0].default_value = transl
        L.new(c.outputs['Color'], t.inputs['Color']); L.new(b.outputs[0], mx.inputs[1]); L.new(t.outputs[0], mx.inputs[2]); L.new(mx.outputs[0], o.inputs['Surface'])
    return m

# ---------- Escena ----------
INCL = math.radians(9)      # la cámara mira apenas desde arriba
def usar_gpu():
    sc = bpy.context.scene; pr = bpy.context.preferences.addons['cycles'].preferences
    for tipo in ('OPTIX', 'CUDA'):
        try:
            pr.compute_device_type = tipo; pr.get_devices()
            for d in pr.devices: d.use = d.type == tipo
            sc.cycles.device = 'GPU'; return
        except Exception: pass
def escena(ancho, alto, px, centro_z, muestras=160, incl=INCL):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'
    usar_gpu()
    sc.cycles.samples = muestras; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 10
    sc.render.film_transparent = True; sc.view_settings.view_transform = 'Standard'; sc.view_settings.look = 'None'
    sc.render.resolution_x = int(ancho * px); sc.render.resolution_y = int(alto * px); sc.render.resolution_percentage = 100
    sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
    w.node_tree.nodes['Background'].inputs[0].default_value = (1, .97, .93, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .42
    cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.ortho_scale = max(ancho, alto); co = bpy.data.objects.new('c', cam); sc.collection.objects.link(co)
    co.location = (0, -20 * math.cos(incl), centro_z + 20 * math.sin(incl)); co.rotation_euler = (math.pi / 2 - incl, 0, 0); sc.camera = co
    def luz(x, y, z, tam, pot, col=(1, 1, 1)):
        l = bpy.data.lights.new('l', 'AREA'); l.size = tam; l.energy = pot; l.color = col; o = bpy.data.objects.new('l', l); sc.collection.objects.link(o)
        o.location = (x, y, z + centro_z)
        from mathutils import Vector
        o.rotation_euler = (Vector((0, 0, centro_z)) - o.location).to_track_quat('-Z', 'Y').to_euler()
    luz(-5, -6, 5.5, 3.2, 620, (1, .96, .9)); luz(6, -5, 1.5, 4, 170, (1, .95, .9)); luz(2, 6, 5, 5, 190, (1, .93, .82)); luz(0, -7, -2.5, 4, 70)
    return sc
def render(ruta):
    bpy.context.scene.render.filepath = ruta; bpy.ops.render.render(write_still=True)
