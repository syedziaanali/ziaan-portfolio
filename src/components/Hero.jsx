import { me } from '../data/content.js'
import { goTo } from '../lib/film.js'
import { Stage, Panel } from './Stage.jsx'

const go = (id) => (e) => { e.preventDefault(); goTo(id) }
export default function Hero() {
  return (
    <Stage id="hero" label="Introduction">
      <Panel id="hero" from={0} to={.95} className="hero-panel">
        <p className="note" aria-hidden="true"><span>That’s me.</span> The other one’s my avatar.<svg viewBox="0 0 90 60" fill="none"><path d="M84 6C74 34 46 48 10 46M10 46l15-12M10 46l17 9" /></svg></p>
        <h1 className="display">{['I build.', 'I create.', 'I innovate.'].map((l, i) => <span key={l} className="slice" style={{ '--i': i }}><span>{l}</span></span>)}</h1>
        <div className="hero-side">
          <p>From developing intelligent web applications and AI-powered solutions to creating digital experiences, visual stories, and brands. I bring technology and creativity together.</p>
          <div className="flex flex-wrap gap-2.5"><a className="btn dark" href="#work" onClick={go('work')}>Explore My Work <i>↓</i></a><a className="btn line" href="#contact" onClick={go('contact')}>Let’s Connect</a></div>
        </div>
      </Panel>
      <Panel id="hero" from={1.2} to={2.45} className="name-panel"><p className="kicker">{me.name}</p><p className="roles">{me.roles.join(' · ')}</p></Panel>
    </Stage>
  )
}
