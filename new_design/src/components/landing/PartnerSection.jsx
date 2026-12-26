import { Link } from 'react-router-dom'

export default function PartnerSection() {
  return (
    <section className="text-paper bg-midnight flex flex-wrap border-t border-t-midnight-line" id="early-access">
      <div className="flex-[1_1_min(520px,100%)] min-h-140 max-[1040px]:min-h-115 max-sm:aspect-[5/4] max-sm:min-h-0 relative overflow-hidden bg-midnight"><video className="bgvid min-[601px]:max-[1040px]:object-contain min-[1500px]:object-contain" src="/media/contact-partner.mp4" poster="/media/contact-partner.jpg" autoPlay muted loop playsInline aria-label="A partner programme agreement is co-signed and sealed, then a weekly monitoring brief arrives and is stamped for attorney review"></video></div>
      <div className="flex-[1_1_min(520px,100%)] py-24 px-16 max-sm:px-6 max-sm:py-14 flex flex-col justify-center max-w-180">
        <h2 className="font-serif text-[clamp(32px,4.6vw,56px)] text-balance leading-[1.04] font-semibold">Help shape Patent Gap AI</h2>
        <p className="mt-6 text-lg leading-[1.65] text-paper/85">Patent Gap AI is currently being developed in collaboration with patent professionals and technology experts. We are gathering insights from patent attorneys, IP counsel, and enforcement professionals.</p>
        <div className="flex gap-4 flex-wrap mt-10">
          <Link className="btn-brass" to="/contact">Get in touch</Link>
          <Link className="btn-outline" to="/request-demo">Request a demo</Link>
        </div>
      </div>
    </section>
  )
}
