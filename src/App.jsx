import { useEffect } from 'react'
import { startFilm, setMode, goTo } from './lib/film.js'
import { byId } from './data/content.js'
import Scene from './components/Scene.jsx'
import Backdrop from './components/Backdrop.jsx'
import Nav from './components/Nav.jsx'
import Timeline from './components/Timeline.jsx'
import Hero from './components/Hero.jsx'
import About from './components/About.jsx'
import Build from './components/Build.jsx'
import Work from './components/Work.jsx'
import Creative from './components/Creative.jsx'
import Path from './components/Path.jsx'
import Education from './components/Education.jsx'
import Tools from './components/Tools.jsx'
import Contact from './components/Contact.jsx'

export default function App() {
  useEffect(() => {
    let mode = 'day'; try { mode = localStorage.getItem('mode') || 'day' } catch { /* private mode */ }
    setMode(['day', 'dusk', 'night'].includes(mode) ? mode : 'day')
    const stop = startFilm(), id = location.hash.slice(1); if (byId[id] && id !== 'hero') goTo(id)
    return stop
  }, [])
  return (
    <>
      <div id="unit" aria-hidden="true" />
      <Backdrop />
      <Scene />
      <Nav />
      <main>
        <Hero /><About /><Build /><Work /><Creative /><Path /><Education /><Tools /><Contact />
      </main>
      <Timeline />
    </>
  )
}
