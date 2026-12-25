import { about } from '../data/content.js'
import { Stage, Panel, Kicker } from './Stage.jsx'

export default function About() {
  return (
    <Stage id="about" label="About me">
      <Panel id="about" from={.25} className="side about">
        <Kicker>About</Kicker>
        <h2 className="h2">{about.title}</h2>
        {about.body.map((p) => <p key={p} className="lead">{p}</p>)}
        <dl className="facts">{about.facts.map(([k, v]) => <div key={v}><dt>{v}</dt><dd>{k}</dd></div>)}</dl>
      </Panel>
    </Stage>
  )
}
