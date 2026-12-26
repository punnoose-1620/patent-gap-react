import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

// Background clips. One fades into the next every 4.5 seconds.
const CLIPS = [
  { video: '/media/clip-desk.mp4', poster: '/media/desk.jpg' },
  { video: '/media/clip-invention.mp4', poster: '/media/invention.jpg' },
  { video: '/media/clip-library.mp4', poster: '/media/library.jpg' },
]

export default function HeroSection() {
  const [clip, setClip] = useState(0)

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const timer = setInterval(() => setClip(c => (c + 1) % CLIPS.length), 4500)
    return () => clearInterval(timer)
  }, [])

  return (
    <section id="hero" className="relative flex min-h-svh flex-col overflow-hidden bg-midnight text-paper">
      <div className="absolute inset-0" aria-hidden="true">
        {CLIPS.map((c, i) => (
          <video
            key={c.video}
            className={`bgvid ${i === clip ? 'opacity-100' : 'opacity-0'}`}
            src={c.video}
            poster={c.poster}
            autoPlay muted loop playsInline
          />
        ))}
        <div className="absolute inset-0 bg-[linear-gradient(90deg,#0c1a30_0%,rgb(12_26_48/0.82)_50%,rgb(12_26_48/0.3)_100%)]" />
      </div>

      <div className="relative mx-auto flex w-full max-w-320 flex-1 items-center px-[clamp(20px,4vw,32px)] pt-42 pb-24 max-sm:pt-28 max-sm:pb-14">
        <div className="max-w-190">
          <p className="mb-7 flex items-center gap-3 text-sm font-medium text-brass">
            <span className="block h-px w-10 bg-brass" />
            Built with patent attorneys
          </p>
          <h1 className="font-serif text-[clamp(40px,6.4vw,88px)] leading-none font-semibold tracking-[-0.01em]">
            Detect Patent Infringement Before It Reaches Litigation
          </h1>
          <p className="mt-8 max-w-145 text-[19px] leading-[1.6] text-paper/85">
            Detect and document potential patent infringement using claim-level AI analysis on public
            data, and get attorney-ready findings in minutes, not months.
          </p>
          <div className="mt-11 flex flex-wrap gap-4">
            <Link to="/request-demo" className="btn-brass">Request demo</Link>
            <Link to="/contact" className="btn-outline">Contact us</Link>
          </div>
        </div>
      </div>
    </section>
  )
}
