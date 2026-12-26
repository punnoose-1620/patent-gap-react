/* Side column list used on the contact, demo, register, sign in and forgot password pages.
   Each item is { title, desc } plus either an `icon` name from the list below or a number. */
const ICONS = {
  grid: 'M4 4h8v8H4zM16 4h8v8h-8zM4 16h8v8H4zM16 16h8v8h-8z',
  claim: 'M9 4H5v20h4M19 4h4v20h-4M10 10h8M10 14h8M10 18h5',
  report: 'M6 3h11l5 5v17H6zM17 3v5h5M10 13h8M10 17h8M10 21h5',
  bell: 'M6 19v-7a8 8 0 0 1 16 0v7l2 2.500H4zM11.500 25h5',
  mail: 'M3 6h22v16H3zM3 7l11 9 11-9',
  clock: 'M14 4a10 10 0 1 0 .01 0zM14 8v6l4 3',
  pin: 'M14 25s8-7.500 8-13.500a8 8 0 0 0-16 0C6 17.500 14 25 14 25zM14 8.500a3 3 0 1 0 .01 0z',
  screen: 'M3 5h22v14H3zM10 24h8M14 19v5',
  linkedin: 'M4 4h20v20H4zM9 12v7M9 8v.5M13 19v-7M13 15c0-4 6-4 6 0v4',
  lock: 'M6 12h16v12H6zM9 12V9a5 5 0 0 1 10 0v3M14 17v3',
  shield: 'M14 3l9 3v8c0 6-4 9-9 11-5-2-9-5-9-11V6zM10 14l3 3 5-6',
  add: 'M6 3h16v22H6zM14 9v10M9 14h10',
}

export default function InfoList({ items }) {
  return (
    <ul className="info-list">
      {items.map((item, i) => (
        <li key={item.title} className="info-item">
          {item.icon ? (
            <svg className="info-icon" width="28" height="28" viewBox="0 0 28 28" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
              <path d={ICONS[item.icon]} />
            </svg>
          ) : (
            <span className="info-num" aria-hidden="true">{i + 1}</span>
          )}
          <div>
            <h3>{item.title}</h3>
            <p>{item.desc}</p>
          </div>
        </li>
      ))}
    </ul>
  )
}
