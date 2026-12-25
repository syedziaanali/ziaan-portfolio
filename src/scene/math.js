// Small vector, matrix and easing helpers. Matrices are column-major Float32Array(16).
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
export const lerp = (a, b, t) => a + (b - a) * t
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) }
export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
export const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s]
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
export const len = (a) => Math.hypot(a[0], a[1], a[2])
export const norm = (a) => mul(a, 1 / (len(a) || 1))
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
export const mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]

export function multiply(a, b) {
  const o = new Float32Array(16)
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++)
    o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]
  return o
}
// 3x3 rotation as three column vectors
export function euler(x, y, z) { // Y * X * Z
  const cx = Math.cos(x), sx = Math.sin(x), cy = Math.cos(y), sy = Math.sin(y), cz = Math.cos(z), sz = Math.sin(z)
  return [
    [cy * cz + sy * sx * sz, cx * sz, -sy * cz + cy * sx * sz],
    [-cy * sz + sy * sx * cz, cx * cz, sy * sz + cy * sx * cz],
    [sy * cx, -sx, cy * cx]
  ]
}
export const rot = (R, v) => [0, 1, 2].map((i) => R[0][i] * v[0] + R[1][i] * v[1] + R[2][i] * v[2])
export const rmul = (A, B) => B.map((c) => rot(A, c))
export const transpose = (R) => [0, 1, 2].map((i) => [R[0][i], R[1][i], R[2][i]])
export function basis(f, n) { // f exact, n made perpendicular
  const a = norm(f), b = norm(sub(n, mul(a, dot(n, a))))
  return [a, b, cross(a, b)]
}
export const toMat = (R, t, s = 1) => new Float32Array([
  R[0][0] * s, R[0][1] * s, R[0][2] * s, 0, R[1][0] * s, R[1][1] * s, R[1][2] * s, 0,
  R[2][0] * s, R[2][1] * s, R[2][2] * s, 0, t[0], t[1], t[2], 1])
export const trs = (t = [0, 0, 0], r = [0, 0, 0], s = 1) => toMat(euler(...r), t, s)
export function perspective(fov, aspect, near, far, sx = 0, sy = 0) {
  const f = 1 / Math.tan(fov / 2), o = new Float32Array(16)
  o[0] = f / aspect; o[5] = f; o[8] = -sx; o[9] = -sy
  o[10] = (far + near) / (near - far); o[11] = -1; o[14] = 2 * far * near / (near - far)
  return o
}
export function ortho(s, near, far) {
  const o = new Float32Array(16)
  o[0] = 1 / s; o[5] = 1 / s; o[10] = -2 / (far - near); o[14] = -(far + near) / (far - near); o[15] = 1
  return o
}
export function lookAt(e, t, up = [0, 1, 0]) {
  const z = norm(sub(e, t)), x = norm(cross(up, z)), y = cross(z, x)
  return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, e), -dot(y, e), -dot(z, e), 1])
}
export const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
