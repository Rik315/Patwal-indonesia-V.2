// Streets are shared. Each city owns the buildings and open spaces behind them.
const wantedModels = []
function landmark(parent, name, x, z, angle = 0) {
  const mount = group(parent, x, 0.18, z)
  mount.rotation.y = angle
  if (typeof GLTFLoader !== 'undefined') {
    wantedModels.push(
      new GLTFLoader().loadAsync('/assets/' + name + '.glb').then(({ scene: model }) => {
        model.traverse((n) => {
          if (n.isMesh) n.castShadow = n.receiveShadow = true
        })
        mount.add(model)
        shownModel = null
      }),
    )
  }
  return mount
}
const towerMaterials = ['#446478', '#83a7ad', '#3c5568', '#937457', '#56788a'].map((tone, i) => {
  const map = paint(512, 1024, (c) => {
    c.fillStyle = tone
    c.fillRect(0, 0, 512, 1024)
    for (let x = 0; x < 16; x++)
      for (let y = 0; y < 28; y++) {
        const u = 32 * x,
          v = 36 * y
        c.fillStyle = gradient(c, 1024, [
          [0, '#d4e7f4'],
          [0.5, tone],
          [1, '#1a2d3a'],
        ])
        c.fillRect(u, v, 31, 35)
        c.fillStyle = random() < 0.08 ? '#e8c49788' : random() < 0.5 ? '#020f221c' : '#ffffff0f'
        c.fillRect(u, v, 31, 34)
        c.fillStyle = '#172e3e6b'
        c.fillRect(u, v + 28, 32, 7)
        c.fillStyle = '#eefaff80'
        c.fillRect(u, v + 34, 32, 1.5)
        if (i % 2) {
          c.fillRect(u, v, 1, 35)
          c.fillStyle = '#1e3549'
          c.fillRect(u + 1, v, 1, 35)
        }
      }
  })
  const m = new T.MeshPhongMaterial({
    map,
    envMap: env,
    reflectivity: 0.12,
    combine: T.MixOperation,
    emissiveMap: map,
    emissive: 0xffd699,
  })
  windows.push(m)
  return m
})
function tower(p, x, z, h, style, w = 30, d = 30) {
  const q = group(p, x, 0.17, z),
    c = towerMaterials[style % 5],
    band = style % 2 ? 0xe1dbcf : 0x364853
  const cut = style % 3 === 0
  function tier(y, height, width, depth, mat) {
    if (cut) {
      let m = cyl(q, mat, 0, y, 0, width * 0.5, height)
      m.scale.z *= depth / width
    } else box(q, mat, 0, y, 0, width, height, depth)
  }
  tier(h * 0.5, h, w, d, c)
  for (let y = 4; y < h; y += style % 2 ? 14 : 24) tier(y, 0.48, w + 0.68, d + 0.68, band)
  if (!cut)
    for (let s of [-1, 1])
      for (let k of [-1, 1]) box(q, band, s * w * 0.49, h * 0.5, k * d * 0.49, 0.85, h, 0.85)
  tier(h, 0.86, w + 0.62, d + 0.62, band)
  tier(h + 2, 3.8, w * 0.76, d * 0.82, 0x43515c)
  if (style % 2 === 0) {
    tier(h + 5, 6, w * 0.54, d * 0.61, c)
    cyl(q, alloy, 0, h + 11, 0, 0.18, 10)
  }
}
function flag(p, x, z, y = 8) {
  cyl(p, alloy, x, y / 2, z, 0.048, y)
  for (let j = 0; j < 2; j++) {
    const g = new T.PlaneGeometry(2.6, 0.85, 14, 1),
      a = g.attributes.position
    for (let i = 0; i < a.count; i++) {
      const u = a.getX(i) + 1.3
      a.setXYZ(i, u, a.getY(i) - 0.09 * u, 0.26 * sin(u * 3.6))
    }
    shape(
      p,
      g,
      new T.MeshLambertMaterial({ color: j ? 0xfff9ea : 0xcd162b, side: T.DoubleSide }),
      x,
      y - 0.54 - 0.85 * j,
      z,
    )
  }
}
function civic(p, title, hotel = false) {
  const sand = 0xe5d9bf,
    h = hotel ? 34 : 12
  box(p, sand, 0, h / 2, 0, 41, h, 15)
  for (let y = 2; y < h; y += 3.4) {
    for (let x = -18; x <= 18; x += 3) {
      box(p, glass, x, y, 7.54, 2.46, 2.23, 0.19)
      box(p, alloy, x, y, 7.65, 0.066, 2.23, 0.09)
    }
    box(p, 0xa49578, 0, y + 1.28, 7.67, 41.49, 0.27, 1.23)
  }
  if (!hotel)
    for (let i = 0; i < 9; i++) box(p, 0x713829, 0, h + i * 0.41, 0, 44 - 3 * i, 0.49, 19 - i * 1.94)
  else box(p, 0x313948, 0, h, 0, 43, 1, 17)
  box(p, 0xfff8e9, 0, 5.08, 10.33, 17, 0.6, 8.97)
  for (let s of [-1, 1]) for (let x of [5.8, 7.14]) cyl(p, sand, s * x, 2.47, 13.36, 0.31, 4.88)
  box(p, glass, 0, 2.33, 7.83, 9.7, 4.71, 0.52)
  sign(p, title.toUpperCase(), 0, 5.39, 14.9, 16, 1.46, '#f2daa0', '#193442')
  flag(p, -10, 13)
}
function station(p, x, z, label) {
  let a = group(p, x, 0.22, z)
  box(a, 0x193856, 0, 3.15, 0, 3.38, 0.25, 16)
  box(a, 0x159dda, 0, 3.26, 0, 3.46, 0.11, 16.1)
  for (let k = -7; k <= 7; k += 3.5) {
    cyl(a, alloy, 1.33, 1.6, k, 0.085, 3.1)
    cyl(a, alloy, -1.38, 1.6, k, 0.085, 3.1)
  }
  box(a, 0x366675, 1.31, 1.51, 0, 0.061, 2.87, 14)
  box(a, alloy, 0.68, 0.53, 0, 0.65, 0.12, 10)
  sign(a, label, -1.69, 2.67, 0, 8, 0.88, '#ffffff', '#114786', -pi / 2)
}
function plaza(p) {
  // Jakarta, near the end of the Thamrin corridor. Clear both moving lanes.
  const ring = group(p, -320, 0, 320)
  cyl(ring, 0xd8d3bc, 0, 0.2, 0, 5.43, 0.41)
  cyl(ring, shiny(0x39797d, 0.32), 0, 0.43, 0, 5.11, 0.12)
  for (let k = 0; k < 40; k++) {
    const a = (k * pi) / 20
    let x = 4.32 * sin(a),
      z = 4.32 * cos(a)
    rod(ring, 0xc7f5ff, [x, 0.52, z], [x * 0.85, 1.78 + sin(a * 4) * 0.61, z * 0.85], 0.048)
  }
  for (let s of [-1, 1]) box(ring, 0x594d41, s * 0.51, 4, 0, 0.62, 7.5, 1.57)
  box(ring, 0x524639, 0, 7.8, 0, 3.8, 0.38, 2.4)
  const bronze = 0x41433c
  for (let s of [-1, 1]) {
    const a = group(ring, s * 0.81, 8, 0)
    oval(a, bronze, 0, 2, 0, 0.38, 0.74, 0.29)
    oval(a, bronze, 0, 2.99, 0, 0.254, 0.326, 0.284)
    if (s === 1) cyl(a, bronze, 0, 1.35, 0, 0.456, 0.51)
    oval(a, bronze, 0.29, 0.087, -0.47 * s, 0.23, 0.105, 0.41)
    oval(a, bronze, -0.32, 0.087, 0.47 * s, 0.23, 0.105, 0.41)
    oval(a, bronze, 0, 3.13, 0.075, 0.28, 0.231, 0.29)
    rod(a, bronze, [0, 1.74, 0], [-0.32, 0, 0.47 * s], 0.16)
    rod(a, bronze, [0, 1.74, 0], [0.38, 0, -0.47 * s], 0.16)
    rod(a, bronze, [0, 2.4, 0], [s * 1.3, 3.97, -0.47], 0.139)
    rod(a, bronze, [0, 2.3, 0], [-s * 0.75, 1.47, 0.52], 0.139)
    oval(a, bronze, s * 1.3, 4, -0.47, 0.16, 0.25, 0.13)
  }
  for (let k = 0; k < 4; k++) {
    let edge = group(ring)
    edge.rotation.y = (k * pi) / 2
    sign(edge, '< ', 0, 1.17, 5.44, 1.1, 0.89, 'white', '#084fb7')
  }
  bake(ring)
}
function stadium(p) {
  const a = group(p, -84, 0.17, 241)
  for (let n = 0; n < 7; n++) {
    const r = 40 + n * 0.84
    let ring = cyl(a, n % 2 ? 0x154478 : 0x95abb4, 0, 1.75 + n * 3, 0, r, 3.15)
    ring.scale.z *= 1.15
  }
  for (let i = 0; i < 44; i++) {
    const b = group(a, 0, 0, 0)
    b.rotation.y = (i * pi) / 22
    let x = sin(b.rotation.y),
      z = cos(b.rotation.y)
    rod(a, roadWhite, [x * 42, 0, z * 48], [x * 47, 22, z * 54], 0.37)
  }
  for (let s of [-1, 1])
    for (let t of [-1, 1]) {
      const x = s * 32,
        z = t * 38
      cyl(a, 0x687a7f, x, 20, z, 0.38, 40)
      box(a, ink, x, 40, z, 9, 4, 1)
      for (let i = -3; i <= 3; i++)
        for (let j of [-1, 1]) box(a, led, x + 1.21 * i, 40 + 0.86 * j, z + 0.6, 0.96, 1.16, 0.24)
    }
  for (let k = 0; k < 70; k++) {
    const u = (k * pi) / 35
    const rib = group(a, sin(u) * 45.98, 10, cos(u) * 52.9)
    rib.rotation.y = u
    box(rib, 0x254a6c, 0, -6, 0, 3.95, 7.8, 0.28)
    box(rib, alloy, 0, -5.53, 0.18, 0.091, 6.89, 0.17)
  }
  const canopy = shape(a, new T.RingGeometry(35, 48, 72), 0xeae8db, 0, 21.37, 0)
  canopy.rotation.x = -pi / 2
  canopy.scale.y = 1.15
  sign(a, 'STADION PATRIOT CANDRABHAGA', 0, 16, 53.8, 37, 2.9, 'white', '#12335a')
  bake(a)
}
function downtown(region, j) {
  const p = group(region)
  for (let i = -3; i <= 2; i++)
    for (let k = -2; k <= 3; k++) {
      const x = (i + 0.5) * block,
        z = (k + 0.5) * block
      if (openLot(i, k)) continue
      const q = group(p, x, 0, z)
      if (j || (i + k) % 3 === 0) {
        tower(q, -21, -20, j ? 64 + random() * 83 : 30 + random() * 40, Math.abs(i + k * 3) % 5)
        tower(q, 19, 16, j ? 42 + random() * 62 : 21 + random() * 27, Math.abs(2 * i - k) % 5)
      } else {
        for (let h of [-1, 1])
          for (let f of [-1, 1]) {
            box(q, 0xe0cdae, h * 21, 4, f * 22, 33, 8, 26)
            for (let l = 0; l < 6; l++)
              box(q, 0x873f28, h * 21, 8 + l * 0.58, f * 22, 36 - 3 * l, 0.63, 29 - 4 * l)
          }
      }
      bake(q)
    }
  for (let i = 0; i < 3; i++) {
    const x = (j ? [0, -1, 1] : [0, 1, -1])[i] * block
    const origin = group(p, x + 40, 0, 44)
    origin.rotation.y = -pi / 2
    venues.push(origin)
    if (j && i === 0) landmark(origin, 'istana', 0, 0)
    else {
      civic(origin, origins[j][i], origins[j][i].startsWith('Hotel'))
      bake(origin)
    }
    const path = group(p, x, 0, 0)
    for (let z of [16, 21, 62, 67, 72, 77]) {
      box(path, 0x3c632e, 20, 0.61, z, 5, 0.9, 4.86)
      for (let dx of [-1.6, 0, 1.6]) shape(path, new T.PlaneGeometry(2.8, 1.6), leaf, 20 + dx, 1.1, z)
    }
    box(path, 0xd2cabc, 44, 0.194, 44, 40, 0.047, 60)
    for (let a of [27, 61]) {
      for (let k = 0; k < 5; k++) box(path, 0xd0cab2, 24 + k * 0.5, 0.21 + k * 0.17, a, 1, 0.25, 1.4)
    }
    box(path, 0xc4bfac, 20, 0.181, 42, 24, 0.026, 9)
    for (let z of [26, 57, 69, 84, 99, 114, 129]) makeTree(path, 17, z, true)
    for (let z of [17, 76]) flag(path, 22, z, 9)
    if (!(j && i === 0)) tower(path, 88, 83, j ? 53 : 25, i + 1)
    bake(path)
  }
  if (j) {
    landmark(p, 'monas', 78, 236)
    const park = group(p, 78, 0.18, 236)
    for (let i = 0; i < 4; i++) {
      const edge = group(park)
      edge.rotation.y = (i * pi) / 2
      box(edge, 0xc9c3a6, 0, 0.04, 50, 11, 0.07, 45)
      for (let x of [-50, -40, -30, -20, 20, 30, 40, 50]) makeTree(edge, x, 55, true)
      for (let x of [-28, 28]) box(edge, 0x35562c, x, 0.57, 43, 34, 1.1, 1.8)
    }
    bake(park)
    plaza(p)
    station(p, 12.15, 112, 'Transjakarta   •   Thamrin')
    tower(p, -72, 225, 109, 3, 51, 39)
    tower(p, -91, 390, 80, 1, 38, 33)
    tower(p, 402, 224, 92, 1)
    tower(p, 244, 400, 65, 0)
  } else {
    stadium(p)
    landmark(p, 'patriot', 24, 205)
    sign(p, 'KOTA BEKASI', 24, 2.42, 201.13, 4.63, 0.91, '#ffd993', '#874934', pi)
    const court = group(p)
    for (let [x, z, w, d] of [
      [23, 205, 21, 21],
      [75, 246, 121, 96],
      [-84, 241, 113, 128],
      [365, 438, 57, 50],
      [-91, 360, 61, 60],
    ]) {
      box(court, 0xb8b6aa, x, 0.181, z, w, 0.032, d)
      for (let k of [-1, 1]) {
        for (let i = -w * 0.41; i <= w * 0.41; i += 6)
          box(court, 0x43602a, x + i, 0.58, z + k * d * 0.461, 5.84, 0.79, 1.71)
      }
    }
    for (let x of [24, 127]) for (let z of [267, 280, 292]) makeTree(court, x, z, true)
    for (let k = 0; k < 6; k++)
      box(court, 0x913e2d, 20.76, 0.17 + (5 - k) * 0.16, 200.91 - k * 0.44, 5.23, 0.22, 0.48)
    bake(court)
    const gov = group(p, -92, 0, 356)
    gov.rotation.y = pi
    civic(gov, 'Pemerintah Kota Bekasi')
    bake(gov)
    const mall = group(p, 67, 0, 247)
    mall.rotation.y = -pi / 2
    box(mall, 0xd2b792, 0, 11, 0, 91, 22, 36)
    for (let x = -40; x <= 40; x += 10) box(mall, 0x743935, x, 11, 18, 1.37, 23, 2)
    box(mall, glass, 0, 10, 18.62, 33, 19, 2)
    for (let k = -8; k <= 8; k++) box(mall, alloy, k * 1.96, 10, 19.66, 0.103, 18.86, 0.116)
    for (let y of [4, 7, 10, 13, 19]) box(mall, alloy, 0, y, 19.71, 32.18, 0.11, 0.15)
    for (let side of [-1, 1])
      for (let h = 0; h < 3; h++) {
        box(mall, glass, side * 29, 4 + h * 5.02, 18.22, 19, 3.68, 0.35)
        box(mall, 0xe8d0af, side * 29, 6.13 + h * 5.02, 18.63, 21, 0.42, 1.95)
      }
    box(mall, 0xdedbd2, 0, 5.24, 22, 27, 0.51, 7)
    for (let x of [-11, -6, 6, 11]) cyl(mall, alloy, x, 2.59, 24, 0.212, 5.27)
    sign(mall, 'METROPOLITAN MALL', 0, 16, 19.94, 29, 3.39, '#faf0d6', '#67262d')
    bake(mall)
    station(p, 12.16, 112, 'Trans Patriot   •   Ahmad Yani')
    landmark(p, 'piramida', 351, 443)
    tower(p, 407, 431, 53, 0, 42, 37)
    tower(p, 252, 404, 42, 2)
    const entry = group(p)
    for (let x of [30, 41])
      for (let z of [233, 241, 250, 258]) {
        box(entry, 0xeee4d3, x, 0.213, z, 5.24, 0.026, 0.11)
      }
    for (let n = 0; n < 8; n++) {
      const a = (2 * pi * n) / 8
      cyl(entry, 0x468039, 351 + sin(a) * 7.43, 0.59, 443 + cos(a) * 7.43, 0.96, 0.85)
    }
    flag(entry, -114, 326)
    flag(entry, -70, 326)
    for (let x of [-107, -75]) for (let z of [328, 336]) makeTree(entry, x, z, true)
    bake(entry)
    const bridge = group(p, 320, 0, 374)
    box(bridge, 0xc0b8aa, 0, 7.4, 0, 141, 1.06, 12)
    for (let x of [-56, -29, -14, 14, 29, 56]) {
      box(bridge, 0xb0a898, x, 3.36, 0, 2, 6.8, 5)
      box(bridge, 0xb0a898, x, 6.49, 0, 3.25, 1.19, 11)
    }
    for (let side of [-1, 1]) {
      box(bridge, 0xdcdacb, 0, 8, side * 5.89, 141, 1.36, 0.46)
      for (let k = -67; k <= 67; k += 2) box(bridge, 0x15717e, k, 8.98, side * 5.91, 0.1, 1, 0.1)
      box(bridge, 0x15717e, 0, 9.46, side * 5.91, 141, 0.13, 0.13)
    }
    sign(bridge, 'SUMMARECON BEKASI', 0, 7.67, -6.18, 21, 1.54, 'white', '#075849', pi)
    bake(bridge)
  }
}
function openLot(i, j) {
  return (
    (j === 0 && Math.abs(i) < 2) ||
    (j === 1 && (i === 0 || i === -1 || i === 2)) ||
    (j === 2 && (i === 1 || i === 2 || i === -1))
  )
}
// These viewpoints also drive the screenshot regression test. No replacement scenes.
const sights = [
  [1, 'Monas', [3, 26, 121], [78, 58, 236], 65],
  [1, 'Istana Merdeka', [4, 5.3, 44], [40, 5, 44], 61],
  [1, 'Bundaran HI', [-321, 5.3, 298], [-320, 5, 320], 46],
  [0, 'Tugu Patriot', [16, 4, 185], [24, 7.1, 205], 48],
  [0, 'Stadion Patriot', [-114, 17, 329], [-84, 11, 241], 56],
  [0, 'Summarecon Bekasi', [333, 5, 409], [351, 9.5, 443], 48],
  [0, 'Metropolitan Mall', [14, 8, 222], [56, 10, 247], 54],
  [0, 'Pemerintah Kota Bekasi', [-93, 5, 324], [-92, 7, 356], 51],
  [0, 'Jalan Ahmad Yani', [3, 4, 70], [0, 3, 147], 55],
  [1, 'Koridor Sudirman', [-320, 5, 237], [-320, 6, 319], 50],
]
let photoIndex = 0,
  photoAngle = 0
const catalog = fleets.flatMap((list, role) => list.map((spec) => ({ role, spec })))
function showPhoto(n, angleIndex = 0) {
  const count = catalog.length + sights.length
  photoIndex = (count + n) % count
  photoAngle = angleIndex % 3
  const item = catalog[photoIndex],
    sight = sights[photoIndex - catalog.length]
  const city = item ? cfg.city : sight[0]
  districts.forEach((d, i) => (d.visible = i === city))
  fleet.clear()
  $('photoTitle').textContent = item ? item.spec[0] : sight[1] + ' · ' + cities[city]
  $('angles').hidden = !item
  if (item) {
    const { role, spec } = item
    car = makeCar(
      spec,
      !!role,
      parseInt(cfg.colors[role].slice(1), 16),
      cfg.numbers[role],
      true,
      cfg.plateIndex[role],
    )
    car.position.set(3.5 + missions[cfg.mission][1][0][0] * block, 0, 38)
    fleet.add(car)
    orbit = [-0.67, -pi / 2, pi - 0.72][photoAngle]
  }
  shownModel = null
}
function tour(delta = 0) {
  if (!cine) {
    cine = true
    $('home').hidden = true
    $('back').hidden = false
    resize()
  }
  $('gallery').hidden = false
  showPhoto(photoIndex + delta)
}
function galleryView() {
  const item = catalog[photoIndex]
  cam.clearViewOffset()
  if (item) {
    const bike = item.spec[1] === 'bike'
    const r = (bike ? 4.55 : 7.95) * Math.max(1, 1.55 / cam.aspect)
    const x = car.position.x
    cam.fov = 34
    cam.position.set(x + r * sin(orbit), bike ? 1.35 : 1.64, 38 + r * cos(orbit))
    cam.lookAt(x, bike ? 0.97 : item.spec[4] * 0.49, 38)
    flash(car, false, 0)
    updateCity(x, 38, clock)
  } else {
    const [, label, eye, target, fov] = sights[photoIndex - catalog.length]
    cam.fov = Math.min(95, fov * Math.max(1, 1.15 / cam.aspect))
    cam.position.set(...eye)
    cam.lookAt(...target)
    updateCity(eye[0], eye[2], clock)
  }
  cam.updateProjectionMatrix()
}
