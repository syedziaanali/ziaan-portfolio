// Procedural geometry: every prop on the page is built from these few shapes.
import { euler, rot, hex, norm, cross, sub, add, mul } from './math.js'

const TAU = Math.PI * 2
function finish(pos, idx, uv) {
  const nor = new Float32Array(pos.length), key = new Map(), map = []
  for (let i = 0; i < pos.length / 3; i++) { // weld for smooth normals across seams
    const k = [0, 1, 2].map((j) => Math.round(pos[i * 3 + j] * 2e4)).join()
    if (!key.has(k)) key.set(k, i)
    map.push(key.get(k))
  }
  for (let i = 0; i < idx.length; i += 3) {
    const [a, b, c] = [idx[i], idx[i + 1], idx[i + 2]], p = (n) => [pos[n * 3], pos[n * 3 + 1], pos[n * 3 + 2]]
    const n = cross(sub(p(b), p(a)), sub(p(c), p(a)))
    for (const v of [a, b, c]) for (let j = 0; j < 3; j++) nor[map[v] * 3 + j] += n[j]
  }
  const out = new Float32Array(pos.length)
  for (let i = 0; i < map.length; i++) { const m = map[i] * 3, n = norm([nor[m], nor[m + 1], nor[m + 2]]); out.set(n, i * 3) }
  return { pos: new Float32Array(pos), nor: out, idx, uv: uv ? new Float32Array(uv) : null }
}
function rrect(hx, hz, r, n = 7) {
  r = Math.min(r, hx, hz)
  const p = []
  for (const [sx, sz, a0] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]])
    for (let i = 0; i <= n; i++) { const a = (a0 + i / n) * Math.PI / 2; p.push([sx * (hx - r) + r * Math.cos(a), sz * (hz - r) + r * Math.sin(a)]) }
  return p
}
// rings: [y, halfX, halfZ, cornerRadius]
export function loft(rings, seg = 7) {
  const pos = [], idx = [], m = (seg + 1) * 4
  rings.forEach(([y, hx, hz, r]) => rrect(hx, hz, r, seg).forEach(([x, z]) => pos.push(x, y, z)))
  for (let k = 0; k < rings.length - 1; k++) for (let i = 0; i < m; i++) {
    const a = k * m + i, b = k * m + (i + 1) % m, c = a + m, d = b + m; idx.push(a, c, b, b, c, d)
  }
  const lo = pos.length / 3; pos.push(0, rings[0][0], 0); const hi = lo + 1; pos.push(0, rings.at(-1)[0], 0)
  const t = (rings.length - 1) * m
  for (let i = 0; i < m; i++) { const j = (i + 1) % m; idx.push(lo, i, j, hi, t + j, t + i) }
  return finish(pos, idx)
}
export function box(w, h, d, r = 0.02, b = Math.min(r, h / 2 - 1e-4), seg = 5) { // rounded box centred on origin
  const hx = w / 2, hz = d / 2, R = [], n = 4
  for (let i = 0; i <= n; i++) { const a = i / n * Math.PI / 2; R.push([-h / 2 + b * (1 - Math.sin(a)) * 1, hx - b * (1 - Math.cos(Math.PI / 2 - a)), hz - b * (1 - Math.cos(Math.PI / 2 - a)), r]) }
  // bottom bevel from inset to full, then top bevel mirrored
  const bot = [], top = []
  for (let i = 0; i <= n; i++) { const a = i / n * Math.PI / 2, ins = b * (1 - Math.sin(a)), y = b * (1 - Math.cos(a)); bot.push([-h / 2 + y, hx - ins, hz - ins, Math.max(r - ins, .001)]); top.unshift([h / 2 - y, hx - ins, hz - ins, Math.max(r - ins, .001)]) }
  return loft([...bot, ...top], seg)
}
export function lathe(profile, seg = 32) { // [radius, y]
  const pos = [], idx = [], n = profile.length
  for (let i = 0; i <= seg; i++) for (const [r, y] of profile) pos.push(r * Math.cos(i / seg * TAU), y, r * Math.sin(i / seg * TAU))
  for (let i = 0; i < seg; i++) for (let k = 0; k < n - 1; k++) { const a = i * n + k, b = a + n; idx.push(a, a + 1, b, b, a + 1, b + 1) }
  return finish(pos, idx)
}
export const sphere = (r, seg = 20) => lathe(Array.from({ length: seg / 2 + 1 }, (_, i) => { const a = -Math.PI / 2 + i / (seg / 2) * Math.PI; return [Math.max(r * Math.cos(a), 1e-5), r * Math.sin(a)] }), seg)
export function cyl(r0, r1, h, b = .01, seg = 24) {
  return lathe([[1e-5, -h / 2], [r0 - b, -h / 2], [r0 - b * .3, -h / 2 + b * .3], [r0, -h / 2 + b], [r1, h / 2 - b], [r1 - b * .3, h / 2 - b * .3], [r1 - b, h / 2], [1e-5, h / 2]], seg)
}
export function tube(pts, r, seg = 10, closed = false) {
  const pos = [], idx = [], n = pts.length
  let up = [0, 1, 0]
  for (let i = 0; i < n; i++) {
    const a = pts[closed ? (i - 1 + n) % n : Math.max(0, i - 1)], b = pts[closed ? (i + 1) % n : Math.min(n - 1, i + 1)], t = norm(sub(b, a))
    if (Math.abs(t[1]) > .97) up = [1, 0, .01]
    const x = norm(cross(up, t)), y = cross(t, x); up = y
    for (let k = 0; k < seg; k++) { const c = k / seg * TAU; pos.push(...add(pts[i], add(mul(x, Math.cos(c) * r), mul(y, Math.sin(c) * r)))) }
  }
  for (let i = 0; i < (closed ? n : n - 1); i++) for (let k = 0; k < seg; k++) {
    const a = i * seg + k, b = i * seg + (k + 1) % seg, c = ((i + 1) % n) * seg + k, d = ((i + 1) % n) * seg + (k + 1) % seg; idx.push(a, b, c, c, b, d)
  }
  if (!closed) for (const [e, s] of [[0, 1], [n - 1, 0]]) { const c = pos.length / 3; pos.push(...pts[e]); for (let k = 0; k < seg; k++) { const a = e * seg + k, b = e * seg + (k + 1) % seg; s ? idx.push(c, b, a) : idx.push(c, a, b) } }
  return finish(pos, idx)
}
export const torus = (R, r, seg = 40, s2 = 12) => tube(Array.from({ length: seg }, (_, i) => [R * Math.cos(i / seg * TAU), R * Math.sin(i / seg * TAU), 0]), r, s2, true)
// Puffy extrusion of a counter-clockwise outline that can be seen whole from its centre
export function extrude(P, depth, bevel = .03, c = [0, 0]) {
  const n = P.length, N = P.map((p, i) => { const a = P[(i - 1 + n) % n], b = P[(i + 1) % n], d = norm([b[0] - a[0], b[1] - a[1], 0]); return [d[1], -d[0]] })
  const pos = [], idx = [], S = 5, rings = []
  for (let s = 0; s <= S; s++) { const a = s / S * Math.PI / 2; rings.push([-depth / 2 + bevel * (1 - Math.sin(a)), bevel * (1 - Math.cos(a))]) }
  const R = [...rings.map(([z, i]) => [-(-z), i]).reverse().map(([z, i]) => [z, i]), ...rings.map(([z, i]) => [-z, i])]
  for (const [z, ins] of R) P.forEach((p, i) => pos.push(p[0] - N[i][0] * ins, p[1] - N[i][1] * ins, z))
  for (let k = 0; k < R.length - 1; k++) for (let i = 0; i < n; i++) { const a = k * n + i, b = k * n + (i + 1) % n; idx.push(a, b, a + n, b, b + n, a + n) }
  const lo = pos.length / 3; pos.push(...c, R[0][0]); pos.push(...c, R.at(-1)[0])
  const t = (R.length - 1) * n
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; idx.push(lo, j, i, lo + 1, t + i, t + j) }
  return finish(pos, idx)
}
export function roundPoly(P, r, n = 6) { // round the corners of a polygon
  const o = []
  P.forEach((p, i) => {
    const a = P[(i - 1 + P.length) % P.length], b = P[(i + 1) % P.length]
    const da = [a[0] - p[0], a[1] - p[1]], db = [b[0] - p[0], b[1] - p[1]], la = Math.hypot(...da), lb = Math.hypot(...db), q = Math.min(r, la * .48, lb * .48)
    const A = [p[0] + da[0] / la * q, p[1] + da[1] / la * q], B = [p[0] + db[0] / lb * q, p[1] + db[1] / lb * q]
    for (let k = 0; k <= n; k++) { const t = k / n, u = 1 - t; o.push([u * u * A[0] + 2 * u * t * p[0] + t * t * B[0], u * u * A[1] + 2 * u * t * p[1] + t * t * B[1]]) }
  })
  return o
}
export function star(R, r = R * .36, n = 4) {
  const p = []
  for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * TAU + Math.PI / 2, q = i % 2 ? r : R; p.push([q * Math.cos(a), q * Math.sin(a)]) }
  return roundPoly(p, R * .22)
}
export function plane(w, h, r = 0, n = 1, bend) { // facing +z, uv 0..1
  const pos = [], uv = [], idx = []
  if (r) {
    const pts = rrect(w / 2, h / 2, r, 8); pos.push(0, 0, 0); uv.push(.5, .5)
    pts.forEach(([x, y]) => { pos.push(x, y, 0); uv.push(x / w + .5, y / h + .5) })
    pts.forEach((_, i) => idx.push(0, i + 1, (i + 1) % pts.length + 1))
  } else {
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const x = (i / n - .5) * w, y = (j / n - .5) * h; pos.push(x, y, bend ? bend(x, y) : 0); uv.push(i / n, j / n) }
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i; idx.push(a, a + 1, a + n + 1, a + 1, a + n + 2, a + n + 1) }
  }
  return finish(pos, idx, uv)
}
// Merge parts into one mesh. part: [geometry, '#colour', roughness, position, rotation, scale]
export function merge(parts) {
  let nv = 0, ni = 0
  parts.forEach(([g]) => { nv += g.pos.length / 3; ni += g.idx.length })
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), col = new Uint8Array(nv * 4), uv = new Float32Array(nv * 2), idx = new Uint32Array(ni)
  let v = 0, k = 0
  for (const [g, c, rough = .5, t = [0, 0, 0], r = [0, 0, 0], s = 1] of parts) {
    const R = euler(...r), S = Array.isArray(s) ? s : [s, s, s], rgb = hex(c), n = g.pos.length / 3
    for (let i = 0; i < n; i++) {
      pos.set(add(rot(R, [g.pos[i * 3] * S[0], g.pos[i * 3 + 1] * S[1], g.pos[i * 3 + 2] * S[2]]), t), (v + i) * 3)
      nor.set(norm(rot(R, [g.nor[i * 3] / S[0], g.nor[i * 3 + 1] / S[1], g.nor[i * 3 + 2] / S[2]])), (v + i) * 3)
      col.set([...rgb, rough * 255], (v + i) * 4)
      if (g.uv) uv.set([g.uv[i * 2], g.uv[i * 2 + 1]], (v + i) * 2)
    }
    for (let i = 0; i < g.idx.length; i++) idx[k + i] = g.idx[i] + v
    v += n; k += g.idx.length
  }
  return { pos, nor, col, uv, idx }
}
