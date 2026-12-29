'use strict'
const V = (...v) => new T.Vector3(...v),
  boxGeo = new T.BoxGeometry(),
  ballGeo = new T.SphereGeometry(1, 16, 12),
  diskGeo = new T.CylinderGeometry(1, 1, 1, 24),
  matCache = new Map()
function paint(w, h, draw) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  draw(c.getContext('2d'), w, h)
  const t = new T.CanvasTexture(c)
  t.colorSpace = T.SRGBColorSpace
  t.anisotropy = 4
  return t
}
function gradient(ctx, h, stops) {
  let g = ctx.createLinearGradient(0, 0, 0, h)
  stops.forEach(([s, c]) => g.addColorStop(s, c))
  return g
}
const env = new T.CubeTexture(
  Array.from(
    { length: 6 },
    (_, i) =>
      paint(256, 256, (c, w, h) => {
        c.fillStyle =
          i === 2
            ? '#e6f4ff'
            : i === 3
              ? '#343332'
              : gradient(c, h, [
                  [0, '#87b5e5'],
                  [0.36, '#ffffff'],
                  [0.5, '#bdd1ea'],
                  [0.51, '#273640'],
                  [1, '#78818a'],
                ])
        c.fillRect(0, 0, w, h)
        if (i != 2 && i != 3)
          for (let a = 0; a < 34; a++) {
            c.fillStyle = a % 4 ? '#202e36' : '#606c6f'
            c.fillRect(random() * 256, 72 + random() * 57, random() * 28, 68)
          }
      }).image,
  ),
)
env.colorSpace = T.SRGBColorSpace
env.needsUpdate = true
function material(col) {
  if (typeof col !== 'number') return col
  if (!matCache.has(col)) matCache.set(col, new T.MeshLambertMaterial({ color: col }))
  return matCache.get(col)
}
const shiny = (color, r = 0.32) =>
  new T.MeshPhongMaterial({
    color,
    envMap: env,
    combine: T.MixOperation,
    reflectivity: r,
    shininess: 95,
    specular: 0x888888,
    side: T.DoubleSide,
  })
const lit = (color) => new T.MeshBasicMaterial({ color }),
  ink = 0x11151a,
  alloy = shiny(0xaaaaad, 0.65),
  glass = shiny(0x101925, 0.18),
  led = lit(0xf5fdff),
  tail = lit(0xb50919),
  rubber = 0x17191b
function add(parent, m, x = 0, y = 0, z = 0) {
  m.position.set(x, y, z)
  parent.add(m)
  return m
}
const group = (p, ...v) => add(p, new T.Group(), ...v)
function shape(p, g, c, x, y, z, a = 1, b = 1, d = 1) {
  const m = add(p, new T.Mesh(g, material(c)), x, y, z)
  m.scale.set(a, b, d)
  return m
}
function box(p, c, x, y, z, w, h, d) {
  return shape(p, boxGeo, c, x, y, z, w, h, d)
}
function oval(p, c, x, y, z, w, h, d) {
  return shape(p, ballGeo, c, x, y, z, w, h, d)
}
function cyl(p, c, x, y, z, r, h) {
  return shape(p, diskGeo, c, x, y, z, r, h, r)
}
function rod(p, c, a, b, r) {
  let v = V(...a),
    u = V(...b),
    d = u.clone().sub(v),
    m = cyl(p, c, ...v.lerp(u, 0.5).toArray(), r, d.length())
  m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize())
  return m
}
function sign(p, t, x, y, z, w, h, fg = '#fff', bg = '#172135', angle = 0) {
  const key = [t, fg, bg, w / h].join('/')
  if (!matCache.has(key)) {
    let map = paint(512, 128, (c, W, H) => {
      c.fillStyle = bg
      c.fillRect(0, 0, W, H)
      c.strokeStyle = fg
      c.lineWidth = 3
      c.strokeRect(6, 6, 500, 116)
      c.fillStyle = fg
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.font = 'bold 84px Arial'
      c.fillText(t, 256, 68, 480)
    })
    matCache.set(key, new T.MeshBasicMaterial({ map }))
  }
  let m = shape(p, new T.PlaneGeometry(w, h), matCache.get(key), x, y, z)
  m.rotation.y = angle
  return m
}
// Bake fixed parts in local coordinates. Preserve normals, UVs and material boundaries.
function bake(p) {
  p.updateWorldMatrix(true, true)
  const inv = p.matrixWorld.clone().invert(),
    sets = new Map()
  p.traverse((m) => {
    if (!m.isMesh) return
    let a = sets.get(m.material)
    if (!a) {
      a = { pos: [], nor: [], uv: [], ids: [] }
      sets.set(m.material, a)
    }
    let tr = inv.clone().multiply(m.matrixWorld),
      nm = new T.Matrix3().getNormalMatrix(tr),
      g = m.geometry,
      b = g.attributes,
      start = a.pos.length / 3,
      q = V()
    for (let i = 0; i < b.position.count; i++) {
      q.fromBufferAttribute(b.position, i).applyMatrix4(tr)
      a.pos.push(q.x, q.y, q.z)
      q.fromBufferAttribute(b.normal, i).applyNormalMatrix(nm)
      a.nor.push(q.x, q.y, q.z)
      a.uv.push(b.uv?.getX(i) || 0, b.uv?.getY(i) || 0)
    }
    for (let i = 0; i < (g.index?.count ?? b.position.count); i++)
      a.ids.push(start + (g.index ? g.index.getX(i) : i))
  })
  p.clear()
  for (let [mat, a] of sets) {
    let g = new T.BufferGeometry()
    for (let [n, b, s] of [
      ['position', a.pos, 3],
      ['normal', a.nor, 3],
      ['uv', a.uv, 2],
    ])
      g.setAttribute(n, new T.Float32BufferAttribute(b, s))
    g.setIndex(a.ids)
    let m = shape(p, g, mat, 0, 0, 0)
    m.castShadow = m.receiveShadow = true
  }
  return p
}
const shade = new T.MeshBasicMaterial({
  transparent: true,
  depthWrite: false,
  map: paint(128, 128, (c) => {
    let g = c.createRadialGradient(64, 64, 14, 64, 64, 64)
    g.addColorStop(0, '#000c')
    g.addColorStop(0.6, '#0007')
    g.addColorStop(1, '#0000')
    c.fillStyle = g
    c.fillRect(0, 0, 128, 128)
  }),
})
function shadow(p, w, d) {
  shape(p, new T.PlaneGeometry(w, d), shade, 0, 0.018, 0).rotation.x = -pi / 2
}
// Cross sections along the chassis, each with its own taper and belt line.
function loft(p, m, profiles) {
  const a = [],
    idx = []
  let n
  profiles.forEach(([z, w, b, t, k = 0.91], i) => {
    let h = t - b,
      pts = [
        [-0.9, b],
        [-0.98, b + 0.07 * h],
        [-1, b + 0.25 * h],
        [-1.001, b + 0.48 * h],
        [-0.988, b + 0.78 * h],
        [-0.967, b + 0.86 * h],
        [-k, t - 0.04 * h],
        [-k * 0.86, t],
        [0, t + 0.026 * h],
        [k * 0.86, t],
        [k, t - 0.04 * h],
        [0.967, b + 0.86 * h],
        [0.988, b + 0.78 * h],
        [1.001, b + 0.48 * h],
        [1, b + 0.25 * h],
        [0.98, b + 0.07 * h],
        [0.9, b],
      ]
    n = pts.length
    pts.forEach(([x, y], j) => {
      a.push(x * w, y, z)
      if (i) {
        let l = i * n + j,
          r = i * n + ((j + 1) % n)
        idx.push(l - n, l, r, r, r - n, l - n)
      }
    })
  })
  let last = a.length / 3 - n
  for (let j = 1; j < n - 1; j++) idx.push(0, j, j + 1, last, last + j + 1, last + j)
  let g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(a, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  return shape(p, g, m, 0, 0, 0)
}
function tire(p, x, y, z, r, w, detail, spokes = 7) {
  let h = group(p, x, y, z)
  h.name = 'axle'
  h.userData.radius = r
  if (!detail) {
    cyl(h, rubber, 0, 0, 0, r, w).rotation.z = pi / 2
    cyl(h, alloy, 0, 0, 0, r * 0.65, w + 0.01).rotation.z = pi / 2
    cyl(h, ink, 0, 0, 0, r * 0.54, w + 0.015).rotation.z = pi / 2
    return h
  }
  // Rounded tread and sidewalls, machined rims, split spokes, brake rotors and lug nuts.
  const bike = x === 0,
    sides = bike ? [-1, 1] : [Math.sign(x)]
  const profile = [
    [0.63, -0.46],
    [0.84, -0.51],
    [0.944, -0.44],
    [0.99, -0.34],
    [1, -0.17],
    [1, 0.17],
    [0.99, 0.34],
    [0.944, 0.44],
    [0.84, 0.51],
    [0.63, 0.46],
  ]
  const tyre = new T.LatheGeometry(
    profile.map(([u, v]) => new T.Vector2(u * r, v * w)),
    48,
  )
  shape(h, tyre, 0x1c1e21, 0, 0, 0).rotation.z = pi / 2
  const ring = (col, offset, radius, width) => {
    shape(h, new T.TorusGeometry(r * radius, width, 6, 48), col, offset, 0, 0).rotation.y = pi / 2
  }
  for (const u of [-0.22, 0, 0.22]) ring(0x111215, w * u, 0.998, 0.003)
  if (!bike) cyl(h, ink, 0, 0, 0, r * 0.664, w * 0.76).rotation.z = pi / 2
  for (const side of sides) {
    const ox = w * side * 0.5
    ring(0x2b2c30, ox, 0.79, 0.004)
    ring(alloy, ox, 0.667, 0.012)
    cyl(h, 0x606267, ox * 0.84, 0, 0, r * 0.458, 0.014).rotation.z = pi / 2
    cyl(h, ink, ox * 0.93, 0, 0, r * 0.239, 0.018).rotation.z = pi / 2
    for (let j = 0; j < spokes; j++) {
      const arm = group(h)
      arm.rotation.x = (j * 2 * pi) / spokes
      for (const dir of [-1, 1]) {
        const spoke = box(
          arm,
          j % 2 && spokes > 9 ? 0x91969c : alloy,
          ox * 1.04,
          0.39 * r,
          dir * 0.036 * r,
          0.028,
          r * 0.54,
          r * (bike ? 0.047 : 0.061),
        )
        spoke.rotation.x = dir * 0.112
      }
    }
    cyl(h, alloy, ox * 1.1, 0, 0, r * 0.17, 0.039).rotation.z = pi / 2
    cyl(h, ink, ox * 1.15, 0, 0, r * 0.074, 0.043).rotation.z = pi / 2
    for (let k = 0; k < 5; k++)
      cyl(
        h,
        ink,
        ox * 1.15,
        0.126 * r * cos((2 * pi * k) / 5),
        0.126 * r * sin((2 * pi * k) / 5),
        0.008,
        0.04,
      ).rotation.z = pi / 2
  }
  bake(h)
  return h
}
function rider(p, pol) {
  const coat = pol ? 0xdde7e9 : 0x218457
  oval(p, coat, 0, 1.33, -0.11, 0.255, 0.38, 0.18).rotation.x = 0.19
  oval(p, 0xe1b77e, 0, 1.73, -0.02, 0.137, 0.17, 0.145)
  oval(p, pol ? 0xffffff : ink, 0, 1.8, -0.04, 0.17, 0.175, 0.19)
  oval(p, glass, 0, 1.77, 0.072, 0.154, 0.11, 0.124)
  for (let s of [-1, 1]) {
    rod(p, coat, [s * 0.2, 1.55, -0.07], [s * 0.285, 1.29, 0.1], 0.076)
    rod(p, coat, [s * 0.285, 1.29, 0.1], [s * 0.32, 1.23, 0.4], 0.062)
    rod(p, ink, [s * 0.13, 1, -0.25], [s * 0.25, 0.75, 0.16], 0.107)
    rod(p, ink, [s * 0.25, 0.75, 0.16], [s * 0.26, 0.39, -0.07], 0.085)
    oval(p, ink, s * 0.26, 0.36, 0.02, 0.1, 0.08, 0.17)
  }
  if (pol) {
    for (let s of [-1, 1]) {
      rod(p, 0x0753aa, [s * 0.244, 1.51, -0.041], [s * 0.271, 1.415, 0.028], 0.081)
      oval(p, ink, s * 0.318, 1.241, 0.39, 0.066, 0.074, 0.088)
      box(p, 0x164887, s * 0.16, 1.789, -0.047, 0.021, 0.044, 0.179)
    }
    sign(p, 'POLISI', 0, 1.39, -0.326, 0.357, 0.11, 'white', '#164894', pi)
    oval(p, 0xaccb2a, 0, 1.317, -0.129, 0.265, 0.316, 0.19)
    box(p, ink, 0, 1.144, -0.13, 0.445, 0.086, 0.354)
    for (let s of [-1, 1]) rod(p, roadWhite, [s * 0.153, 1.55, -0.247], [s * 0.159, 1.178, -0.279], 0.022)
  }
  if (pol) sign(p, 'POLISI', 0, 1.4, -0.323, 0.35, 0.098, 'white', '#173784', pi)
}
const models = new Map()
function makeCar(spec, pol = false, color = 0x101722, id = '', detail = false, plateKind = pol ? 1 : 0) {
  let key = [spec[0], spec[1] === 'bus' ? cfg.city : 0, pol, color, id, detail, plateKind].join('|')
  if (models.has(key)) return models.get(key).clone()
  if (models.size >= 72) {
    let old = models.keys().next().value
    models.get(old).traverse((m) => {
      if (m.geometry?.index && m.geometry !== boxGeo && m.geometry !== ballGeo && m.geometry !== diskGeo)
        m.geometry.dispose()
    })
    models.delete(old)
  }
  let root = new T.Group(),
    p = group(root),
    [name, type, L, W, H] = spec,
    w = W / 2,
    l = L / 2,
    bike = type === 'bike',
    van = type === 'van',
    sedan = type === 'sedan',
    truck = type === 'truck',
    bus = type === 'bus',
    rescue = special.includes(spec),
    body = shiny(color, pol ? 0.11 : 0.155)
  const [, plateBg, plateFg] = plateTypes[plateKind]
  const [belt, cowl, back, slope, style, wheelbase, spokes] = variants[name] || [
    0.605,
    van || truck || bus ? 0.88 : 0.49,
    -0.94,
    0.18,
    'bars',
    0.654,
    7,
  ]
  root.userData.dynamic = detail
  const wheels = detail ? root : p
  p.name = 'sprung'
  shadow(root, W * 1.75, L * 1.36)
  if (bike) {
    const boxer = name.startsWith('BMW'),
      tracer = name.startsWith('MT'),
      tour = name.includes('FJR')
    if (boxer)
      for (let s of [-1, 1]) {
        cyl(p, alloy, 0.276 * s, 0.568, 0.157, 0.152, 0.28).rotation.z = pi / 2
        for (let j = 0; j < 5; j++)
          cyl(p, ink, (0.336 + j * 0.023) * s, 0.568, 0.157, 0.146, 0.008).rotation.z = pi / 2
      }
    if (tracer)
      for (let s of [-1, 1]) rod(p, 0xb99134, [0.11 * s, 0.336, 0.735], [0.11 * s, 1.26, 0.46], 0.046)
    if (tour)
      for (let s of [-1, 1]) rod(p, alloy, [0.262 * s, 0.381, -0.921], [0.231 * s, 0.273, 0.04], 0.073)
    for (let j of [-1, 1]) {
      const arc = shape(p, new T.TorusGeometry(0.381, 0.043, 8, 24, pi * 0.73), body, 0, 0.33, j * 0.735)
      arc.rotation.set(0.38, pi / 2, 0, 'XYZ')
      arc.scale.z = 2.22
    }
    if (detail) {
      for (let side of [-1, 1]) {
        rod(p, alloy, [side * 0.252, 0.331, -0.929], [side * 0.246, 0.343, -0.17], 0.056)
        rod(p, ink, [side * 0.253, 0.36, -0.16], [side * 0.254, 0.712, 0.27], 0.035)
        oval(p, body, side * 0.208, 0.753, 0.312, 0.11, 0.309, 0.225)
        oval(p, pol ? 0x114db7 : ink, side * 0.201, 1.036, 0.67, 0.125, 0.108, 0.07)
        oval(p, ink, side * 0.14, 0.988, 0.762, 0.148, 0.099, 0.044)
        oval(p, ink, side * 0.316, 1.224, 0.382, 0.082, 0.067, 0.085)
        rod(p, 0xdcdfe7, [side * 0.135, 1.52, -0.252], [side * 0.164, 1.2, -0.278], 0.023)
      }
      if (pol) {
        sign(p, 'POLISI', 0, 1.156, 0.655, 0.345, 0.095, 'white', '#1644a5')
        box(p, 0x103fa3, 0, 1.804, -0.222, 0.241, 0.044, 0.018)
      }
    }
    for (let s of [-1, 1]) {
      tire(wheels, 0, 0.338, s * 0.735, 0.338, 0.146, detail)
      rod(p, alloy, [s * 0.11, 0.32, 0.735], [s * 0.11, 1.27, 0.36], 0.036)
      rod(p, ink, [0, 0.35, -0.73], [0, 0.54, 0.09], 0.068)
      box(p, body, s * 0.286, 0.77, -0.66, 0.213, tracer ? 0.276 : 0.38, tour ? 0.612 : 0.53)
      box(p, pol ? 0x104bb5 : ink, s * 0.29, 0.78, -0.67, 0.22, 0.085, 0.54)
      rod(p, ink, [0, 1.17, 0.39], [0.36 * s, 1.23, 0.39], 0.03)
      oval(p, body, 0.36 * s, 1.24, 0.51, 0.101, 0.062, 0.09)
      if (detail) {
        box(p, ink, 0.286 * s, 0.959, -0.66, 0.224, 0.037, 0.55)
        box(p, alloy, 0.394 * s, 0.837, -0.67, 0.02, 0.047, 0.14)
        rod(p, ink, [s * 0.28, 0.743, -0.21], [s * 0.24, 0.392, 0.385], 0.032)
        rod(p, alloy, [s * 0.28, 0.591, 0.016], [s * 0.3, 0.632, 0.391], 0.021)
        box(p, 0x103c84, s * 0.305, 0.882, 0.42, 0.038, 0.148, 0.459).rotation.x = -0.28
        if (pol) sign(p, 'POLISI', s * 0.404, 0.769, -0.66, 0.464, 0.085, 'white', '#134387', (s * pi) / 2)
        if (tracer) rod(p, 0xc78e35, [s * 0.138, 0.36, 0.717], [s * 0.138, 1.214, 0.41], 0.033)
        else box(p, ink, s * 0.167, 0.984, 0.819, 0.259, 0.127, 0.041).rotation.z = s * (tour ? 0.31 : 0.04)
        if (boxer)
          for (let k of [-1, 1]) cyl(p, led, s * 0.17 + k * 0.05, 1, 0.859, 0.036, 0.032).rotation.x = pi / 2
      }
    }
    oval(p, ink, 0, 0.58, 0, 0.24, 0.33, 0.45)
    oval(p, body, 0, 0.93, 0.22, 0.258, 0.24, 0.36)
    if (detail)
      for (let s of [-1, 1]) {
        const flank = group(p, s * (boxer ? 0.331 : 0.276), 0.78, 0.334)
        flank.rotation.x = tour ? 0.43 : 0.17
        if (!tracer) {
          oval(flank, body, 0, 0.071, 0, 0.077, 0.275, boxer ? 0.232 : 0.279)
          for (let k = -1; k <= 1; k++)
            box(flank, ink, s * 0.073, 0.038 + k * 0.051, 0.014, 0.018, 0.018, 0.193).rotation.x = -0.24
          box(flank, 0x104db1, s * 0.067, 0.187, -0.03, 0.02, 0.046, 0.229).rotation.x = 0.21
        } else {
          box(flank, ink, 0, 0.032, -0.114, 0.067, 0.115, 0.39).rotation.x = -0.45
          box(p, ink, s * 0.121, 1, 0.92, 0.224, 0.134, 0.085).rotation.z = -s * 0.33
          box(p, led, s * 0.121, 1, 0.97, 0.187, 0.031, 0.024).rotation.z = -s * 0.33
        }
        rod(p, 0xc4c6c8, [s * 0.26, 0.309, -0.05], [s * 0.26, 0.753, -0.36], 0.026)
        rod(p, ink, [s * 0.27, 0.63, -0.28], [s * 0.27, 0.55, -0.36], 0.049)
        box(p, 0x1a2535, s * 0.317, 1.217, 0.399, 0.105, 0.091, 0.118)
      }
    loft(p, body, [
      [0.17, 0.22, 0.71, 1.12],
      [0.48, W * (boxer ? 0.429 : 0.356), tracer ? 0.839 : 0.62, 1.195],
      [0.747, W * 0.332, 0.85, 1.157],
      [tracer ? 0.926 : 0.82, 0.098, tracer ? 0.89 : 0.957, 1.05],
    ])
    for (let s of [-1, 1]) {
      box(p, 0x1852ab, s * 0.253, 1.061, 0.712, 0.145, 0.092, 0.138).rotation.z = s * 0.34
      box(
        p,
        led,
        s * 0.143,
        boxer ? 0.958 : 1.001,
        tracer ? 0.914 : 0.86,
        0.177,
        boxer ? 0.018 : 0.047,
        0.033,
      ).rotation.z = s * (tour ? 0.35 : tracer ? -0.36 : 0.09)
    }
    oval(
      p,
      glass,
      0,
      1.258,
      0.596,
      tracer ? 0.153 : 0.244,
      H * (boxer ? 0.223 : tour ? 0.175 : 0.121),
      0.042,
    ).rotation.x = tracer ? -0.57 : -0.3
    oval(p, ink, 0, 0.91, -0.394, 0.19, 0.082, 0.41)
    box(p, tail, 0, 0.8, -0.954, 0.3, 0.09, 0.05)
    if (pol) {
      box(p, body, 0, 1.074, -0.79, 0.56, 0.31, 0.38)
      sign(p, 'PATWAL', 0, 1.07, -0.983, 0.45, 0.115, 'white', '#193e9d', pi)
      rod(p, ink, [0.224, 1, -0.8], [0.224, 1.8, -0.8], 0.014)
    }
    if (detail) {
      if (pol) sign(p, 'PATWAL', 0, 1.28, 0.654, 0.288, 0.072, 'white', '#193f8c')
      for (let k of [-1, 1]) {
        rod(p, ink, [k * 0.2, 1.17, 0.648], [k * (tracer ? 0.14 : 0.196), 1.36, 0.588], 0.013)
        if (boxer) rod(p, alloy, [k * 0.39, 0.36, 0.017], [k * 0.398, 0.51, 0.39], 0.025)
        if (tracer) rod(p, 0xc44c22, [k * 0.215, 0.91, -0.32], [k * 0.241, 0.617, 0.26], 0.032)
      }
    }
    rider(p, pol)
    if (id) sign(p, id, 0, 0.616, -0.96, 0.33, 0.112, plateFg, plateBg, pi)
  } else {
    const r = truck || bus ? 0.485 : sedan ? 0.327 : 0.407,
      base = H * belt,
      f = cowl,
      rear = back
    loft(p, body, [
      [-l, w * (sedan ? 0.785 : 0.86), 0.35, base * 0.95],
      [-l * 0.99, w * 0.92, 0.315, base * 0.982],
      [-l * 0.962, w * 0.975, 0.29, base],
      [-l * 0.805, w, 0.255, base * 1.012],
      [l * cowl, w, 0.25, base],
      [l * Math.max(cowl + 0.001, 0.712), w, 0.259, base * (sedan ? 0.984 : 1)],
      [l * 0.875, w * (sedan ? 0.965 : 0.991), 0.295, base * (style === 'wing' ? 0.91 : 0.984)],
      [l * 0.98, w * 0.922, 0.343, base * 0.942],
      [l, w * 0.845, 0.415, base * 0.91],
    ])
    const rearPillar = rear + (sedan ? 0.245 : 0.087)
    loft(p, glass, [
      [l * rear, w * 0.93, base * 0.955, base + 0.071],
      [l * (rearPillar - 0.036), w * 0.942, base * 0.96, H * 0.911, 0.87],
      [l * rearPillar, w * 0.955, base * 0.964, H * 0.946, 0.85],
      [l * (rearPillar + 0.056), w * 0.958, base * 0.967, H * 0.958, 0.847],
      [l * (f - slope), w * 0.944, base * 0.96, H * 0.952, 0.84],
      [l * (f - slope + 0.049), w * 0.937, base * 0.963, H * (sedan ? 0.916 : 0.899), 0.851],
      [l * f, w * 0.9, base * 0.966, base + 0.058],
    ])
    const z1 = rear + (sedan ? 0.245 : 0.087),
      z2 = f - slope
    loft(p, body, [
      [z1 * l - 0.043, w * 0.745, H * 0.935, H * 0.955],
      [z1 * l + 0.16, w * 0.833, H * 0.935, H * 0.99],
      [z2 * l - 0.16, w * 0.825, H * 0.935, H * 0.99],
      [z2 * l + 0.04, w * 0.741, H * 0.934, H * 0.956],
    ])
    if (bus || name === 'Angkot') {
      const n = bus ? 7 : 4
      for (let s of [-1, 1]) {
        for (let j = 0; j < n; j++) {
          const z = -l * 0.835 + ((j + 0.5) * L * 0.82) / n
          box(p, glass, s * w * 0.978, H * 0.75, z, 0.071, 0.272 * H, (L * 0.773) / n)
          box(p, alloy, s * w * 1.015, H * 0.819, z, 0.016, 0.019, (L * 0.773) / n)
        }
        sign(
          p,
          bus ? (cfg.city ? 'Transjakarta' : 'Trans Patriot') : 'ANGKOT',
          s * (w + 0.026),
          H * 0.413,
          -0.4,
          bus ? 2.88 : 1.19,
          0.29,
          'white',
          '#174b87',
          (s * pi) / 2,
        )
      }
    }
    if (truck) box(p, body, 0, H * 0.654, -l * 0.292, W * 0.985, H * 0.725, L * 0.683)
    if (detail) {
      for (let t of [-1, 1]) {
        rod(p, body, [t * w * 0.31, base + 0.03, l * 0.48], [t * w * 0.42, base * 0.971, l * 0.928], 0.02)
        rod(
          p,
          ink,
          [t * w * 0.04, base + 0.09, l * f + 0.02],
          [t * w * 0.747, base + 0.09, l * f + 0.02],
          0.013,
        )
      }
      box(p, ink, 0, 0.298, l * 0.989, W * 0.826, 0.073, 0.11)
      box(p, ink, 0, base * 0.665, -l * 0.992, W * 0.39, 0.247, 0.088)
    }
    for (let s of [-1, 1]) {
      for (let j of [-1, 1]) {
        let z = l * wheelbase * j
        oval(p, ink, s * w * 0.953, r, z, 0.069, r * 1.14, r * 1.13)
        tire(wheels, s * (w - 0.074), r, z, r, 0.258, detail, spokes)
        if (detail) {
          let arch = new T.Mesh(new T.TorusGeometry(r * 1.103, 0.039, 8, 24, pi), material(ink))
          arch.rotation.y = pi / 2
          add(p, arch, s * (w + 0.009), r, z)
        }
      }
      rod(p, alloy, [s * w * 0.956, base, l * rear], [s * w * 0.956, base, l * f], 0.018)
      rod(p, body, [s * w * 0.92, base, l * f], [s * w * 0.79, H * 0.95, z2 * l], 0.043)
      rod(p, body, [s * w * 0.922, base, l * rear], [s * w * 0.793, H * 0.95, z1 * l], 0.063)
      for (let z = z1 * l + 0.55; z < z2 * l - 0.25; z += 1.03)
        rod(p, ink, [s * w * 0.989, base, z], [s * w * 0.904, H * 0.953, z], 0.069)
      box(p, ink, s * w * 0.985, 0.313, 0, 0.082, 0.108, L * 0.55)
      for (let z of [-0.99, 0.09]) box(p, alloy, s * w, base * 0.89, z, 0.037, 0.045, 0.218)
      if (detail) {
        const side = s * (w + 0.007)
        for (const dz of [-l * 0.42, -0.018, l * 0.435]) {
          rod(p, 0x222630, [side, base * 0.34, dz * 0.92], [side, base * 0.816, dz], 0.006)
          rod(p, 0x222630, [side, base * 0.816, dz], [s * w * 0.96, base, dz], 0.007)
        }
        box(p, alloy, side, 0.381, 0.024, 0.022, 0.025, L * 0.506)
        if (!sedan) {
          box(p, ink, side, 0.278, 0, 0.18, 0.059, L * 0.499)
          box(p, alloy, side + s * 0.088, 0.28, 0, 0.014, 0.026, L * 0.486)
        }
        for (let j of [-1, 1]) {
          const trim = group(p, s * (w + 0.009), r, j * l * wheelbase)
          const wide = style === 'armor' || style === 'utility'
          const arc = shape(
            trim,
            new T.TorusGeometry(r * 1.14, wide ? 0.058 : 0.023, 7, 32, pi),
            body,
            0,
            0,
            0,
          )
          arc.rotation.y = pi / 2
          if (wide) for (let k of [-1, 1]) box(trim, body, 0, -0.075, k * r * 1.14, 0.106, 0.196, 0.106)
        }
      }
      if (pol) {
        box(p, 0x0e45a4, s * w, 0.675, 0, 0.024, 0.285, L * 0.48)
        sign(p, 'POLISI', s * (w + 0.017), 0.68, 0, 1.04, 0.242, 'white', '#1140a1', (s * pi) / 2)
      }
      if (pol && detail) {
        for (let i = 0; i < 5; i++)
          for (let j = 0; j < 2; j++)
            box(
              p,
              (i + j) % 2 ? 0xddbb39 : 0x154698,
              s * (w + 0.019),
              0.575 + j * 0.098,
              0.62 + i * 0.097,
              0.012,
              0.097,
              0.097,
            )
        box(p, 0xf9c42e, s * (w + 0.017), 0.478, 0, 0.018, 0.034, L * 0.448)
        box(p, 0x12346c, s * (w + 0.017), 0.432, 0, 0.018, 0.039, L * 0.443)
      }
      if (rescue || bus || name === 'Angkot')
        box(p, rescue ? 0xd32125 : 0xf4c121, w * s, base * 0.78, 0, 0.032, 0.112, L * 0.84)
      rod(
        p,
        ink,
        [s * w * 0.88, base + 0.02, l * f - 0.22],
        [s * (w + 0.1), base + 0.115, l * f - 0.23],
        0.042,
      )
      oval(p, body, s * (w + 0.128), base + 0.149, l * f - 0.23, 0.165, 0.084, 0.105)
      box(p, tail, w * s * 0.682, base * 0.8, -l * 0.989, w * 0.453, 0.144, 0.059).rotation.y = -s * 0.26
      box(p, led, s * w * 0.73, 0.447, l * 0.99, 0.123, 0.049, 0.054)
      if (detail && !sedan && style !== 'armor')
        rod(p, alloy, [s * w * 0.65, H + 0.027, z1 * l + 0.1], [s * w * 0.65, H + 0.027, z2 * l - 0.1], 0.027)
    }
    face(p, style, w, l, base, body, pol)
    if (style === 'jet' || style === 'blade') {
      box(p, body, 0, base + 0.12, -l * 0.941, W * 0.892, 0.047, 0.205)
      for (let s of [-1, 1]) box(p, ink, s * w * 0.656, base + 0.04, -l * 0.923, 0.055, 0.142, 0.15)
    }
    if (style === 'utility') cyl(p, rubber, 0, 1.12, -l - 0.087, 0.394, 0.195).rotation.x = pi / 2
    if (style === 'shield' || style === 'wing')
      box(p, tail, 0, base * 0.816, -l - 0.032, w * 1.523, 0.038, 0.033)
    if (detail) {
      const rearY = base * 0.799,
        spanWidth =
          style === 'utility'
            ? 0.211
            : style === 'jet'
              ? 0.405
              : style === 'split'
                ? 0.61
                : style === 'armor'
                  ? 0.272
                  : 0.563
      for (let s of [-1, 1]) {
        const housing = group(p, s * w * (0.97 - spanWidth / 2), rearY, -l - 0.018)
        housing.rotation.y = -s * 0.215
        const tall = ['armor', 'utility', 'cascade'].includes(style)
        const ht = tall ? 0.34 : style === 'split' ? 0.112 : 0.154
        box(housing, 0x351019, 0, 0, 0, w * spanWidth, ht, 0.084)
        if (style === 'jet' || style === 'utility') {
          for (let k of [-1, 1])
            cyl(housing, tail, k * w * spanWidth * 0.235, 0, -0.048, spanWidth * 0.19, 0.029).rotation.x =
              pi / 2
        } else {
          for (let k of [-1, 1])
            box(housing, lit(0xff2731), 0, k * ht * 0.31, -0.049, w * spanWidth * 0.94, 0.021, 0.019)
          box(housing, tail, s * w * spanWidth * 0.404, 0, -0.047, 0.035, ht * 0.83, 0.025)
        }
        box(p, tail, s * w * 0.72, 0.368, -l - 0.023, 0.225, 0.034, 0.03)
        if (!van) cyl(p, alloy, s * w * 0.61, 0.278, -l + 0.013, 0.058, 0.183).rotation.x = pi / 2
      }
      if (!sedan) {
        box(p, body, 0, H * 0.945, -l * 0.927, W * 0.822, 0.077, 0.294)
        rod(p, ink, [-w * 0.49, base + 0.133, -l * 0.939], [w * 0.19, base + 0.065, -l * 0.969], 0.016)
      }
      if (pol) {
        sign(p, 'POLISI', 0, base * 0.903, -l - 0.068, 0.74, 0.142, '#fff', '#15488b', pi)
        for (let k = -2; k <= 2; k++)
          box(
            p,
            Math.abs(k) % 2 ? 0xe2c728 : 0x135dbd,
            k * 0.25,
            0.398,
            -l - 0.038,
            0.236,
            0.077,
            0.02,
          ).rotation.z = -0.19
      }
    }
    box(p, alloy, 0, base * 0.823, -l - 0.012, w * 1.08, 0.036, 0.029)
    box(p, ink, 0, 0.334, -l * 0.979, W * 0.89, 0.152, 0.102)
    if (id)
      for (let s of [-1, 1])
        sign(
          p,
          id,
          0,
          s === 1 ? 0.499 : base * 0.66,
          s * (l + (s === 1 ? 0.143 : style === 'utility' ? 0.193 : 0.068)),
          0.545,
          0.158,
          plateFg,
          plateBg,
          s === 1 ? 0 : pi,
        )
    if (bus || rescue) sign(p, name, 0, H * 0.875, -l - 0.02, W * 0.79, 0.32, 'white', '#96312a', pi)
    if (truck && rescue)
      for (let s of [-1, 1]) {
        box(p, alloy, s * w, H * 0.609, -1, 0.034, 1.35, 3.56)
        rod(p, alloy, [s * 0.33, H * 1.04, -l], [s * 0.33, H * 1.04, l * 0.5], 0.052)
      }
  }
  bake(p)
  if (!detail && !bike) {
    const light = box(root, lit(0xff3027), 0, H * belt * 0.822, -l - 0.058, W * 0.713, 0.036, 0.04)
    light.name = 'brake'
    light.visible = false
  }
  if (detail && !bike) {
    for (let side of [-1, 1]) {
      const indicator = box(
        root,
        lit(0xffaa00),
        side * w * 0.716,
        H * belt * 0.763,
        -l * 1.012,
        w * 0.397,
        0.052,
        0.047,
      )
      indicator.name = side > 0 ? 'left' : 'right'
      indicator.visible = false
    }
    let brake = box(root, lit(0xff3418), 0, H * 0.915, -l * (sedan ? 0.536 : 0.946), w * 0.61, 0.041, 0.048)
    brake.name = 'brake'
    brake.visible = false
  }
  if (detail && !bike) {
    const door = group(root, w, 0, -0.07)
    door.name = 'door'
    box(door, body, 0, H * 0.417, -0.53, 0.058, H * 0.378, 1.06)
    box(door, glass, 0, H * 0.77, -0.53, 0.045, H * 0.307, 1.038)
    box(door, alloy, 0.041, H * 0.537, -0.887, 0.06, 0.05, 0.173)
    door.visible = false
  }
  if (pol || rescue) {
    const rack = group(root, 0, bike ? 1.284 : H + 0.13, bike ? -0.79 : 0.034)
    box(rack, ink, 0, -0.075, 0, bike ? 0.56 : 1.16, 0.042, 0.29)
    for (let s of [-1, 1]) {
      box(rack, ink, s * (bike ? 0.14 : 0.414), -0.109, 0, 0.112, 0.093, 0.139)
      box(
        rack,
        s < 0 ? 0x1d4382 : 0x9e1a21,
        s * (bike ? 0.158 : 0.29),
        0,
        0,
        bike ? 0.226 : 0.55,
        0.088,
        0.224,
      )
      for (let i = 0; i < 4; i++)
        box(
          rack,
          alloy,
          s * ((bike ? 0.055 : 0.098) + i * (bike ? 0.055 : 0.12)),
          0,
          0.114,
          0.017,
          0.076,
          0.009,
        )
    }
    bake(rack)
  }
  if (pol || rescue) {
    for (let s of [-1, 1]) {
      const m = box(
        root,
        lit(s < 0 ? 0x1748ff : 0xff1510),
        s * (bike ? 0.158 : 0.29),
        bike ? 1.284 : H + 0.13,
        bike ? -0.79 : 0.034,
        bike ? 0.245 : 0.554,
        0.13,
        0.254,
      )
      m.name = s < 0 ? 'blue' : 'red'
    }
  }
  models.set(key, root)
  return root.clone()
}
function flash(car, on, t) {
  for (let k of ['blue', 'red']) {
    let b = car.getObjectByName(k)
    if (b) b.visible = on && (Math.floor(t * 8) % 2 === 0) === (k === 'blue')
  }
}
// Beltline height, cowl, rear glass, roof taper, front fascia, axle spacing, rim.
const variants = {
  'Garuda MV3 Limousine': [0.64, 0.51, -0.957, 0.17, 'armor', 0.634, 10],
  'Maung Jelajah': [0.585, 0.46, -0.92, 0.115, 'utility', 0.713, 5],
  'Alphard Executive': [0.555, 0.87, -0.97, 0.388, 'cascade', 0.642, 12],
  'Camry V': [0.671, 0.55, -0.645, 0.42, 'wing', 0.605, 9],
  'Fortuner G': [0.605, 0.56, -0.92, 0.275, 'blade', 0.59, 6],
  'Land Cruiser 300': [0.633, 0.49, -0.952, 0.232, 'bars', 0.614, 8],
  'Lancer EX': [0.662, 0.48, -0.586, 0.325, 'jet', 0.616, 6],
  'Mazda 6': [0.696, 0.396, -0.678, 0.355, 'shield', 0.606, 10],
  Vios: [0.634, 0.618, -0.577, 0.402, 'hourglass', 0.635, 8],
  Galant: [0.617, 0.384, -0.51, 0.264, 'split', 0.589, 5],
}
function face(p, style, w, l, base, body, pol) {
  const z = l + 0.057,
    lower = 0.306,
    upper = base * 0.914
  const row = (y, a, b, h, d, col) => box(p, col, 0, y, z + d, w * b, h, a)
  if (style === 'armor') {
    // MV3: tapered chrome surround, interlocking mesh and a body-colour bumper.
    const steel = shiny(0xd4d4cf, 0.41)
    box(p, body, 0, 0.554, l + 0.013, 1.83, 0.49, 0.147)
    box(p, ink, 0, 0.424, l + 0.091, 0.976, 0.124, 0.031)
    for (let s of [-1, 1]) {
      box(p, ink, s * 0.722, 0.524, l + 0.095, 0.31, 0.174, 0.048).rotation.z = s * 0.18
      box(p, led, s * 0.722, 0.532, l + 0.124, 0.197, 0.048, 0.021)
      const lamp = group(p, s * 0.757, 0.965, l + 0.028)
      lamp.rotation.y = s * 0.214
      box(lamp, steel, 0, 0, 0, 0.382, 0.309, 0.112)
      box(lamp, ink, 0, 0, 0.057, 0.352, 0.28, 0.018)
      for (let t of [-1, 1]) {
        box(lamp, led, 0, t * 0.096, 0.071, 0.27, 0.025, 0.01)
        box(lamp, led, t * 0.129, 0, 0.071, 0.017, 0.21, 0.01)
        box(lamp, led, 0, t * 0.027, 0.073, 0.104, 0.021, 0.016)
      }
      rod(p, steel, [s * 0.415, 0.719, z + 0.047], [s * 0.618, 1.126, z + 0.047], 0.029)
    }
    for (let k = 0; k < 9; k++) {
      const span = 0.41 + 0.023 * k
      box(p, ink, 0, 0.732 + k * 0.046, z, 2 * span, 0.051, 0.078)
      for (let n = -Math.floor(span / 0.087); n <= Math.floor(span / 0.087); n++) {
        let seg = box(p, steel, n * 0.087, 0.732 + k * 0.046, z + 0.044, 0.095, 0.015, 0.009)
        seg.rotation.z = n % 2 ? -0.41 : 0.41
      }
    }
    for (const [y, b] of [
      [1.127, 1.253],
      [0.705, 0.851],
    ])
      box(p, steel, 0, y, z + 0.042, b, 0.052, 0.044)
    box(p, steel, 0, 0.933, z + 0.067, 0.103, 0.103, 0.02).rotation.z = pi / 4
    rod(p, alloy, [-0.636, 1.18, l - 0.12], [-0.636, 1.713, l - 0.12], 0.008)
    for (let s of [-1, 1])
      box(
        p,
        s > 0 ? 0xcf1530 : 0xf6f3ea,
        -0.627,
        1.609 + s * 0.044,
        l - 0.242,
        0.018,
        0.088,
        0.262,
      ).rotation.y = -0.13
    return
  }
  const vertical = ['utility', 'cascade'].includes(style)
  const grille = {
    jet: [1.04, 1.36],
    shield: [1.19, 0.62],
    hourglass: [0.57, 1.48],
    split: [0.98, 0.87],
    cascade: [1.14, 1.64],
    blade: [0.94, 1.23],
    bars: [1.28, 1.15],
    wing: [0.61, 1.57],
    utility: [1.19, 1.12],
    armor: [1.29, 1.22],
  }[style] || [0.96, 0.99]
  let bottom = style === 'split' ? base * 0.65 : style === 'shield' ? base * 0.483 : lower + 0.07
  const rows = style === 'cascade' ? 15 : style === 'bars' ? 5 : 10
  for (let i = 0; i < rows; i++) {
    let t = i / (rows - 1),
      h = (upper - bottom) / rows,
      a = grille[0] + (grille[1] - grille[0]) * Math.pow(t, style === 'shield' ? 3 : 1)
    row(upper - t * (upper - bottom), 0.068, a, h * 1.32, 0, ink)
    row(
      upper - t * (upper - bottom),
      0.016,
      a * (style === 'shield' ? 1 : 0.962),
      h * (style === 'bars' ? 0.54 : 0.22),
      0.041,
      vertical ? alloy : style === 'bars' || i === 0 || i === rows - 1 ? alloy : 0x333a41,
    )
  }
  if (vertical)
    for (let i = -4; i <= 4; i++)
      box(
        p,
        style === 'cascade' ? ink : alloy,
        w * i * 0.118,
        base * 0.66,
        z + 0.054,
        style === 'armor' ? 0.066 : 0.029,
        base * 0.434,
        0.042,
      )
  if (style === 'split') box(p, body, 0, base * 0.767, z + 0.052, 0.082, 0.294, 0.05)
  for (let s of [-1, 1]) {
    let x = s * w * 0.745
    if (['shield', 'jet', 'blade', 'wing'].includes(style))
      rod(
        p,
        alloy,
        [s * w * grille[1] * 0.49, bottom, z + 0.054],
        [s * w * grille[0] * 0.505, upper, z + 0.052],
        0.021,
      )
    if (style === 'utility') {
      for (let [r, m] of [
        [0.144, ink],
        [0.114, led],
      ])
        cyl(p, m, x, base * 0.77, z + 0.085 - r * 0.27, r, 0.049).rotation.x = pi / 2
    } else {
      let lamp = group(p, x, base * 0.815, l + 0.027)
      lamp.rotation.y = s * 0.29
      lamp.rotation.z =
        s * ({ jet: 0.18, split: -0.07, shield: 0.257, blade: 0.13, hourglass: 0.25, wing: 0.21 }[style] || 0)
      let ww = w * (style === 'bars' ? 0.413 : 0.484),
        hh = style === 'armor' ? 0.245 : style === 'split' ? 0.145 : 0.132
      box(lamp, ink, 0, 0, 0, ww, hh, 0.108)
      box(lamp, led, 0, -hh * 0.317, 0.058, ww * 0.962, 0.024, 0.014)
      if (['jet', 'split', 'shield', 'wing'].includes(style)) {
        for (let k of [-1, 1]) {
          cyl(lamp, alloy, k * ww * 0.214, 0.006, 0.064, 0.048, 0.026).rotation.x = pi / 2
          cyl(lamp, led, k * ww * 0.214, 0.006, 0.082, 0.03, 0.017).rotation.x = pi / 2
        }
      } else
        for (let k = -1; k <= 1; k++)
          box(lamp, led, k * ww * 0.253, 0.011, 0.058, ww * 0.169, hh * 0.39, 0.022)
      box(lamp, lit(0xffa521), s * 0.455 * ww, 0, 0.059, 0.026, hh * 0.89, 0.01)
    }
    let bumper = box(p, ink, x, 0.432, l - 0.019, w * 0.257, 0.168, 0.127)
    bumper.rotation.z = s * (style === 'jet' ? -0.29 : 0.14)
    box(p, led, x, 0.432, l + 0.052, 0.105, 0.034, 0.036)
    const stripe = style === 'jet' ? 0xcc231e : 0x0143bd
    if (pol)
      for (let n = 0; n < 4; n++)
        box(
          p,
          n % 2 ? stripe : 0xffba1b,
          s * (w + 0.018),
          base * 0.704,
          -0.842 - 0.136 * n,
          0.012,
          0.21,
          0.09,
        ).rotation.x = -0.42
  }
  box(p, alloy, 0, base * 0.75, z + 0.09, 0.116, 0.116, 0.027).rotation.z = pi / 4
}
function animateChassis(mesh, travel, turn) {
  if (!mesh.userData.dynamic) return
  for (const part of mesh.children)
    if (part.name === 'axle') {
      part.rotation.set(travel / part.userData.radius, part.position.z > 0 ? turn * 0.42 : 0, 0, 'YXZ')
    }
}
