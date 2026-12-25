import { projects } from '../data/content.js'
import { goTo, useStep } from '../lib/film.js'
import { Stage, Panel, Kicker, Tags } from './Stage.jsx'

export const Dots = ({ id, items, step }) => <div className="dots">{items.map((n, i) => <button key={n} aria-label={`Go to ${n}`} aria-current={i === step ? 'step' : undefined} onClick={() => goTo(id, i)} />)}</div>
export default function Work() {
  const step = useStep('work')
  return (
    <Stage id="work" label="Projects">
      <Panel id="work" from={.05} className="top"><Kicker>Selected work</Kicker><h2 className="h2">Things I’ve shipped.</h2></Panel>
      <Panel id="work" from={.4} className="side work">
        <div className="stack">
          {projects.map((p, i) => (
            <article key={p.name} className={i === step ? 'show' : ''}>
              <p className="count"><b>0{i + 1}</b> / 0{projects.length}</p>
              <h3>{p.name}</h3><p className="kind">{p.kind}</p><p className="body">{p.text}</p><Tags items={p.tags} />
            </article>
          ))}
        </div>
        <Dots id="work" items={projects.map((p) => p.name)} step={step} />
        {projects.some((p) => !p.image) && <p className="fine">Screens are illustrations, not screenshots.</p>}
      </Panel>
    </Stage>
  )
}
