'use strict'
const render = new T.WebGLRenderer({
  canvas: $('view'),
  antialias: !!cfg.detail,
  powerPreference: 'high-performance',
})
render.shadowMap.type = T.PCFSoftShadowMap
const fleet = group(scene),
  marker = group(scene),
  cab = group(cam)
scene.add(cam)
const steerWheel = group(cab, 0, -0.34, -0.595)
const beams = group(scene),
  headlight = add(beams, new T.SpotLight(0xfff7d5, 340, 52, 0.49, 0.46), 0, 1.05, 2.42)
headlight.target = add(beams, new T.Object3D(), 0, 0, 22)
const beacon = add(beams, new T.PointLight(0x224aff, 0, 9), 0, 2.3, 0)
shape(
  marker,
  new T.CylinderGeometry(2.9, 2.9, 9, 32, 1, true),
  new T.MeshBasicMaterial({ color: 0x44f6c6, transparent: true, opacity: 0.31, side: T.DoubleSide }),
  0,
  4.5,
  0,
)
sign(marker, 'TUJUAN', 0, 5, 0, 4, 1, 'white', '#075b40', pi)
const arrow = group(scene)
for (let s of [-1, 1]) box(arrow, lit(0x58ffe7), s * 0.47, 0.058, 0, 0.29, 0.052, 1.56).rotation.y = -s * 0.72
const blue = 0x1c66ff
let game = null,
  car,
  paused = false,
  cine = false,
  orbit = -0.58,
  drag = null,
  clock = 0,
  last = 0,
  acc = 0,
  feedTime = 0,
  engine = null,
  unpause = false
const fmt = (n) => n.toLocaleString('id-ID'),
  esc = (t) =>
    String(t)
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
function chooseRole(p) {
  cfg.pat = p
  if (!p && emergency()) cfg.mission = 0
  menu()
}
function menu() {
  changeCity()
  save()
  game = null
  paused = false
  cine = false
  clearKeys()
  mute()
  $('home').hidden = false
  $('hud').hidden = $('back').hidden = $('intro').hidden = true
  fleet.clear()
  cab.visible = marker.visible = arrow.visible = false
  beams.visible = false
  districts.forEach((d, i) => (d.visible = i === cfg.city))

  car = makeCar(
    vehicle(),
    !!cfg.pat,
    parseInt(cfg.colors[cfg.pat].slice(1), 16),
    plate(),
    true,
    cfg.plateIndex[cfg.pat],
  )
  fleet.add(car)
  car.position.set(3.5 + missions[cfg.mission][1][0][0] * block, 0, 38)
  orbit = -0.61
  weather()
  resize()
  window.refreshMenu?.()
}
function cinema() {
  if (cine && !$('gallery').hidden) {
    $('gallery').hidden = true
    menu()
    return
  }
  cine = !cine
  $('home').hidden = cine
  $('back').hidden = !cine
  if (!cine) orbit = -0.58
  resize()
}
let shownOrbit, shownAspect, shownSky, shownModel
function resize() {
  shownModel = null
  const rect = $('showroom').getBoundingClientRect(),
    w = game || cine ? innerWidth : rect.width,
    h = game || cine ? innerHeight : rect.height
  render.setPixelRatio(
    Math.min(
      devicePixelRatio,
      [0.83, 1, 1.36, 1.8][cfg.quality],
      Math.sqrt((cfg.detail ? 2600000 : 960000) / (w * h)),
    ),
  )
  render.setSize(w, h)
  render.shadowMap.enabled = !!cfg.detail
  cam.aspect = w / h
  cam.updateProjectionMatrix()
}
function full() {
  if (document.fullscreenElement) document.exitFullscreen()
  else if (document.documentElement.requestFullscreen)
    document.documentElement.requestFullscreen().catch(() => panel('help'))
  else panel('help')
}
function boxDialog(title, html) {
  clearKeys()
  if (game) {
    paused = true
    mute()
  }
  $('content').innerHTML = '<h2>' + title + '</h2>' + html
  $('dlg').querySelector('.done').hidden = !!game?.done
  if (!$('dlg').open) $('dlg').showModal()
}
function closeBox() {
  if (game?.done) return
  $('dlg').close()
  paused = false
  last = performance.now()
  if (!game) menu()
}
function panel(k) {
  if (k === 'settings')
    boxDialog(
      'Pengaturan',
      '<label>Volume<input type="range" min="0" max="1" step=".05" value="' +
        cfg.sound +
        '" oninput="getOptions().sound=+this.value;save()"></label><label>Kepadatan lalu lintas<input type="range" min="10" max="85" step="5" value="' +
        cfg.density +
        '" oninput="getOptions().density=+this.value;save()"></label>' +
        [
          ['detail', 'Grafis tinggi'],
          ['assist', 'Bantu luruskan setir'],
          ['voices', 'Suara percakapan perangkat'],
          ['subs', 'Teks percakapan'],
        ]
          .map(
            ([key, label]) =>
              '<label><input type="checkbox" style="display:inline;width:auto" ' +
              (cfg[key] ? 'checked' : '') +
              ' onchange="getOptions().' +
              key +
              '=+this.checked;save();resize()"> ' +
              label +
              '</label>',
          )
          .join('') +
        '<small>Kepadatan berlaku saat berangkat berikutnya. Untuk mengubah antialias, muat ulang setelah memilih grafis.</small>',
    )
  if (k === 'pause')
    boxDialog(
      'Perjalanan dijeda',
      '<button onclick="closeBox()">Lanjutkan</button><button onclick="resetCar(getActiveGame());closeBox()">Kembali ke jalur</button><button onclick="panel(\'settings\')">Pengaturan</button><button onclick="startGame()">Mulai ulang</button><button onclick="exitGame()">Menu utama</button>',
    )
  if (k === 'r' || k === '4') {
    let opts =
      k === '4'
        ? [
            'Mohon beri jalan di sebelah kanan.',
            'Harap menepi dengan tertib.',
            'Terima kasih atas kerja samanya.',
            'Minggir sekarang!',
          ]
        : game.pat
          ? ['Jalur depan aman.', 'Kurangi kecepatan.', 'Bersiap tiba di tujuan.']
          : ['Mohon perlambat pengawalan.', 'Jarak aman, lanjutkan.', 'Bagaimana kondisi jalan?']
    boxDialog(
      k === '4' ? 'Pengeras suara' : 'Radio konvoi',
      opts
        .map((txt, i) => '<button onclick="transmit(' + i + ',' + (k === '4') + ')">' + txt + '</button>')
        .join(''),
    )
  }
}
function transmit(i, toa) {
  let txt = $('content').querySelectorAll('button')[i].textContent
  closeBox()
  chirp(740, 0.13)
  if (toa) {
    game.warning = game.time + 5
    if (i === 3) {
      game.score -= 5
      game.anger += 30
    }
    notify(txt, 'TOA')
  } else {
    notify(txt, 'Anda')
    game.reply = game.time + 2
    game.answer = (
      game.pat
        ? ['Diterima, kami mengikuti.', 'Siap, kecepatan dikurangi.', 'Baik, terima kasih.']
        : ['Siap, kami perlambat.', 'Diterima, tetap di jalur.', 'Lalu lintas terpantau padat.']
    )[i]
    game.slow = game.time + ((!game.pat && i === 0) || (game.pat && i === 1) ? 10 : 0)
  }
}
function notify(txt, who) {
  if ((cfg.subs && who !== 'Warga') || who === 'Sistem') {
    const n = document.createElement('div')
    n.textContent = who + ' • ' + txt
    $('feed').append(n)
    if ($('feed').childElementCount > 2) $('feed').firstChild.remove()
    feedTime = clock + 4
  }
  if (!game?.muted && who !== 'Sistem' && cfg.voices && cfg.sound && window.speechSynthesis) {
    let v = speechSynthesis.getVoices().find((v) => v.lang.startsWith('id'))
    if (v) {
      let u = new SpeechSynthesisUtterance(txt)
      u.voice = v
      u.lang = v.lang
      u.volume = cfg.sound
      u.pitch = who === 'Warga' ? 1.16 : 0.93
      speechSynthesis.speak(u)
    }
  }
}
function audioStart() {
  if (engine) {
    engine.ctx.resume()
    return
  }
  const AC = window.AudioContext || window.webkitAudioContext
  if (!AC) return
  let ctx = new AC(),
    bus = ctx.createGain()
  bus.connect(ctx.destination)
  let channels = ['triangle', 'sawtooth', 'square', 'triangle', 'sine'].map((type) => {
    let o = ctx.createOscillator(),
      gain = ctx.createGain()
    o.type = type
    gain.gain.value = 0
    o.connect(gain)
    gain.connect(bus)
    o.start()
    return { o, gain }
  })
  const harmonics = [0, 0.92, 0.47, 0.29, 0.16, 0.09, 0.08, 0.05, 0.026, 0.018]
  channels[0].o.setPeriodicWave(
    ctx.createPeriodicWave(new Float32Array(harmonics.length), Float32Array.from(harmonics)),
  )
  const road = ctx.createBufferSource(),
    noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
  let samples = noise.getChannelData(0)
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
  const filter = ctx.createBiquadFilter(),
    hiss = ctx.createGain()
  filter.type = 'lowpass'
  hiss.gain.value = 0
  road.buffer = noise
  road.loop = true
  road.connect(filter).connect(hiss).connect(bus)
  road.start()
  engine = { ctx, bus, channels, filter, hiss }
}
function mute() {
  if (engine) engine.bus.gain.value = 0
  window.speechSynthesis?.cancel()
}
function chirp(f, t, end = f, delay = 0) {
  if (!engine) return
  let { ctx, bus } = engine,
    o = ctx.createOscillator(),
    g = ctx.createGain(),
    s = ctx.currentTime + delay
  o.frequency.value = f
  o.frequency.setValueAtTime(f, s)
  o.frequency.exponentialRampToValueAtTime(end, s + t)
  g.gain.setValueAtTime(0.17, s)
  g.gain.exponentialRampToValueAtTime(0.001, s + t)
  o.connect(g)
  g.connect(bus)
  o.start(s)
  o.stop(s + t)
}
function sound(g) {
  if (!engine) return
  let { ctx, bus, channels } = engine,
    t = ctx.currentTime
  bus.gain.value = g.muted ? 0 : cfg.sound * (g.cam === 1 ? 0.55 : 1)
  engine.filter.frequency.setTargetAtTime((cfg.rain ? 2100 : 610) + Math.abs(g.v) * 32, t, 0.08)
  engine.hiss.gain.setTargetAtTime((cfg.rain ? 0.043 : 0.004) + Math.abs(g.v) * 0.002, t, 0.06)
  let f = [0, 940 + 375 * sin(t * 2.7), 950 + 328 * sin(t * 18), Math.floor(t * 3) % 2 ? 655 : 886][g.siren]
  ;[
    [((g.rpm || 850) / 60) * (g.spec[1] === 'bike' ? 1.36 : 2), keys.w ? 0.185 : 0.107],
    [f || 230, f ? 0.085 : 0],
    [325, keys.h ? 0.105 : 0],
    [172, keys['3'] && g.pat ? 0.32 : 0],
    [
      g.evac ? (g.evac.type ? (sin(t * 7) > 0 ? 592 : 764) : 984 + 344 * sin(t * 9)) : 814 + 261 * sin(t * 5),
      g.evac
        ? 0.24 / (1 + dist(g, g.evac) / 13)
        : !g.pat && !g.free
          ? 0.085 / (1 + Math.abs(g.lead - g.s) / 14)
          : 0,
    ],
  ].forEach(([hz, v], i) => {
    let c = channels[i]
    c.o.frequency.setTargetAtTime(hz, t, 0.02)
    c.gain.gain.setTargetAtTime(v, t, 0.018)
  })
}
function clearKeys() {
  for (let k in keys) keys[k] = false
  document.querySelectorAll('.held').forEach((n) => n.classList.remove('held'))
}
function exitGame() {
  $('dlg').close()
  menu()
}
function startGame() {
  $('dlg').close()
  audioStart()
  clearKeys()
  mute()
  game = createGame()
  let g = game
  paused = cine = false
  orbit = 0
  acc = 0
  $('home').hidden = true
  $('hud').hidden = false
  $('air').hidden = !g.pat
  $('feed').replaceChildren()
  $('goal').textContent = missions[cfg.mission][0] + '  ·  ' + (g.pat ? 'Patwal' : 'Sopir VIP')
  let opts = [
    ['c', 'Kamera'],
    ['p', 'Jeda'],
    ['r', 'Radio'],
    ['b', 'Ke jalur'],
    ...(g.pat
      ? [
          ['1', 'Sirene'],
          ['l', 'Strobo'],
          ['2', 'Tot-tot'],
          ['5', 'Wut-wut'],
          ['4', 'TOA'],
        ]
      : [
          ['q', 'Sein kiri'],
          ['e', 'Sein kanan'],
          ['x', 'Hazard'],
        ]),
    ...(g.free ? [] : [['g', 'Otomatis']]),
  ]
  $('utility').innerHTML = [
    ['c', 'Kamera'],
    ['v', 'HUD'],
    ['f', 'Layar'],
    ['m', 'Suara'],
    ['p', 'Jeda'],
  ]
    .map(([k, t]) => '<button onclick="action(\'' + k + '\')">' + t + '</button>')
    .join('')
  $('tools').innerHTML = opts
    .filter(([k]) => k !== 'c' && k !== 'p')
    .map(([k, t]) => '<button id="btn' + k + '" onclick="action(\'' + k + '\')">' + t + '</button>')
    .join('')
  fleet.clear()
  fleet.add(car)
  car.visible = true
  for (let a of g.traffic) {
    a.mesh = makeCar(
      a.spec,
      false,
      [0xc8c6bf, 0xb73126, 0x27786c, 0x3b516d, 0xe9b236, 0x878a91][Math.floor(random() * 6)],
    )
    fleet.add(a.mesh)
  }
  for (let a of g.convoy) {
    a.mesh = makeCar(
      a.spec,
      a.escort,
      a.escort ? 0xe8ecf1 : emergency() && !a.escort ? (cfg.mission === 3 ? 0xfdfdfd : 0xda2115) : 0x131821,
      a.escort ? 'PWL  02' : emergency() ? 'B  119' : 'RI  ' + [1, 12, 32, 16, 45, 67][cfg.vip],
      true,
    )
    fleet.add(a.mesh)
  }
  const goal = g.at(g.len)
  marker.position.set(goal.x, 0, goal.z)
  marker.rotation.y = goal.h
  arrow.visible = marker.visible = !g.free
  setupCab(g)
  beams.visible = true
  resize()
  trafficStep(g, 0)
  follow(g, 0)
  last = performance.now()
  $('hud').classList.remove('clean')
  prepareIntro(g)
  window.beginRun?.(g.free)
}
function setupCab(g) {
  cab.traverse((m) => {
    if (!m.isMesh || [boxGeo, ballGeo, diskGeo].includes(m.geometry)) return
    m.geometry.dispose()
  })
  cab.clear()
  cab.visible = false
  if (g.spec[1] === 'bike') {
    rod(cab, alloy, [-0.44, -0.29, -0.48], [0.44, -0.29, -0.48], 0.025)
    box(cab, ink, 0, -0.26, -0.58, 0.35, 0.17, 0.09)
    sign(cab, 'PATWAL', 0, -0.245, -0.529, 0.24, 0.068, '#6ae1fe', '#132437')
    for (let s of [-1, 1]) {
      rod(cab, ink, [s * 0.31, -0.31, -0.51], [s * 0.41, -0.13, -0.58], 0.015)
      oval(cab, alloy, s * 0.43, -0.12, -0.58, 0.106, 0.06, 0.032)
    }
  } else {
    box(cab, ink, 0.31, -0.388, -0.805, 2.12, 0.285, 0.558)
    box(cab, 0x393941, 0.31, -0.35, -0.517, 2.12, 0.025, 0.02)
    box(cab, 0x1f232b, 0, -0.262, -0.68, 0.39, 0.155, 0.101)
    for (let s of [-1, 1]) {
      const dial = group(cab, 0.093 * s, -0.196, -0.571)
      cyl(dial, alloy, 0, 0, 0, 0.08, 0.015).rotation.x = pi / 2
      cyl(dial, ink, 0, 0, 0.01, 0.074, 0.012).rotation.x = pi / 2
      for (let k = 0; k < 25; k++) {
        const t = group(dial)
        t.rotation.z = 2.39 - (k * 4.78) / 24
        box(t, k > 20 ? tail : led, 0, 0.064, 0.018, 0.002, k % 3 ? 0.006 : 0.013, 0.002)
      }
      const needle = group(dial, 0, 0, 0.019)
      needle.name = 'needle' + (s > 0 ? 1 : 0)
      box(needle, lit(0xff5339), 0, 0.026, 0, 0.003, 0.065, 0.002)
      const blade = group(cab, s * 0.36 + 0.355, -0.279, -1.14)
      blade.name = 'wiper' + (s > 0 ? 1 : 0)
      box(blade, ink, 0, 0.316, 0, 0.012, 0.63, 0.016)
      box(blade, ink, 0, 0.562, 0.008, 0.018, 0.43, 0.019)
    }
    sign(cab, 'LINTAS  FM', 0.408, -0.275, -0.508, 0.241, 0.092, '#8ae4fd', '#19212e')
    for (let x of [-0.525, 1.26]) rod(cab, ink, [x, -0.37, -0.98], [x * 0.81, 0.431, -0.55], 0.052)
    box(cab, ink, 0.38, 0.167, -0.752, 0.318, 0.084, 0.039)
    box(cab, alloy, 0.38, 0.167, -0.726, 0.302, 0.073, 0.014)
    steerWheel.clear()
    cab.add(steerWheel)
    shape(steerWheel, new T.TorusGeometry(0.155, 0.018, 10, 48), ink, 0, 0, 0)
    box(steerWheel, ink, 0, 0, 0, 0.311, 0.037, 0.018)
    oval(steerWheel, ink, 0, 0, 0.012, 0.071, 0.054, 0.026)
    box(steerWheel, alloy, 0, 0, 0.04, 0.027, 0.027, 0.01).rotation.z = pi / 4
  }
}
function action(k) {
  let g = game
  if (!g || paused || (g.done && g.intro == null)) return
  if (g.intro != null) {
    if (['escape', ' ', 'enter'].includes(k)) skipIntro()
    return
  }
  if (k === 'v') $('hud').classList.toggle('clean')
  if (k === 'm') {
    g.muted = !g.muted
    if (g.muted) mute()
    notify(g.muted ? 'Suara mati' : 'Suara aktif', 'Sistem')
  }
  if (k === 'f') full()
  if (k === 'p' || k === 'escape') return panel('pause')
  if (k === 'c') {
    g.cam = (g.cam + 1) % 4
    orbit = 0
    notify(['Kejar', 'Kokpit', 'Sinematik', 'Udara'][g.cam], 'Sistem')
  }
  if (k === 'b') resetCar(g)
  if (k === 'g' && !g.free) {
    if (!g.auto && dist(g, g.at(g.s)) > 8) resetCar(g)
    g.auto = !g.auto
    if (g.auto && g.pat) {
      g.lights = true
      g.siren = 1
    }
  }
  if (k === 'r' || (k === '4' && g.pat)) panel(k)
  if (g.pat) {
    if (k === 'l') g.lights = !g.lights
    if (k === '1') {
      g.siren = (g.siren + 1) % 4
      g.lights = !!g.siren
      notify(['Sirene mati', 'Wail', 'Yelp', 'Hi-lo'][g.siren], 'Sistem')
    }
    if (k === '2' || k === '5') {
      for (let d of [0, 0.205]) k === '2' ? chirp(540, 0.145, 470, d) : chirp(430, 0.194, 1330, d)
      g.warning = g.time + 2
    }
  } else if ('qex'.includes(k) && k.length === 1) g.indicator = g.indicator === k ? 0 : k
}
function finish(g) {
  if (g.failed) {
    boxDialog(
      'Waktu habis',
      '<p>Belum sampai tujuan. Coba kembali atau pilih Santai.</p><button onclick="startGame()">Ulangi</button><button onclick="exitGame()">Menu utama</button>',
    )
    return
  }
  const score = Math.round(
    clamp(
      g.score * 0.5 + g.comfort * 0.25 + (100 - g.anger) * 0.15 + Math.max(0, 100 - g.hits * 12) * 0.1,
      0,
      100,
    ),
  )
  const stars = Math.max(1, Math.ceil(score / 20)),
    salary = 125000,
    bonus = stars * 15000 + (cfg.timed ? 50000 : 0),
    penalty = Math.min(salary + bonus, g.hits * 15000 + (100 - score) * 500),
    cash = Math.floor((salary + bonus - penalty) * (g.usedAssist ? 0.5 : 1))
  const row = {
    name: cfg.name,
    city: cfg.city,
    role: g.pat,
    mission: cfg.mission,
    trip: missions[cfg.mission][0],
    score,
    time: Math.round(g.time),
    stars,
    timed: cfg.timed,
    assisted: !!g.usedAssist,
  }
  cfg.history.unshift(row)
  cfg.history.length = Math.min(cfg.history.length, 100)
  cfg.xp += score
  cfg.cash += cash
  save()
  boxDialog(
    'Tiba di tujuan',
    '<h2>' +
      '★'.repeat(stars) +
      ' ' +
      score +
      '/100</h2><p>' +
      row.trip +
      ' · ' +
      formatTime(g.time) +
      ' · ' +
      g.hits +
      ' benturan</p><p>Kenyamanan ' +
      Math.round(g.comfort) +
      '% · Emosi ' +
      Math.round(g.anger) +
      '%</p><p>Gaji Rp ' +
      fmt(salary) +
      '<br>Bonus Rp ' +
      fmt(bonus) +
      '<br>Penalti Rp ' +
      fmt(penalty) +
      (g.usedAssist ? '<br>Bantuan berkendara × 50%' : '') +
      '</p><b>+Rp ' +
      fmt(cash) +
      ' · +' +
      score +
      ' XP</b><p id="sync">Tersimpan lokal</p><button onclick="startGame()">Ulangi misi</button><button onclick="exitGame()">Menu utama</button>',
  )
  window.publishRun?.(row)
}
function mapDraw(g) {
  let c = $('map').getContext('2d')
  c.clearRect(0, 0, 320, 320)
  c.save()
  c.translate(160, 160)
  c.rotate(g.h)
  c.scale(-0.69, -0.69)
  c.translate(-g.x, -g.z)
  for (let a = -3; a < 3; a++)
    for (let b = -2; b < 4; b++) {
      c.fillStyle = (a + b) % 3 ? '#d9dbd4' : '#a5ce92'
      c.fillRect(a * block + 8, b * block + 8, 144, 144)
      c.strokeStyle = '#fff9'
      c.lineWidth = 3
      c.strokeRect(a * block + 34, b * block + 34, 92, 92)
    }
  function line(x, z, a, b, color, w) {
    c.strokeStyle = color
    c.lineWidth = w
    c.beginPath()
    c.moveTo(x, z)
    c.lineTo(a, b)
    c.stroke()
  }
  for (let i = -3; i <= 4; i++) {
    line(i * block, -310, i * block, 630, '#fff', 17)
    line(-470, i * block, 470, i * block, '#fff', 17)
  }
  if (cfg.city) {
    c.beginPath()
    c.arc(-320, 320, 6, 0, 2 * pi)
    c.fillStyle = '#218ea5'
    c.fill()
  }
  if (!g.free) {
    let p = g.path
    c.beginPath()
    c.moveTo(p[0].x, p[0].z)
    for (let i = 1; i < p.length; i += 3) c.lineTo(p[i].x, p[i].z)
    c.lineWidth = 9
    c.strokeStyle = '#1579ec'
    c.stroke()
    c.fillStyle = '#ffd332'
    c.fillRect(p.at(-1).x - 10, p.at(-1).z - 10, 20, 20)
  }
  if (g.evac) {
    c.fillStyle = '#ff3349'
    c.fillRect(g.evac.x - 7, g.evac.z - 7, 14, 14)
  }
  for (let a of g.convoy) {
    c.fillStyle = '#ff9b24'
    c.fillRect(a.x - 6, a.z - 6, 12, 12)
  }
  c.restore()
  c.fillStyle = '#e44319'
  c.beginPath()
  c.moveTo(160, 138)
  c.lineTo(175, 176)
  c.lineTo(160, 169)
  c.lineTo(145, 176)
  c.fill()
}
function hud(g) {
  let s = g.s,
    q = g.at(s),
    a = g.at(s + 13),
    d = dist(g, q),
    nav = 'Jelajah bebas'
  if (!g.free) {
    let next = angle(g.at(s + 47).h - q.h)
    nav =
      d > 10
        ? 'Keluar rute • B untuk kembali'
        : g.len - s < 9
          ? 'Berhenti di penanda'
          : (Math.abs(next) > 0.35 ? (next > 0 ? '↰ Kiri' : '↱ Kanan') : '↑ Lurus') +
            ' · ' +
            Math.ceil(g.len - s) +
            ' m'
    arrow.position.set(a.x, 0, a.z)
    arrow.rotation.y = a.h
    arrow.visible = g.len - s > 6
  }
  $('nav').textContent = nav + (g.stop ? ' • Merah' : '')
  $('stats').textContent =
    (emergency() ? unit() : people[cfg.vip][0]) +
    ' · ' +
    Math.round(g.score) +
    (g.pat ? ' / ' + ['Siaga', 'Wail', 'Yelp', 'Hi-lo'][g.siren] : '')
  $('km').textContent = Math.round(g.v * 3.6)
  for (let k of ['q', 'e', 'x', 'g', '1', 'l'])
    $('btn' + k)?.classList.toggle('on', !!({ g: g.auto, 1: g.siren, l: g.lights }[k] || g.indicator === k))
  mapDraw(g)
  instruments(g)
}
function viewGame(g) {
  const p = g.h,
    at = (x, y, z) => V(g.x + cos(p) * x + sin(p) * z, y, g.z - sin(p) * x + cos(p) * z)
  car.position.set(g.x, 0, g.z)
  animateChassis(car, g.odometer, g.turn)
  const suspension = car.getObjectByName('sprung')
  if (suspension) {
    suspension.rotation.x = -(g.pitch || 0)
    suspension.rotation.z = g.spec[1] === 'bike' ? 0 : g.roll || 0
    suspension.position.y = 0.012 * sin(g.odometer * 1.8) * clamp(Math.abs(g.v) / 14, 0, 1)
  }
  car.rotation.set(0, g.h, g.spec[1] === 'bike' ? -g.turn * clamp(Math.abs(g.v) * 0.03, 0, 0.39) : 0, 'YXZ')
  beams.position.copy(car.position)
  beams.rotation.y = g.h
  headlight.visible = cfg.sky === 2 || cfg.rain
  beacon.intensity = g.lights && cfg.detail ? 33 : 0
  beacon.color.set(Math.floor(g.time * 8) % 2 ? 0xec1415 : blue)
  flash(car, g.lights, g.time)
  for (let [name, key] of [
    ['left', 'q'],
    ['right', 'e'],
    ['brake', ''],
  ]) {
    let lamp = car.getObjectByName(name)
    if (lamp)
      lamp.visible = key
        ? (g.indicator === key || g.indicator === 'x') && Math.floor(g.time * 2.8) % 2 === 0
        : !!(keys.s || keys[' '])
  }
  if (g.evac) {
    let e = g.evac
    if (!e.mesh) {
      e.mesh = makeCar(e.spec, false, e.type ? 0xda2115 : 0xffffff, 'B 119', true)
      fleet.add(e.mesh)
      g.emergencyMesh = e.mesh
    }
    e.mesh.position.set(e.x, 0, e.z)
    e.mesh.rotation.y = e.h
    animateChassis(e.mesh, e.travel || 0, 0)
    flash(e.mesh, true, g.time)
  } else if (g.emergencyMesh) {
    fleet.remove(g.emergencyMesh)
    g.emergencyMesh = null
  }
  for (let a of [...g.convoy, ...g.traffic]) {
    a.mesh.visible = dist(a, g) < (cfg.detail ? 163 : 93)
    if (!a.mesh.visible) continue
    animateChassis(a.mesh, a.travel ?? g.odometer, a.escort === undefined ? 0 : g.turn)
    const stopLamp = a.mesh.getObjectByName('brake')
    if (stopLamp) stopLamp.visible = a.escort === undefined ? a.braking || a.v < 0.25 : g.v < 0.25 || !!keys.s
    a.mesh.position.set(a.x, 0, a.z)
    a.mesh.rotation.y = a.h
    if (a.escort !== undefined) flash(a.mesh, a.escort || emergency(), g.time)
  }
  car.visible = g.cam !== 1
  cab.visible = !car.visible
  steerWheel.rotation.z = g.turn * 1.12
  if (g.cam === 1) {
    const dials = [(Math.abs(g.v) * 3.6) / 220, (g.rpm || 850) / 11000]
    for (let i = 0; i < 2; i++) {
      const dial = cab.getObjectByName('needle' + i)
      if (dial) dial.rotation.z = 2.39 - 4.78 * dials[i]
      const blade = cab.getObjectByName('wiper' + i)
      if (blade) blade.rotation.z = 1.36 - (cfg.rain ? 1.93 * (0.5 - 0.5 * cos(g.time * 6.7)) : 0)
    }
  }
  let pos, target
  cam.fov = cam.aspect < 1 ? 81 : 62
  if (g.cam === 1) {
    let x = g.spec[1] === 'bike' ? 0 : -0.375
    pos = at(x, g.spec[1] === 'bike' ? 1.77 : g.spec[4] * 0.814, 0.22)
    target = at(x, 1, 24)
  } else if (g.cam === 3) {
    pos = at(0, 30, -9)
    target = at(0, 0, 6)
  } else {
    let a = g.cam === 2 ? g.time * 0.3 + orbit : pi + orbit,
      r = g.cam === 2 ? 8.7 : 7.3 + Math.abs(g.v) * 0.037
    pos = at(sin(a) * r, g.cam === 2 ? 2.32 : 3.57, cos(a) * r)
    target = at(0, 1.08, g.cam === 2 ? 0 : 3.6)
  }
  cam.position.copy(pos)
  cam.lookAt(target)
  cam.updateProjectionMatrix()
  updateCity(g.x, g.z, g.time)
  if (clock > feedTime) $('feed').replaceChildren()
  let ix = Math.round(g.x / block),
    iz = Math.round(g.z / block)
  if (
    (ix + iz) % 2 !== 0 &&
    Math.hypot(ix * block - g.x, iz * block - g.z) < 30 &&
    g.whistle !== ix + ',' + iz
  ) {
    g.whistle = ix + ',' + iz
    chirp(2350, 0.21, 2700)
    notify(g.stop ? 'Tahan dulu, jalur silang!' : 'Silakan jalan, tetap hati-hati.', 'Petugas')
  }
  if (g.reply && g.time > g.reply) {
    notify(g.answer, g.pat ? 'Rombongan' : 'Patwal')
    g.reply = 0
    chirp(740, 0.13)
  }
  hud(g)
  sound(g)
}
function showroom() {
  let v = vehicle(),
    bike = v[1] === 'bike',
    wide = cam.aspect > 1.28,
    a = orbit + (cine ? clock * 0.24 : 0),
    r = (bike ? 5.25 : 8.65) * Math.max(1, 1.25 / cam.aspect)
  cam.fov = wide ? 34 : 39
  cam.position.set(car.position.x + r * sin(a), bike ? 1.74 : 2.38, 38 + r * cos(a))
  cam.lookAt(car.position.x, wide ? 1.07 : 1.29, 38)
  cam.setViewOffset(cam.aspect * 1000, 1000, -cam.aspect * (wide ? 74 : 52), -65, cam.aspect * 1000, 1000)
  flash(car, cfg.pat, clock)
  updateCity(car.position.x, 38, clock)
}
function frame(now) {
  let dt = clamp((now - last) * 0.001, 0, 0.12)
  last = now
  clock += dt
  if (!paused) {
    if (
      !game &&
      ((!cine && !cfg.pat) || (cine && !$('gallery').hidden)) &&
      !cfg.rain &&
      shownOrbit === orbit &&
      shownAspect === cam.aspect &&
      shownSky === cfg.sky &&
      shownModel === car
    ) {
      requestAnimationFrame(frame)
      return
    }
    shownOrbit = orbit
    shownAspect = cam.aspect
    shownSky = cfg.sky
    shownModel = car
    if (game) {
      cam.clearViewOffset()
      if (game.intro != null) {
        opening(game, dt)
        render.render(scene, cam)
        requestAnimationFrame(frame)
        return
      }
      acc += dt
      while (acc >= 1 / 60) {
        step(game, 1 / 60)
        acc -= 1 / 60
      }
      viewGame(game)
      if (game.done) {
        if (!game.failed && !game.arrived) {
          game.arriving = true
          game.cam = 0
          cab.visible = false
          car.visible = true
          marker.visible = arrow.visible = false
          mute()
          prepareIntro(game)
        } else finish(game)
      }
    } else if (cine && !$('gallery').hidden) galleryView()
    else showroom()
    render.render(scene, cam)
  }
  requestAnimationFrame(frame)
}
const normalize = (k) =>
  ({ ArrowLeft: 'a', ArrowRight: 'd', ArrowUp: 'w', ArrowDown: 's' })[k] || k.toLowerCase()
window.addEventListener('keydown', (e) => {
  if (!game || paused) return
  let k = normalize(e.key)
  if (k === ' ' || k === 'escape' || e.key.startsWith('Arrow')) e.preventDefault()
  keys[k] = true
  if (!e.repeat) action(k)
})
window.addEventListener('keyup', (e) => (keys[normalize(e.key)] = false))
window.addEventListener('blur', () => {
  clearKeys()
  if (game && !paused && game.intro == null) panel('pause')
})
$('dlg').addEventListener('cancel', (e) => {
  e.preventDefault()
  closeBox()
})
document.querySelectorAll('[data-hold]').forEach((b) => {
  let k = b.dataset.hold
  b.onpointerdown = (e) => {
    e.preventDefault()
    b.setPointerCapture(e.pointerId)
    keys[k] = true
    b.classList.add('held')
  }
  b.onlostpointercapture =
    b.onpointerup =
    b.onpointercancel =
      () => {
        keys[k] = false
        b.classList.remove('held')
      }
  b.oncontextmenu = (e) => e.preventDefault()
})
$('view').onpointerdown = (e) => {
  drag = e.clientX
  $('view').setPointerCapture(e.pointerId)
}
$('view').onpointermove = (e) => {
  if (drag !== null) {
    orbit += (e.clientX - drag) * 0.009
    drag = e.clientX
  }
}
$('view').onlostpointercapture = () => (drag = null)
window.addEventListener('resize', resize)
Object.assign(window, {
  action,
  exitGame,
  startGame,
  closeBox,
  panel,
  resetCar,
  transmit,
  skipIntro,
  cinema,
  tour,
  showPhoto,
  rotatePhoto: () => showPhoto(photoIndex, photoAngle + 1),
  getActiveGame: () => game,
  getOptions: () => cfg,
  save,
  resize,
})
buildCity()
menu()
$('loading').hidden = true
requestAnimationFrame(frame)
