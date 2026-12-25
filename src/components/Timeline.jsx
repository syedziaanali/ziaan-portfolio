import { sections, total } from '../data/content.js'
import { goTo, setMode, useActive, useMode } from '../lib/film.js'

export default function Timeline() {
  const active = useActive(), mode = useMode(), n = sections.findIndex((s) => s.id === active)
  return (
    <footer className="timeline">
      <div className="clock" aria-hidden="true"><b id="clock">00:00:00</b><span>0{n + 1} {sections[n].label}</span></div>
      <nav className="rail" aria-label="Timeline">
        <i className="line" /><i className="fill" id="playfill" />
        {sections.map((s, i) => <a key={s.id} href={`#${s.id}`} aria-current={s.id === active ? 'true' : undefined} className={i < n ? 'past' : i === n ? 'now' : ''} style={{ left: `${s.start / total * 100}%` }} onClick={(e) => { e.preventDefault(); goTo(s.id) }}><span>{s.label}</span><i /></a>)}
        <i className="head" id="playhead" />
      </nav>
      <div className="modes" role="group" aria-label="Lighting">{['day', 'dusk', 'night'].map((m) => <button key={m} aria-pressed={mode === m} onClick={() => setMode(m)}>{m}</button>)}</div>
    </footer>
  )
}
