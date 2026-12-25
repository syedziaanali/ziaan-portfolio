import { byId } from '../data/content.js'

// A section is as tall as its scene lasts; its stage stays pinned while the scene plays.
export function Stage({ id, label, children }) {
  const { start, len } = byId[id], last = id === 'contact'
  return (
    <section id={id} aria-label={label} className="relative" style={{ height: `calc(var(--unit) * ${len + 1})`, marginBottom: last ? 0 : 'calc(var(--unit) * -1)' }}>
      <div className="stage">{children}</div>
    </section>
  )
}
// Fades in after `from` and out before `to`, both in screens from the start of the section.
export function Panel({ id, from = .1, to = 0, className = '', as: Tag = 'div', children, ...rest }) {
  const { start, len } = byId[id]
  return <Tag data-from={id === 'hero' && from === 0 ? -1 : start + from} data-to={id === 'contact' ? 999 : start + (to || len - .12)} className={`panel ${className}`} {...rest}>{children}</Tag>
}
export const Kicker = ({ children }) => <p className="kicker">( {children} )</p>
export const Tags = ({ items }) => <ul className="tags">{items.map((t) => <li key={t}>{t}</li>)}</ul>
