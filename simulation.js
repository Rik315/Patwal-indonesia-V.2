'use strict'
const keys = {},
  angle = (d) => Math.atan2(sin(d), cos(d)),
  move = (n, v, d) => n + clamp(v - n, -d, d)
// Offset the approach lane on each side of the HI fountain. Same curve for GPS and traffic.
function aroundHI(vertical, axis, pos, offset) {
  if (!cfg.city || axis !== (vertical ? -320 : 320)) return offset
  const d = Math.abs(pos - (vertical ? 320 : -320))
  return d >= 29 ? offset : offset + Math.max(0, 7.34 - offset) * (0.5 + 0.5 * cos((pi * d) / 29))
}
function route(nodes) {
  const pts = [V(nodes[0][0] * block + 3.5, 0, 0)]
  for (let i = 1; i < nodes.length; i++) {
    const [x, z] = nodes[i],
      dx = x - nodes[i - 1][0],
      dz = z - nodes[i - 1][1],
      end = V(x * block, 0, z * block)
    if (i === nodes.length - 1) {
      pts.push(end.add(V(dz * 3.5 - dx * 18, 0, -dx * 3.5 - dz * 18)))
      break
    }
    const a = nodes[i + 1][0] - x,
      b = nodes[i + 1][1] - z
    let from = end.clone().add(V(dz * 3.5 - dx * 13, 0, -dx * 3.5 - dz * 13)),
      to = end.clone().add(V(b * 3.5 + a * 13, 0, -a * 3.5 + b * 13))
    pts.push(from)
    let joint = end.clone().add(V((dz + b) * 3.5, 0, -(dx + a) * 3.5))
    if (dx === a && dz === b) joint = end.clone().add(V(dz * 3.5, 0, -dx * 3.5))
    pts.push(...new T.QuadraticBezierCurve3(from, joint, to).getPoints(15).slice(1))
  }
  let path = [pts[0]]
  for (let i = 1; i < pts.length; i++) {
    let n = Math.ceil(dist(pts[i - 1], pts[i]))
    for (let j = 1; j <= n; j++) path.push(pts[i - 1].clone().lerp(pts[i], j / n))
  }
  if (cfg.city)
    for (const pt of path) {
      if (Math.abs(pt.x + 316.5) < 0.001) pt.x = -320 + aroundHI(true, -320, pt.z, 3.5)
    }
  let len = path.length - 1
  function at(s) {
    s = clamp(s, 0, len)
    let i = Math.floor(s),
      p = path[i].clone().lerp(path[Math.min(i + 1, len)], s - i),
      v = path[Math.min(len, i + 1)].clone().sub(path[Math.max(0, i - 1)])
    return { x: p.x, z: p.z, h: Math.atan2(v.x, v.z) }
  }
  return { path, len, at }
}
function createGame() {
  let g = {
    ...route(missions[cfg.mission][1]),
    pat: cfg.pat,
    free: cfg.mission === 5,
    time: 0,
    s: 38,
    x: 3.5,
    z: 38,
    v: 0,
    h: 0,
    turn: 0,
    score: 100,
    comfort: 100,
    hits: 0,
    hitT: 0,
    siren: 0,
    lights: false,
    indicator: 0,
    auto: false,
    cam: 0,
    radio: 0,
    voice: 0,
    comment: 4,
    warning: 0,
    traffic: [],
    convoy: [],
    trace: [],
    done: false,
    stop: false,
    bonus: 0,
    skip: 0,
  }
  Object.assign(g, g.at(38))
  g.limit = Math.ceil((g.len - 38) / 8 + 22)
  g.anger = 0
  g.odometer = 0
  g.spec = vehicle()
  g.follow = 0
  for (let i = 0; i <= 38; i++) g.trace.push(g.at(i))
  let num = cfg.density
  // Two queues run along the starting boulevard. Leave the convoy a clear exit.
  for (let n = 0; n < Math.max(6, Math.floor(num * 0.35)); n++) {
    const lane = n % 2,
      pos = 67 + Math.floor(n / 2) * 8.45
    if (pos > 145) break
    const offset = lane ? 6.65 : 3.42
    g.traffic.push({
      vertical: true,
      axis: g.x - 3.5,
      offset,
      lane: offset,
      sign: 1,
      pos,
      spec: civil[[0, 1, 4, 5, 2, 0, 3, 4][n % 8]],
      h: 0,
      speed: 8 + random() * 4,
      queue: true,
      v: 0,
    })
  }
  for (let j = 0; j < num; j++) {
    let vertical = j % 2 === 0,
      sign = j % 4 < 2 ? 1 : -1,
      axis = (Math.floor(random() * 5) - 2 + (vertical ? 0 : 1)) * block,
      pos = (random() * 4.88 - 2.96 + (vertical ? 1 : 0)) * block
    if (j < 4) {
      vertical = true
      sign = j === 2 ? -1 : 1
      axis = 0
      pos = [99, 132, 119, 239][j]
    }
    if (vertical && Math.abs(axis - g.x) < 10 && Math.abs(pos - 38) < 55) pos += 137
    if (
      g.traffic.some(
        (v) => v.vertical === vertical && v.sign === sign && v.axis === axis && Math.abs(v.pos - pos) < 19,
      )
    )
      continue
    const spec = civil[j === 1 ? 4 : Math.floor(random() * civil.length)]
    g.traffic.push({
      vertical,
      sign,
      axis,
      pos,
      v: 5,
      speed: 7 + random() * 6,
      offset: 3.5,
      spec,
      h: vertical ? (sign > 0 ? 0 : pi) : (sign * pi) / 2,
    })
  }
  if (g.pat) {
    g.convoy.push(
      {
        spec: emergency() ? special[cfg.mission - 3] : fleets[0][[0, 5, 4, 2, 1, 3][cfg.vip]],
        escort: false,
      },
      { spec: fleets[1][3], escort: true },
    )
  } else g.convoy.push({ spec: fleets[1][0], escort: true, lead: true }, { spec: fleets[1][3], escort: true })
  if (!g.pat && g.free) g.convoy[0].lead = false
  g.lead = 55
  g.nextEmergency = 24
  g.evac = null
  return g
}
function trafficStep(g, dt) {
  const warn = g.lights || g.siren || g.warning > g.time || keys['3']
  for (let a of g.traffic) {
    let k = Math.round(a.pos / block),
      q = (k * block - a.pos) * a.sign,
      i = a.axis / block
    let red = !green(a.vertical ? i : k, a.vertical ? k : i, a.vertical ? 0 : 1, g.time)
    let near = dist(g, a) < 58 && (warn || (!g.pat && !g.free && Math.abs(g.lead - g.s) < 45))
    if (g.evac && dist(a, g.evac) < 45) near = true
    let target = (near ? 3.2 : a.speed) * (cfg.rain ? 0.77 : 1)
    if (a.queue && g.time < 6 && !near) target = 0
    if (a.spec[0] === 'Angkot' && g.time % 32 < 5 && a.lane > 5) target = 0
    if (red && q > 11 && q < 32) target = Math.min(target, Math.max(0, (q - 15) * 0.74))
    for (let b of g.traffic) {
      let gap = (b.pos - a.pos) * a.sign
      if (
        b.axis === a.axis &&
        b.vertical === a.vertical &&
        b.sign === a.sign &&
        Math.abs(b.offset - a.offset) < 2.3 &&
        gap > 0 &&
        gap < 18
      )
        target = Math.min(
          target,
          Math.max(0, b.v + (gap - (a.spec[2] + b.spec[2]) * 0.5 - 1.65 - a.v * 0.77) * 0.8),
        )
    }
    if (a.x !== undefined) {
      let dx = g.x - a.x,
        dz = g.z - a.z,
        front = (a.vertical ? dz : dx) * a.sign
      if (front > 0 && front < 12 && Math.abs(a.vertical ? dx : dz) < 2.5) target = 0
    }
    // Motorcycles may use the open gap alongside a queue. Yield before merging.
    const bike = a.spec[1] === 'bike'
    let lane = near ? (a.lane > 5 ? 7.67 : 5.45) : a.lane || 3.5
    if (bike && !near && a.offset < 5 && target < 3 && q > 24) {
      if (
        !g.traffic.some(
          (b) =>
            b !== a &&
            b.vertical === a.vertical &&
            b.axis === a.axis &&
            b.sign === a.sign &&
            b.offset < 2.8 &&
            Math.abs(b.pos - a.pos) < 9,
        )
      ) {
        a.filterUntil = g.time + 3.4
      }
    }
    if (bike && !near && g.time < a.filterUntil && q > 22) {
      if (a.offset < 1.7) target = Math.max(4, target)
    }
    a.offset = move(a.offset, lane, dt * (bike ? 2.7 : 1.96))
    const slowing = target < a.v
    a.braking = target < a.v - 0.55
    a.v = move(a.v, target, dt * (slowing ? 5.2 : bike ? 3.7 : 2.3))
    a.pos += dt * a.v * a.sign
    a.travel = (a.travel || 0) + dt * a.v
    let low = a.vertical ? -300 : -460
    if (a.pos > low + 920) a.pos = low
    if (a.pos < low) a.pos = low + 920
    let off = aroundHI(a.vertical, a.axis, a.pos, a.offset)
    const prev = a.lastOffset ?? off
    a.h =
      (a.vertical ? (a.sign === 1 ? 0 : pi) : (a.sign * pi) / 2) +
      clamp(Math.atan2(off - prev, Math.max(0.01, dt * a.v)), -0.22, 0.22)
    a.lastOffset = off
    a.x = a.vertical ? a.axis + a.sign * off : a.pos
    a.z = a.vertical ? a.pos : a.axis - a.sign * off
    if (!g.auto && Math.abs(a.x - g.x) < 8 && Math.abs(a.z - g.z) < 8 && overlap(g, a)) impact(g)
  }
}
function impact(g) {
  if (g.time < g.hitT) return
  g.anger += 19
  g.hits++
  g.hitT = g.time + 2.1
  g.v = -Math.sign(g.v) * 1.8
  g.score -= 9
  g.comfort -= 8
  notify('Benturan • −9 poin', 'Sistem')
}
function resetCar(g) {
  let p = g.at(g.free ? 38 : g.s)
  Object.assign(g, p, { v: 0, turn: 0, auto: false })
  g.trace = []
  for (let d = 33; d >= 0; d--) g.trace.push({ x: p.x - sin(p.h) * d, z: p.z - cos(p.h) * d, h: p.h })
  if (g.free) g.s = 38
  g.score -= 3
  notify('Kembali ke jalur • −3 poin', 'Sistem')
}
function follow(g, dt) {
  if (dist(g, g.trace.at(-1)) > 0.34) {
    g.trace.push({ x: g.x, z: g.z, h: g.h })
    if (g.trace.length > 155) g.trace.shift()
  }
  for (let [j, c] of g.convoy.entries()) {
    if (c.lead) {
      let gap = g.lead - g.s
      g.lead = clamp(
        g.lead + dt * (gap > 33 ? 0 : clamp((g.slow > g.time ? 7 : 13) + (16 - gap) * 0.9, 5, 28)),
        0,
        g.len,
      )
      Object.assign(c, g.at(g.lead))
      if (g.lead > g.len - 10) {
        let extra = g.lead - g.len + 10
        c.x += sin(c.h) * extra
        c.z += cos(c.h) * extra
      }
      if (gap < 6 && g.s < g.len - 25) g.score -= dt * 1.3
      if (gap > 32) g.score -= dt * 0.28
    } else {
      let back = (j + 1) * 11
      for (let k = g.trace.length - 1; k > 0; k--) {
        let a = g.trace[k],
          b = g.trace[k - 1],
          d = dist(a, b)
        if (back <= d || k === 1) {
          let t = clamp(back / (d || 1), 0, 1)
          c.x = a.x + (b.x - a.x) * t
          c.z = a.z + (b.z - a.z) * t
          c.h = a.h + angle(b.h - a.h) * t
          break
        }
        back -= d
      }
    }
  }
}
// Emergency vehicles use the inner lane. Convoys must leave it open.
function emergencyStep(g, dt) {
  if (!g.evac && g.time >= g.nextEmergency) {
    let axis = (Math.round(g.h / (pi / 2)) * pi) / 2,
      vertical = Math.abs(cos(axis)) > 0.5,
      sign = vertical ? Math.sign(cos(axis)) : Math.sign(sin(axis))
    let x = vertical ? Math.round(g.x / block) * block + sign * 1.23 : g.x - sign * 67
    let z = vertical ? g.z - sign * 67 : Math.round(g.z / block) * block - sign * 1.23
    const type = g.nextEmergency < 60 ? 0 : 1
    g.evac = { x, z, h: axis, type, spec: special[type], age: 0, checked: false }
    notify(special[type][0] + ' dari belakang, kosongkan lajur kanan.', 'Radio')
  }
  let e = g.evac
  if (!e) return
  e.age += dt
  const gap = (g.x - e.x) * sin(e.h) + (g.z - e.z) * cos(e.h)
  const side = (g.x - e.x) * cos(e.h) - (g.z - e.z) * sin(e.h)
  if (gap > 0 && gap < 10 && Math.abs(side) < 1.8) {
    if (!e.checked) {
      g.score -= 5
      notify('Menghalangi kendaraan darurat • −5', 'Sistem')
      e.checked = true
    }
  } else {
    e.x += dt * 23 * sin(e.h)
    e.z += dt * 23 * cos(e.h)
    e.travel = (e.travel || 0) + dt * 23
    if (cfg.city && Math.abs(e.x + 320) < 9 && Math.abs(e.z - 320) < 31 && Math.abs(cos(e.h)) > 0.5)
      e.x = -320 + cos(e.h) * aroundHI(true, -320, e.z, 1.23)
    if (cfg.city && Math.abs(e.z - 320) < 9 && Math.abs(e.x + 320) < 31 && Math.abs(sin(e.h)) > 0.5)
      e.z = 320 - sin(e.h) * aroundHI(false, 320, e.x, 1.23)
  }
  if (e.age > 20 || dist(e, g) > 145) {
    g.evac = null
    g.nextEmergency = g.time + 34
  }
}
function step(g, dt) {
  if (g.done) return
  g.time += dt
  let v0 = g.v
  g.odometer += g.v * dt
  g.anger = clamp(g.anger + dt * (g.siren ? 1.7 : -0.45), 0, 100)
  if (cfg.timed && !g.free && g.time >= g.limit) {
    g.failed = true
    g.done = true
    return
  }
  let gas = keys.w,
    brake = keys.s || keys[' '],
    steer = Number(!!keys.a) - Number(!!keys.d)
  if (steer || gas || brake) g.auto = false
  if (g.auto && !g.free) {
    g.usedAssist = true
    let curve = Math.abs(angle(g.at(g.s + 21).h - g.at(g.s).h))
    let target = Math.min(g.slow > g.time ? 7 : 15, curve > 0.14 ? 7 : 15, Math.sqrt((g.len - g.s) * 8))
    g.v = move(g.v, target, dt * (g.v > target ? 6 : 3.5))
    g.s = Math.min(g.len, g.s + dt * g.v)
    Object.assign(g, g.at(g.s))
    g.turn = angle(g.at(g.s + 4).h - g.h)
  } else {
    const speed = Math.abs(g.v),
      bike = g.spec[1] === 'bike'
    const traction = cfg.rain ? 0.68 : 1
    const accel =
      (bike ? 7.9 : g.spec[1] === 'sedan' ? 5.45 : 4.53) *
      Math.max(0.21, 1 - ((speed * 3.6) / g.spec[5]) ** 2)
    if (brake) {
      if (keys[' '] || g.v > 0) g.v = move(g.v, 0, dt * 9.8 * traction)
      else g.v -= dt * 3.1
    } else if (gas) g.v += dt * accel * (cfg.rain ? 0.87 : 1)
    else g.v = move(g.v, 0, dt * (0.86 + speed * speed * 0.0021))
    g.v = clamp(g.v, -5, g.spec[5] / 3.6)
    g.turn = move(g.turn, steer, dt * (steer ? 3.8 : 5.4))
    const wheelbase = g.spec[2] * (bike ? 0.655 : (variants[g.spec[0]]?.[5] ?? 0.62))
    const lock = (bike ? 0.36 : 0.51) / (1 + speed * 0.06)
    const yawLimit = (8.7 * traction) / Math.max(1, speed)
    let turnRate = clamp((Math.tan(g.turn * lock) * g.v) / wheelbase, -yawLimit, yawLimit)
    if (!steer && cfg.assist && g.v > 1) {
      let d = angle((Math.round(g.h / (pi / 2)) * pi) / 2 - g.h)
      if (Math.abs(d) < 0.19) turnRate += d * 2.35
    }
    g.h += dt * turnRate
    let x = g.x + sin(g.h) * dt * g.v,
      z = g.z + cos(g.h) * dt * g.v
    if (
      (Math.abs(x - Math.round(x / block) * block) > 8.1 &&
        Math.abs(z - Math.round(z / block) * block) > 8.1) ||
      (cfg.city === 1 && Math.hypot(x + 320, z - 320) < 6.44) ||
      x < -465 ||
      x > 465 ||
      z < -305 ||
      z > 625
    ) {
      impact(g)
      g.v = 0
    } else {
      g.x = x
      g.z = z
    }
    if (!g.free) {
      let best = Infinity,
        idx = g.s
      for (let k = Math.max(0, Math.floor(g.s) - 32); k <= Math.min(g.len, Math.ceil(g.s) + 35); k++) {
        let d = dist(g, g.path[k])
        if (d < best) {
          best = d
          idx = k
        }
      }
      g.s = idx
    }
  }
  if (!g.pat && (Math.abs(g.v - v0) / dt > 7 || Math.abs(g.turn * g.v) > 13))
    g.comfort -= dt * [3, 4, 2, 5, 2, 4][cfg.vip]
  const vertical = Math.abs(cos(g.h)) > 0.71,
    sign = Math.sign(vertical ? cos(g.h) : sin(g.h)),
    i = Math.round(g.x / block),
    j = Math.round(g.z / block),
    toLine = sign * (vertical ? j * block - g.z : i * block - g.x)
  if (toLine > 12 && toLine < 27) g.stop = !green(i, j, vertical ? 0 : 1, g.time)
  else g.stop = false
  if (
    toLine >= 10 &&
    toLine < 12 &&
    g.v > 1 &&
    g.time > g.skip &&
    !green(i, j, vertical ? 0 : 1, g.time) &&
    g.pat &&
    !g.siren &&
    !g.lights
  ) {
    g.score -= 4
    notify('Lampu merah tanpa peringatan • −4', 'Petugas')
    g.skip = g.time + 4
  }
  emergencyStep(g, dt)
  trafficStep(g, dt)
  follow(g, dt)
  if (g.time > g.comment) {
    let lines =
      g.anger > 50
        ? ['Pak, tolong hargai kami juga!', 'Pelan, jalanan penuh!']
        : g.siren || g.lights
          ? [
              'Sabar dong, kita juga macet!',
              'Gaji lu aja dari pajak gue!',
              'Rombongan siapa lagi nih?',
              'Ayo minggir, ada pengawalan!',
            ]
          : ['Wah, lewat sini juga.', 'Pelan-pelan, Pak!', 'Ramai banget jalanan hari ini.']
    let actor = g.traffic
      .filter((a) => dist(g, a) < 43 && (a.x - g.x) * sin(g.h) + (a.z - g.z) * cos(g.h) > 4)
      .sort((a, b) => dist(g, a) - dist(g, b))[0]
    if (actor) {
      g.speaker = actor
      g.bubble = lines[Math.floor(random() * lines.length)]
      g.bubbleUntil = g.time + 4
      notify(g.bubble, 'Warga')
    }
    g.comment = g.time + (actor ? 8 + random() * 6 : 1.5)
  }
  // Damped load transfer about the axles. Keep tyre contact patches on the road.
  const lateral = (angle(g.h - (g.lastH ?? g.h)) * g.v) / dt
  g.lastH = g.h
  g.rollRate =
    (g.rollRate || 0) +
    dt * (clamp(lateral * 0.006, -0.065, 0.065) * 104 - (g.roll || 0) * 104 - (g.rollRate || 0) * 14)
  g.roll = (g.roll || 0) + dt * g.rollRate
  const top = g.spec[1] === 'bike' ? 11000 : 6500
  const ratio = (Math.abs(g.v) * 3.6) / g.spec[5]
  g.gear = g.v < -0.05 ? 'R' : g.v < 0.05 ? 'N' : 1 + Math.min(5, Math.floor(ratio * 6))
  g.rpm = move(
    g.rpm || 850,
    Math.min(top, 850 + ((top - 900) * ratio * 6) / (typeof g.gear === 'number' ? g.gear : 1)),
    dt * 5800,
  )
  g.pitch = move(g.pitch || 0, clamp(((g.v - v0) / dt) * 0.004, -0.04, 0.028), dt * 0.12)
  g.score = clamp(g.score, 0, 100)
  g.comfort = clamp(g.comfort, 0, 100)
  if (!g.free && g.s > g.len - 5 && dist(g, g.at(g.len)) < 7 && Math.abs(g.v) < 1) g.done = true
}
