import { education } from '../data/content.js'
import { Stage, Panel, Kicker } from './Stage.jsx'
import Accordion from './Accordion.jsx'

const COLORS = ['#b9b1a3', '#6b43e6', '#a9e034']
export default function Education() {
  return (
    <Stage id="education" label="Education">
      <Panel id="education" from={.1} className="top"><Kicker>Education</Kicker><h2 className="h2">The learning journey.</h2></Panel>
      <Panel id="education" from={.3} className="side"><Accordion id="education" items={education.map((e, i) => ({ ...e, color: COLORS[i] }))} render={(e) => <><p>{e.place}</p>{e.note && <ul className="tags"><li>{e.note}</li></ul>}</>} /></Panel>
    </Stage>
  )
}
