// Original architectural meshes, in metres. Only generated binaries go in dist.
import * as T from 'three'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { mkdirSync, writeFileSync } from 'node:fs'
globalThis.FileReader = class {
  async readAsArrayBuffer(blob) {
    this.result = await blob.arrayBuffer()
    this.onloadend?.()
  }
}
const path = 'public/assets'
mkdirSync(path, { recursive: true })
const v = (...a) => new T.Vector3(...a),
  pi = Math.PI
const ivory = 0xe7e4d9,
  stone = 0xb4ac99,
  brass = 0xffb222,
  bronze = 0x434536,
  glazing = 0x293e4c
const sets = new Map()
function part(c, g, x, y, z) {
  if (!sets.has(c)) sets.set(c, [])
  sets.get(c).push(g.translate(x, y, z))
}
const box = (c, x, y, z, w, h, d, rot = 0) => part(c, new T.BoxGeometry(w, h, d).rotateY(rot), x, y, z)
const cone = (c, x, y, z, a, b, h, n = 32) =>
  part(c, new T.CylinderGeometry(a, b, h, n).rotateY(pi / n), x, y, z)
function beam(c, a, b, r) {
  const s = v(...a),
    d = v(...b).sub(s)
  const g = new T.CylinderGeometry(r, r, d.length(), 7)
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(v(0, 1, 0), d.clone().normalize()))
  part(c, g, ...s.addScaledVector(d, 0.5).toArray())
}
async function save(name) {
  const root = new T.Group()
  for (const [color, geoms] of sets) {
    const geom = mergeGeometries(geoms)
    const mat = new T.MeshStandardMaterial({
      color,
      metalness: color === brass ? 0.34 : 0.08,
      roughness: color === brass ? 0.24 : 0.69,
    })
    root.add(new T.Mesh(geom, mat))
  }
  sets.clear()
  const bytes = await new GLTFExporter().parseAsync(root, { binary: true })
  writeFileSync(path + '/' + name + '.glb', new Uint8Array(bytes))
  console.log(name, bytes.byteLength)
}
// Monas: raised plaza, flared cup and twisting gilded flame
box(stone, 0, 0.8, 0, 66, 1.6, 66)
box(ivory, 0, 3.1, 0, 39, 3.4, 39)
for (let s of [-1, 1])
  for (let i = -8; i <= 8; i++) {
    box(glazing, i * 2.16, 3.2, 19.56 * s, 1.75, 2.8, 0.21)
    box(glazing, 19.56 * s, 3.2, i * 2.16, 0.21, 2.8, 1.75)
  }
for (let i = 0; i < 10; i++) {
  const r = 14 + Math.pow(i / 9, 1.85) * 15
  cone(ivory, 0, 5 + i * 1.17, 0, r + 1.5, r - 1, 1.21, 4)
}
box(ivory, 0, 16.49, 0, 44, 0.85, 44)
box(stone, 0, 16.98, 0, 43, 0.24, 43)
cone(ivory, 0, 64.45, 0, 4.55, 8.1, 95, 4)
cone(stone, 0, 112.5, 0, 8.2, 4.6, 1.5, 4)
box(ivory, 0, 114, 0, 12, 2.1, 12)
box(glazing, 0, 116, 0, 10.9, 2, 10.9)
for (let i = -4; i <= 4; i++)
  for (let s of [-1, 1]) {
    box(ivory, i * 1.22, 116, s * 5.49, 0.16, 2, 0.19)
    box(ivory, s * 5.49, 116, i * 1.22, 0.19, 2, 0.16)
  }
box(ivory, 0, 117.12, 0, 12.8, 0.51, 12.8)
cone(brass, 0, 117.9, 0, 3.15, 3.6, 1)
for (let k = 0; k < 11; k++) {
  const g = new T.CylinderGeometry(0.03, 1.29, 13.9, 9, 25),
    p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const t = p.getY(i) / 13.9 + 0.5,
      r = (2.17 + Math.sin(t * 5)) * (1 - t * t),
      a = (2 * pi * k) / 11 + t * 2
    p.setXYZ(i, p.getX(i) + Math.cos(a) * r + 0.84 * t * t, p.getY(i), p.getZ(i) + Math.sin(a) * r)
  }
  g.computeVertexNormals()
  part(k % 2 ? brass : 0xe38815, g, 0, 125, 0)
}
await save('monas')
// Istana Merdeka, portico facing +Z
box(ivory, 0, 4.65, -4, 54, 9, 18)
box(0x908775, 0, 4.8, 5.03, 23, 7, 0.16)
for (let k = -2; k <= 2; k++) {
  box(0xe5d9c1, k * 4, 4.43, 5.14, 2.33, 6, 0.12)
  box(glazing, k * 4, 4.65, 5.27, 2, 5.1, 0.12)
  for (let j = -2; j < 3; j++) box(ivory, k * 4, 4.6 + j, 5.37, 2, 0.065, 0.06)
  box(ivory, k * 4, 4.65, 5.4, 0.081, 5, 0.07)
}
for (let i = 0; i < 10; i++) box(0xc1b6a6, 0, 0.12 + i * 0.19, 14.2 - i * 0.44, 22, 0.24, 0.52)
box(ivory, 0, 0.98, 7.5, 33, 1.9, 5)
for (let k = 0; k < 6; k++) {
  const x = (k - 2.5) * 3.86
  cone(ivory, x, 5.58, 8.41, 0.37, 0.51, 7.5)
  for (let y of [2.14, 8.73, 9.13]) cone(ivory, x, y, 8.41, 0.61, 0.64, 0.29)
  box(ivory, x, 9.29, 8.41, 1.29, 0.34, 1.31)
}
for (let s of [-1, 1]) {
  box(ivory, s * 14.25, 5, 7, 6.89, 10, 6.2)
  for (let j of [11.48, 16.95]) box(0xd6cdbf, j * s, 5, 10.18, 0.45, 8, 0.35)
  box(stone, 14.25 * s, 5, 10.12, 2.73, 5.21, 0.25)
  box(0xede4d3, 14.25 * s, 5, 10.29, 2.26, 4.85, 0.26)
  for (let y of [2.66, 7.34, 9.49, 9.96]) box(ivory, s * 14.25, y, 10.33, y > 8 ? 7.34 : 3.15, 0.29, 0.56)
  for (let j of [20.24, 24.8]) {
    box(glazing, s * j, 3.67, 5.13, 3.65, 6.5, 0.18)
    part(glazing, new T.CylinderGeometry(1.827, 1.827, 0.18, 32).rotateX(pi / 2), j * s, 6.92, 5.13)
  }
}
box(ivory, 0, 9.86, 7.26, 35.7, 1.28, 6.73)
for (let y of [9.37, 10.51, 10.78]) box(0xf2efe7, 0, y, 7, 36.5, 0.19, 7.84)
box(ivory, 0, 9.28, -3, 55, 0.47, 18.71)
cone(brass, 0, 10.09, 10.75, 0.55, 0.55, 0.22, 9)
for (let s of [-1, 1])
  for (let i = 0; i < 5; i++)
    beam(brass, [0, 9.98, 10.8], [s * (0.86 + i * 0.14), 10.1 + i * 0.136, 10.8], 0.092)
for (let k = -4; k <= 4; k++) {
  const x = k * 3.9
  cone(stone, x, 12.92, 8, 0.044, 0.053, 4.44)
  box(0xd51120, x + 0.85, 14.83, 8, 1.71, 0.59, 0.065)
  box(ivory, x + 0.85, 14.24, 8, 1.71, 0.59, 0.065)
}
await save('istana')
// Summarecon Bekasi inverted lattice
cone(0x333d40, 0, 0.45, 0, 6, 6.3, 0.9)
for (let j = 0; j < 4; j++) {
  const point = (u, t) => {
    let r = 1.65 + 9 * t,
      x = (2 * u - 1) * r
    return [
      x * Math.cos((j * pi) / 2) + r * Math.sin((j * pi) / 2),
      1 + t * 18,
      r * Math.cos((j * pi) / 2) - x * Math.sin((j * pi) / 2),
    ]
  }
  for (let k = 0; k < 10; k++) {
    let u = k / 10
    beam(0x405257, point(u, 0), point(u, 1), 0.093)
    for (let t = 0; t < 5; t++) {
      beam(0x6a777a, point(u, t / 5), point(u + 0.1, t / 5), 0.052)
      beam(0x45575d, point(u, (t + (k % 2)) / 5), point(u + 0.1, (t + 1 - (k % 2)) / 5), 0.052)
    }
  }
  beam(0x3b464d, point(0, 1), point(1, 1), 0.215)
}
await save('piramida')
// Bamboo monument
cone(0x803b32, 0, 1, 0, 4, 4.35, 2)
cone(0x964737, 0, 2.46, 0, 3.46, 3.88, 1.03)
for (let k = 0; k < 13; k++) {
  let a = (k * 2 * pi) / 13,
    x = Math.sin(a) * 2.26,
    z = Math.cos(a) * 2.26,
    h = 8 + Math.cos(a * 4) * 1.36
  cone(0x177f56, x, 3 + h / 2, z, 0.55, 0.55, h)
  for (let j = 1; j < h; j += 2.91) cone(0x91a55e, x, 3 + j, z, 0.59, 0.59, 0.1)
}
cone(0x117247, 0, 9, 0, 0.74, 0.74, 12)
await save('patriot')
