import { useEffect, useRef, useState } from 'react'
import { film, announce } from '../lib/film.js'
import { me } from '../data/content.js'

import PHOTO from '../assets/photo.webp?inline'

// The canvas sits between the oversized type and the readable text.
export default function Scene() {
  const ref = useRef(null), [state, set] = useState('loading')
  useEffect(() => {
    let off = false
    import('../scene/director.js').then((m) => m.createDirector(ref.current, PHOTO, { mobile: Math.min(innerWidth, innerHeight) < 700 }))
      .then((d) => { if (off) return; film.director = d; film.fit?.(); announce(); set('ready') })
      .catch((e) => { console.warn('3D scene unavailable, showing the simple version.', e); document.documentElement.classList.add('no3d'); set('off') })
    return () => { off = true }
  }, [])
  return (
    <>
      <canvas id="scene" ref={ref} className={state} aria-hidden="true" />
      <img className="photo-fallback" src={PHOTO} alt={`Portrait of ${me.name}`} />
    </>
  )
}
