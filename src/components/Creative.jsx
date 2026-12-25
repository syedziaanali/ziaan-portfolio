import { gallery } from '../data/content.js'
import { useStep } from '../lib/film.js'
import { Stage, Panel, Kicker } from './Stage.jsx'
import { Dots } from './Work.jsx'

export default function Creative() {
  const step = useStep('creative')
  return (
    <Stage id="creative" label="Digital creative work">
      <Panel id="creative" from={.05} className="top"><Kicker>Creative work</Kicker><h2 className="h2">Beyond the code.</h2></Panel>
      <Panel id="creative" from={.35} className="caption">
        <ul className="stack">{gallery.map(([n, t], i) => <li key={n} className={i === step ? 'show' : ''}><b>{n}</b><span>{t}</span></li>)}</ul>
        <Dots id="creative" items={gallery.map(([n]) => n)} step={step} />
        {gallery.some((g) => !g[2]) && <p className="fine">Illustrated placeholders. Real reels and photos go here.</p>}
      </Panel>
    </Stage>
  )
}
