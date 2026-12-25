// The scroll engine. Native scrolling moves a playhead `s` (in screens); this loop
// smooths it, fades each panel in and out, and hands the value to the 3D director.
import { useEffect, useState } from 'react'
import { byId, sections, stepAt, stepStart, total } from '../data/content.js'
import { clamp, smooth } from '../scene/math.js'

const reduce = matchMedia('(prefers-reduced-motion: reduce)')
export const film = { s: 0, unit: 1, active: 'hero', mode: 'day', steps: {}, director: null, pointer: { x: 0, y: 0, in: false } }
const subs = new Set(), emit = () => subs.forEach((f) => f())
const select = (get) => { const [v, set] = useState(get); useEffect(() => { const f = () => set(get()); subs.add(f); f(); return () => subs.delete(f) }, []); return v }
export const useActive = () => select(() => film.active)
export const useStep = (id) => select(() => film.steps[id] ?? 0)
export const useMode = () => select(() => film.mode)
export const useReady = () => select(() => !!film.director)
export const announce = emit

export function setMode(m) { film.mode = m; document.documentElement.dataset.mode = m; try { localStorage.setItem('mode', m) } catch { /* private mode */ } emit() }
export function goTo(id, step) {
  const sec = byId[id], s = step != null ? stepStart(sec, step) : id === 'hero' ? 0 : id === 'contact' ? total : sec.start + (sec.steps ? sec.len * .2 : .75)
  scrollTo({ top: s * film.unit, behavior: reduce.matches ? 'auto' : 'smooth' })
}

export function startFilm() {
  const probe = document.getElementById('unit'), panels = [...document.querySelectorAll('[data-from]')].map((el) => ({ el, a: +el.dataset.from, b: +el.dataset.to, v: -1 }))
  const head = document.getElementById('playhead'), fill = document.getElementById('playfill'), clock = document.getElementById('clock')
  let raf, last = performance.now(), slow = 0, dpr = 1, first = true
  const small = () => Math.min(innerWidth, innerHeight) < 700
  const measure = () => { film.unit = probe.offsetHeight || innerHeight; dpr = Math.min(devicePixelRatio || 1, small() ? 1.5 : 2); fit() }
  const fit = () => { const c = document.getElementById('scene'); film.director?.resize(c.clientWidth, c.clientHeight, dpr) }
  film.fit = fit
  const tick = (now) => {
    raf = requestAnimationFrame(tick)
    const gap = now - last, dt = Math.min(gap / 1000, .1); last = now
    const raw = clamp(scrollY / film.unit, 0, total); film.s = first || reduce.matches ? raw : film.s + (raw - film.s) * (1 - Math.exp(-dt * 7)); first = false
    const s = film.s
    for (const p of panels) {
      const i = p.a <= 0 ? 1 : smooth(p.a, p.a + .32, s), o = smooth(p.b - .32, p.b, s), v = i * (1 - o)
      if (Math.abs(v - p.v) < .002) continue
      p.v = v; p.el.style.setProperty('--v', v.toFixed(3)); p.el.style.setProperty('--d', (o - (1 - i)).toFixed(3)); p.el.classList.toggle('on', v > .5)
    }
    const x = s / total * 100; head.style.left = fill.style.width = x + '%'
    const f = Math.round(s / total * 60 * 24), z = (n) => String(n).padStart(2, '0'), c = `${z(f / 1440 | 0)}:${z((f / 24 | 0) % 60)}:${z(f % 24)}`; if (clock.textContent !== c) clock.textContent = c
    document.body.classList.toggle('dim', s > byId.build.start + .62)
    let dirty = false
    const act = sections.findLast((q) => s >= q.start - .1)?.id ?? 'hero'; if (act !== film.active) { film.active = act; dirty = true }
    for (const q of sections) if (q.steps) { const i = stepAt(q, s).i; if (i !== (film.steps[q.id] ?? 0)) { film.steps[q.id] = i; dirty = true } }
    if (dirty) emit()
    if (film.director) {
      film.director.frame({ s, t: now / 1000, dt, pointer: film.pointer, mode: film.mode, still: reduce.matches })
      if (gap > 30 && gap < 200) slow++; else slow = Math.max(0, slow - .5) // drop resolution on slow devices
      if (slow > 45 && dpr > .8) { dpr = Math.max(.75, dpr * .8); slow = 0; fit() }
    }
  }
  const move = (e) => { film.pointer.x = e.clientX / innerWidth * 2 - 1; film.pointer.y = e.clientY / innerHeight * 2 - 1; film.pointer.in = e.pointerType !== 'touch' }
  const focus = (e) => { const p = e.target.closest?.('[data-from]'), q = p && panels.find((k) => k.el === p); if (q && q.v < .5) { const id = p.closest('section')?.id; id && goTo(id) } }
  measure(); addEventListener('resize', measure); addEventListener('pointermove', move, { passive: true }); addEventListener('focusin', focus)
  raf = requestAnimationFrame(tick)
  return () => { cancelAnimationFrame(raf); removeEventListener('resize', measure); removeEventListener('pointermove', move); removeEventListener('focusin', focus) }
}
