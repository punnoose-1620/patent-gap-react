export default function OpportunitySection() {
  return (
    <section className="scroll-mt-[calc(-1*clamp(24px,5vw,72px))] bg-cloud text-midnight" id="opportunity">
      <div className="max-w-320 mx-auto px-[clamp(20px,4vw,32px)] pt-[clamp(56px,9vw,120px)] pb-[clamp(56px,9vw,112px)]">
        <div className="flex justify-between items-end gap-10 flex-wrap">
          <h2 className="max-w-150 font-serif text-[clamp(32px,4.6vw,56px)] text-balance leading-[1.02] font-semibold">The Opportunity in Patent Monitoring</h2>
          <p className="max-w-125 text-lg leading-[1.65] text-slate">Most patent portfolios go unmonitored between filing and litigation. Identifying infringement stays manual, slow, and expensive, consuming attorney hours that should go toward enforcement, not research.</p>
        </div>

        <figure className="mt-16" aria-label="Timeline from filing to litigation, with the unmonitored years highlighted">
          <div className="grid grid-cols-[1fr_3fr_1fr] items-end text-[14px] font-semibold">
            <span>Filing</span>
            <span className="max-sm:px-1 text-center text-bronze-dark">The patent gap: years of unmonitored products and filings</span>
            <span className="text-right">Litigation</span>
          </div>
          <div className="mt-4 grid grid-cols-[1fr_3fr_1fr] items-center">
            <div className="h-1 bg-midnight relative"><span className="absolute left-0 -top-2 size-5 rounded-full bg-midnight"></span></div>
            <div className="max-sm:h-auto max-sm:min-h-14 max-sm:py-2.5 max-sm:text-[17px] max-sm:leading-[1.2] h-14 bg-[repeating-linear-gradient(135deg,#F6E7C8_0_10px,#FBF3E2_10px_20px)] border-t-2 border-t-bronze border-b-2 border-b-bronze flex items-center justify-center font-serif text-[24px] font-semibold text-midnight text-center py-0 px-3">Patent Gap AI watches here, continuously</div>
            <div className="h-1 bg-midnight relative"><span className="absolute right-0 -top-2 size-5 rounded-full bg-crimson"></span></div>
          </div>
        </figure>

        <div className="mt-20 grid grid-cols-3 max-[960px]:grid-cols-1 gap-6 items-stretch">
          <div className="bg-white border border-frame rounded-[3px] py-8 px-7.5">
            <svg width="40" height="40" viewBox="0 0 40 40" fill="none" stroke="#B8862F" strokeWidth="1.6" aria-hidden="true"><rect x="7" y="4" width="22" height="30" rx="1" /><path d="M12 12h12M12 17h12M12 22h8" /><circle cx="29" cy="28" r="6" fill="#fff" /><path d="M33.5 32.5l4 4" /></svg>
            <h3 className="mt-4.5 font-serif text-[30px] font-semibold">Still Manual</h3>
            <p className="mt-2.5 text-[16px] leading-[1.65] text-slate">The infringement identification process remains largely manual: skilled attorney hours spent on work that scales poorly across large portfolios.</p>
          </div>
          <div className="bg-white border border-frame rounded-[3px] py-8 px-7.5">
            <svg width="40" height="40" viewBox="0 0 40 40" fill="none" stroke="#9B2C2C" strokeWidth="1.6" aria-hidden="true"><circle cx="20" cy="22" r="14" /><path d="M20 13v9l6 4M15 3h10M20 3v5" /></svg>
            <h3 className="mt-4.5 font-serif text-[30px] font-semibold">Too Late</h3>
            <p className="mt-2.5 text-[16px] leading-[1.65] text-slate">Many patent holders discover infringement only after significant commercial damage has occurred, often years too late to act effectively.</p>
          </div>
          <blockquote className="bg-midnight text-paper rounded-[3px] py-8 px-7.5 flex flex-col justify-between gap-6">
            <p className="font-serif text-[28px] leading-[1.25] font-medium">By the time most patent holders discover infringement, the commercial damage is already done.</p>
            <p className="flex flex-col gap-1.5 text-sm text-brass-light font-semibold"><span>Revenue has been lost.</span><span>Leverage has been reduced.</span></p>
          </blockquote>
        </div>

        <div className="mt-16 bg-white border border-frame rounded-[3px] overflow-x-auto">
          <table className="w-full min-w-180 max-sm:min-w-0 border-collapse text-sm">
            <caption className="text-left px-7 pt-5.5 pb-1.5 font-serif text-[28px] font-semibold text-midnight">What changes with continuous monitoring</caption>
            <thead className="max-sm:hidden"><tr className="text-left text-xs text-slate border-b-2 border-b-midnight">
              <th className="py-3.5 px-7 font-semibold w-[24%]" scope="col"><span className="sr-only">Question</span></th>
              <th className="py-3.5 px-5 font-semibold w-[34%]" scope="col">Without monitoring</th>
              <th className="pt-3.5 pr-7 pb-3.5 pl-5 font-bold text-midnight w-[42%]" scope="col">With Patent Gap AI</th>
            </tr></thead>
            <tbody>
              <tr className="border-b border-b-cloud max-sm:grid max-sm:gap-1.5 max-sm:px-5 max-sm:py-3.5"><th className="py-4.5 px-7 text-left font-bold max-sm:p-0" scope="row">How infringement is found</th><td className="py-4.5 px-5 text-slate max-sm:bg-transparent max-sm:p-0 max-sm:before:mt-1.5 max-sm:before:block max-sm:before:text-xs max-sm:before:font-semibold max-sm:before:text-slate max-sm:before:content-[attr(data-l)]" data-l="Without monitoring">Manual searches, one patent at a time</td><td className="pt-4.5 pr-7 pb-4.5 pl-5 bg-cream max-sm:bg-transparent max-sm:p-0 max-sm:before:mt-1.5 max-sm:before:block max-sm:before:text-xs max-sm:before:font-semibold max-sm:before:text-slate max-sm:before:content-[attr(data-l)]" data-l="With Patent Gap AI">Claim-level AI analysis of public data, across the whole portfolio</td></tr>
              <tr className="border-b border-b-cloud max-sm:grid max-sm:gap-1.5 max-sm:px-5 max-sm:py-3.5"><th className="py-4.5 px-7 text-left font-bold max-sm:p-0" scope="row">When it is found</th><td className="py-4.5 px-5 text-slate max-sm:bg-transparent max-sm:p-0 max-sm:before:mt-1.5 max-sm:before:block max-sm:before:text-xs max-sm:before:font-semibold max-sm:before:text-slate max-sm:before:content-[attr(data-l)]" data-l="Without monitoring">Often years after the damage is done</td><td className="pt-4.5 pr-7 pb-4.5 pl-5 bg-cream max-sm:bg-transparent max-sm:p-0 max-sm:before:mt-1.5 max-sm:before:block max-sm:before:text-xs max-sm:before:font-semibold max-sm:before:text-slate max-sm:before:content-[attr(data-l)]" data-l="With Patent Gap AI">As new filings and product launches happen, not at the next quarterly review</td></tr>
              <tr className="border-b border-b-cloud max-sm:grid max-sm:gap-1.5 max-sm:px-5 max-sm:py-3.5"><th className="py-4.5 px-7 text-left font-bold max-sm:p-0" scope="row">Where attorney time goes</th><td className="py-4.5 px-5 text-slate max-sm:bg-transparent max-sm:p-0 max-sm:before:mt-1.5 max-sm:before:block max-sm:before:text-xs max-sm:before:font-semibold max-sm:before:text-slate max-sm:before:content-[attr(data-l)]" data-l="Without monitoring">Research</td><td className="pt-4.5 pr-7 pb-4.5 pl-5 bg-cream max-sm:bg-transparent max-sm:p-0 max-sm:before:mt-1.5 max-sm:before:block max-sm:before:text-xs max-sm:before:font-semibold max-sm:before:text-slate max-sm:before:content-[attr(data-l)]" data-l="With Patent Gap AI">Enforcement</td></tr>
              <tr className="max-sm:grid max-sm:gap-1.5 max-sm:px-5 max-sm:py-3.5"><th className="py-4.5 px-7 text-left font-bold max-sm:p-0" scope="row">What reaches the attorney</th><td className="py-4.5 px-5 text-slate max-sm:bg-transparent max-sm:p-0 max-sm:before:mt-1.5 max-sm:before:block max-sm:before:text-xs max-sm:before:font-semibold max-sm:before:text-slate max-sm:before:content-[attr(data-l)]" data-l="Without monitoring">Raw search results to sort through</td><td className="pt-4.5 pr-7 pb-4.5 pl-5 bg-cream max-sm:bg-transparent max-sm:p-0 max-sm:before:mt-1.5 max-sm:before:block max-sm:before:text-xs max-sm:before:font-semibold max-sm:before:text-slate max-sm:before:content-[attr(data-l)]" data-l="With Patent Gap AI">Attorney-ready findings, each traceable to a claim, a source and a similarity level</td></tr>
            </tbody>
          </table>
        </div>
      </div>
    </section>
  )
}
