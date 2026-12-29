'use strict'
const T = THREE,
  pi = Math.PI,
  sin = Math.sin,
  cos = Math.cos,
  clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
  dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
const fleets = [
  [
    ['Garuda MV3 Limousine', 'suv', 5.25, 2.02, 1.91, 165],
    ['Maung Jelajah', 'suv', 4.86, 1.95, 1.95, 153],
    ['Alphard Executive', 'van', 5, 1.87, 1.92, 160],
    ['Camry V', 'sedan', 4.89, 1.84, 1.45, 188],
    ['Fortuner G', 'suv', 4.8, 1.87, 1.83, 171],
  ],
  [
    ['BMW R 1250 RT', 'bike', 2.24, 0.98, 1.52, 196],
    ['Yamaha FJR1300', 'bike', 2.23, 0.9, 1.44, 205],
    ['MT-09 Tracer', 'bike', 2.16, 0.85, 1.38, 187],
    ['Lancer EX', 'sedan', 4.57, 1.76, 1.48, 183],
    ['Mazda 6', 'sedan', 4.87, 1.84, 1.45, 190],
    ['Vios', 'sedan', 4.43, 1.74, 1.48, 167],
    ['Galant', 'sedan', 4.67, 1.76, 1.43, 181],
  ],
]
const people = [
  ['Arga Wibawa', 'Presiden • agenda kenegaraan'],
  ['Ratna Pertiwi', 'Gubernur • kunjungan kerja'],
  ['Bima Santosa', 'Wali kota • tinjauan lapangan'],
  ['Nadia Larasati', 'Menteri • inspeksi layanan'],
]
const skies = [
  ['Siang', 'Cerah • visibilitas tinggi'],
  ['Senja', 'Cahaya keemasan'],
  ['Malam', 'Lampu kota'],
  ['Pagi', 'Cahaya pagi'],
  ['Hujan', 'Aspal licin • rem lebih awal'],
]
const block = 160
const missions = [
  [
    'Balai Kota Bekasi',
    [
      [0, 0],
      [0, 1],
      [0, 2],
      [-1, 2],
    ],
    'Dinas',
  ],
  [
    'Terminal Bandara',
    [
      [0, 0],
      [0, 1],
      [1, 1],
      [2, 1],
      [2, 2],
      [2, 3],
    ],
    'Dinas',
  ],
  [
    'RS Bhakti Utama',
    [
      [0, 0],
      [0, 1],
      [-1, 1],
      [-2, 1],
      [-2, 0],
    ],
    'Dinas',
  ],
  [
    'Koridor ambulans',
    [
      [0, 0],
      [0, 1],
      [0, 2],
      [-1, 2],
      [-2, 2],
      [-2, 1],
      [-2, 0],
    ],
    'Ambulans',
  ],
  [
    'Pengawalan damkar',
    [
      [0, 0],
      [0, 1],
      [1, 1],
      [1, 0],
      [1, -1],
      [2, -1],
    ],
    'Damkar',
  ],
  [
    'Jelajah bebas',
    [
      [0, 0],
      [0, 1],
    ],
    'Tanpa tujuan',
  ],
]
const special = [
  ['Ambulans', 'van', 5.35, 2, 2.35, 142],
  ['Damkar', 'truck', 6.3, 2.38, 2.95, 118],
]
const civil = [
  ['Kota', 'sedan', 4.4, 1.73, 1.45],
  ['Angkot', 'van', 4.3, 1.8, 1.98],
  ['Bus', 'bus', 8.5, 2.37, 3.15],
  ['Truk', 'truck', 6.5, 2.2, 2.9],
  ['Ojek', 'bike', 2, 0.78, 1.22],
  fleets[0][4],
]
const $ = (id) => document.getElementById(id),
  mobile = matchMedia('(pointer:coarse)').matches
let seed = 92
function random() {
  seed = (seed * 16807) % 2147483647
  return seed / 2147483647
}
let cfg = {
  pat: 0,
  car: [0, 0],
  mission: 0,
  vip: 0,
  sky: 0,
  name: 'Rik',
  xp: 0,
  cash: 0,
  history: [],
  sound: 0.5,
  voices: true,
  subs: true,
  detail: mobile ? 0 : 1,
  density: mobile ? 25 : 50,
  assist: true,
}
try {
  Object.assign(cfg, JSON.parse(localStorage.getItem('lintas.v1')))
} catch {}
function save() {
  try {
    localStorage.setItem('lintas.v2', JSON.stringify(cfg))
  } catch {}
}
const unit = () => missions[cfg.mission][2],
  emergency = () => [3, 4].includes(cfg.mission),
  vehicle = () => fleets[cfg.pat][cfg.car[cfg.pat]],
  plate = () => cfg.numbers[cfg.pat] || 'B 1234'
fleets[0].push(['Land Cruiser 300', 'suv', 4.98, 1.98, 1.95, 178])
people.push(['Hadi Pranoto', 'Jenderal • apel gabungan'], ['Sekar Utami', 'Wakil Menteri • kunjungan sosial'])
const cities = ['Kota Bekasi', 'Jakarta']
const origins = [
  ['Rumah Dinas Wali Kota', 'Hotel Patriot', 'Kantor Pemkot'],
  ['Istana Merdeka', 'Rumah Dinas Gubernur', 'Hotel Menteng'],
]
const plateTypes = [
  ['Dinas pemerintah', '#ae1826', '#fff'],
  ['Kepolisian', '#16253c', '#ffda67'],
  ['TNI AD', '#1a563d', '#ffd548'],
  ['TNI AL', '#132e5d', '#ffdb74'],
  ['TNI AU', '#326295', '#ffdb74'],
  ['Sipil', '#f8f7ef', '#15181c'],
]
const cityRoutes = JSON.parse(JSON.stringify(missions))
const destinations = [
  [
    'Balai Kota Bekasi',
    'Summarecon Bekasi',
    'RSUD Kota Bekasi',
    'Koridor ambulans',
    'Pengawalan damkar',
    'Jelajah bebas',
  ],
  ['Monas', 'Bundaran HI', 'RSCM', 'Koridor ambulans', 'Pengawalan damkar', 'Jelajah bebas'],
]
Object.assign(cfg, {
  city: 0,
  origin: 0,
  rain: cfg.sky === 3,
  timed: false,
  quality: cfg.detail ? 2 : 0,
  colors: ['#141d29', '#f5f8fe'],
  numbers: ['RI 1', 'PWL 07'],
  plateIndex: [0, 1],
})
if (cfg.sky === 3) cfg.sky = 0
try {
  Object.assign(cfg, JSON.parse(localStorage.getItem('lintas.v2')))
} catch {}
function changeCity() {
  const first = cfg.city ? [0, -1, 1][cfg.origin] : [0, 1, -1][cfg.origin]
  for (const [i, [, nodes]] of cityRoutes.entries()) {
    let path = nodes.map(([x, z]) => [cfg.city ? -x : x, z])
    if (first) {
      let join = path.findIndex(([x, z]) => z === 1 && x === first)
      // Do not double back through the departure gate on the fire escort.
      if (i === 4 && join >= 0)
        path = [
          [first, 0],
          [first, 1],
          [0, 1],
          [0, 0],
          [0, -1],
          [first, -1],
          [2 * first, -1],
        ]
      else path = [[first, 0], [first, 1], ...(join >= 0 ? path.slice(join + 1) : path.slice(1))]
    }
    missions[i][0] = destinations[cfg.city][i]
    missions[i][1] = path
  }
}
changeCity()
