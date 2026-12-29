'use strict'
const scene = new T.Scene(),
  cam = new T.PerspectiveCamera(60, 1, 0.045, 490)
const hemi = new T.HemisphereLight(0xe1efff, 0xa8a098, 2),
  sun = new T.DirectionalLight(0xfff0d7, 2.3)
scene.add(hemi, sun, sun.target)
sun.castShadow = true
sun.shadow.mapSize.set(2048, 2048)
Object.assign(sun.shadow.camera, { left: -29, right: 29, top: 29, bottom: -29, near: 1, far: 159 })
sun.shadow.normalBias = 0.025
sun.shadow.bias = -0.00022
const sky = shape(
  scene,
  new T.SphereGeometry(420, 48, 24),
  new T.MeshBasicMaterial({ side: T.BackSide, fog: false }),
  0,
  0,
  0,
)
const skiesMaps = skies.map((_, i) =>
  paint(1024, 512, (c, w, h) => {
    let [zen, mid, hz] = [
      ['#317fc6', '#81bdeb', '#e1eef3'],
      ['#334263', '#e7906b', '#ffe4aa'],
      ['#040818', '#11203b', '#44465f'],
      ['#5481a3', '#ffd399', '#ffe3c3'],
      ['#596a7a', '#8e9da8', '#bdc6c6'],
    ][i]
    c.fillStyle = gradient(c, 262, [
      [0, zen],
      [0.63, mid],
      [1, hz],
    ])
    c.fillRect(0, 0, w, h)
    for (let j = 0; j < 140; j++) {
      let x = random() * w,
        y = 140 + random() * 100
      for (let k = 0; k < 13; k++) {
        c.fillStyle = i === 2 ? '#fff9' : '#ffffff11'
        c.beginPath()
        c.ellipse(
          x + random() * 65,
          y + random() * 12,
          i === 2 ? 0.4 : random() * 27,
          i === 2 ? 0.4 : random() * 7,
          0,
          0,
          pi * 2,
        )
        c.fill()
      }
    }
  }),
)
const roadTex = paint(512, 512, (c, w, h) => {
  c.fillStyle = '#505459'
  c.fillRect(0, 0, w, h)
  for (let k = 0; k < 80000; k++) {
    c.fillStyle = k % 2 ? '#ffffff19' : '#00000029'
    c.fillRect(random() * 512, random() * 512, 1, 1.5)
  }
  for (let x of [58, 119, 195, 258, 310, 402]) {
    let g = c.createLinearGradient(x - 23, 0, x + 23, 0)
    g.addColorStop(0, '#2220')
    g.addColorStop(0.5, '#0002')
    g.addColorStop(1, '#2220')
    c.fillStyle = g
    c.fillRect(x - 23, 0, 46, 512)
  }
})
roadTex.wrapS = roadTex.wrapT = T.RepeatWrapping
roadTex.repeat.set(85, 85)
const asphalt = new T.MeshPhongMaterial({ map: roadTex, specular: 0x252525, shininess: 7 })
let ground = shape(scene, new T.PlaneGeometry(1260, 1260, 60, 60), asphalt, 0, 0, 0)
ground.rotation.x = -pi / 2
ground.receiveShadow = true
const windows = [],
  blocks = [],
  signals = [],
  walkers = [],
  trees = [],
  width = 9,
  roadWhite = 0xf1f0e4
function weather() {
  const i = cfg.sky
  sky.material.map = skiesMaps[cfg.rain && i !== 2 ? 4 : i]
  sky.material.needsUpdate = true
  scene.fog = new T.FogExp2(
    [0xc9deed, 0xf2c298, 0x212d47, 0xffdfb3][i],
    cfg.rain ? 0.0082 : [0.0038, 0.0051, 0.0067, 0.0054][i],
  )
  sun.color.set([0xffefd9, 0xffb26d, 0x98bcff, 0xffdfa8][i])
  sun.intensity = [2.45, 2.24, 0.42, 1.6][i]
  hemi.intensity = [1.73, 1.49, 0.59, 1.68][i]
  if (cfg.rain) sun.intensity *= 0.46
  asphalt.specular.set(cfg.rain ? 0x999999 : 0x222222)
  asphalt.shininess = cfg.rain ? 31 : 8
  $('rain').hidden = !cfg.rain
  if (wetRoad) wetRoad.visible = cfg.rain && cfg.quality >= 2
  asphalt.color.set(cfg.rain ? 0x939da6 : 0xffffff)
  for (let m of windows) m.emissiveIntensity = i === 2 ? 0.84 : 0.045
}
const storeNames = [
  'APOTEK 24',
  'KOPI SENJA',
  'TOKO MAKMUR',
  'MIE AYAM',
  'BANK KOTA',
  'INDO MART',
  'NASI PADANG',
  'BENGKEL',
  'SOTO BETAWI',
  'KLINIK',
  'CUCI MOBIL',
  'ROTI BAKAR',
]
const walls = storeNames.map((name, i) => {
  let map = paint(512, 512, (c, w, h) => {
    c.fillStyle = ['#e5dbca', '#aea99a', '#f1e9e1', '#d7c4a1'][i % 4]
    c.fillRect(0, 0, w, h)
    for (let k = 0; k < 12000; k++) {
      c.fillStyle = '#2614080a'
      c.fillRect(random() * 512, random() * 512, 2, 2)
    }
    for (let u = 0; u < 3; u++) {
      c.fillStyle = '#383d3d'
      c.fillRect(28 + u * 158, 48, 139, 154)
      c.fillStyle = gradient(c, 210, [
        [0, '#202d3a'],
        [0.5, '#85a2ae'],
        [1, '#384959'],
      ])
      c.fillRect(35 + u * 158, 56, 125, 137)
      c.fillStyle = '#d5d9c9'
      c.fillRect(96 + u * 158, 56, 4, 137)
      c.fillRect(35 + u * 158, 98, 125, 4)
      c.fillStyle = '#605451'
      c.fillRect(19 + u * 158, 204, 156, 7)
    }
    c.fillStyle = '#122433'
    c.fillRect(22, 295, 468, 217)
    for (let k = 0; k < 7; k++) {
      c.fillStyle = k % 2 ? '#687e82' : '#445966'
      c.fillRect(30 + k * 66, 321, 61, 172)
      c.fillStyle = '#f8df96'
      c.fillRect(34 + k * 66, 325, 54, 4)
    }
    c.fillStyle = ['#11755c', '#9e392a', '#264987', '#ae7421'][i % 4]
    c.fillRect(5, 229, 502, 82)
    c.fillStyle = '#fff'
    c.font = '900 52px Arial'
    c.textAlign = 'center'
    c.fillText(name, 256, 289, 465)
  })
  let m = new T.MeshLambertMaterial({ map, emissive: 0xffffff, emissiveMap: map })
  windows.push(m)
  return m
})
const leaf = new T.MeshLambertMaterial({
  alphaTest: 0.48,
  side: T.DoubleSide,
  map: paint(256, 256, (c) => {
    for (let k = 0; k < 2800; k++) {
      let a = random() * pi * 2,
        r = Math.sqrt(random()),
        x = 128 + cos(a) * r * 112,
        y = 128 + sin(a) * r * 110
      c.fillStyle = ['#224125', '#355c22', '#567730', '#73983c', '#8dad40'][
        Math.floor(clamp((1 - y / 256) * 3 + random() * 2, 0, 4))
      ]
      c.beginPath()
      c.ellipse(x, y, 3 + random() * 6, 2 + random() * 4, a, 0, 2 * pi)
      c.fill()
    }
  }),
})
const palmLeaf = new T.MeshLambertMaterial({
  side: T.DoubleSide,
  alphaTest: 0.4,
  map: paint(128, 512, (c) => {
    for (let i = 0; i < 2; i++)
      for (let y = 0; y < 485; y += 5) {
        c.fillStyle = ['#669338', '#416d2b', '#80a139'][Math.floor(random() * 3)]
        c.beginPath()
        c.moveTo(64, y)
        c.lineTo(64 + (i ? 1 : -1) * sin((pi * (y + 45)) / 535) * (43 + random() * 22), y + 48)
        c.lineTo(64, y + 12)
        c.fill()
      }
  }),
})
function makeTree(p, x, z, palm) {
  const h = 5 + random() * 3
  if (palm) {
    cyl(p, 0x70583c, x, h / 2, z, 0.158, h)
    for (let k = 0; k < 10; k++) {
      let leafRoot = group(p, x, h, z)
      leafRoot.rotation.y = k * 2.4
      let g = new T.PlaneGeometry(1.23, 4.85, 1, 8),
        a = g.attributes.position
      for (let j = 0; j < a.count; j++) {
        let t = 0.5 - a.getY(j) / 4.85
        a.setXYZ(j, a.getX(j), Math.sin(pi * t) * 1.14 - t * t * (k % 3), t * 4.48)
      }
      g.computeVertexNormals()
      shape(leafRoot, g, palmLeaf, 0, 0, 0)
    }
  } else {
    cyl(p, 0x584637, x, h * 0.39, z, 0.182, h * 0.78)
    for (let i = 0; i < 3; i++) {
      let dx = cos(i * 2.1) * 1.25,
        dz = sin(i * 2.1) * 1.25
      rod(p, 0x584637, [x, h * 0.43, z], [x + dx, h * 0.85, z + dz], 0.097)
      for (let j = 0; j < 2; j++)
        shape(p, new T.PlaneGeometry(5.6, 5.7), leaf, x + dx, h * 0.83 + i * 0.57, z + dz).rotation.y =
          j * 1.57 + i
    }
  }
}
function citizen(p, x, z, pol) {
  let a = group(p, x, 0.21, z),
    skin = 0xb9764e,
    coat = pol ? 0xb9df41 : random() > 0.45 ? 0x842e25 : 0x146095
  oval(a, coat, 0, 1.17, 0, 0.224, 0.332, 0.14)
  oval(a, skin, 0, 1.624, 0, 0.128, 0.162, 0.134)
  oval(a, pol ? 0xfffefd : ink, 0, 1.73, 0, 0.142, 0.092, 0.154)
  if (pol) {
    box(a, ink, 0, 1.71, 0.133, 0.255, 0.026, 0.154)
    box(a, roadWhite, 0, 1.189, 0, 0.463, 0.068, 0.29)
  }
  for (let s of [-1, 1]) {
    let leg = group(a, s * 0.113, 0.911, 0)
    cyl(leg, ink, 0, -0.423, 0, 0.088, 0.84)
    oval(leg, ink, 0, -0.854, 0.053, 0.091, 0.061, 0.15)
    let arm = group(a, s * 0.207, 1.388, 0)
    cyl(arm, pol ? 0x8d9499 : coat, 0, -0.26, 0, 0.064, 0.52)
    oval(arm, skin, 0, -0.55, 0, 0.064, 0.095, 0.065)
    arm.rotation.z = s * 0.163
    if (pol && s === 1) walkers.push({ a, arm, pol, x, z })
    if (!pol) walkers.push({ a, leg, s, x, z })
  }
}
function makeBlock(i, j) {
  let p = group(scene, (i + 0.5) * block, 0, (j + 0.5) * block),
    d = block / 2 - width
  box(p, 0xbdbab2, 0, 0.074, 0, d * 2, 0.15, d * 2)
  box(p, 0x618347, 0, 0.15, 0, 133, 0.04, 133)
  for (let t = 0; t < 4; t++) {
    let edge = group(p)
    edge.rotation.y = (t * pi) / 2
    for (let k = -70; k <= 70; k += 2)
      box(edge, k % 4 ? 0xeeeeea : 0x272728, k, 0.118, d, 0.0 + 2, 0.23, 0.31)
    box(edge, roadWhite, 0, 0.006, d + 0.58, 142, 0.01, 0.142)
    for (let k = -62; k < 70; k += 8) box(edge, roadWhite, k, 0.005, d + 4.58, 4, 0.009, 0.145)
    if (t < 2) {
      box(edge, 0xffcb44, 0, 0.008, d + 9, 138, 0.012, 0.146)
      for (let s of [-1, 1])
        for (let k = -8; k <= 8; k++) box(edge, roadWhite, s * 68, 0.013, d + 9 + k, 2.8, 0.009, 0.52)
    }
    for (let k = -58; k < 70; k += openLot(i, j) ? 40 : 24)
      if (!(j === 0 && t === 3 && Math.abs(k + 42) < 26))
        makeTree(edge, k, d - 2.25, (i + j + t) % 3 === 0 || (i === 0 && j === 0))
    for (let k = -41; k <= 42; k += 42) {
      if (j === 0 && t === 3 && k === -41) continue
      cyl(edge, 0x414a50, k, 3.8, d - 0.74, 0.096, 7.6)
      rod(edge, 0x414a50, [k, 7.46, d - 0.74], [k, 8, d + 1.85], 0.074)
      box(edge, led, k, 7.92, d + 1.79, 0.49, 0.12, 1.04)
    }
    if (openLot(i, j)) {
      for (let k = -61; k < 68; k += 4) box(edge, 0xd6a246, k, 0.163, d - 1.1, 3.94, 0.029, 0.28)
      if (j === 0 && t === 3) {
        for (let x of [-64, 4]) {
          box(edge, 0x42632d, x, 0.58, d - 4.95, 36, 0.84, 1.4)
          for (let b = -17; b < 18; b += 1.5)
            shape(edge, new T.PlaneGeometry(2.9, 1.86), leaf, x + b, 0.87, d - 4.4)
        }
      }
      continue
    }
    for (let k = -49; k <= 49; k += 14) {
      let tall = 7.6 + random() * 3.5
      box(edge, walls[Math.floor(random() * walls.length)], k, tall / 2 + 0.17, d - 13, 13.91, tall, 13)
      box(edge, 0xe5dfd1, k, tall + 0.19, d - 13, 14, 0.26, 13.55)
      box(edge, 0x42454a, k, tall * 0.39, d - 5.87, 14, 0.175, 1.71)
    }
  }
  bake(p)
  blocks.push(p)
}
function buildCity() {
  for (let i = -3; i < 3; i++) for (let j = -2; j < 4; j++) makeBlock(i, j)
  for (let i = -2; i <= 2; i++)
    for (let j = -1; j <= 3; j++) {
      let x = i * block,
        z = j * block,
        pol = (i + j) % 2 !== 0
      if (pol) citizen(scene, x + 9.68, z - 9.73, true)
      for (let k = 0; k < 4; k++) {
        let pole = group(scene, x, 0, z)
        pole.rotation.y = (k * pi) / 2
        cyl(pole, ink, 9.29, 2.7, -10, 0.09, 5.4)
        box(pole, ink, 7.4, 5.28, -10, 3.95, 0.14, 0.17)
        box(pole, ink, 5.5, 4.69, -10, 0.6, 1.45, 0.38)
        let bulb = oval(pole, lit(0xff1313), 5.5, 5.08, -10.22, 0.189, 0.189, 0.076)
        signals.push({ bulb, i, j, k })
        if (k === 0 && j !== 3) {
          citizen(scene, x + 10, z - 24, false)
        }
      }
    }
  buildDistricts()
  window.cityAssets = Promise.all(wantedModels)
  weather()
}
function green(i, j, k, time) {
  return (Math.floor((time + Math.abs(i + j) * 3) / 12) + k) % 2 === 0
}
function updateCity(x, z, time) {
  sky.position.copy(cam.position)
  rainfall(time)
  sun.position.set(x - 33, cfg.sky === 1 ? 22 : 57, z - 34)
  sun.target.position.set(x, 0, z)
  for (let p of blocks)
    p.visible = Math.hypot(p.position.x - x, p.position.z - z) < [204, 256, 312, 365][cfg.quality]
  for (let s of signals) {
    let ok = green(s.i, s.j, s.k, time)
    s.bulb.position.y = ok ? 4.31 : 5.08
    s.bulb.material.color.set(ok ? 0x1aff73 : 0xff2525)
    s.bulb.parent.visible = Math.hypot(s.i * block - x, s.j * block - z) < 135
  }
  for (let w of walkers) {
    w.a.visible = Math.hypot(w.x - x, w.z - z) < 87
    if (!w.a.visible) continue
    if (w.pol)
      w.arm.rotation.z = green(Math.round(w.x / block), Math.round(w.z / block), 0, time)
        ? 1.6 + 0.34 * sin(time * 5)
        : 2.93
    else {
      w.a.position.z = w.z - 14 + 12 * sin(time * 0.12)
      w.a.rotation.y = cos(time * 0.12) > 0 ? 0 : pi
      w.leg.rotation.x = w.s * 0.38 * sin(time * 7)
    }
  }
}
// A single low-resolution planar reflection for wet asphalt. Restrict its coverage
// with a tileable noise mask in world coordinates so puddles stay fixed on the road.
function makeWetRoad() {
  if (typeof Reflector === 'undefined') return null
  const plane = new Reflector(new T.PlaneGeometry(1260, 1260), {
    textureWidth: 512,
    textureHeight: 288,
    multisample: 0,
    clipBias: 0.001,
  })
  plane.rotation.x = -pi / 2
  plane.position.y = 0.004
  plane.material.transparent = true
  plane.material.depthWrite = false
  plane.material.vertexShader =
    'varying vec2 worldXZ;\n' +
    plane.material.vertexShader.replace(
      'vUv = textureMatrix',
      'worldXZ = (modelMatrix*vec4(position,1.0)).xz; vUv = textureMatrix',
    )
  plane.material.fragmentShader =
    'varying vec2 worldXZ;\n' +
    plane.material.fragmentShader
      .replace(
        'vec4 base = texture2DProj( tDiffuse, vUv );',
        `
 vec2 p=worldXZ;
 float t = sin(p.x*1.8+sin(p.y*1.1))+sin(p.y*2.3+p.x*3.5)+0.6*cos(p.y*3.2-p.x*2.5);
 vec2 q=vUv.xy/vUv.w+vec2(sin(p.y*91.0)*0.001,t*.002);
 vec4 base=texture2D(tDiffuse,q);`,
      )
      .replace(
        'vec4( blendOverlay( base.rgb, color ), 1.0 )',
        'vec4(base.rgb,.075+.32*smoothstep(1.22,2.6,t))',
      )
  scene.add(plane)
  return plane
}
const wetRoad = makeWetRoad()
const drops = (() => {
  const geo = new T.BufferGeometry(),
    a = []
  for (let i = 0; i < 1100; i++) {
    let x = random() * 39 - 19.5,
      y = random() * 14,
      z = random() * 39 - 19.5
    a.push(x, y, z, x + 0.048, y + 0.45, z - 0.035)
  }
  geo.setAttribute('position', new T.Float32BufferAttribute(a, 3))
  const streaks = new T.LineSegments(
    geo,
    new T.LineBasicMaterial({ color: 0xc5e1ff, transparent: true, opacity: 0.37, depthWrite: false }),
  )
  streaks.frustumCulled = false
  scene.add(streaks)
  return streaks
})()
function rainfall(time) {
  drops.visible = cfg.rain
  if (!cfg.rain) return
  drops.position.set(cam.position.x, cam.position.y - 3, cam.position.z)
  const a = drops.geometry.attributes.position
  const n = [210, 440, 760, 1100][cfg.quality]
  drops.geometry.setDrawRange(0, n * 2)
  for (let i = 0; i < n; i++) {
    const y = (((i * 3.6703 - time * 17) % 14) + 14) % 14
    a.setY(i * 2, y)
    a.setY(i * 2 + 1, y + 0.45)
  }
  a.needsUpdate = true
}
