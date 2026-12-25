import { useStep } from '../lib/film.js'
import { byId } from '../data/content.js'

const at = (id, a, b) => ({ 'data-from': byId[id].start + a, 'data-to': id === 'contact' ? 999 : byId[id].start + byId[id].len + b })

// Oversized type that lives behind the 3D character. Real headings are in the sections.
export default function Backdrop() {
  const work = useStep('work')
  return (
    <div className="backdrop" aria-hidden="true">
      <p className="giant panel" {...at('build', .1, -.15)}><span className="ghost">Things I<br />love building.</span></p>
      <p className="outline-no panel" {...at('work', .2, -.2)}>0{work + 1}</p>
      <p className="sayhi panel" {...at('contact', .15, 0)}>Say hi.</p>
    </div>
  )
}
