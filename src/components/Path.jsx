import { path } from '../data/content.js'
import { useStep } from '../lib/film.js'
import { Stage, Panel, Kicker } from './Stage.jsx'
import { Dots } from './Work.jsx'

export default function Path() {
  const step = useStep('path')
  return (
    <Stage id="path" label="Experience">
      <Panel id="path" from={.05} className="top"><Kicker>The path</Kicker><h2 className="h2">Where I’ve been.</h2></Panel>
      <Panel id="path" from={.35} className="side path">
        <ol className="stack">
          {path.map((p, i) => (
            <li key={p.role} className={`glass ${i === step ? 'show' : ''}`} style={{ '--c': p.color }}>
              <p className="count"><i className="chip" />0{i + 1} / 0{path.length}</p>
              <h3>{p.role}</h3><p className="org">{p.org}<br />{p.when}</p>
              <ul>{p.points.map((t) => <li key={t}>{t}</li>)}</ul>
            </li>
          ))}
        </ol>
        <Dots id="path" items={path.map((p) => p.role)} step={step} />
      </Panel>
    </Stage>
  )
}
