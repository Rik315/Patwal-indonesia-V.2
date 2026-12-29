import { useEffect, useMemo, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Canvas, useFrame } from '@react-three/fiber'
import {
  cfg,
  menu,
  vehicle,
  people,
  fleets,
  plate,
  startGame,
  cinema,
  tour,
  full,
  missions,
  emergency,
  origins,
  cities,
  plateTypes,
  buildPerson,
  save,
} from 'virtual:patwal'
import './app.css'
const tabs = [
  'Peran',
  'Perjalanan',
  'Rombongan',
  'Garasi',
  'Suasana',
  'Profil',
  'Peringkat',
  'Pengaturan',
  'Panduan',
  'Pengembang',
  'Kabar',
]
const slugs = [
  'peran',
  'rute',
  'pejabat',
  'garasi',
  'suasana',
  'profil',
  'peringkat',
  'pengaturan',
  'panduan',
  'pengembang',
  'kabar',
]
const characters = [
  'Tepat waktu, suka jalur lapang.',
  'Teliti dan mengutamakan kenyamanan.',
  'Akrab dengan warga, suka blusukan.',
  'Tidak suka pengereman mendadak.',
  'Disiplin, terbiasa dengan konvoi cepat.',
  'Menyukai perjalanan tenang.',
]
const periods = ['Siang', 'Sore', 'Malam', 'Pagi']
const palette = [
  '#141d29',
  '#f5f8fe',
  '#969c9e',
  '#525d65',
  '#384732',
  '#32587c',
  '#a4212a',
  '#d8b37d',
  '#116c68',
]
const getTab = () => slugs.indexOf(location.hash.slice(1))
const go = (n: number) => {
  location.hash = slugs[n] || ''
}
const num = (n: number) => n.toLocaleString('id-ID')
const stamp = (n: number) => Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0')
const roleNames = ['Sopir VIP', 'Petugas Patwal']
let ticket: Promise<any> | undefined
async function post(route: string, data: unknown) {
  const res = await fetch('/api/' + route, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
  if (!res.ok) throw Error('offline')
  return res.json()
}
Object.assign(window, {
  beginRun(free: boolean) {
    ticket = undefined
    if (free) return
    let device
    try {
      device = localStorage.getItem('patwal-device')
    } catch {}
    ticket = post('start', {
      device,
      name: cfg.name,
      city: cfg.city,
      role: cfg.pat,
      mission: cfg.mission,
      timed: cfg.timed,
    })
      .then((s) => {
        try {
          localStorage.setItem('patwal-device', s.device)
        } catch {}
        return s.ticket
      })
      .catch(() => null)
  },
  async publishRun(r: ResultRow) {
    const label = document.querySelector('#sync')!
    if (r.assisted) {
      label.textContent = 'Dengan bantuan • hanya di riwayat lokal'
      return
    }
    try {
      await post('finish', { ticket: await ticket, ...r })
      label.textContent = 'Masuk papan peringkat server'
    } catch {
      label.textContent = 'Tersimpan lokal • belum tersinkron'
    }
  },
})
// Narrow-phase hit tests for oriented vehicles. Use conservative bounds during WASM startup.
import('@dimforge/rapier3d-compat')
  .then(async ({ default: R }) => {
    await R.init()
    type Car = { x: number; z: number; h: number; spec: [string, string, number, number] }
    const hull = (o: Car) => new R.Cuboid(o.spec[3] * 0.47, 0.6, o.spec[2] * 0.47)
    const rot = (o: Car) => ({ x: 0, y: Math.sin(o.h / 2), z: 0, w: Math.cos(o.h / 2) })
    Object.assign(window, {
      carContact: (a: Car, b: Car) =>
        hull(a).intersectsShape({ x: a.x, y: 0, z: a.z }, rot(a), hull(b), { x: b.x, y: 0, z: b.z }, rot(b)),
    })
  })
  .catch(() => console.warn('Mode tabrakan sederhana'))
function Figure({ id }: { id: number }) {
  const actor = useMemo(() => buildPerson(id), [id])
  useFrame(({ clock }) => {
    actor.rotation.y = 0.3 * Math.sin(clock.elapsedTime)
    actor.getObjectByName('hand')!.rotation.z = 0.16 + 0.07 * Math.sin(clock.elapsedTime * 2)
  })
  return <primitive object={actor} position={[0, -1.43, 0]} />
}
function Board() {
  const [city, setCity] = useState(cfg.city),
    [role, setRole] = useState(-1),
    [mode, setMode] = useState(-1),
    [page, setPage] = useState(0),
    [result, set] = useState<ResultRow[]>([]),
    [status, msg] = useState('Memuat…')
  useEffect(() => {
    let alive = true
    async function load() {
      try {
        const res = await fetch(
          '/api/rank?' +
            new URLSearchParams({
              city: String(city),
              role: String(role),
              mode: String(mode),
              page: String(page),
            }),
        )
        if (!res.ok) throw Error()
        const rows = await res.json()
        if (alive) {
          set(rows)
          msg('Server • hasil manual terbaik per pemain')
        }
      } catch {
        if (alive) {
          msg('Server terputus • riwayat perangkat')
          set(
            cfg.history
              .filter(
                (r) =>
                  r.stars &&
                  (city < 0 || r.city === city) &&
                  (role < 0 || role === r.role) &&
                  (mode < 0 || +r.timed === mode),
              )
              .slice(20 * page, 20 * page + 21),
          )
        }
      }
    }
    load()
    let timer = setInterval(load, 15000)
    return () => {
      alive = false
      clearInterval(timer)
    }
  }, [city, role, mode, page])
  const filter = (label: string, arr: string[], v: number, fn: (v: number) => void) => (
    <select
      aria-label={label}
      value={v}
      onChange={(e) => {
        fn(+e.target.value)
        setPage(0)
      }}
    >
      <option value="-1">Semua {label}</option>
      {arr.map((a, i) => (
        <option value={i} key={i}>
          {a}
        </option>
      ))}
    </select>
  )
  return (
    <>
      <div className="filters">
        {filter('kota', cities, city, setCity)}
        {filter('peran', roleNames, role, setRole)}
        {filter('mode', ['Santai', 'Kejar waktu'], mode, setMode)}
      </div>
      <p>{status}</p>
      <table className="tabular-nums">
        <thead>
          <tr>
            {['#', 'Pemain', 'Bintang', 'Waktu', 'Poin'].map((x) => (
              <th key={x}>{x}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {result.slice(0, 20).map((r, i) => (
            <tr key={i}>
              <td>{page * 20 + i + 1}</td>
              <td>
                {r.name}
                <small>
                  {cities[r.city]} · {roleNames[r.role]}
                </small>
              </td>
              <td className="stars">★ {r.stars}</td>
              <td>{stamp(r.time)}</td>
              <td>{r.score}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {!result.length && <p>Belum ada catatan untuk pilihan ini.</p>}
      <div className="filters">
        <button disabled={!page} onClick={() => setPage(page - 1)}>
          ‹ Sebelumnya
        </button>
        <button disabled={result.length <= 20} onClick={() => setPage(page + 1)}>
          Selanjutnya ›
        </button>
      </div>
    </>
  )
}
function App() {
  const [page, show] = useState(getTab),
    [, refresh] = useState(0),
    [name, setName] = useState(cfg.name)
  useEffect(() => {
    const update = () => refresh((n) => n + 1)
    Object.assign(window, { refreshMenu: update })
    function route() {
      show(getTab())
      document.getElementById('sheet')?.scrollTo(0, 0)
    }
    addEventListener('hashchange', route)
    return () => removeEventListener('hashchange', route)
  }, [])
  const [profileState, status] = useState('')
  async function saveProfile() {
    const nickname = name.trim()
    change(() => (cfg.name = nickname))
    status('Menyimpan…')
    try {
      const { device } = await post('profile', {
        device: localStorage.getItem('patwal-device'),
        name: nickname,
      })
      localStorage.setItem('patwal-device', device)
      status('Nama tersimpan di server.')
    } catch {
      status('Nama tersimpan di perangkat saja.')
    }
  }
  const p = cfg.pat,
    m = missions[cfg.mission],
    v = vehicle(),
    isEmergency = emergency(),
    actor = isEmergency ? 6 : cfg.vip
  const change = (fn: () => void) => {
    fn()
    menu()
  }
  const select = (title: string, items: string[], current: number, fn: (id: number) => void) => (
    <label>
      {title}
      <select value={current} onChange={(e) => change(() => fn(+e.target.value))}>
        {items.map((s, i) => (
          <option key={i} value={i}>
            {s}
          </option>
        ))}
      </select>
    </label>
  )
  const tile = (title: string, body: string, on: boolean, click: () => void) => (
    <button key={title} className={'tile ' + (on ? 'picked' : '')} onClick={() => change(click)}>
      {title}
      <small>{body}</small>
    </button>
  )
  const links = ['Profil', 'Peringkat', 'Pengaturan', 'Panduan', 'Pengembang', 'Kabar']
  const plateSkin = plateTypes[cfg.plateIndex[p]]
  const [street, title, sub] = [
    origins[cfg.city][cfg.origin],
    isEmergency ? m[2] : people[cfg.vip][0],
    isEmergency ? 'Prioritas darurat' : people[cfg.vip][1].split(' •')[0],
  ]
  const opts = [
    [roleNames[p], cfg.pat ? 'Pimpin rombongan' : 'Ikuti pengawal'],
    [m[0], cities[cfg.city] + ' / ' + street],
    [title, sub],
    [v[0], plate()],
    [periods[cfg.sky] + (cfg.rain ? ' · Hujan' : ''), cfg.timed ? 'Kejar waktu' : 'Santai'],
  ]
  return (
    <>
      <div className="mast">
        <b className="emblem">
          P<span>✦</span>
        </b>
        <div>
          <h1>
            PATWAL <em>INDONESIA</em>
          </h1>
          <small>LINTAS KOTA &nbsp; / &nbsp; EDISI 02</small>
        </div>
      </div>
      <div className="sceneBar">
        <button onClick={cinema}>◉ &nbsp; Sinematik</button>
        <button onClick={() => tour()}>Galeri 3D</button>
        <button onClick={full}>⛶ &nbsp; Layar penuh</button>
      </div>
      <section className={'sheet ' + (page >= 0 ? 'open' : '')} id="sheet">
        {page < 0 ? (
          <>
            <button className="identity" onClick={() => go(5)}>
              <span>{cfg.name.slice(0, 1).toUpperCase()}</span>
              <div>
                {cfg.name}
                <small>
                  Level {1 + Math.floor(cfg.xp / 300)} · {cfg.xp} XP
                </small>
              </div>
              <b>Rp {num(cfg.cash)}</b>
            </button>
            <div className="eyebrow">PERSIAPAN TUGAS</div>
            {opts.map(([a, b], i) => (
              <button key={i} className="option" onClick={() => go(i)}>
                <span className="ordinal">0{i + 1}</span>
                <div>
                  <small>{tabs[i]}</small>
                  <strong>{a}</strong>
                  <small>{b}</small>
                </div>
                <span>›</span>
              </button>
            ))}
            <div className="links">
              {links.slice(1).map((s, i) => (
                <button key={i} onClick={() => go(i + 6)}>
                  {s}
                </button>
              ))}
            </div>
            <button id="start" className="primary" onClick={startGame}>
              Berangkat <span>→</span>
            </button>
          </>
        ) : (
          <>
            <div className="pageTitle">
              <button onClick={() => go(-1)} aria-label="Kembali">
                ←
              </button>
              <h2>{tabs[page]}</h2>
            </div>
            {page === 0 &&
              roleNames.map((s, i) =>
                tile(
                  s,
                  i
                    ? 'Pimpin konvoi, buka jalur dan kawal unit darurat.'
                    : 'Jaga kenyamanan pejabat dan ikuti petugas.',
                  p === i,
                  () => {
                    cfg.pat = i
                    if (i === 0 && isEmergency) cfg.mission = 0
                  },
                ),
              )}
            {page === 1 && (
              <>
                {select('Wilayah', cities, cfg.city, (i) => (cfg.city = i))}
                {select('Berangkat dari', origins[cfg.city], cfg.origin, (i) => (cfg.origin = i))}
                <h3>Tujuan</h3>
                {missions.map(([a, b, c], i) =>
                  !p && [3, 4].includes(i)
                    ? null
                    : tile(
                        a,
                        i === 5 ? c : c + ' · ±' + ((b.length - 1) * 160 - 56) + ' m',
                        cfg.mission === i,
                        () => {
                          cfg.mission = i
                          if (i === 5) cfg.timed = false
                        },
                      ),
                )}
              </>
            )}
            {page === 2 && (
              <>
                <div className="portrait">
                  <Canvas camera={{ position: [0, 0, 1.83], fov: 38 }}>
                    <ambientLight intensity={1.7} />
                    <directionalLight position={[2, 4, 4]} intensity={2.2} />
                    <Figure id={actor} />
                  </Canvas>
                  <b>{title}</b>
                </div>
                <p>{isEmergency ? 'Utamakan keselamatan dan beri akses cepat.' : characters[actor]}</p>
                <div className="duo">
                  {people.map(([n, d], i) =>
                    tile(n, d, actor === i, () => {
                      cfg.vip = i
                      if (isEmergency) cfg.mission = 0
                    }),
                  )}
                  {!!p &&
                    ['Ambulans', 'Damkar'].map((s, i) =>
                      tile(s, 'Misi darurat', cfg.mission === i + 3, () => (cfg.mission = i + 3)),
                    )}
                </div>
              </>
            )}
            {page === 3 && (
              <>
                {select(
                  'Kendaraan',
                  fleets[p].map((x) => x[0]),
                  cfg.car[p],
                  (i) => (cfg.car[p] = i),
                )}
                <p>
                  {v[2]} × {v[3]} m · {v[5]} km/jam
                </p>
                <h3>Warna bodi</h3>
                <div className="swatches">
                  {palette.map((c, i) => (
                    <button
                      key={i}
                      aria-label={'Warna ' + (i + 1)}
                      className={c === cfg.colors[p] ? 'picked' : ''}
                      style={{ background: c }}
                      onClick={() => change(() => (cfg.colors[p] = c))}
                    />
                  ))}
                </div>
                <div className="plate" style={{ background: plateSkin[1], color: plateSkin[2] }}>
                  {plate()}
                </div>
                {select(
                  'Jenis pelat',
                  plateTypes.map((x) => x[0]),
                  cfg.plateIndex[p],
                  (i) => (cfg.plateIndex[p] = i),
                )}
                <label>
                  Tulisan pelat
                  <input
                    value={cfg.numbers[p]}
                    maxLength={11}
                    onChange={(e) =>
                      change(
                        () => (cfg.numbers[p] = e.target.value.toUpperCase().replace(/[^A-Z0-9 -]/g, '')),
                      )
                    }
                  />
                </label>
                <p>Pelat ilustratif untuk simulasi.</p>
              </>
            )}
            {page === 4 && (
              <>
                {select('Waktu', periods, cfg.sky, (i) => (cfg.sky = i))}
                <label className="toggle">
                  <input
                    type="checkbox"
                    checked={cfg.rain}
                    onChange={() => change(() => (cfg.rain = !cfg.rain))}
                  />
                  Hujan · jarak pengereman lebih panjang
                </label>
                {tile('Santai', 'Tanpa tenggat waktu', !cfg.timed, () => (cfg.timed = false))}
                {cfg.mission !== 5 ? (
                  tile(
                    'Kejar waktu',
                    'Tiba sebelum waktu habis untuk bonus Rp 50.000',
                    cfg.timed,
                    () => (cfg.timed = true),
                  )
                ) : (
                  <p>Jelajah bebas selalu memakai mode Santai.</p>
                )}
              </>
            )}
            {page === 5 && (
              <>
                <label>
                  Nama pemain
                  <input
                    value={name}
                    maxLength={18}
                    onChange={(e) => {
                      setName(e.target.value)
                      status('')
                    }}
                  />
                </label>
                <button
                  className="tile"
                  disabled={!/^[\p{L}\p{N} ._-]+$/u.test(name.trim())}
                  onClick={saveProfile}
                >
                  Simpan nama
                </button>
                <p role="status">{profileState}</p>
                <p>
                  Nama dan hasil misi manual tampil di peringkat server. Gunakan nama samaran. Identitas tamu
                  terikat ke browser ini.
                </p>
                <h3>Riwayat lokal</h3>
                {cfg.history.slice(0, 10).map((r, i) => (
                  <p key={i}>
                    {r.trip} · {r.score} poin · {stamp(r.time)}
                  </p>
                ))}
              </>
            )}
            {page === 6 && <Board />}
            {page === 7 && (
              <>
                {select('Grafis', ['Low', 'Medium', 'High', 'Ultra'], cfg.quality, (i) => {
                  cfg.quality = i
                  cfg.detail = +(i > 0)
                  cfg.density = [20, 36, 55, 78][i]
                })}
                <label>
                  Volume · {Math.round(cfg.sound * 100)}%
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step=".05"
                    value={cfg.sound}
                    onChange={(e) => change(() => (cfg.sound = +e.target.value))}
                  />
                </label>
                <label>
                  Kepadatan · {cfg.density}
                  <input
                    type="range"
                    min="10"
                    max="85"
                    value={cfg.density}
                    onChange={(e) => change(() => (cfg.density = +e.target.value))}
                  />
                </label>
                {(['voices', 'subs', 'assist'] as const).map((k, i) => (
                  <label className="toggle" key={k}>
                    <input
                      type="checkbox"
                      checked={!!cfg[k]}
                      onChange={() => change(() => (cfg[k] = !cfg[k]))}
                    />
                    {['Suara Indonesia perangkat', 'Teks dialog', 'Bantu luruskan setir'][i]}
                  </label>
                ))}
              </>
            )}
            {page === 8 && (
              <>
                <p>
                  Bergerak dengan WASD, panah atau kontrol sentuh. S untuk mundur, spasi untuk rem. Berhenti
                  di penanda toska.
                </p>
                <p>
                  C kamera · V HUD · F layar penuh · M suara · R radio · H klakson · P jeda · B ke jalur · G
                  bantuan otomatis.
                </p>
                <p>
                  Patwal • 1 sirene, 2 tot-tot, 3 air horn, 4 TOA, 5 wut-wut, L strobo. VIP • Q/E sein, X
                  hazard.
                </p>
                <p>
                  Misi otomatis memberi setengah gaji dan tersimpan di perangkat. Ada lampu berkedip saat
                  pengawalan.
                </p>
              </>
            )}
            {page === 9 && (
              <>
                <h3>Rik • Patwal Indonesia</h3>
                <p>
                  Lintas Kota V2 adalah simulator pengawalan dengan pejabat fiktif dan rute ringkas. Dunia dan
                  kendaraan dibuat untuk permainan ini.
                </p>
                <a href="https://github.com/Rik315/Patwal-indonesia-V.2">Proyek di GitHub ↗</a>
              </>
            )}
            {page === 10 && (
              <p>
                Jakarta dan Kota Bekasi kini tersedia. Coba misi dengan hujan di malam hari atau buka jalur
                ambulans dari menu Petugas Patwal.
              </p>
            )}
            <button className="primary" onClick={() => go(-1)}>
              Selesai <span>✓</span>
            </button>
          </>
        )}
      </section>
    </>
  )
}
createRoot(document.getElementById('app')!).render(<App />)
