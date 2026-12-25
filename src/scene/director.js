// The director: given the scroll position, decides where the camera, the character
// and every prop should be. One continuous shot, nine scenes.
import { Renderer } from './gl.js'
import { loadCharacter, blendPose, solve, stand, sit, walk, fall, offer } from './character.js'
import * as P from './props.js'
import * as Art from './art.js'
import { trs, multiply, perspective, lookAt, lerp, mix3, smooth, clamp, norm, add, sub, mul, dot } from './math.js'
import { byId, stepAt, tools, projects, gallery } from '../data/content.js'

const PI = Math.PI, B = Object.fromEntries(Object.entries(byId).map(([k, v]) => [k, v.start]))
export const LIGHTS = {
  day: { sunCol: [1.0, .965, .92], sky: [.86, .92, 1.04], ground: [.64, .60, .57], shade: [.33, .32, .48], shadeAlpha: .36 },
  dusk: { sunCol: [1.10, .78, .60], sky: [.78, .68, .92], ground: [.62, .44, .46], shade: [.30, .16, .36], shadeAlpha: .42 },
  night: { sunCol: [.62, .66, .98], sky: [.36, .38, .66], ground: [.20, .18, .32], shade: [.02, .02, .08], shadeAlpha: .55 }
}
// Camera marks. p: position, t: target, f: field of view, s: where the target sits on screen (-1..1).
// m: portrait version (k moves the camera back, s re-frames above the text).
const CAMS = [
  { at: [0, .95], p: [0, 2.1, 7.7], t: [0, 1.0, 0], f: .50, s: [-.06, .13], m: { k: 1.42, s: [-.04, .40] } },
  { at: [1.55, 2.3], p: [0, 6.3, 7.9], t: [0, .2, .1], f: .52, s: [0, .08], m: { k: 2.35, s: [0, .16] } },
  { at: [2.95, 4.3], p: [.2, 2.05, 6.3], t: [0, .82, .1], f: .42, s: [-.46, -.04], m: { k: 1.95, s: [-.08, .50] } },
  { at: [5.0, 8.25], p: [0, 1.45, 7.4], t: [0, 1.0, 0], f: .42, s: [-.12, -.10], m: { k: 1.6, s: [0, .42] } },
  { at: [8.9, 13.1], p: [0, 1.5, 7.9], t: [0, 1.12, 0], f: .42, s: [-.20, -.03], m: { k: 2.3, s: [.02, .34] } },
  { at: [13.7, 17.95], p: [0, 1.75, 8.6], t: [0, 1.25, 0], f: .44, s: [.04, -.04], m: { k: 1.8, s: [0, .24] } },
  { at: [18.5, 22.7], p: [0, 1.45, 7.9], t: [0, .95, 0], f: .42, s: [-.20, -.12], m: { k: 1.35, s: [-.1, .30] } },
  { at: [23.3, 25.5], p: [-.4, 2.5, 10.6], t: [0, 1.45, 0], f: .42, s: [-.24, -.09], m: { k: 2.0, s: [0, .30] } },
  { at: [26.1, 27.7], p: [0, 5.9, 9.1], t: [0, .55, -.45], f: .46, s: [0, .11], m: { k: 1.95, s: [0, .18] } },
  { at: [28.35, 40], p: [0, 1.75, 6.6], t: [0, .88, 0], f: .44, s: [.40, -.14], m: { k: 1.55, s: [0, .24] } }
]
const LETTERS = [ // char, colour, hero float [x,y,z], scale, rotation
  ['S', 0, 'cream', [-2.55, 2.55, -.6], .58, [.55, .35, .30]], ['Y', 0, 'cream', [-3.35, .95, -.3], .55, [.7, -.3, -.22]], ['E', 0, 'cream', [2.70, .42, -.6], .58, [.6, .3, -.15]], ['D', 0, 'cream', [3.55, 2.75, -1.2], .60, [.5, -.3, .15]],
  ['Z', 1, 'black', [-1.85, 1.30, .10], .92, [.34, .22, .05]], ['I', 1, 'cream', [.55, -.62, .35], .62, [.85, .2, -.28]], ['A', 1, 'cream', [-.35, 3.0, -1.8], .62, [.4, .3, .2]], ['A', 1, 'cream', [4.0, 1.25, -1.6], .66, [.55, .4, .1]], ['N', 1, 'cream', [-3.9, 2.1, -1.7], .62, [.5, .5, -.2]],
  ['A', 2, 'cream', [1.40, .34, -1.2], .50, [.5, .4, .35]], ['L', 2, 'cream', [-4.3, -.2, -1.6], .66, [.5, .2, .3]], ['I', 2, 'cream', [1.05, 3.05, -1.5], .55, [.6, -.4, -.2]]
]
const COLS = [0, 1, 2, 3, 0, 1, 2, 3, 4, 0, 1, 2]
const HERO_ICONS = [['code', [-1.15, 2.50, .3], .40], ['spark', [.72, 2.42, .5], .42], ['megaphone', [2.62, 1.30, .5], .42], ['camera', [-2.75, 1.75, .4], .40], ['play', [1.12, 1.02, .8], .22], ['bolt', [-.92, 1.85, .7], .20]]
const CRAFT = ['code', 'nodes', 'megaphone', 'camera'], CRAFT_HAND = [1, 0, 1, 0]
const inout = (s, a, b, w = .4) => smooth(a, a + w, s) * (1 - smooth(b - w, b, s))
const arc = (a, b, t, h) => add(mix3(a, b, t), [0, Math.sin(PI * t) * h, 0])

export async function createDirector(canvas, photoUrl, { mobile }) {
  await Promise.all(['700 40px "Space Grotesk"', '500 40px "Space Grotesk"', '700 40px "JetBrains Mono"'].map((f) => document.fonts.load(f).catch(() => 0)))
  const R = new Renderer(canvas, mobile ? { shadowSize: 1024, taps: 8 } : { shadowSize: 2048, taps: 16 })
  const M = (g) => R.mesh(g), T = (c) => R.texture(c)
  const pick = async (url, paint, w, h) => { // a real image if content.js names one, else the painted stand-in
    if (url) try { const im = new Image(); im.src = url; await im.decode(); return T(Art.cover(im, w, h)) } catch { console.warn('Could not load', url) }
    return T(paint())
  }
  const keyMesh = Object.fromEntries(Object.entries(P.KEYS).map(([k, c]) => [k, M(P.keycap(...c))]))
  const wideLime = M(P.keycap(...P.KEYS.lime, 2.12)), toolKeys = { a: M(P.keycap('#6237dc', '#2b1690', 1)), a2: M(P.keycap('#6237dc', '#2b1690', 1.25)), b: M(P.keycap('#dcd5c9', '#8d867b', 1.25)), c: M(P.keycap('#b4ec3f', '#5f8f12', 1.25)) }
  const step = [M(P.keycap(...P.KEYS.cream, 1.3, .5)), M(P.keycap(...P.KEYS.purple, 1.3, .9)), M(P.keycap(...P.KEYS.lime, 1.3, 1.3))]
  const leg = M(P.legend()), legWide = M(P.legend(1.0, .5)), legFlat = M(P.screen(.62, .62, 0)), letters = {}
  for (const [c, , k] of LETTERS) letters[c + k] ??= T(Art.letter(c, k === 'black' ? '#efece6' : '#17171a'))
  const enterTex = T(Art.letter('hi.', '#17171a')), stepTex = ['X', 'XII', 'B.Tech'].map((x, i) => T(Art.letter(x, i === 1 ? '#fff' : '#17171a')))
  const icon = Object.fromEntries(Object.entries(P.icons).map(([k, f]) => [k, M(f())]))
  const desk = M(P.desk()), chair = M(P.chair()), monitor = M(P.deskScreen()), codeTex = T(Art.code()), lap = M(P.laptop()), lapLogo = M(P.laptopLogo()), logoTex = T(Art.logo())
  const bigFrame = M(P.frame(2.62, 2.0)), bigScreen = M(P.screen(2.42, 1.80, .09)), art = await Promise.all(Art.projectArt.map((f, i) => pick(projects[i]?.image, f, 1024, 762)))
  const tallFrame = M(P.frame(.84, 1.10)), tallScreen = M(P.screen(.74, 1.0, .07)), gal = await Promise.all(Art.galleryArt.map((f, i) => pick(gallery[i]?.[2], f, 480, 648)))
  const photoFrame = M(P.frame(1.04, 1.44)), photoScreen = M(P.screen(.90, 1.30, .08)), photo = new Image(); photo.src = photoUrl; await photo.decode(); const photoTex = T(photo)
  const signC = ['#58bfd4', '#6237dc', '#ee3e69', '#b4ec3f', '#e8b63a'], GAP = 2.3, signs = signC.map((c) => [M(P.sign(c)), M(P.plate(c))]), track = M(P.track(5, GAP))
  const books = M(P.books()), gradCap = M(P.cap()), car = M(P.car()), plane = M(P.aircraft())
  // tool keyboard layout: 5 / 4 / 4 / 4
  const short = { 'Google Gemini API': 'Gemini|API', 'Tailwind CSS': 'Tailwind|CSS', 'Adobe Premiere Pro': 'Premiere|Pro', 'Adobe Photoshop': 'Photo-|shop' }
  const all = tools.flatMap((g, gi) => g.items.map((n) => ({ n, gi }))), KU = .80
  const tkeys = all.map(({ n, gi }, i) => {
    const row = i < 5 ? 0 : 1 + ((i - 5) / 4 | 0), col = i < 5 ? i : (i - 5) % 4, w = i < 5 ? 1 : 1.25
    return { n, gi, x: ((col + .5) * w - 2.5) * KU, z: (row - 1.35) * KU, w: w * KU, press: 0, mesh: i < 5 ? toolKeys.a : [toolKeys.a2, toolKeys.b, toolKeys.c][gi], tex: T(Art.label(short[n] || n, gi === 0 ? '#ffffff' : '#17171a')) }
  })
  const hero = await loadCharacter(R)
  const bones = new Float32Array(17 * 16)
  let light = LIGHTS.day, cur = JSON.parse(JSON.stringify(LIGHTS.day)), blink = 0, look = [0, 0], hotTool = null

  // ---- character track
  const KEY = 1.15, seatPos = (t, m) => { // seat on the purple key; m: 0 hero float, 1 keyboard
    const k = lerp(KEY, 1, m), base = mix3([0, Math.sin(t * .8) * .035 + .02, 0], [2 * 1.12, .12, -1.12], m); return { base, k, root: add(base, [0, .56 * k - .52, .13]) }
  }
  const camHold = { p: [.115, 1.475, .235], pole: [.8, -.6, 0], f: [-.45, .62, .5], n: [-.8, -.1, -.5] }
  function actor(s, t) {
    const m = smooth(.95, 1.55, s), seat = seatPos(t, m), sitKey = sit(.52, t, { feet: [{ p: [.12, .19, .53], r: [.12, .14, 0], pole: [.12, 1, .4] }, { p: [-.13, .16, .50], r: [.2, -.14, 0], pole: [-.12, 1, .4] }] })
    const lookUp = smooth(1.1, 1.5, s); sitKey.head = [lerp(.30, .02, lookUp), lookUp * -.25, 0]; if (lookUp > 0) sitKey.spine = [lerp(.26, .10, lookUp), 0, 0]
    if (s < 2.35) return { pos: seat.root, yaw: lerp(-.42, -.18, m), pose: sitKey }
    const deskPose = sit(.485, t, { hands: [0, 1].map((i) => { const q = i ? -1 : 1; return { p: [q * .10 - .02, .835 + Math.max(0, Math.sin(t * 9 + i * 2.2)) * .012, .44], pole: [q * .9, -.6, -.4], f: [-q * .16, -.10, 1], n: [0, -1, -.1] } }), spine: [.12, 0, 0], head: [.06 + Math.sin(t * .5) * .03, Math.sin(t * .37) * .12, 0] })
    const dYaw = -2.35
    if (s < 3.0) { const u = clamp((s - 2.35) / .6), f = smooth(0, .3, u) * (1 - smooth(.62, 1, u)), e = u * u * (3 - 2 * u); return { pos: arc(seat.root, [0, 0, 0], e, .25), yaw: lerp(-.18, dYaw, e), pose: blendPose(blendPose(sitKey, deskPose, smooth(.3, .8, u)), fall(t), f) } }
    if (s < 4.3) return { pos: [0, 0, 0], yaw: dYaw, pose: deskPose }
    const st = stand(t)
    if (s < 5.0) { const u = smooth(4.3, 4.62, s), v = smooth(4.5, 4.98, s); return { pos: mix3([0, 0, 0], [0, 0, 0], v), yaw: lerp(dYaw, 0, v), pose: blendPose(deskPose, st, u) } }
    if (s < 8.45) { // offers each craft in turn
      const { i, frac } = stepAt(byId.build, s), hands = [st.hands[0], st.hands[1]], up = smooth(.02, .24, frac) * (1 - smooth(.86, .99, frac)) * smooth(4.95, 5.2, s) * (1 - smooth(8.25, 8.45, s)), h = CRAFT_HAND[i]
      const o = blendPose(st, { ...st, hands: h ? [st.hands[0], offer(1)] : [offer(0), st.hands[1]], head: [-.02, h ? -.38 : .38, 0], spine: [0, h ? -.10 : .10, 0] }, up); return { pos: [0, 0, 0], yaw: 0, pose: o }
    }
    const holdF = { ...st, hands: [{ p: [.50, 1.13, .12], pole: [.3, -1, -.3], f: [1, .02, .25], n: [.1, -.2, -1] }, st.hands[1]], head: [.02, .20, 0], spine: [0, .06, 0] }
    const PX = -1.42
    if (s < 13.15) { const v = smooth(8.45, 8.85, s), w = v * (1 - v) * 4, pw = walk(s * 3.2, 1); return { pos: [PX * v, 0, 0], yaw: -1.2 * w, pose: blendPose(blendPose(st, pw, clamp(w * 1.3)), holdF, smooth(8.8, 9.05, s)) } }
    const film = { ...stand(t), hands: [{ ...camHold }, { ...camHold, p: [-camHold.p[0], camHold.p[1], camHold.p[2]], pole: [-.8, -.6, 0], f: [.45, .62, .5], n: [.8, -.1, -.5] }], head: [.03, 0, 0], spine: [.02, 0, 0] }
    if (s < 18.0) { const v = smooth(13.15, 13.6, s), w = v * (1 - v) * 4; return { pos: [PX * (1 - v), 0, 0], yaw: 1.2 * w + Math.sin((s - 13.2) * 1.4) * .30 * smooth(13.6, 14, s) * (1 - smooth(17.6, 18, s)), pose: blendPose(blendPose(holdF, walk(s * 3.2), clamp(w * 1.3)), film, smooth(13.5, 13.8, s)), film: smooth(13.6, 13.8, s) * (1 - smooth(17.8, 17.95, s)) } }
    const dist = walkDist(s), pw = walk(dist / 1.24, 1)
    if (s < 22.85) { const v = smooth(18.0, 18.35, s); return { pos: [0, 0, 0], yaw: lerp(0, PI / 2, v), pose: blendPose(film, pw, v) } }
    // education: hop up three keycaps
    const E = (i) => [-1.35 + i * 1.35, [.50, .90, 1.30][i] * .98, 0], x = edu(s)
    if (s < 25.7) {
      const cheer = { ...st, hands: [{ p: [.42, 1.80, .10], pole: [1, -.3, 0], f: [.25, 1, 0], n: [-.3, 0, 1] }, { p: [-.42, 1.80, .10], pole: [-1, -.3, 0], f: [-.25, 1, 0], n: [.3, 0, 1] }], head: [-.12, 0, 0] }
      const crouch = (u) => ({ ...st, hip: [0, .942 - u * .16, -.04 * u], spine: [.3 * u, 0, 0] }), from = x < 0 ? [-2.6, 0, 0] : E(Math.floor(x)), to = E(Math.min(2, Math.floor(x) + 1)), u = x - Math.floor(x), air = Math.sin(PI * clamp(u))
      const jump = blendPose(st, { ...fall(t), hipR: [0, 0, 0], spine: [.1, 0, 0], head: [0, 0, 0] }, smooth(.05, .6, air)), end = smooth(1.98, 2, x) * smooth(24.85, 25.05, s) * (1 - smooth(25.4, 25.6, s))
      const at = u > 0 ? arc(from, to, u * u * (3 - 2 * u), .35) : from, v = smooth(22.85, 23.05, s)
      return { pos: x < 0 ? mix3([0, 0, 0], at, v) : at, yaw: lerp(PI / 2, .30, Math.max(smooth(-.9, .1, x), 0)), pose: blendPose(u > 0 ? jump : blendPose(pw, st, x < 0 ? v : 1), cheer, end) }
    }
    const back = [0, .0, -2.15]
    if (s < 27.85) { const u = clamp((s - 25.7) / .45), e = smooth(0, 1, u); const point = { ...st, hands: [{ p: [.42, 1.06, .36], pole: [.6, -.8, -.2], f: [.45, -.12, 1], n: [0, -1, .1] }, { p: [-.42, 1.06, .36], pole: [-.6, -.8, -.2], f: [-.45, -.12, 1], n: [0, -1, .1] }], spine: [.14, 0, 0], head: [.22, Math.sin(t * .4) * .2, 0] }; return { pos: arc(E(2), back, e, .5), yaw: lerp(.30, 0, e), pose: blendPose(blendPose(st, fall(t), Math.sin(PI * e) * .9), point, smooth(.7, 1, u)) } }
    const u = clamp((s - 27.85) / .5), e = smooth(0, 1, u), K = 1.3, wv = Math.sin(t * 5.2)
    const wave = sit(.52, t, { spine: [.02, 0, 0], head: [-.04, .05 + wv * .02, wv * .03], hands: [{ p: [.40, .60, .02], pole: [.8, .3, -.6], f: [.5, -.35, .6], n: [0, -1, 0] }, { p: [-.40 + wv * .055, 1.36, .16], pole: [-1, -.7, 0], f: [-.12 + wv * .34, 1, .02], n: [.05, 0, 1] }], feet: [{ p: [.13, .13, .56], r: [.1, .16, 0], pole: [.14, 1, .4] }, { p: [-.13, .13, .54], r: [.1, -.16, 0], pole: [-.14, 1, .4] }] })
    return { pos: arc(back, [0, .56 * K - .52, .20], e, .35), yaw: -.10 * e, pose: blendPose(blendPose(stand(t), fall(t), Math.sin(PI * u)), wave, smooth(.55, 1, u)), waving: 1 }
  }
  const pathF = (s) => stepAt(byId.path, s), walkDist = (s) => (clamp((s - byId.path.start) / byId.path.len - .09, -.2, .86) / .84 * 5) * GAP * .98
  const edu = (s) => { const { i, frac } = stepAt(byId.education, s), a = smooth(23.0, 23.35, s) - 1; return i === 0 && frac < .01 ? a : i === 0 ? 0 : i - 1 + clamp(frac / .3) }

  // ---- frame
  let W = 1, H = 1
  function resize(w, h, dpr) { W = w; H = h; canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr) }
  function camera(s) {
    let a = CAMS[0], b = a, u = 0
    for (let i = 0; i < CAMS.length; i++) if (s >= CAMS[i].at[0]) { a = b = CAMS[i]; u = 0; if (s > a.at[1] && CAMS[i + 1]) { b = CAMS[i + 1]; u = smooth(a.at[1], b.at[0], s) } }
    const asp = W / H, por = asp < 1, x = clamp((asp - .46) / .54), short = por ? clamp((760 - H) / 120) : 0 // short phones: smaller scene, higher up
    const mk = (c) => { if (!por) { const k = Math.max(1, 1.58 / asp); return { p: add(c.t, mul(sub(c.p, c.t), k)), t: c.t, f: c.f, s: c.s } } const k = lerp(c.m.k, Math.max(1.05, c.m.k * .72), x) * Math.max(1, .46 / asp) * (1 + short * .42); return { p: add(c.t, mul(sub(c.p, c.t), k)), t: c.t, f: c.f, s: [c.m.s[0], c.m.s[1] + short * .10] } }
    const A = mk(a), Z = mk(b), p = mix3(A.p, Z.p, u), t = mix3(A.t, Z.t, u), par = por ? 0 : 1
    p[0] += look[0] * .28 * par; p[1] += -look[1] * .14 * par
    return { eye: p, view: lookAt(p, t), proj: perspective(lerp(A.f, Z.f, u), asp, .1, 60, lerp(A.s[0], Z.s[0], u), lerp(A.s[1], Z.s[1], u)), t }
  }
  function frame({ s, t, dt, pointer, mode, still }) {
    light = LIGHTS[mode] || LIGHTS.day
    const kf = 1 - Math.exp(-dt * 4); for (const k in cur) cur[k] = Array.isArray(cur[k]) ? mix3(cur[k], light[k], kf) : lerp(cur[k], light[k], kf)
    look = [lerp(look[0], pointer.x, kf), lerp(look[1], pointer.y, kf)]
    if (still) t = 1.2
    const cam = camera(s), items = [], put = (mesh, model, o) => { const it = { mesh, model, ...o }; items.push(it); return it }, bob = (i, a = .05) => Math.sin(t * .9 + i * 1.7) * a
    const portrait = W < H

    // character
    const A = actor(s, t), root = trs(A.pos, [0, A.yaw, 0])
    const facing = s < 2.3 || (s > 5 && s < 18) || s > 23.3
    if (facing) { A.pose = { ...A.pose, head: add(A.pose.head, [look[1] * .10, clamp(look[0] * .30 - 0, -.4, .4), 0]) } }
    const bt = t % 4.1; blink = still ? 0 : smooth(0, .07, bt) * (1 - smooth(.09, .19, bt))
    solve(A.pose, bones)
    put(hero.mesh, root, { bones, tex: hero.face, eyeY: hero.eyeY, blink })

    // keycaps: hero float -> name -> scatter
    if (s < 3.2) {
      const m = smooth(.95, 1.55, s), out = smooth(2.3, 2.95, s), seat = seatPos(t, m)
      const fly = (p, i) => add(p, [Math.sin(i * 2.4) * out * 3.4, out * out * (5.5 + (i % 4)), Math.cos(i * 1.9) * out * 1.5 + out * 1.2])
      const sp = fly(seat.base, 3), purple = trs(sp, [out * -.6, lerp(-.30, 0, m), out * .5], seat.k); put(keyMesh.purple, purple)
      LETTERS.forEach(([c, r, k, p, sc, rt], i) => {
        if (portrait && i === 5 && s < .6) return // would sit behind the phone headline
        const d = smooth(.95 + (i % 5) * .04, 1.40 + (i % 5) * .04, s), h = portrait ? [p[0] * .50, p[1] * 1.0 + (p[1] > 1.5 ? .35 : -.1), p[2] - .8] : p, x = (COLS[i] - 2) * 1.12, z = (r - 1) * 1.12
        const pos = fly(mix3([h[0], h[1] + bob(i, .06), h[2]], [x, .12 + bob(i, .012), z], d), i), q = 1 - d, rr = [rt[0] * q + out * (i % 3 - 1) * 1.6 + bob(i + 2, .05) * q, rt[1] * q + bob(i, .08) * q, rt[2] * q + out * (i % 2 ? 1.4 : -1.4)], md = trs(pos, rr, lerp(sc, 1, d))
        put(keyMesh[k], md); put(leg, multiply(md, trs([0, .56, 0])), { tex: letters[c + k], decal: true, cast: false })
      })
      const d = smooth(1.05, 1.5, s), em = trs(fly(mix3([5.6, -3.2, -1.5], [1.5 * 1.12, .12, 1.12], d), 5), [(1 - d) * .8 + out, 0, (1 - d) * .4 - out], lerp(.7, 1, d)); put(wideLime, em); put(leg, multiply(em, trs([0, .56, 0], [0, 0, 0], .9)), { tex: enterTex, decal: true, cast: false })
      // laptop rides on his lap
      const lp = 1 - smooth(2.35, 2.6, s); if (lp > .02) { const lm = multiply(root, trs([0, .752, .37], [.05, 0, 0], lp)); put(lap, lm); put(lapLogo, lm, { tex: logoTex, decal: true, cast: false }) }
      // floating icons and his photograph
      const o = smooth(.55, 1.1, s)
      if (o < 1) {
        HERO_ICONS.forEach(([k, p, sc], i) => { if (portrait && i > 3) return; const q = portrait ? [[-.70, 2.0, .3], [.24, 2.02, .3], [.98, .55, .6], [-.98, 1.22, .5]][i] : p; put(icon[k], trs([q[0] * (1 + o * .8), q[1] + bob(i + 3, .07) + o * 3, q[2]], [bob(i, .15), Math.sin(t * .6 + i) * .35, bob(i + 1, .10)], (portrait ? .30 : sc) * (1 - o * .5))) })
        const pp = portrait ? [.88, 1.86, .2] : [1.66, 1.72, .1], ph = trs([pp[0] + o * 3.5, pp[1] + bob(8, .035), pp[2]], [-.05 + bob(1, .03), (portrait ? -.20 : -.26) + look[0] * .12, .045 + bob(5, .015)], portrait ? .66 : .84)
        put(photoFrame, ph); put(photoScreen, multiply(ph, trs([0, 0, .0465])), { tex: photoTex, emit: .82, cast: false })
      }
    }
    // desk set
    const dk = smooth(2.45, 2.95, s) * (1 - smooth(4.45, 4.95, s))
    if (dk > .002) { const out = s > 4 ? 1 - dk : 0, dm = trs([-out * 5.5, (s < 4 ? (1 - dk) * -2.6 : 0), out * 1.0], [0, -2.35, 0]); put(desk, dm); put(monitor, dm, { tex: codeTex, emit: .85, cast: false }); put(chair, multiply(dm, trs([0, 0, 0], [0, Math.sin(t * .4) * .03, 0]))) }
    // crafts: four icons take turns above his open hand
    const cr = smooth(4.75, 5.15, s) * (1 - smooth(8.2, 8.6, s))
    if (cr > .002) {
      const { i, f, frac } = stepAt(byId.build, s), rest = portrait ? [[-.72, 2.18, 0], [.72, 2.1, 0], [-.80, .55, .3], [.80, .55, .3]] : [[-1.55, 1.75, 0], [1.0, 2.15, -.2], [-1.7, .85, .1], [-1.0, 2.25, -.3]]
      CRAFT.forEach((k, j) => { const on = i === j ? smooth(0, .25, frac) * (1 - smooth(.85, 1, frac)) : 0, x = CRAFT_HAND[j] ? -1 : 1, hp = [x * (portrait ? .60 : .66), 1.66 + bob(j, .03), .34], rp = [rest[j][0], rest[j][1] + bob(j + 2, .06), rest[j][2]], p = mix3(rp, hp, on); p[1] += (1 - cr) * (j % 2 ? 4 : 3.2); put(icon[k], trs(p, [bob(j, .10), lerp(Math.sin(t * .5 + j) * .5, Math.sin(t * .9) * .45, on), bob(j + 1, .08)], lerp(.24, .52, on) * smooth(0, .3, cr))) })
    }
    // projects: framed screens rise past his hand
    const pj = smooth(8.45, 9.0, s) * (1 - smooth(13.0, 13.45, s))
    if (pj > .002) {
      const { f } = stepAt(byId.work, s)
      art.forEach((tex, j) => { const d = j - f; if (Math.abs(d) > 1.6) return; const y = 1.22 - d * (portrait ? 9 : 2.75) + (s < 10 ? -(1 - pj) * 3.2 : (1 - pj) * 4), m = trs([.27, y + bob(j, .012), .02], [d * .22 + bob(1, .008), -.05 + look[0] * .05, d * -.06], .92); put(bigFrame, m); put(bigScreen, multiply(m, trs([0, 0, .0465])), { tex, emit: .88, cast: false }) })
    }
    // creative: a slow carousel of framed pieces, with a car and an aircraft for company
    const cv = smooth(13.2, 13.8, s) * (1 - smooth(17.7, 18.2, s))
    if (cv > .002) {
      const { f } = stepAt(byId.creative, s), rad = portrait ? 1.42 : 2.42, n = gal.length
      gal.forEach((tex, j) => { const d = j - f, G = portrait ? .72 : .80, a = d >= 0 ? G + d * .56 : d > -1 ? lerp(-G, G, d + 1) : -G + (d + 1) * .56, back = 1 - smooth(2.5, 3.0, Math.abs(a)); if (back < .02) return; const z = Math.cos(a), x = Math.sin(a), near = Math.max(0, 1 - Math.abs(j - f)), k = (portrait ? .80 : 1.08) * (1 + near * .16) * back, hop = d > -1 && d < 0 ? Math.sin(-d * PI) : 0, y = 1.46 + hop * 1.5 + Math.sin(a * 2 + 1) * .12 + (1 - cv) * (j % 2 ? 5 : -5) + (portrait ? .1 : 0)
        const m = trs([x * rad, y + bob(j, .03), z * rad * .82 - .35], [hop * .5, Math.atan2(x, z * 1.6 + 1.2) * .75 * -.35, bob(j, .02)], k); put(tallFrame, m); put(tallScreen, multiply(m, trs([0, 0, .0465])), { tex, emit: .88, cast: false }) })
      const fa = s * 1.1; put(car, trs([(portrait ? .55 : 1.62) + (1 - cv) * 4, 0, 1.35], [0, PI + .45 + Math.sin(fa) * .25, 0], portrait ? .42 : .60)); put(plane, trs([lerp(2.5, .1, (Math.sin(fa * .8) + 1) / 2) * (portrait ? .30 : 1), (portrait ? 2.5 : 2.72) + bob(4, .06) + (1 - cv) * 3, -.6], [.35, Math.cos(fa * .8) > 0 ? PI + .3 : -.3, .12], .62))
      if (A.film > .01) put(icon.camera, multiply(root, trs([0, 1.575, .285], [.03, 0, 0], .235 * A.film)))
    }
    // path
    const pt = smooth(17.9, 18.4, s) * (1 - smooth(22.8, 23.2, s))
    if (pt > .002) {
      const D = walkDist(s), y = s < 20 ? -(1 - pt) * 1.6 : -(1 - pt) * 2.5, { i } = pathF(s)
      put(track, trs([-D, y, 0]), { cast: false }); signs.forEach(([a, b], j) => { const x = 1.42 + j * GAP - D + .25; if (Math.abs(x) > 5) return; const near = 1 - smooth(.5, 1.6, Math.abs(x - 1.0)), m = trs([x, y, -.42]); put(a, m); put(b, multiply(m, trs([0, 1.08 + near * .05 + bob(j, .02), 0], [0, Math.sin(t * .8 + j) * .35, PI / 4], 1 + near * .22))) })
    }
    // education steps
    const ed = smooth(22.8, 23.2, s) * (1 - smooth(25.6, 26.0, s))
    if (ed > .002) {
      const x = edu(s); step.forEach((m, j) => { const land = Math.exp(-Math.max(0, (x - j) * 12)) * (x >= j ? 1 : 0), e = smooth(j * .15, .55 + j * .15, ed), md = trs([-1.35 + j * 1.35, -(1 - e) * 2.4 - land * .04, 0], [0, 0, 0]); put(m, md); const h = [.5, .9, 1.3][j]; put(legFlat, multiply(md, trs([0, h * .5, .462], [-Math.atan(.125 / (h - .085)), 0, 0], j === 2 ? .8 : .72)), { tex: stepTex[j], decal: true, cast: false }) })
      const g = smooth(24.6, 24.95, s) * (1 - smooth(25.5, 25.7, s)); if (g > .01) put(gradCap, trs([1.35, 3.42 + bob(1, .05) + (1 - g) * 1.5, 0], [.12, t * .6, .1], .8 * g))
    }
    // tools keyboard
    const tl = smooth(25.7, 26.2, s) * (1 - smooth(27.7, 28.1, s))
    if (tl > .002) {
      const hit = still || !pointer.in ? null : floorHit(cam, pointer, .42)
      let hot = -1; if (hit) tkeys.forEach((k, i) => { if (Math.abs(hit[0] - k.x) < k.w * .48 && Math.abs(hit[2] - k.z) < KU * .48) hot = i })
      tkeys.forEach((k, i) => { const wv = Math.max(0, Math.sin(t * 1.1 - k.x * .9 - k.z * .7) - .90) * 5, on = i === hot || k.gi === hotTool ? 1 : hot < 0 && hotTool == null ? wv * .5 : 0; k.press = lerp(k.press, on, 1 - Math.exp(-dt * 14)); const m = trs([k.x, .10 - k.press * .11 - (1 - smooth(i * .02, .6 + i * .02, tl)) * 3, k.z], [0, 0, 0], KU * .965); put(k.mesh, m, { tint: [1, 1, 1, k.press * .14] }); put(legWide, multiply(m, trs([0, .56, 0], [0, 0, 0], .74)), { tex: k.tex, decal: true, cast: false }) })
    }
    // contact
    const ct = smooth(27.75, 28.3, s)
    if (ct > .002) {
      const K = 1.3; put(keyMesh.lime, trs([0, -(1 - ct) * 3, 0], [0, -.12, 0], K)); put(books, trs([.40, .56 * K - .01 - (1 - ct) * 3, .10], [0, .3, 0], .72))
      const e = portrait ? [['spark', [-.80, 1.12, .4]], ['camera', [.82, 1.30, .2]]] : [['spark', [1.08, 1.22, .2]], ['camera', [-1.02, .92, .3]], ['code', [1.06, .30, .7]], ['megaphone', [-1.12, .22, .5]]]
      e.forEach(([k, p], i) => put(icon[k], trs([p[0], p[1] + bob(i, .07) + (1 - ct) * 4, p[2]], [bob(i, .12), Math.sin(t * .6 + i) * .4, bob(i + 1, .1)], .34)))
    }
    const grounded = Math.max(smooth(1.1, 1.6, s) * .45, smooth(2.6, 3.0, s)), wide = s > 13 && s < 18.2 ? 4.4 : s > 25.6 && s < 28 ? 3.6 : s < 2.6 ? 3.9 : 3.3
    R.render(items, cam, { ...cur, sun: norm([.42, .92, .50]), shadow: Math.max(grounded, .001) < .02 ? .0 : 1, shadeAlpha: cur.shadeAlpha * grounded, centre: [s > 8.6 && s < 13 ? -.2 : 0, .7, 0], span: wide, still })
  }
  function floorHit(cam, ptr, y) {
    const v = cam.view, pr = cam.proj, d = [(ptr.x + pr[8]) / pr[0], (-ptr.y + pr[9]) / pr[5], -1], dir = [0, 1, 2].map((i) => v[i * 4] * d[0] + v[i * 4 + 1] * d[1] + v[i * 4 + 2] * d[2]), k = (y - cam.eye[1]) / dir[1]
    return k > 0 ? add(cam.eye, mul(dir, k)) : null
  }
  return { frame, resize, highlightTools: (i) => { hotTool = i } }
}
