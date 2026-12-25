import { crafts } from '../data/content.js'
import { Stage, Panel, Kicker, Tags } from './Stage.jsx'
import Accordion from './Accordion.jsx'

export default function Build() {
  return (
    <Stage id="build" label="What I do">
      <Panel id="build" from={.05} className="top"><Kicker>What I do</Kicker><h2 className="mobile-h">Things I love building.</h2></Panel>
      <Panel id="build" from={.35} className="side"><Accordion id="build" items={crafts} render={(c) => <><p>{c.text}</p><Tags items={c.tags} /></>} /></Panel>
    </Stage>
  )
}
