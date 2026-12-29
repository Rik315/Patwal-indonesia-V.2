const districts = [],
  venues = []
const streets = [
  [
    ['Jl. Ir. H. Juanda', 'Jl. KH Noer Ali', 'Jl. Mayor Oking', 'Jl. Cut Meutia', 'Jl. Hasibuan'],
    ['Jl. Perjuangan', 'Jl. Jenderal Sudirman', 'Jl. Ahmad Yani', 'Jl. M. Yamin', 'Jl. Veteran'],
  ],
  [
    ['Jl. Medan Merdeka Utara', 'Jl. Imam Bonjol', 'Jl. Gatot Subroto', 'Jl. Diponegoro', 'Jl. Asia Afrika'],
    [
      'Jl. Jenderal Sudirman',
      'Jl. HR Rasuna Said',
      'Jl. MH Thamrin',
      'Jl. Gatot Subroto',
      'Jl. Medan Merdeka Barat',
    ],
  ],
]
function roadName(g) {
  const axis = Math.abs(cos(g.h)) > 0.71
  return streets[cfg.city][axis ? 1 : 0][clamp(Math.round((axis ? g.x : g.z) / block) + 2, 0, 4)]
}
function buildDistricts() {
  for (let j = 0; j < 2; j++) {
    const region = group(scene)
    districts.push(region)
    for (let x = -2; x <= 2; x++)
      for (let z = -1; z <= 3; z++) {
        if (j === 1 && x === -2 && z === 2) continue
        const text = streets[j][1][x + 2]
        cyl(region, 0x4e555a, x * block + 9.22, 3.76, z * block - 10, 0.113, 7.52)
        box(region, 0x50565c, x * block + 5, 6.46, z * block - 9.89, 8.5, 0.16, 0.16)
        sign(
          region,
          '↑ ' + text.toUpperCase(),
          x * block + 3.4,
          6.64,
          z * block - 10,
          7.2,
          1.44,
          'white',
          '#086341',
          pi,
        )
      }
    downtown(region, j)
    for (let i of [0, 1, 2, 4]) {
      let [a, b] = cityRoutes[i][1].at(-1),
        p = group(region, (j ? -a : a) * block, 0, b * block)
      for (let rot = 0; rot < 4; rot++) {
        const edge = group(p)
        edge.rotation.y = (rot * pi) / 2
        for (let side of [-1, 1]) cyl(edge, alloy, 15.9 + side * 4.43, 3, 10.16, 0.09, 6)
        sign(
          edge,
          destinations[j][i].toUpperCase(),
          15.9,
          6,
          10.05,
          10,
          1.98,
          'white',
          i === 2 ? '#ab2021' : '#076955',
          pi,
        )
      }
    }
  }
}
function buildPerson(i) {
  let p = new T.Group(),
    female = [1, 3, 5].includes(i),
    coat = [0x17212e, 0xa03d43, 0xf1ebdf, 0x436795, 0x495130, 0x285744, 0x202831][i],
    skin = i % 2 ? 0xc88863 : 0xaf6646
  const part = (name, x, y, z) => {
    let o = group(p, x, y, z)
    o.name = name
    return o
  }
  oval(p, coat, 0, 1.19, 0, 0.248, 0.396, 0.154)
  cyl(p, skin, 0, 1.507, 0, 0.088, 0.164)
  if (female) oval(p, coat, 0, 1.67, -0.047, 0.204, 0.257, 0.185)
  else {
    oval(p, 0x201b1b, 0, 1.737, -0.015, 0.167, 0.184, 0.165)
    cyl(p, i === 4 ? 0x41582d : ink, 0, 1.854, 0, 0.183, 0.118).scale.z *= 0.937
  }
  oval(p, skin, 0, 1.666, 0.018, 0.155, 0.2, 0.166)
  oval(p, skin, 0, 1.643, 0.179, 0.026, 0.033, 0.023)
  oval(p, 0x733c33, 0, 1.584, 0.168, 0.046, 0.009, 0.012)
  for (let s of [-1, 1]) {
    oval(p, ink, s * 0.062, 1.691, 0.172, 0.017, 0.013, 0.012)
    box(p, ink, s * 0.058, 1.724, 0.176, 0.066, 0.012, 0.01)
    if (i === 0 || i === 5) box(p, glass, s * 0.063, 1.69, 0.185, 0.106, 0.061, 0.016)
    const arm = part(s === 1 ? 'hand' : 'arm', s * 0.223, 1.407, 0)
    rod(arm, coat, [0, 0, 0], [s * 0.057, -0.501, 0.044], 0.067)
    oval(arm, skin, s * 0.057, -0.54, 0.044, 0.062, 0.089, 0.061)
    const leg = part(s === 1 ? 'leftFoot' : 'rightFoot', s * 0.106, 0.919, 0)
    cyl(leg, ink, 0, -0.405, 0, 0.097, 0.828)
    oval(leg, ink, 0, -0.853, 0.056, 0.103, 0.062, 0.178)
  }
  box(p, i === 6 ? 0x861e23 : 0xfec347, 0, 1.298, 0.147, 0.056, 0.285, 0.018)
  box(p, 0xffdb77, 0.118, 1.332, 0.132, 0.082, 0.036, 0.018)
  return p
}
function prepareIntro(g) {
  const target = g.pat ? g.convoy[0].mesh : car
  g.intro = 0
  g.entry = target
  g.door = target.getObjectByName('door')
  g.person = add(fleet, buildPerson(emergency() ? 6 : cfg.vip))
  g.guard = add(fleet, buildPerson(6))
  $('intro').hidden = false
  $('hud').hidden = true
}
function skipIntro() {
  if (!game || game.intro == null) return
  let g = game
  g.intro = null
  if (g.door) {
    g.door.visible = false
    g.door.rotation.y = 0
  }
  fleet.remove(g.guard, g.person)
  $('intro').hidden = true
  $('hud').hidden = false
  last = performance.now()
  clearKeys()
  if (g.arriving) {
    g.arrived = true
    g.arriving = false
    return
  }
  notify(g.pat ? 'Buka jalur, kami mengikuti.' : 'Rombongan siap. Ikuti pengawal.', 'Radio')
}
function opening(g, dt) {
  g.intro += dt
  const t = g.arriving ? 5.65 - g.intro : g.intro
  car.position.set(g.x, 0, g.z)
  car.rotation.set(0, g.h, 0)
  for (const a of [...g.convoy, ...g.traffic]) {
    a.mesh.position.set(a.x, 0, a.z)
    a.mesh.rotation.y = a.h
  }
  const { x, z } = g.entry.position,
    heading = g.entry.rotation.y
  const local = (dx, y, dz) =>
    V(x + dx * cos(heading) + dz * sin(heading), y, z - dx * sin(heading) + dz * cos(heading))
  g.guard.position.copy(local(2.25, 0, 1.45))
  g.guard.rotation.y = heading + pi
  g.guard.getObjectByName('hand').rotation.z = clamp(t * 3, 0, 1) * 2.65 * clamp(5 - t, 0, 1)
  const crouch = clamp((t - 3.45) / 0.63, 0, 1)
  g.person.position.copy(
    local(5.05 - clamp(t / 4.04, 0, 1) * 4.49, -0.44 * crouch + 0.028 * Math.abs(sin(t * 9)), -0.73),
  )
  g.person.rotation.set(crouch * 0.38, heading + (g.arriving ? pi / 2 : -pi / 2), 0, 'YXZ')
  g.person.visible = t < 4.06
  for (const [leg, arm, s] of [
    ['leftFoot', 'hand', 1],
    ['rightFoot', 'arm', -1],
  ]) {
    const stride = s * sin(t * 8.7) * 0.425 * (1 - crouch)
    g.person.getObjectByName(leg).rotation.x = stride - crouch * 0.64
    g.person.getObjectByName(arm).rotation.x = -stride * 0.73
  }
  if (g.door) {
    g.door.visible = t < 4.89
    g.door.rotation.y = -1.25 * clamp((t - 1.55) * 1.8, 0, 1) * clamp((4.89 - t) * 1.46, 0, 1)
  }
  $('cue').textContent =
    t < 2
      ? origins[cfg.city][cfg.origin] + ' • ' + cities[cfg.city]
      : t < 4
        ? (emergency() ? unit() : people[cfg.vip][0]) + ' menuju ' + missions[cfg.mission][0]
        : 'Radio • Seluruh unit siap bergerak'
  cam.fov = cam.aspect < 1 ? 83 : 51
  if (g.arriving) $('cue').textContent = 'Tiba di ' + missions[cfg.mission][0] + ' • ' + cities[cfg.city]
  cam.position.copy(local(4.76, 2.08, -6.13 + t * 0.25))
  cam.lookAt(local(1.47, 1, 0))
  cam.updateProjectionMatrix()
  updateCity(x, z, t)
  if (g.intro > 5.65) skipIntro()
}
const formatTime = (t) => [Math.floor(t / 60), Math.floor(t % 60)].map((i) => ('0' + i).slice(-2)).join(':')
function instruments(g) {
  $('street').textContent = roadName(g)
  $('wallet').textContent = 'Rp ' + fmt(cfg.cash)
  $('gear').textContent =
    (typeof g.gear === 'number' ? 'D' + g.gear : g.gear || 'N') + ' · ' + Math.round(g.rpm || 850) + ' rpm'
  $('progress').value = g.free ? 0 : clamp((g.s - 38) / (g.len - 38), 0, 1)
  $('time').textContent = formatTime(cfg.timed && !g.free ? Math.max(0, g.limit - g.time) : g.time)
  $('comfort').value = g.comfort
  $('condition').value = Math.max(0, 100 - g.hits * 12)
  $('mood').value = g.anger
  const tag = $('balloon')
  tag.hidden = true
  if (g.speaker && g.time < g.bubbleUntil && cfg.subs) {
    let a = g.speaker,
      v = V(a.x, (a.spec[4] || 2) + 1, a.z).project(cam)
    if (v.z < 1 && v.z > 0 && Math.abs(v.x) < 1 && Math.abs(v.y) < 1) {
      tag.hidden = false
      tag.textContent = g.bubble
      tag.style.left = clamp(50 + 50 * v.x, 19, 81) + '%'
      tag.style.top = clamp(50 - 50 * v.y, 24, 72) + '%'
    }
  }
}
function overlap(g, a) {
  if (window.carContact) return window.carContact(g, a)
  return Math.abs(a.x - g.x) < (a.vertical ? 1.68 : 3.2) && Math.abs(a.z - g.z) < (a.vertical ? 3.2 : 1.68)
}
