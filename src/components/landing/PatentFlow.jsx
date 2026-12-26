import { useEffect, useRef } from 'react'

/* Landing page animation: one sample patent moves from document to report.
   Decorative only. It does not read or send any app data.
   Every frame is drawn from the clock `t`, so a step can be opened directly. */

const STEPS = ['Patent ingested', 'Claims extracted', 'Analysis running', 'Findings generated', 'Report ready']
const STARTS = [0, 2.8, 6.2, 10, 13.8] // second at which each step begins
const REST = [2.55, 5.85, 9.7, 13.4, 17.5] // frame shown when a step is opened while paused
const END = 19.5

export default function PatentFlow() {
  const rootRef = useRef(null)
  const svgRef = useRef(null)
  const playRef = useRef(null)
  const api = useRef({})

  useEffect(() => {
    const root = rootRef.current
    const svg = svgRef.current
    const play = playRef.current
    const q = s => svg.querySelector(s)
    const qa = s => [...svg.querySelectorAll(s)]
    const el = {
      patent: q('[data-patent]'), scan: q('[data-scan]'), hl: qa('[data-hl]'), chip: qa('[data-chip]'),
      engine: q('[data-engine]'), bar: q('[data-bar]'), pct: q('[data-pct]'), task: qa('[data-task]'),
      find: qa('[data-find]'), fhead: q('[data-fhead]'), findings: q('[data-findings]'), report: q('[data-report]'),
      row: qa('[data-row]'), count: qa('[data-count]'), exp: q('[data-export]'), link: qa('[data-link]'),
    }
    const btn = [...root.querySelectorAll('.pf-step')]
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let t = reduce ? REST[4] : 0
    let playing = !reduce
    let seen = false
    let last = 0
    let raf = 0
    let cur = -1
    let view = 1120

    const lin = (a, d) => Math.min(1, Math.max(0, (t - a) / d))
    const ease = (a, d) => 1 - Math.pow(1 - lin(a, d), 3)
    const set = (e, o, x = 0, y = 0) => {
      e.setAttribute('opacity', o.toFixed(3))
      e.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)})`)
    }

    function draw() {
      const out = 1 - lin(18.9, 0.6)
      set(el.patent, ease(0, 0.7) * (1 - 0.3 * ease(6.2, 0.8)) * out, 0, 26 * (1 - ease(0, 0.8)))
      let k = lin(0.8, 1.7)
      el.scan.setAttribute('transform', `translate(0 ${50 + 386 * k})`)
      el.scan.setAttribute('opacity', k > 0 && k < 1 ? 1 : 0)
      el.hl.forEach((e, n) => e.setAttribute('opacity', lin(2.6 + n * 0.1, 0.3)))
      el.chip.forEach((e, n) => {
        const a = ease(3.2 + n * 0.28, 0.75)
        set(e, a * (1 - lin(5.9 + n * 0.04, 0.25)), -230 * (1 - a))
      })
      set(el.engine, ease(6.2, 0.5) * (1 - lin(9.8, 0.3)), 0, 14 * (1 - ease(6.2, 0.6)))
      k = lin(6.7, 2.5)
      el.bar.setAttribute('width', 272 * k)
      el.pct.textContent = Math.round(k * 100) + '%'
      el.task.forEach((e, n) => {
        const s = 6.7 + n * 0.5
        e.setAttribute('opacity', 0.4 + 0.6 * lin(s, 0.2))
        e.querySelector('[data-tick]').setAttribute('opacity', lin(s + 0.45, 0.15))
      })
      el.findings.setAttribute('opacity', (1 - 0.3 * ease(13.8, 0.8)) * out)
      set(el.fhead, ease(10.1, 0.4))
      el.find.forEach((e, n) => {
        const a = ease(10.4 + n * 0.3, 0.55)
        set(e, a, 0, 16 * (1 - a))
      })
      k = ease(13.9, 0.8)
      set(el.report, k * out, -60 * (1 - k))
      el.count.forEach(e => { e.textContent = Math.round(+e.getAttribute('data-count') * lin(14.5, 0.7)) })
      el.row.forEach((e, n) => e.setAttribute('opacity', lin(14.7 + n * 0.18, 0.3)))
      el.exp.setAttribute('opacity', lin(15.8, 0.4))
      el.link.forEach((e, n) => {
        const s = n ? 13.5 : 2.9
        e.setAttribute('opacity', lin(s, 0.3) * out)
        const f = reduce ? 1 : ((((t - s) % 1.4) + 1.4) % 1.4) / 1.4
        e.querySelector('[data-dot]').setAttribute('transform', `translate(${54 * f} 0)`)
      })

      let i = 4
      while (i > 0 && t < STARTS[i]) i--
      if (i !== cur) {
        cur = i
        btn.forEach((b, n) => (n === i ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current')))
      }
      btn.forEach((b, n) => {
        const done = n < i ? 1 : n > i ? 0 : reduce ? 1 : lin(STARTS[n], (STARTS[n + 1] || END) - STARTS[n])
        b.lastChild.style.transform = `scaleX(${done})`
      })

      // small screens: the view follows the action instead of shrinking the text
      let x = 0
      if (view === 720) x = 20 + 360 * ease(13.7, 0.8)
      if (view === 360) x = 380 * ease(3, 0.8) + 380 * ease(13.8, 0.8)
      svg.setAttribute('viewBox', `${x.toFixed(1)} 0 ${view} 480`)
    }

    function loop(now) {
      raf = 0
      if (!playing || !seen) return
      t += Math.min(0.1, (now - last) / 1000)
      last = now
      if (t >= END) t = 0
      draw()
      raf = requestAnimationFrame(loop)
    }
    function run() {
      if (playing && seen && !raf) {
        last = performance.now()
        raf = requestAnimationFrame(loop)
      }
      play.textContent = playing ? 'Pause' : 'Play'
    }
    function size() {
      const w = root.clientWidth
      view = w < 600 ? 360 : w < 900 ? 720 : 1120
      draw()
    }

    api.current = {
      go: n => { t = playing ? STARTS[n] : REST[n]; draw(); run() },
      toggle: () => { playing = !playing; run() },
    }
    if (reduce) play.hidden = true
    window.addEventListener('resize', size)
    size()
    run()
    const io = new IntersectionObserver(e => { seen = e[e.length - 1].isIntersecting; run() }, { threshold: 0.25 })
    io.observe(svg)
    return () => {
      cancelAnimationFrame(raf)
      io.disconnect()
      window.removeEventListener('resize', size)
    }
  }, [])

  return (
    <div className="pf" ref={rootRef}>
      <div className="pf-head">
        <h3>Follow one patent from document to report</h3>
        <button type="button" className="pf-play" ref={playRef} onClick={() => api.current.toggle()}>Pause</button>
      </div>
      <div className="pf-stage bg-[linear-gradient(var(--color-midnight-grid)_1px,transparent_1px),linear-gradient(90deg,var(--color-midnight-grid)_1px,transparent_1px)] bg-size-[28px_28px]">
        <svg ref={svgRef} viewBox="0 0 1120 480" role="img" aria-label="A sample patent moves through Patent Gap AI: the document is ingested, its claims are extracted, the analysis engine runs, findings are rated by priority, and a report is compiled"><defs><linearGradient id="pf-scan" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#D2A249" stopOpacity="0" /><stop offset="1" stopColor="#D2A249" stopOpacity=".45" /></linearGradient></defs><g fill="none" stroke="#3A5280" strokeDasharray="4 5"><rect x="400" y="44" width="320" height="392" rx="4" /><rect x="800" y="44" width="280" height="392" rx="4" /></g>
        <g data-link="0"><path d="M330 240h54" stroke="#D2A249" strokeWidth="1.5" strokeDasharray="3 4" /><path d="M383 234.500l9 5.500-9 5.500z" fill="#D2A249" /><circle data-dot cx="330" cy="240" r="4.500" fill="#E7B864" /></g>
        <g data-link="1"><path d="M730 240h54" stroke="#D2A249" strokeWidth="1.5" strokeDasharray="3 4" /><path d="M783 234.500l9 5.500-9 5.500z" fill="#D2A249" /><circle data-dot cx="730" cy="240" r="4.500" fill="#E7B864" /></g>
        <g data-patent><rect x="48" y="52" width="280" height="392" fill="#000" opacity=".28" /><rect x="40" y="44" width="280" height="392" fill="#FBFAF7" /><rect x="40" y="44" width="280" height="6" fill="#B8862F" />
        <text x="180" y="78" fontFamily="Public Sans,Arial,sans-serif" fontSize="12" fontWeight="600" fill="#4A5568" textAnchor="middle">United States Patent</text><text x="180" y="104" fontFamily="Cormorant Garamond,Georgia,serif" fontSize="25" fontWeight="700" fill="#0C1A30" textAnchor="middle">US 11,234,567 B2</text><path d="M60 118h240" stroke="#CBD3DE" /><text x="60" y="142" fontFamily="Cormorant Garamond,Georgia,serif" fontSize="16" fontWeight="600" fill="#0C1A30" textAnchor="start" fontStyle="italic">What is claimed is:</text>
        <g data-hl="0"><rect x="56" y="156" width="248" height="28" fill="#F6E7C8" /><rect x="56" y="156" width="3" height="28" fill="#B8862F" /></g><text x="66" y="175" fontFamily="Cormorant Garamond,Georgia,serif" fontSize="16" fontWeight="700" fill="#8A6420" textAnchor="start">1.</text><text x="90" y="175" fontFamily="Cormorant Garamond,Georgia,serif" fontSize="16" fontWeight="600" fill="#0C1A30" textAnchor="start">Method: distributed inference</text>
        <g data-hl="1"><rect x="56" y="191" width="248" height="28" fill="#F6E7C8" /><rect x="56" y="191" width="3" height="28" fill="#B8862F" /></g><text x="66" y="210" fontFamily="Cormorant Garamond,Georgia,serif" fontSize="16" fontWeight="700" fill="#8A6420" textAnchor="start"></text><text x="90" y="210" fontFamily="Cormorant Garamond,Georgia,serif" fontSize="16" fontWeight="600" fill="#0C1A30" textAnchor="start">comprising a neural pipeline</text>
        <g data-hl="2"><rect x="56" y="226" width="248" height="28" fill="#F6E7C8" /><rect x="56" y="226" width="3" height="28" fill="#B8862F" /></g><text x="66" y="245" fontFamily="Cormorant Garamond,Georgia,serif" fontSize="16" fontWeight="700" fill="#8A6420" textAnchor="start">3.</text><text x="90" y="245" fontFamily="Cormorant Garamond,Georgia,serif" fontSize="16" fontWeight="600" fill="#0C1A30" textAnchor="start">Wherein the neural module</text>
        <g data-hl="3"><rect x="56" y="261" width="248" height="28" fill="#F6E7C8" /><rect x="56" y="261" width="3" height="28" fill="#B8862F" /></g><text x="66" y="280" fontFamily="Cormorant Garamond,Georgia,serif" fontSize="16" fontWeight="700" fill="#8A6420" textAnchor="start">7.</text><text x="90" y="280" fontFamily="Cormorant Garamond,Georgia,serif" fontSize="16" fontWeight="600" fill="#0C1A30" textAnchor="start">Training corpus, prior art refs</text>
        <g data-hl="4"><rect x="56" y="296" width="248" height="28" fill="#F6E7C8" /><rect x="56" y="296" width="3" height="28" fill="#B8862F" /></g><text x="66" y="315" fontFamily="Cormorant Garamond,Georgia,serif" fontSize="16" fontWeight="700" fill="#8A6420" textAnchor="start">12.</text><text x="90" y="315" fontFamily="Cormorant Garamond,Georgia,serif" fontSize="16" fontWeight="600" fill="#0C1A30" textAnchor="start">System: claim-element parser</text>
        <g data-hl="5"><rect x="56" y="331" width="248" height="28" fill="#F6E7C8" /><rect x="56" y="331" width="3" height="28" fill="#B8862F" /></g><text x="66" y="350" fontFamily="Cormorant Garamond,Georgia,serif" fontSize="16" fontWeight="700" fill="#8A6420" textAnchor="start"></text><text x="90" y="350" fontFamily="Cormorant Garamond,Georgia,serif" fontSize="16" fontWeight="600" fill="#0C1A30" textAnchor="start">configured to map elements</text>
        <g data-hl="6"><rect x="56" y="366" width="248" height="28" fill="#F6E7C8" /><rect x="56" y="366" width="3" height="28" fill="#B8862F" /></g><text x="66" y="385" fontFamily="Cormorant Garamond,Georgia,serif" fontSize="16" fontWeight="700" fill="#8A6420" textAnchor="start">15.</text><text x="90" y="385" fontFamily="Cormorant Garamond,Georgia,serif" fontSize="16" fontWeight="600" fill="#0C1A30" textAnchor="start">Prosecution history estoppel</text>
        <text x="180" y="422" fontFamily="Public Sans,Arial,sans-serif" fontSize="12" fontWeight="400" fill="#4A5568" textAnchor="middle">Patent Gap AI, USPTO-connected</text>
        <g data-scan opacity="0"><rect x="40" y="-34" width="280" height="34" fill="url(#pf-scan)" /><path d="M40 0h280" stroke="#B8862F" strokeWidth="2" /></g></g>
        <g data-chip="0" opacity="0"><rect x="400" y="52" width="320" height="66" rx="4" fill="#FBFAF7" /><circle cx="430" cy="85" r="16" fill="none" stroke="#B8862F" strokeWidth="1.500" /><text x="430" y="90.5" fontFamily="Cormorant Garamond,Georgia,serif" fontSize="17" fontWeight="700" fill="#8A6420" textAnchor="middle">1</text><text x="458" y="81" fontFamily="Public Sans,Arial,sans-serif" fontSize="12" fontWeight="400" fill="#4A5568" textAnchor="start">Claim 1</text><text x="458" y="101" fontFamily="Cormorant Garamond,Georgia,serif" fontSize="17" fontWeight="600" fill="#0C1A30" textAnchor="start">Distributed inference</text><rect x="662" y="63" width="46" height="22" rx="11" fill="#F6DEDC" /><text x="685.0" y="78.2" fontFamily="Public Sans,Arial,sans-serif" fontSize="12" fontWeight="700" fill="#9B2C2C" textAnchor="middle">High</text></g>
        <g data-chip="1" opacity="0"><rect x="400" y="129" width="320" height="66" rx="4" fill="#FBFAF7" /><circle cx="430" cy="162" r="16" fill="none" stroke="#B8862F" strokeWidth="1.500" /><text x="430" y="167.5" fontFamily="Cormorant Garamond,Georgia,serif" fontSize="17" fontWeight="700" fill="#8A6420" textAnchor="middle">3</text><text x="458" y="158" fontFamily="Public Sans,Arial,sans-serif" fontSize="12" fontWeight="400" fill="#4A5568" textAnchor="start">Claim 3</text><text x="458" y="178" fontFamily="Cormorant Garamond,Georgia,serif" fontSize="17" fontWeight="600" fill="#0C1A30" textAnchor="start">Neural module, weighted outputs</text><rect x="662" y="140" width="46" height="22" rx="11" fill="#F6DEDC" /><text x="685.0" y="155.2" fontFamily="Public Sans,Arial,sans-serif" fontSize="12" fontWeight="700" fill="#9B2C2C" textAnchor="middle">High</text></g>
        <g data-chip="2" opacity="0"><rect x="400" y="206" width="320" height="66" rx="4" fill="#FBFAF7" /><circle cx="430" cy="239" r="16" fill="none" stroke="#B8862F" strokeWidth="1.500" /><text x="430" y="244.5" fontFamily="Cormorant Garamond,Georgia,serif" fontSize="17" fontWeight="700" fill="#8A6420" textAnchor="middle">7</text><text x="458" y="235" fontFamily="Public Sans,Arial,sans-serif" fontSize="12" fontWeight="400" fill="#4A5568" textAnchor="start">Claim 7</text><text x="458" y="255" fontFamily="Cormorant Garamond,Georgia,serif" fontSize="17" fontWeight="600" fill="#0C1A30" textAnchor="start">Training corpus, prior art</text><rect x="636" y="217" width="72" height="22" rx="11" fill="#F6E7C8" /><text x="672.0" y="232.2" fontFamily="Public Sans,Arial,sans-serif" fontSize="12" fontWeight="700" fill="#6E4F14" textAnchor="middle">Moderate</text></g>
        <g data-chip="3" opacity="0"><rect x="400" y="283" width="320" height="66" rx="4" fill="#FBFAF7" /><circle cx="430" cy="316" r="16" fill="none" stroke="#B8862F" strokeWidth="1.500" /><text x="430" y="321.5" fontFamily="Cormorant Garamond,Georgia,serif" fontSize="17" fontWeight="700" fill="#8A6420" textAnchor="middle">12</text><text x="458" y="312" fontFamily="Public Sans,Arial,sans-serif" fontSize="12" fontWeight="400" fill="#4A5568" textAnchor="start">Claim 12</text><text x="458" y="332" fontFamily="Cormorant Garamond,Georgia,serif" fontSize="17" fontWeight="600" fill="#0C1A30" textAnchor="start">Claim-element parser system</text><rect x="666" y="294" width="42" height="22" rx="11" fill="#E3E8EF" /><text x="687.0" y="309.2" fontFamily="Public Sans,Arial,sans-serif" fontSize="12" fontWeight="700" fill="#3E4B60" textAnchor="middle">Low</text></g>
        <g data-chip="4" opacity="0"><rect x="400" y="360" width="320" height="66" rx="4" fill="#FBFAF7" /><circle cx="430" cy="393" r="16" fill="none" stroke="#B8862F" strokeWidth="1.500" /><text x="430" y="398.5" fontFamily="Cormorant Garamond,Georgia,serif" fontSize="17" fontWeight="700" fill="#8A6420" textAnchor="middle">15</text><text x="458" y="389" fontFamily="Public Sans,Arial,sans-serif" fontSize="12" fontWeight="400" fill="#4A5568" textAnchor="start">Claim 15</text><text x="458" y="409" fontFamily="Cormorant Garamond,Georgia,serif" fontSize="17" fontWeight="600" fill="#0C1A30" textAnchor="start">Prosecution history estoppel</text><rect x="662" y="371" width="46" height="22" rx="11" fill="#F6DEDC" /><text x="685.0" y="386.2" fontFamily="Public Sans,Arial,sans-serif" fontSize="12" fontWeight="700" fill="#9B2C2C" textAnchor="middle">High</text></g>
        <g data-engine opacity="0"><rect x="400" y="44" width="320" height="392" rx="4" fill="#16294A" stroke="#3A5280" /><text x="424" y="80" fontFamily="Cormorant Garamond,Georgia,serif" fontSize="24" fontWeight="600" fill="#F4F6F9" textAnchor="start">Analysis engine</text><rect x="424" y="98" width="272" height="6" rx="3" fill="#0C1A30" /><rect data-bar x="424" y="98" width="272" height="6" rx="3" fill="#D2A249" />
        <g data-task="0"><circle cx="430" cy="133" r="5" fill="#D2A249" /><text x="446" y="138" fontFamily="Public Sans,Arial,sans-serif" fontSize="14.5" fontWeight="400" fill="#F4F6F9" textAnchor="start">Parsing claim elements</text><path data-tick d="M682 133l4.500 4.500 8-9" fill="none" stroke="#E7B864" strokeWidth="2" /></g>
        <g data-task="1"><circle cx="430" cy="170" r="5" fill="#D2A249" /><text x="446" y="175" fontFamily="Public Sans,Arial,sans-serif" fontSize="14.5" fontWeight="400" fill="#F4F6F9" textAnchor="start">Checking prosecution file</text><path data-tick d="M682 170l4.500 4.500 8-9" fill="none" stroke="#E7B864" strokeWidth="2" /></g>
        <g data-task="2"><circle cx="430" cy="207" r="5" fill="#D2A249" /><text x="446" y="212" fontFamily="Public Sans,Arial,sans-serif" fontSize="14.5" fontWeight="400" fill="#F4F6F9" textAnchor="start">Infringement mapping</text><path data-tick d="M682 207l4.500 4.500 8-9" fill="none" stroke="#E7B864" strokeWidth="2" /></g>
        <g data-task="3"><circle cx="430" cy="244" r="5" fill="#D2A249" /><text x="446" y="249" fontFamily="Public Sans,Arial,sans-serif" fontSize="14.5" fontWeight="400" fill="#F4F6F9" textAnchor="start">Prior art correlation</text><path data-tick d="M682 244l4.500 4.500 8-9" fill="none" stroke="#E7B864" strokeWidth="2" /></g>
        <g data-task="4"><circle cx="430" cy="281" r="5" fill="#D2A249" /><text x="446" y="286" fontFamily="Public Sans,Arial,sans-serif" fontSize="14.5" fontWeight="400" fill="#F4F6F9" textAnchor="start">Similarity scoring</text><path data-tick d="M682 281l4.500 4.500 8-9" fill="none" stroke="#E7B864" strokeWidth="2" /></g>
        <path d="M424 318h272" stroke="#3A5280" /><text x="560" y="382" fontFamily="Cormorant Garamond,Georgia,serif" fontSize="56" fontWeight="600" fill="#E7B864" textAnchor="middle" data-pct>100%</text><text x="560" y="408" fontFamily="Public Sans,Arial,sans-serif" fontSize="13" fontWeight="400" fill="#C6CFDD" textAnchor="middle">of claims analyzed</text></g>
        <g data-findings><g data-fhead><rect x="400" y="44" width="320" height="44" rx="4" fill="#D2A249" /><text x="416" y="73" fontFamily="Cormorant Garamond,Georgia,serif" fontSize="21" fontWeight="700" fill="#0C1A30" textAnchor="start">Infringement analysis findings</text></g>
        <g data-find="0"><rect x="400" y="96" width="320" height="62" fill="#FBFAF7" /><rect x="400" y="96" width="4" height="62" fill="#9B2C2C" /><text x="416" y="123" fontFamily="Cormorant Garamond,Georgia,serif" fontSize="17.5" fontWeight="700" fill="#0C1A30" textAnchor="start">Written description failure</text><text x="416" y="143" fontFamily="Public Sans,Arial,sans-serif" fontSize="12.5" fontWeight="400" fill="#4A5568" textAnchor="start">§ 112(a)</text><rect x="664" y="116" width="46" height="22" rx="11" fill="#F6DEDC" /><text x="687.0" y="131.2" fontFamily="Public Sans,Arial,sans-serif" fontSize="12" fontWeight="700" fill="#9B2C2C" textAnchor="middle">High</text></g>
        <g data-find="1"><rect x="400" y="165" width="320" height="62" fill="#FBFAF7" /><rect x="400" y="165" width="4" height="62" fill="#9B2C2C" /><text x="416" y="192" fontFamily="Cormorant Garamond,Georgia,serif" fontSize="17.5" fontWeight="700" fill="#0C1A30" textAnchor="start">Prosecution estoppel</text><text x="416" y="212" fontFamily="Public Sans,Arial,sans-serif" fontSize="12.5" fontWeight="400" fill="#4A5568" textAnchor="start">Festo doctrine</text><rect x="664" y="185" width="46" height="22" rx="11" fill="#F6DEDC" /><text x="687.0" y="200.2" fontFamily="Public Sans,Arial,sans-serif" fontSize="12" fontWeight="700" fill="#9B2C2C" textAnchor="middle">High</text></g>
        <g data-find="2"><rect x="400" y="234" width="320" height="62" fill="#FBFAF7" /><rect x="400" y="234" width="4" height="62" fill="#B8862F" /><text x="416" y="261" fontFamily="Cormorant Garamond,Georgia,serif" fontSize="17.5" fontWeight="700" fill="#0C1A30" textAnchor="start">Prior art gap</text><text x="416" y="281" fontFamily="Public Sans,Arial,sans-serif" fontSize="12.5" fontWeight="400" fill="#4A5568" textAnchor="start">§ 103</text><rect x="638" y="254" width="72" height="22" rx="11" fill="#F6E7C8" /><text x="674.0" y="269.2" fontFamily="Public Sans,Arial,sans-serif" fontSize="12" fontWeight="700" fill="#6E4F14" textAnchor="middle">Moderate</text></g>
        <g data-find="3"><rect x="400" y="303" width="320" height="62" fill="#FBFAF7" /><rect x="400" y="303" width="4" height="62" fill="#0F4D33" /><text x="416" y="330" fontFamily="Cormorant Garamond,Georgia,serif" fontSize="17.5" fontWeight="700" fill="#0C1A30" textAnchor="start">Continuation window open</text><text x="416" y="350" fontFamily="Public Sans,Arial,sans-serif" fontSize="12.5" fontWeight="400" fill="#4A5568" textAnchor="start">Priority chain</text><rect x="624" y="335" width="86" height="22" rx="11" fill="#DCEBE3" /><text x="667.0" y="350.2" fontFamily="Public Sans,Arial,sans-serif" fontSize="12" fontWeight="700" fill="#0F4D33" textAnchor="middle">Opportunity</text></g>
        <g data-find="4"><rect x="400" y="372" width="320" height="62" fill="#FBFAF7" /><rect x="400" y="372" width="4" height="62" fill="#9B2C2C" /><text x="416" y="399" fontFamily="Cormorant Garamond,Georgia,serif" fontSize="17.5" fontWeight="700" fill="#0C1A30" textAnchor="start">IPR exposure score</text><text x="416" y="419" fontFamily="Public Sans,Arial,sans-serif" fontSize="12.5" fontWeight="400" fill="#4A5568" textAnchor="start">PTAB pattern</text><rect x="664" y="392" width="46" height="22" rx="11" fill="#F6DEDC" /><text x="687.0" y="407.2" fontFamily="Public Sans,Arial,sans-serif" fontSize="12" fontWeight="700" fill="#9B2C2C" textAnchor="middle">High</text></g>
        </g>
        <g data-report><rect x="808" y="52" width="280" height="392" fill="#000" opacity=".28" /><rect x="800" y="44" width="280" height="392" fill="#FBFAF7" /><rect x="800" y="44" width="280" height="6" fill="#B8862F" /><text x="940" y="76" fontFamily="Public Sans,Arial,sans-serif" fontSize="12" fontWeight="600" fill="#4A5568" textAnchor="middle">Patent Gap AI report</text><text x="940" y="101" fontFamily="Cormorant Garamond,Georgia,serif" fontSize="20" fontWeight="700" fill="#0C1A30" textAnchor="middle">US 11,234,567, claim analysis</text><path d="M820 114h240M820 176h240" stroke="#CBD3DE" />
        <text x="856" y="146" fontFamily="Cormorant Garamond,Georgia,serif" fontSize="32" fontWeight="700" fill="#0C1A30" textAnchor="middle" data-count="5">5</text><text x="856" y="165" fontFamily="Public Sans,Arial,sans-serif" fontSize="12" fontWeight="400" fill="#4A5568" textAnchor="middle">Gaps found</text>
        <text x="940" y="146" fontFamily="Cormorant Garamond,Georgia,serif" fontSize="32" fontWeight="700" fill="#9B2C2C" textAnchor="middle" data-count="3">3</text><text x="940" y="165" fontFamily="Public Sans,Arial,sans-serif" fontSize="12" fontWeight="400" fill="#4A5568" textAnchor="middle">High priority</text>
        <text x="1024" y="146" fontFamily="Cormorant Garamond,Georgia,serif" fontSize="32" fontWeight="700" fill="#0F4D33" textAnchor="middle" data-count="1">1</text><text x="1024" y="165" fontFamily="Public Sans,Arial,sans-serif" fontSize="12" fontWeight="400" fill="#4A5568" textAnchor="middle">Opportunity</text>
        <g data-row="0"><rect x="820" y="186" width="3" height="28" fill="#9B2C2C" /><text x="831" y="205" fontFamily="Cormorant Garamond,Georgia,serif" fontSize="15.5" fontWeight="600" fill="#0C1A30" textAnchor="start">Written description, § 112(a)</text><text x="1060" y="204.5" fontFamily="Public Sans,Arial,sans-serif" fontSize="12" fontWeight="700" fill="#9B2C2C" textAnchor="end">High</text></g>
        <g data-row="1"><rect x="820" y="225" width="3" height="28" fill="#9B2C2C" /><text x="831" y="244" fontFamily="Cormorant Garamond,Georgia,serif" fontSize="15.5" fontWeight="600" fill="#0C1A30" textAnchor="start">Prosecution estoppel (Festo)</text><text x="1060" y="243.5" fontFamily="Public Sans,Arial,sans-serif" fontSize="12" fontWeight="700" fill="#9B2C2C" textAnchor="end">High</text></g>
        <g data-row="2"><rect x="820" y="264" width="3" height="28" fill="#B8862F" /><text x="831" y="283" fontFamily="Cormorant Garamond,Georgia,serif" fontSize="15.5" fontWeight="600" fill="#0C1A30" textAnchor="start">Prior art gap, § 103</text><text x="1060" y="282.5" fontFamily="Public Sans,Arial,sans-serif" fontSize="12" fontWeight="700" fill="#6E4F14" textAnchor="end">Mod.</text></g>
        <g data-row="3"><rect x="820" y="303" width="3" height="28" fill="#0F4D33" /><text x="831" y="322" fontFamily="Cormorant Garamond,Georgia,serif" fontSize="15.5" fontWeight="600" fill="#0C1A30" textAnchor="start">Continuation window open</text><text x="1060" y="321.5" fontFamily="Public Sans,Arial,sans-serif" fontSize="12" fontWeight="700" fill="#0F4D33" textAnchor="end">Opp.</text></g>
        <g data-row="4"><rect x="820" y="342" width="3" height="28" fill="#9B2C2C" /><text x="831" y="361" fontFamily="Cormorant Garamond,Georgia,serif" fontSize="15.5" fontWeight="600" fill="#0C1A30" textAnchor="start">IPR exposure, PTAB pattern</text><text x="1060" y="360.5" fontFamily="Public Sans,Arial,sans-serif" fontSize="12" fontWeight="700" fill="#9B2C2C" textAnchor="end">High</text></g>
        <g data-export><rect x="820" y="388" width="240" height="34" rx="3" fill="#0C1A30" /><text x="940" y="409.5" fontFamily="Public Sans,Arial,sans-serif" fontSize="13" fontWeight="700" fill="#F4F6F9" textAnchor="middle">Export PDF, DOCX or JSON</text></g></g></svg>
      </div>
      <ol className="pf-steps">
        {STEPS.map((label, n) => (
          <li key={label}>
            <button type="button" className="pf-step" onClick={() => api.current.go(n)}>
              <span className="pf-n">{n + 1}</span>
              <span className="pf-l">{label}</span>
              <i />
            </button>
          </li>
        ))}
      </ol>
      <p className="pf-note">Sample data for illustration</p>
    </div>
  )
}
