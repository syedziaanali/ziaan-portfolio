// Unpacks the sculpted character and poses it. Poses are described by where the
// hands, feet and hips should be; two-bone IK works out the elbows and knees.
import { add, sub, mul, dot, len, norm, lerp, mix3, basis, euler, rmul, rot, transpose, toMat, clamp } from './math.js'

export async function loadCharacter(r) {
  const { VERTS: V, TRIS, EYE_Y, FACE, MESH } = await import('./characterData.js')
  const bin = Uint8Array.from(atob(MESH), (c) => c.charCodeAt(0))
  const buf = await new Response(new Blob([bin]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()
  let o = 0
  const planar = (Type, n) => { const a = new Type(buf, o, V * n); o += a.byteLength; const out = new Type(V * n); for (let k = 0; k < n; k++) for (let i = 0; i < V; i++) out[i * n + k] = a[k * V + i]; return out }
  const q = planar(Int16Array, 3), n8 = planar(Int8Array, 3), c = planar(Uint8Array, 3), part = planar(Uint8Array, 1), joint = planar(Uint8Array, 4), weight = planar(Uint8Array, 4)
  o = Math.ceil(o / 4) * 4
  const d = new Int32Array(buf, o, TRIS * 3), idx = new Uint16Array(d.length); let acc = 0
  for (let i = 0; i < d.length; i++) idx[i] = acc += d[i]
  const col = new Uint8Array(V * 4); for (let i = 0; i < V; i++) col.set([c[i * 3], c[i * 3 + 1], c[i * 3 + 2], 255], i * 4)
  const img = new Image(); img.src = FACE; await img.decode()
  return { mesh: r.mesh({ pos: Float32Array.from(q, (x) => x / 32767 * 2), nor: Float32Array.from(n8, (x) => x / 127), col, joint, weight, part, idx }), face: r.texture(img, false), eyeY: EYE_Y }
}

const S2 = Math.SQRT1_2
const J = { hip: [0, .95, 0], spine: [0, 1.06, -.005], chest: [0, 1.24, -.01], neck: [0, 1.47, -.02], head: [0, 1.545, -.01] }
const side = (s) => {
  const sh = [.172 * s, 1.392, -.02], a = [S2 * s, -S2, 0], el = add(sh, mul(a, .285)), wr = add(el, mul(a, .25))
  return { sh, el, wr, a, armB: transpose(basis(a, [0, 0, -1])), handB: transpose(basis(a, [-S2 * s, -S2, 0])), hj: [.092 * s, .93, 0], kn: [.098 * s, .505, .008], an: [.10 * s, .09, -.012] }
}
const REST = [side(1), side(-1)]
REST.forEach((r) => { r.thB = transpose(basis(sub(r.kn, r.hj), [0, 0, 1])); r.shB = transpose(basis(sub(r.an, r.kn), [0, 0, 1])); r.l1 = len(sub(r.kn, r.hj)); r.l2 = len(sub(r.an, r.kn)) })

function ik(a, target, l1, l2, pole) {
  let d = sub(target, a), D = clamp(len(d), Math.abs(l1 - l2) + .01, (l1 + l2) * .9985); const u = norm(d)
  const p = norm(sub(pole, mul(u, dot(pole, u)))), x = (l1 * l1 - l2 * l2 + D * D) / (2 * D), y = Math.sqrt(Math.max(l1 * l1 - x * x, 0))
  return [add(a, add(mul(u, x), mul(p, y))), add(a, mul(u, D)), p]
}
const v = (a, b, t) => mix3(a, b, t)
export function blendPose(A, B, t) {
  if (t <= 0) return A; if (t >= 1) return B
  const h = (a, b) => ({ p: v(a.p, b.p, t), pole: v(a.pole, b.pole, t), f: v(a.f, b.f, t), n: v(a.n, b.n, t) })
  const f = (a, b) => ({ p: v(a.p, b.p, t), pole: v(a.pole, b.pole, t), r: v(a.r, b.r, t) })
  return { hip: v(A.hip, B.hip, t), hipR: v(A.hipR, B.hipR, t), spine: v(A.spine, B.spine, t), head: v(A.head, B.head, t), hands: [h(A.hands[0], B.hands[0]), h(A.hands[1], B.hands[1])], feet: [f(A.feet[0], B.feet[0]), f(A.feet[1], B.feet[1])] }
}
const ID = euler(0, 0, 0)
export function solve(P, bones = new Float32Array(17 * 16)) {
  const put = (i, R, at, rest) => bones.set(toMat(R, sub(at, rot(R, rest))), i * 16)
  const Rh = euler(...P.hipR), half = P.spine.map((x) => x * .5), Rs = rmul(Rh, euler(...half)), Rc = rmul(Rs, euler(...half))
  const nk = P.head.map((x) => x * .4), hd = P.head.map((x) => x * .6), Rn = rmul(Rc, euler(...nk)), Rd = rmul(Rn, euler(...hd)).map((c) => mul(c, 1.07)) // slightly larger head reads better at small sizes
  const ph = P.hip, ps = add(ph, rot(Rh, sub(J.spine, J.hip))), pc = add(ps, rot(Rs, sub(J.chest, J.spine))), pn = add(pc, rot(Rc, sub(J.neck, J.chest))), pd = add(pn, rot(Rn, sub(J.head, J.neck)))
  put(0, Rh, ph, J.hip); put(1, Rs, ps, J.spine); put(2, Rc, pc, J.chest); put(3, Rn, pn, J.neck); put(4, Rd, pd, J.head)
  REST.forEach((r, i) => {
    const h = P.hands[i], raise = clamp((h.p[1] - 1.25 - (P.hip[1] - .95)) / .4)
    const sh = add(pc, rot(Rc, sub(add(r.sh, [(i ? 1 : -1) * .018 * raise, .03 * raise, 0]), J.chest)))
    const [el, wr, p] = ik(sh, h.p, .285, .25, h.pole), b = 5 + i * 3
    put(b, rmul(basis(sub(el, sh), p), r.armB), sh, r.sh); put(b + 1, rmul(basis(sub(wr, el), p), r.armB), el, r.el); put(b + 2, rmul(basis(h.f, h.n), r.handB), wr, r.wr)
    const f = P.feet[i], hj = add(ph, rot(Rh, sub(r.hj, J.hip))), [kn, an, q] = ik(hj, f.p, r.l1, r.l2, f.pole), l = 11 + i * 3
    put(l, rmul(basis(sub(kn, hj), q), r.thB), hj, r.hj); put(l + 1, rmul(basis(sub(an, kn), q), r.shB), kn, r.kn); put(l + 2, f.r ? euler(...f.r) : ID, an, r.an)
  })
  return bones
}
// ---- pose library (character space, facing +z; index 0 is his left, on the right of the screen)
const hang = (s, o = {}) => ({ p: [s * .268, .885, .035], pole: [s * .12, 0, -1], f: [s * -.02, -1, .16], n: [-s, -.05, .1], ...o })
const foot = (s, o = {}) => ({ p: [s * .115, .09, -.012], pole: [s * .16, 0, 1], r: [0, s * .16, 0], ...o })
export function stand(t = 0, o = {}) {
  const b = Math.sin(t * 1.6) * .004
  return { hip: [0, .942 + b * .5, 0], hipR: [0, 0, Math.sin(t * .7) * .012], spine: [-.02 + b * 2, 0, -Math.sin(t * .7) * .014], head: [.02, 0, 0], hands: [hang(1), hang(-1)].map((h) => ({ ...h, p: add(h.p, [0, b, 0]) })), feet: [foot(1), foot(-1)], ...o }
}
export const offer = (i, h = 0, x = 0) => { const s = i ? -1 : 1; return { p: [s * (.47 + x), 1.235 + h, .20], pole: [s * .25, -1, -.25], f: [s * .86, .16, .42], n: [s * -.08, 1, -.1] } }
export function sit(H, t = 0, o = {}) { // H: seat height above the feet's floor
  const k = Math.sin(t * 1.5) * .004, y = H + .098, fy = Math.max(y - .43, .09)
  const type = (s, ph) => ({ p: [s * .085, y + .165 + Math.max(0, Math.sin(t * 9 + ph)) * .010, .315], pole: [s * .9, -.55, -.35], f: [-s * .22, -.12, 1], n: [0, -1, -.12] })
  return { hip: [0, y, 0], hipR: [-.10, 0, 0], spine: [.26 + k, 0, 0], head: [.30, 0, 0], hands: [type(1, 0), type(-1, 2.4)], feet: [foot(1, { p: [.115, fy, .42], r: [0, .12, 0], pole: [.12, 1, .4] }), foot(-1, { p: [-.115, fy, .44], r: [0, -.12, 0], pole: [-.12, 1, .4] })], ...o }
}
export function walk(ph, amt = 1) { // ph in strides
  const leg = (q) => { // q 0..1: 0-.6 planted moving back, .6-1 swing
    q = ((q % 1) + 1) % 1
    if (q < .6) { const u = q / .6; return { z: lerp(.30, -.32, u), y: .09 + Math.max(0, u - .7) * .20, r: u < .12 ? -.28 * (1 - u / .12) : Math.max(0, u - .62) * 1.5 } }
    const u = (q - .6) / .4, e = u * u * (3 - 2 * u); return { z: lerp(-.32, .30, e), y: .09 + .06 * (1 - u) + Math.sin(u * Math.PI) * .085, r: lerp(.57, -.28, e) }
  }
  const L = leg(ph), R = leg(ph + .5), sw = Math.cos(ph * Math.PI * 2), sw2 = Math.cos((ph + .0) * Math.PI * 2)
  const f = (s, l) => foot(s, { p: [s * .075, lerp(.09, l.y, amt), l.z * amt - .01], r: [l.r * amt, s * .06, 0] })
  const arm = (s, a) => ({ p: [s * .262, .925 + Math.abs(a) * .035, .05 + a * .235 * amt], pole: [s * .3, -.1, -1], f: [0, -1, .22 + a * .5], n: [-s, 0, .1] })
  return { hip: [0, .925 + Math.cos(ph * Math.PI * 4 + .5) * .014 * amt, 0], hipR: [.02, sw * -.10 * amt, 0], spine: [.05, sw2 * .20 * amt, 0], head: [-.02, -sw2 * .10 * amt, 0], hands: [arm(1, -sw), arm(-1, sw)], feet: [f(1, L), f(-1, R)] }
}
export const fall = (t = 0) => ({ hip: [0, .95, 0], hipR: [-.35, 0, .12], spine: [.1, .15, -.1], head: [.35, 0, 0], hands: [{ p: [.52, 1.55 + Math.sin(t * 7) * .04, .2], pole: [.5, -1, -.3], f: [.6, .7, .3], n: [.2, -.5, 1] }, { p: [-.55, 1.42 + Math.cos(t * 7) * .04, .22], pole: [-.5, -1, -.3], f: [-.7, .6, .3], n: [-.2, -.5, 1] }], feet: [foot(1, { p: [.17, .33, .34], r: [.3, .1, 0], pole: [.2, .3, 1] }), foot(-1, { p: [-.15, .24, .02], r: [.6, -.1, 0], pole: [-.2, .3, 1] })] })
