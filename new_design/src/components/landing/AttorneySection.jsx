import { Link } from 'react-router-dom'

export default function AttorneySection() {
  return (
    <section className="scroll-mt-[calc(-1*clamp(24px,5vw,72px))] text-paper bg-midnight" id="attorneys">
      <div className="max-w-320 mx-auto px-[clamp(20px,4vw,32px)] pt-[clamp(56px,9vw,120px)] pb-[clamp(56px,9vw,112px)]">
        <div className="flex gap-16 flex-wrap items-center">
          <div className="flex-[1.3_1_min(520px,100%)] aspect-[16/9] rounded-[3px] relative overflow-hidden bg-midnight border border-midnight-line shadow-[0_40px_80px_-40px_rgba(0,0,0,.7)]"><video className="bgvid" src="/media/attorney-review.mp4" poster="/media/attorney-review.jpg" autoPlay muted loop playsInline aria-label="A patent drawing is marked up against claim element (b), then an infringement memorandum is reviewed, signed and sealed by an attorney"></video></div>
          <div className="flex-[1_1_min(440px,100%)] max-w-140">
            <h2 className="font-serif text-[clamp(32px,4.6vw,56px)] text-balance leading-[1.04] font-semibold">Built with Patent Attorneys</h2>
            <p className="mt-6 text-lg leading-[1.65] text-paper/85">Patent Gap AI has been developed in collaboration with experienced patent lawyers to ensure the platform reflects real-world legal workflows.</p>
            <p className="mt-4 text-[16px] leading-[1.65] text-paper/75">The system is designed to support attorneys in identifying potential infringement scenarios and structuring relevant technical evidence. By combining human legal expertise with AI-assisted analysis, the platform enables a more systematic approach to patent monitoring.</p>
            <blockquote className="mt-9 pt-0 pr-0 pb-0 pl-5 border-l-2 border-l-brass font-serif text-[30px] leading-[1.25] italic max-sm:text-[24px]">&#8220;The platform is designed as a tool for attorneys, not a replacement.&#8221;</blockquote>
          </div>
        </div>
        <div className="mt-22 grid grid-cols-3 max-[760px]:grid-cols-1 gap-6 border-t border-t-midnight-line pt-12">
          <div className="px-7 pt-7 pb-7.5 border border-midnight-line rounded-[3px] bg-midnight-grid/55">
            <svg width="32" height="32" viewBox="0 0 32 32" fill="none" stroke="#D2A249" strokeWidth="1.6" aria-hidden="true"><path d="M16 3l11 4v8c0 7-5 12-11 14C10 27 5 22 5 15V7z" /><path d="M11 16l3.5 3.5L21 13" /></svg>
            <h3 className="mt-4 font-serif text-[28px] font-semibold">Designed for Legal Workflows</h3>
            <p className="mt-2.5 text-sm leading-[1.65] text-midnight-text">Built from the ground up to fit how patent attorneys actually work, not a generic AI tool retrofitted for legal use.</p>
            <p className="mt-3.5 text-sm font-bold text-brass-light">Attorneys validate, interpret, and decide.</p>
          </div>
          <div className="px-7 pt-7 pb-7.5 border border-midnight-line rounded-[3px] bg-midnight-grid/55">
            <svg width="32" height="32" viewBox="0 0 32 32" fill="none" stroke="#D2A249" strokeWidth="1.6" aria-hidden="true"><path d="M26 16a10 10 0 1 1-3-7.1M26 5v5.5h-5.5" /><path d="M16 11v5l3.5 2.5" /></svg>
            <h3 className="mt-4 font-serif text-[28px] font-semibold">Iterative Development</h3>
            <p className="mt-2.5 text-sm leading-[1.65] text-midnight-text">Continuously refined based on practitioner feedback from active monitoring and enforcement engagements.</p>
          </div>
          <div className="px-7 pt-7 pb-7.5 border border-brass rounded-[3px] bg-brass/8">
            <span className="inline-block text-[12px] font-bold text-midnight bg-brass py-1 px-2.5 rounded-full">Active beta</span>
            <h3 className="mt-4 font-serif text-[28px] font-semibold">Built with Selected Partners</h3>
            <p className="mt-2.5 text-sm leading-[1.65] text-midnight-text">The platform is in active beta development with selected partners and continues to evolve based on real-world legal workflows and feedback.</p>
            <Link className="inline-block mt-3.5 text-[14px] font-bold text-brass-light border-b-[1.5px] border-b-brass pb-0.5" to="/contact">Become a partner</Link>
          </div>
        </div>
      </div>
    </section>
  )
}
