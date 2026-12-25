import { useEffect, useRef, useState } from 'react'
import { me, sections } from '../data/content.js'
import { goTo } from '../lib/film.js'
import PHOTO from '../assets/photo.webp?inline'

const NAMES = { hero: 'Start', about: 'About me', build: 'What I do', work: 'Projects', creative: 'Beyond the code', path: 'Experience', education: 'Education', tools: 'Tools', contact: 'Contact' }
export const socials = Object.entries(me.socials).filter(([, url]) => url)

export default function Nav() {
  const [open, setOpen] = useState(false), btn = useRef(null), box = useRef(null)
  useEffect(() => {
    if (!open) return
    const key = (e) => {
      if (e.key === 'Escape') { setOpen(false); btn.current.focus() }
      if (e.key === 'Tab') { const f = [btn.current, ...box.current.querySelectorAll('a,button')], i = f.indexOf(document.activeElement), n = (i + (e.shiftKey ? -1 : 1) + f.length) % f.length; e.preventDefault(); f[n].focus() }
    }
    addEventListener('keydown', key); return () => removeEventListener('keydown', key)
  }, [open])
  const go = (e, id) => { e.preventDefault(); setOpen(false); goTo(id) }
  return (
    <>
      <a className="skip" href="#about" onClick={(e) => go(e, 'about')}>Skip to content</a>
      <header className={`nav ${open ? 'on-menu' : ''}`}>
        <a href="#hero" onClick={(e) => go(e, 'hero')} className="mark" aria-label={`${me.name}, back to start`}>{me.initials}</a>
        <p className="nav-name">{me.name}</p>
        <button ref={btn} className="menu-btn" aria-expanded={open} aria-controls="menu" onClick={() => setOpen(!open)}><span>{open ? 'Close' : 'Menu'}</span><i className={open ? 'x' : ''} /></button>
      </header>
      <div id="menu" ref={box} className={`menu ${open ? 'open' : ''}`} inert={!open}>
        <nav aria-label="Sections"><ol>{sections.map((s) => <li key={s.id}><a href={`#${s.id}`} onClick={(e) => go(e, s.id)}>{NAMES[s.id]}</a></li>)}</ol></nav>
        <div className="menu-card">
          <img src={PHOTO} alt={`Portrait of ${me.name}`} width="120" height="160" />
          <div className="grid gap-1"><b>{me.name}</b><a href={`mailto:${me.email}`}>{me.email}</a><span className="flex flex-wrap gap-x-4">{socials.map(([n, u]) => <a key={n} href={u} target="_blank" rel="noopener noreferrer">{n}</a>)}</span></div>
        </div>
      </div>
    </>
  )
}
