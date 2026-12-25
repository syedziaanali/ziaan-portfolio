// 2D artwork painted onto screens and keycaps at load time. These are illustrations, not screenshots.
const HEAD = '"Space Grotesk","DM Sans",sans-serif', MONO = '"JetBrains Mono",ui-monospace,monospace'
const make = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); fn(g, w, h); return c }
const rr = (g, x, y, w, h, r, f) => { g.beginPath(); g.roundRect(x, y, w, h, r); if (f) { g.fillStyle = f; g.fill() } }
const text = (g, s, x, y, size, color, o = {}) => { g.font = `${o.w || 700} ${size}px ${o.mono ? MONO : HEAD}`; g.fillStyle = color; g.textAlign = o.a || 'left'; g.textBaseline = o.b || 'alphabetic'; g.letterSpacing = (o.ls ?? -size * .03) + 'px'; g.fillText(s, x, y) }
const grad = (g, x0, y0, x1, y1, ...c) => { const q = g.createLinearGradient(x0, y0, x1, y1); c.forEach((k, i) => q.addColorStop(i / (c.length - 1), k)); return q }
const line = (g, pts, color, w, close) => { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); if (close) g.closePath(); g.strokeStyle = color; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.stroke() }
const poly = (g, pts, f) => { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fillStyle = f; g.fill() }
const disc = (g, x, y, r, f) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = f; g.fill() }
let seed = 1; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
const spark = (g, x, y, r, f) => { g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 - Math.PI / 2, q = i % 2 ? r * .3 : r; g.lineTo(x + q * Math.cos(a), y + q * Math.sin(a)) } g.closePath(); g.fillStyle = f; g.fill() }

export const letter = (s, color) => make(256, 256, (g) => text(g, s, 128, 138, s.length > 3 ? 62 : s.length > 2 ? 96 : s.length > 1 ? 130 : 178, color, { a: 'center', b: 'middle', ls: 0 }))
export const label = (s, color) => make(512, 256, (g) => {
  const L = s.split('|'); let z = 96; g.font = `700 ${z}px ${HEAD}`; const m = Math.max(...L.map((x) => g.measureText(x).width)); if (m > 440) z *= 440 / m
  L.forEach((x, i) => text(g, x, 256, 134 + (i - (L.length - 1) / 2) * z * 1.08, z, color, { a: 'center', b: 'middle' }))
})
export const logo = () => make(256, 128, (g) => text(g, 'SZ', 128, 68, 110, '#6237dc', { a: 'center', b: 'middle' }))

export const code = () => make(1024, 464, (g, w, h) => {
  g.fillStyle = '#17132b'; g.fillRect(0, 0, w, h); g.fillStyle = '#211b3d'; g.fillRect(0, 0, w, 40);['#ee3e69', '#e8b63a', '#b4ec3f'].forEach((c, i) => disc(g, 24 + i * 24, 20, 7, c)); text(g, 'app.py', 120, 27, 17, '#cfc7ee', { mono: 1, w: 500 })
  const L = ['from flask import Flask', 'app = Flask(__name__)', '', '@app.route("/")', 'def home():', '    build()', '    create()', '    innovate()', '    return "hello"']
  L.forEach((s, i) => { text(g, String(i + 1), 26, 82 + i * 34, 18, '#5a5188', { mono: 1, w: 500 }); text(g, s, 66, 82 + i * 34, 19, i === 3 ? '#b4ec3f' : /def|from|return/.test(s) ? '#a78bff' : '#efeaff', { mono: 1, w: 500 }) })
  rr(g, 560, 70, 430, 220, 16, '#efece6'); text(g, 'I build.', 590, 130, 44, '#121214'); text(g, 'I create.', 590, 178, 44, '#121214'); text(g, 'I innovate.', 590, 226, 44, '#6237dc'); rr(g, 590, 246, 110, 26, 13, '#b4ec3f')
  g.fillStyle = '#211b3d'; g.fillRect(560, 312, 430, 128); for (let k = 0; k < 3; k++) { const y = 330 + k * 34; rr(g, 580 + k * 40, y, 180 - k * 20, 22, 5, ['#6237dc', '#ee3e69', '#58bfd4'][k]); rr(g, 780 + k * 12, y, 120, 22, 5, ['#8b6bf0', '#e8b63a', '#b4ec3f'][k]) } line(g, [[800, 316], [800, 436]], '#fff', 3)
  g.fillStyle = '#6237dc'; g.fillRect(0, h - 16, w, 16)
})

export const cover = (im, w, h) => make(w, h, (g) => { const k = Math.max(w / im.width, h / im.height), a = im.width * k, b = im.height * k; g.drawImage(im, (w - a) / 2, (h - b) / 2, a, b) })
export const projectArt = [
  () => make(1024, 768, (g, w, h) => { // UrbanPulse AI: isometric night city
    g.fillStyle = grad(g, 0, 0, 0, h, '#0f1030', '#231650'); g.fillRect(0, 0, w, h); seed = 9
    const iso = (x, y, z = 0) => [560 + (x - y) * 46, 300 + (x + y) * 25 - z]
    for (let i = 0; i <= 12; i++) { line(g, [iso(i, 0), iso(i, 12)], i % 3 ? '#34297a' : '#7b5cff', i % 3 ? 1.5 : 4); line(g, [iso(0, i), iso(12, i)], i % 3 ? '#34297a' : '#b4ec3f', i % 3 ? 1.5 : 3) }
    for (let d = 0; d < 24; d++) for (let x = 0; x < 12; x++) { const y = d - x; if (y < 0 || y > 11 || x % 3 === 2 && y % 3 === 2) continue; const z = 24 + rnd() * rnd() * 190, a = .14, b = .86, hot = rnd() > .9, P = (i, j, k) => iso(x + i, y + j, k)
      poly(g, [P(a, b, 0), P(b, b, 0), P(b, b, z), P(a, b, z)], hot ? '#5b34d2' : '#2c2466'); poly(g, [P(b, a, 0), P(b, b, 0), P(b, b, z), P(b, a, z)], hot ? '#4425a8' : '#1f194c'); poly(g, [P(a, a, z), P(b, a, z), P(b, b, z), P(a, b, z)], hot ? '#b4ec3f' : '#43388f')
      for (let q = 12; q < z - 8; q += 15) if (rnd() > .45) { const [X, Y] = P(.35, b, q); g.fillStyle = '#e8d27a'; g.fillRect(X, Y - 4, 6, 6) } }
    text(g, 'UrbanPulse AI', 56, 118, 76, '#fff'); text(g, 'Smart city intelligence', 60, 162, 28, '#c4b8ff', { w: 500 })
    const p = [[0, 690], [150, 690], [185, 650], [215, 730], [250, 610], [290, 705], [330, 690], [620, 690], [650, 660], [680, 715], [715, 640], [750, 690], [1024, 690]]; g.shadowColor = '#b4ec3f'; g.shadowBlur = 24; line(g, p, '#b4ec3f', 5); g.shadowBlur = 0
  }),
  () => make(1024, 768, (g, w, h) => { // Go Green
    g.fillStyle = '#dff0c4'; g.fillRect(0, 0, w, h); disc(g, 800, 180, 90, '#ffd95e'); g.fillStyle = '#a7d66a'; g.beginPath(); g.ellipse(260, 760, 560, 230, 0, 0, 7); g.fill(); g.fillStyle = '#86c14b'; g.beginPath(); g.ellipse(840, 790, 560, 230, 0, 0, 7); g.fill()
    text(g, 'Go Green', 60, 140, 104, '#173b1a'); text(g, 'Report it. Schedule it. Get rewarded.', 64, 190, 30, '#2f6a2f', { w: 500 })
    // truck
    rr(g, 430, 380, 330, 190, 22, '#2c8c46'); for (let i = 0; i < 4; i++) rr(g, 462 + i * 74, 408, 12, 134, 6, '#227038'); rr(g, 770, 436, 150, 134, 22, '#f4f1e8'); rr(g, 836, 456, 68, 54, 10, '#8fd0dc'); rr(g, 420, 556, 510, 26, 8, '#173b1a');[[520, 590], [690, 590], [850, 590]].forEach(([x, y]) => { disc(g, x, y, 42, '#1b1b1f'); disc(g, x, y, 18, '#dcd5c9') })
    g.save(); g.translate(595, 474); for (let i = 0; i < 3; i++) { g.rotate(Math.PI * 2 / 3); line(g, [[-26, -36], [22, -36]], '#fff', 12); poly(g, [[20, -56], [50, -36], [20, -16]], '#fff') } g.restore()
    // complaint card
    g.shadowColor = '#173b1a44'; g.shadowBlur = 30; rr(g, 70, 270, 290, 370, 26, '#fff'); g.shadowBlur = 0; rr(g, 94, 294, 242, 150, 16, '#cfe6d2'); rr(g, 176, 340, 78, 60, 12, '#2c8c46'); disc(g, 215, 370, 18, '#cfe6d2'); rr(g, 196, 328, 38, 18, 6, '#2c8c46'); text(g, 'New complaint', 96, 486, 27, '#173b1a'); rr(g, 96, 506, 220, 14, 7, '#e2e8dc'); rr(g, 96, 532, 160, 14, 7, '#e2e8dc'); rr(g, 96, 572, 150, 46, 23, '#b4ec3f'); text(g, 'Submit', 171, 603, 22, '#173b1a', { a: 'center' })
    ;[[960, 330, .5], [380, 250, -.4], [900, 690, .9]].forEach(([x, y, a]) => { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(0, -34); g.quadraticCurveTo(38, 0, 0, 34); g.quadraticCurveTo(-38, 0, 0, -34); g.fillStyle = '#3f9e4d'; g.fill(); line(g, [[0, -20], [0, 40]], '#1f6b34', 4); g.restore() })
  }),
  () => make(1024, 768, (g, w, h) => { // Health GuardAI
    g.fillStyle = grad(g, 0, 0, w, h, '#ffffff', '#dcecff'); g.fillRect(0, 0, w, h); text(g, 'Health GuardAI', 60, 122, 78, '#10203f'); text(g, 'Tell it what you feel. Read what it finds.', 64, 168, 28, '#4a5d85', { w: 500 })
    g.save(); g.translate(730, 440); g.beginPath(); g.moveTo(0, -210); g.bezierCurveTo(70, -165, 140, -150, 190, -148); g.bezierCurveTo(196, 40, 130, 160, 0, 226); g.bezierCurveTo(-130, 160, -196, 40, -190, -148); g.bezierCurveTo(-140, -150, -70, -165, 0, -210); g.fillStyle = grad(g, -190, -200, 190, 220, '#7b5cff', '#3a1fb0'); g.fill(); line(g, [[-190, 10], [-90, 10], [-62, -34], [-30, 80], [10, -92], [44, 36], [62, 10], [184, 10]], '#fff', 12); g.restore()
    const bub = (x, y, w, hh, c) => { g.shadowColor = '#20306022'; g.shadowBlur = 26; rr(g, x, y, w, hh, 26, c); g.shadowBlur = 0 }
    bub(60, 240, 380, 110, '#fff'); text(g, 'Symptoms', 92, 286, 26, '#10203f'); rr(g, 92, 304, 300, 14, 7, '#dfe6f2'); bub(120, 382, 360, 150, '#ee3e69'); text(g, 'Gemini API', 152, 430, 26, '#fff'); [300, 240, 270].forEach((q, i) => rr(g, 152, 450 + i * 24, q * .9, 12, 6, '#ffffff88')); spark(g, 440, 420, 24, '#fff'); bub(60, 564, 400, 130, '#fff'); text(g, 'AI-generated analysis', 92, 612, 26, '#10203f'); rr(g, 92, 632, 330, 14, 7, '#dfe6f2'); rr(g, 92, 656, 230, 14, 7, '#dfe6f2')
  }),
  () => make(1024, 768, (g, w, h) => { // Interstruct
    g.fillStyle = '#f4f1ea'; g.fillRect(0, 0, w, h); const P = (x, y, z) => [690 + (x - y) * 74, 520 + (x + y) * 40 - z * 82]
    const cube = (x, y, z, c) => { poly(g, [P(x, y + 1, z), P(x + 1, y + 1, z), P(x + 1, y + 1, z + 1), P(x, y + 1, z + 1)], c[1]); poly(g, [P(x + 1, y, z), P(x + 1, y + 1, z), P(x + 1, y + 1, z + 1), P(x + 1, y, z + 1)], c[2]); poly(g, [P(x, y, z + 1), P(x + 1, y, z + 1), P(x + 1, y + 1, z + 1), P(x, y + 1, z + 1)], c[0]) }
    const pu = ['#8b6bf5', '#6237dc', '#4a25b8'], bl = ['#3a3a42', '#222228', '#141418'], li = ['#d0f77e', '#b4ec3f', '#8fc91f'], cr = ['#fffdf8', '#dcd5c9', '#c2b9aa']
    ;[[0, 0, 0, bl], [1, 0, 0, cr], [2, 0, 0, pu], [0, 1, 0, cr], [1, 1, 0, bl], [0, 2, 0, pu], [0, 0, 1, pu], [1, 0, 1, li], [0, 1, 1, bl], [0, 0, 2, cr], [0, 0, 3.35, li]].forEach(([x, y, z, c]) => cube(x, y, z, c))
    text(g, 'Interstruct', 60, 132, 100, '#121214'); text(g, 'Startup website', 64, 180, 30, '#6237dc', { w: 600 }); line(g, [[64, 226], [420, 226]], '#12121433', 3);[[300, 262], [250, 292], [280, 322]].forEach(([q, y]) => rr(g, 64, y, q, 14, 7, '#cfc8bb')); rr(g, 64, 372, 190, 62, 31, '#121214'); line(g, [[134, 403], [182, 403]], '#fff', 5); line(g, [[168, 390], [184, 403], [168, 416]], '#fff', 5)
  }),
  () => make(1024, 768, (g, w, h) => { // This site
    g.fillStyle = grad(g, 0, 0, 0, h, '#dbe5f3', '#f1ede3'); g.fillRect(0, 0, w, h); const key = (x, y, s, a, c, d, t, f) => { g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s); poly(g, [[-90, 62], [90, 62], [82, 82], [-82, 82]], d); g.beginPath(); g.moveTo(-70, -70); g.lineTo(70, -70); g.lineTo(108, 62); g.lineTo(-108, 62); g.closePath(); g.lineJoin = 'round'; g.lineWidth = 24; g.strokeStyle = g.fillStyle = c; g.stroke(); g.fill(); g.globalAlpha = .16; rr(g, -66, -76, 132, 78, 20, '#fff'); g.globalAlpha = 1; if (t) text(g, t, 0, -36, 58, f, { a: 'center', b: 'middle' }); g.restore() }
    key(700, 390, 1.7, -.06, '#6237dc', '#2b1690'); key(420, 200, .9, -.3, '#17171a', '#000', 'S', '#eee'); key(900, 170, .7, .3, '#dcd5c9', '#8d867b', 'Z', '#17171a'); key(930, 600, .75, .2, '#b4ec3f', '#5f8f12', 'A', '#17171a'); key(180, 300, .6, .2, '#dcd5c9', '#8d867b', 'I', '#17171a')
    text(g, 'I build.', 56, 520, 92, '#121214'); text(g, 'I create.', 56, 610, 92, '#121214'); text(g, 'I innovate.', 56, 700, 92, '#121214')
  })
]
const G = (fn) => () => make(480, 640, (g, w, h) => { fn(g, w, h) })
export const galleryArt = [
  G((g, w, h) => { // car
    g.fillStyle = grad(g, 0, 0, 0, h, '#2b1690', '#ee3e69', '#ffb45e'); g.fillRect(0, 0, w, h); disc(g, 240, 330, 110, '#ffd98a'); g.fillStyle = '#1a1230'; g.fillRect(0, 440, w, 200); for (let i = 0; i < 7; i++) line(g, [[240 + (i - 3) * 12, 442], [240 + (i - 3) * 190, 640]], '#3a2a66', 3)
    poly(g, [[60, 470], [92, 410], [160, 398], [200, 350], [310, 350], [356, 400], [410, 416], [426, 470]], '#120c20'); poly(g, [[180, 396], [212, 362], [250, 362], [250, 396]], '#ffcf7a'); poly(g, [[262, 362], [304, 362], [334, 396], [262, 396]], '#ffcf7a');[[136, 472], [350, 472]].forEach(([x, y]) => { disc(g, x, y, 36, '#0a0714'); disc(g, x, y, 17, '#6f6790') }); line(g, [[60, 440], [-20, 446]], '#ff4d6d', 9); line(g, [[424, 440], [500, 446]], '#fff2c4', 9)
  }),
  G((g, w, h) => { // aircraft
    g.fillStyle = grad(g, 0, 0, 0, h, '#58bfd4', '#dff3f2', '#fff3dc'); g.fillRect(0, 0, w, h);[[90, 470, 80], [170, 500, 100], [330, 520, 120], [430, 490, 80]].forEach(([x, y, r]) => disc(g, x, y, r, '#ffffffdd')); g.fillStyle = '#fffffff0'; g.fillRect(0, 530, w, 110)
    g.save(); g.translate(240, 280); g.rotate(-.5); line(g, [[-300, 8], [-150, 8]], '#ffffffaa', 12); rr(g, -160, -24, 330, 48, 24, '#fff'); poly(g, [[20, 4], [-60, 150], [-100, 150], [-50, 4]], '#6237dc'); poly(g, [[20, -8], [-40, -110], [-70, -110], [-46, -8]], '#8b6bf5'); poly(g, [[-120, -16], [-170, -86], [-196, -86], [-160, -12]], '#b4ec3f'); for (let i = 0; i < 9; i++) disc(g, -90 + i * 24, -6, 5, '#26415a'); g.restore()
  }),
  G((g, w, h) => { // reels
    g.fillStyle = grad(g, 0, 0, w, h, '#6237dc', '#ee3e69', '#ffb03a'); g.fillRect(0, 0, w, h); rr(g, 110, 70, 260, 500, 42, '#121214'); rr(g, 124, 84, 232, 472, 32, '#f6ecff'); g.save(); rr(g, 124, 84, 232, 472, 32); g.clip(); g.fillStyle = grad(g, 0, 84, 0, 556, '#ffd6e2', '#b79bff'); g.fillRect(124, 84, 232, 472); disc(g, 200, 470, 130, '#6237dc55'); g.restore(); poly(g, [[206, 268], [206, 372], [292, 320]], '#fff'); rr(g, 144, 500, 130, 14, 7, '#fff'); rr(g, 144, 524, 90, 12, 6, '#ffffffaa');[[330, 400], [330, 446], [330, 492]].forEach(([x, y], i) => disc(g, x, y, 14, ['#ee3e69', '#fff', '#fff'][i]))
  }),
  G((g, w, h) => { // edit timeline
    g.fillStyle = '#16142a'; g.fillRect(0, 0, w, h); rr(g, 40, 50, 400, 225, 14); g.save(); g.clip(); g.fillStyle = grad(g, 40, 50, 440, 275, '#ffb45e', '#ee3e69', '#2b1690'); g.fillRect(40, 50, 400, 225); poly(g, [[40, 275], [160, 160], [240, 230], [320, 130], [440, 275]], '#120c20cc'); g.fillStyle = '#000'; g.fillRect(40, 50, 400, 26); g.fillRect(40, 249, 400, 26); g.restore(); seed = 4
    const C = ['#6237dc', '#ee3e69', '#58bfd4', '#e8b63a', '#b4ec3f']; for (let r = 0; r < 5; r++) { let x = 40; while (x < 420) { const q = 40 + rnd() * 110; rr(g, x, 330 + r * 52, Math.min(q, 440 - x), 40, 7, C[(r + (x | 0)) % 5]); x += q + 6 } } line(g, [[250, 306], [250, 600]], '#fff', 4); poly(g, [[236, 296], [264, 296], [250, 316]], '#fff')
  }),
  G((g, w, h) => { // grading wheels
    g.fillStyle = '#1b1b22'; g.fillRect(0, 0, w, h);[[150, 150], [330, 150], [240, 320]].forEach(([x, y], k) => { const q = g.createConicGradient(0, x, y);['#f33', '#ff3', '#3f3', '#3ff', '#33f', '#f3f', '#f33'].forEach((c, i) => q.addColorStop(i / 6, c)); disc(g, x, y, 84, q); const r = g.createRadialGradient(x, y, 0, x, y, 78); r.addColorStop(0, '#8d8d96'); r.addColorStop(1, '#8d8d9600'); disc(g, x, y, 78, r); disc(g, x + [18, -22, 8][k], y + [-14, 10, 24][k], 9, '#fff') })
    line(g, [[50, 590], [140, 540], [240, 480], [330, 450], [430, 430]], '#b4ec3f', 6); line(g, [[50, 590], [180, 570], [300, 500], [430, 430]], '#58bfd4', 5); line(g, [[50, 590], [120, 500], [260, 455], [430, 430]], '#ee3e69', 5)
  }),
  G((g, w, h) => { // aperture
    g.fillStyle = '#b4ec3f'; g.fillRect(0, 0, w, h); disc(g, 240, 320, 190, '#17171a'); disc(g, 240, 320, 160, '#2a2a31'); g.save(); g.translate(240, 320); for (let i = 0; i < 7; i++) { g.rotate(Math.PI * 2 / 7); poly(g, [[-62, -52], [150, -64], [60, -148], [-40, -140]], i % 2 ? '#3b3b45' : '#4a4a56') } g.restore(); disc(g, 240, 320, 62, '#6237dc'); disc(g, 218, 298, 16, '#ffffffcc'); text(g, 'f/1.8', 240, 580, 40, '#17171a', { a: 'center', mono: 1 })
  }),
  G((g, w, h) => { // viewfinder
    g.fillStyle = grad(g, 0, 0, 0, h, '#263b52', '#e88f5a'); g.fillRect(0, 0, w, h); poly(g, [[0, 470], [110, 360], [210, 450], [320, 320], [480, 480], [480, 640], [0, 640]], '#15202e'); disc(g, 320, 220, 46, '#ffe0ae'); const c = '#fff';[[40, 60, 1, 1], [440, 60, -1, 1], [40, 580, 1, -1], [440, 580, -1, -1]].forEach(([x, y, a, b]) => line(g, [[x + a * 50, y], [x, y], [x, y + b * 50]], c, 6)); disc(g, 78, 104, 10, '#ff3b57'); text(g, 'REC', 98, 114, 28, c, { mono: 1 }); line(g, [[220, 320], [260, 320]], c, 3); line(g, [[240, 300], [240, 340]], c, 3)
  }),
  G((g, w, h) => { // social grid
    g.fillStyle = '#f4f1ea'; g.fillRect(0, 0, w, h); const C = ['#6237dc', '#b4ec3f', '#17171a', '#ee3e69', '#dcd5c9', '#58bfd4', '#e8b63a', '#17171a', '#6237dc', '#ee3e69', '#b4ec3f', '#58bfd4']; for (let i = 0; i < 12; i++) { const x = 36 + (i % 3) * 140, y = 42 + (i / 3 | 0) * 142; rr(g, x, y, 128, 130, 16, C[i]); const f = i % 5 === 1 ? '#17171a' : '#ffffffdd'; if (i % 3 === 0) spark(g, x + 64, y + 65, 38, f); else if (i % 3 === 1) disc(g, x + 64, y + 65, 30, f); else { rr(g, x + 26, y + 44, 76, 14, 7, f); rr(g, x + 26, y + 70, 50, 14, 7, f) } }
  }),
  G((g, w, h) => { // stage
    g.fillStyle = '#130f26'; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'screen';[[80, '#6237dc', 200], [240, '#ee3e69', 240], [400, '#58bfd4', 280]].forEach(([x, c, t]) => poly(g, [[x - 12, 40], [x + 12, 40], [t + 120, 520], [t - 120, 520]], c + 'bb')); g.globalCompositeOperation = 'source-over'; rr(g, 60, 500, 360, 24, 6, '#3b2f73'); rr(g, 214, 420, 52, 80, 8, '#e8b63a'); line(g, [[250, 420], [262, 396]], '#eee', 6); seed = 3; for (let i = 0; i < 16; i++) { const x = i * 32 + 6, y = 600 + rnd() * 24; disc(g, x, y, 24, '#0a0716'); rr(g, x - 28, y + 16, 56, 60, 20, '#0a0716'); if (i % 4 === 1) line(g, [[x + 16, y + 20], [x + 22, y - 44]], '#0a0716', 12) }
  }),
  G((g, w, h) => { // poster
    g.fillStyle = '#ee3e69'; g.fillRect(0, 0, w, h); disc(g, 330, 210, 150, '#e8b63a'); poly(g, [[40, 420], [200, 160], [360, 420]], '#6237dc'); g.fillStyle = '#17171a'; g.fillRect(40, 440, 400, 12); text(g, 'MAKE', 36, 530, 92, '#fff'); text(g, 'NOISE', 36, 606, 92, '#b4ec3f'); for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) disc(g, 56 + x * 20, 60 + y * 20, 5, '#17171a')
  })
]
