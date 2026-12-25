import { useState } from 'react'
import { me } from '../data/content.js'
import { socials } from './Nav.jsx'
import { Stage, Panel, Kicker } from './Stage.jsx'

export default function Contact() {
  const [copied, set] = useState('')
  const copy = () => navigator.clipboard?.writeText(me.email).then(() => set('Copied'), () => set('Select the address above to copy')).finally(() => setTimeout(() => set(''), 2500))
  return (
    <Stage id="contact" label="Contact">
      <Panel id="contact" from={.2} className="contact">
        <Kicker>Let’s build something</Kicker>
        <h2 className="display sm">Have a project in mind?</h2>
        <p className="lead">Let’s turn your ideas into something meaningful.</p>
        <div className="flex flex-wrap gap-2.5"><a className="btn lime" href={`mailto:${me.email}`}>Email Me <i>→</i></a><button className="btn line" onClick={copy}>{copied || 'Copy address'}</button></div>
        <p className="direct"><a href={`mailto:${me.email}`}>{me.email}</a>{socials.map(([n, u]) => <a key={n} href={u} target="_blank" rel="noopener noreferrer">{n}</a>)}</p>
        <p className="copyright">© 2026 {me.name}</p>
      </Panel>
    </Stage>
  )
}
