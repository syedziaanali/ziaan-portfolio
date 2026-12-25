import { tools } from '../data/content.js'
import { film } from '../lib/film.js'
import { Stage, Panel, Kicker } from './Stage.jsx'

export default function Tools() {
  const press = (i) => film.director?.highlightTools(i)
  return (
    <Stage id="tools" label="Tools and technologies">
      <Panel id="tools" from={.15} className="top"><Kicker>Tools & technologies</Kicker><h2 className="h2">What’s on my keyboard.</h2></Panel>
      <Panel id="tools" from={.35} className="groups">
        {tools.map((g, i) => (
          <div key={g.group} className="glass" style={{ '--c': g.color }} onPointerEnter={() => press(i)} onPointerLeave={() => press(null)}>
            <h3><i className="chip" />{g.group}</h3><p>{g.items.join(', ')}</p>
          </div>
        ))}
      </Panel>
    </Stage>
  )
}
