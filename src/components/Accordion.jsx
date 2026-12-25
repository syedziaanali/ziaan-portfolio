import { goTo, useStep } from '../lib/film.js'

// A frosted list whose open row follows the scroll. Rows are buttons that jump to their moment.
export default function Accordion({ id, items, render }) {
  const step = useStep(id)
  return (
    <ol className="glass list">
      {items.map((it, i) => (
        <li key={it.name} className={i === step ? 'open' : ''} style={{ '--c': it.color }}>
          <h3><button onClick={() => goTo(id, i)} aria-current={i === step ? 'step' : undefined}><i className="chip" />{it.name}</button></h3>
          <div className="fold"><div>{render(it)}</div></div>
        </li>
      ))}
    </ol>
  )
}
