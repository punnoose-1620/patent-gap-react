/* Dark heading band with a background video, used at the top of the inner pages */
export default function PageHero({ title, text, points = [], video, poster }) {
  return (
    <div className="page-hero">
      <div className="page-hero-media" aria-hidden="true">
        <video className="bgvid" src={video} poster={poster} autoPlay muted loop playsInline />
        <div className="page-hero-shade" />
      </div>
      <div className="page-hero-inner">
        <h1>{title}</h1>
        <p className="page-hero-text">{text}</p>
        {points.length > 0 && (
          <ul className="page-hero-points">
            {points.map(item => (
              <li key={item}>
                <svg width="14" height="11" viewBox="0 0 14 11" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                  <path d="M1 5.5l4 4 8-8.500" />
                </svg>
                {item}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
