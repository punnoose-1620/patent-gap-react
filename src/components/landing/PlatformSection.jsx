export default function PlatformSection() {
  return (
    <section className="scroll-mt-[calc(-1*clamp(24px,3.4vw,44px))] bg-[linear-gradient(180deg,#EEF1F5_0%,#E3E8EF_100%)] text-midnight overflow-hidden" id="platform">
      <div className="max-w-320 mx-auto px-[clamp(20px,4vw,32px)] pt-[clamp(56px,7vw,88px)] pb-[clamp(56px,9vw,112px)]">
        <div className="max-w-250 mx-auto text-center">
          <h2 className="font-serif text-[clamp(30px,3.6vw,48px)] text-balance leading-[1.04] font-semibold">The Platform Behind Your Patent Protection</h2>
          <p className="mx-auto mt-4 max-w-160 text-lg leading-[1.6] text-slate">Patent claim language is precise, technical, and deliberately complex. Patent Gap AI reads claims the way attorneys do, and runs that analysis continuously across your entire portfolio.</p>
        </div>

        <div className="relative mx-auto mt-14 max-w-280">
          <div className="bg-white border border-frame rounded-[6px] overflow-hidden shadow-[0_60px_100px_-50px_rgba(12,26,48,.55),0_2px_0_rgba(255,255,255,.8)_inset]">
            <div className="h-10 bg-paper border-b border-b-cloud-dark flex items-center gap-2 py-0 px-4">
              <span className="size-2.75 rounded-full bg-frame"></span><span className="size-2.75 rounded-full bg-frame"></span><span className="size-2.75 rounded-full bg-frame"></span>
              <span className="ml-3.5 flex-1 max-w-90 h-6 rounded-xl bg-white border border-cloud-dark flex items-center py-0 px-3 text-[12px] text-slate">patentgap.ai/findings</span>
            </div>
            <div className="flex min-h-110">
              <div className="max-[1120px]:hidden flex-[0_0_170px] bg-midnight py-4.5 px-3 flex flex-col gap-1 text-xs text-midnight-text">
                <span className="flex items-center gap-2 px-1.5 pt-0 pb-3.5 font-serif text-lg font-semibold text-paper"><img className="size-5.5" src="/logo.png" alt="" />Patent Gap AI</span>
                <span className="py-2 px-2.5 rounded-[3px]">Dashboard</span>
                <span className="py-2 px-2.5 rounded-[3px]">Monitoring</span>
                <span className="py-2 px-2.5 rounded-[3px] bg-paper text-midnight font-semibold">Findings</span>
                <span className="py-2 px-2.5 rounded-[3px]">Claim matrix</span>
                <span className="py-2 px-2.5 rounded-[3px]">Reports</span>
              </div>
              <div className="flex-[1_1_420px] min-w-0 py-6 px-7 border-r border-r-cloud">
                <div className="flex justify-between items-baseline gap-3 flex-wrap">
                  <span className="font-serif text-[24px] font-semibold">Claim 1, element by element</span>
                  <span className="text-[12px] text-slate">Sample finding</span>
                </div>
                <div className="mt-4 flex flex-col">
                  <div className="grid grid-cols-[36px_minmax(0,1fr)_120px_22px] max-sm:grid-cols-[30px_minmax(0,1fr)_20px] gap-3 items-center py-2.75 px-0 border-b border-b-cloud text-[14px]"><span className="size-6.5 rounded-full border-[1.5px] border-bronze text-bronze-dark font-serif font-bold text-sm flex items-center justify-center">a</span><span className="font-serif text-[17px]">a housing with a latch bolt</span><span className="text-[12px] text-slate max-sm:hidden">Manual, p. 6</span><svg width="16" height="16" viewBox="0 0 16 16" aria-label="Met"><circle cx="8" cy="8" r="7" fill="#0C1A30" /></svg></div>
                  <div className="grid grid-cols-[36px_minmax(0,1fr)_120px_22px] max-sm:grid-cols-[30px_minmax(0,1fr)_20px] gap-3 items-center py-2.75 px-0 border-b border-b-cloud text-[14px]"><span className="size-6.5 rounded-full border-[1.5px] border-bronze text-bronze-dark font-serif font-bold text-sm flex items-center justify-center">b</span><span className="font-serif text-[17px]">a generator driven by the handle</span><span className="text-[12px] text-slate max-sm:hidden">Teardown, photo 4</span><svg width="16" height="16" viewBox="0 0 16 16" aria-label="Met"><circle cx="8" cy="8" r="7" fill="#0C1A30" /></svg></div>
                  <div className="grid grid-cols-[36px_minmax(0,1fr)_120px_22px] max-sm:grid-cols-[30px_minmax(0,1fr)_20px] gap-3 items-center py-2.75 px-0 border-b border-b-cloud text-[14px]"><span className="size-6.5 rounded-full border-[1.5px] border-bronze text-bronze-dark font-serif font-bold text-sm flex items-center justify-center">c</span><span className="font-serif text-[17px]">a storage capacitor</span><span className="text-[12px] text-slate max-sm:hidden">Teardown, photo 7</span><svg width="16" height="16" viewBox="0 0 16 16" aria-label="Met, lower confidence"><circle cx="8" cy="8" r="7" fill="#fff" stroke="#0C1A30" strokeWidth="1.4" /><path d="M8 8V1A7 7 0 1 1 1 8Z" fill="#0C1A30" /></svg></div>
                  <div className="grid grid-cols-[36px_minmax(0,1fr)_120px_22px] max-sm:grid-cols-[30px_minmax(0,1fr)_20px] gap-3 items-center py-2.75 px-2.5 my-0 -mx-2.5 bg-cream rounded-[3px] text-[14px]"><span className="size-6.5 rounded-full bg-bronze text-white font-serif font-bold text-sm flex items-center justify-center">d</span><span className="font-serif text-[17px]">a receiver powered <em>solely</em> by the capacitor</span><span className="text-[12px] text-bronze-dark font-semibold max-sm:hidden">Needs review</span><svg width="16" height="16" viewBox="0 0 16 16" aria-label="Not found"><circle cx="8" cy="8" r="7" fill="#fff" stroke="#9B2C2C" strokeWidth="1.4" /></svg></div>
                </div>
                <div className="mt-5 flex gap-2.5 flex-wrap items-center">
                  <span className="text-[12px] font-bold py-1.25 px-2.75 rounded-full bg-cream-dark text-bronze-deep">Similarity level: moderate</span>
                  <span className="text-[12px] text-slate">3 of 4 elements met, 4 sources cited</span>
                  <span className="ml-auto text-xs font-bold py-2.25 px-3.5 rounded-[3px] bg-midnight text-white">Send to attorney</span>
                </div>
              </div>
              <div className="max-[1120px]:hidden flex-[0_0_250px] py-5.5 px-5 bg-[#FBFCFD] flex flex-col gap-3">
                <span className="flex items-center gap-2 text-xs font-bold"><svg width="8" height="8" aria-hidden="true"><circle cx="4" cy="4" r="4" fill="#0F4D33" /></svg>Live monitoring</span>
                <div className="border border-cloud-dark rounded-[3px] p-3 bg-white"><span className="block text-[12px] text-slate">USPTO filings</span><span className="block mt-0.75 text-xs font-semibold">214 new publications checked</span></div>
                <div className="border border-cloud-dark rounded-[3px] p-3 bg-white"><span className="block text-[12px] text-slate">Espacenet</span><span className="block mt-0.75 text-xs font-semibold">2 family members updated</span></div>
                <div className="border border-brass rounded-[3px] p-3 bg-cream"><span className="block text-[12px] text-bronze-dark">Public product disclosures</span><span className="block mt-0.75 text-xs font-semibold">1 new overlap with claim 1</span></div>
                <span className="mt-auto text-[12px] text-slate">Sample data for illustration</span>
              </div>
            </div>
          </div>

          <div className="absolute -right-7 max-[1240px]:right-2 max-sm:static max-sm:mt-3.5 max-sm:w-auto -top-8.5 w-70 bg-midnight text-paper rounded-[5px] py-4 px-4.5 shadow-[0_30px_60px_-25px_rgba(12,26,48,.7)] flex gap-3 items-start" aria-hidden="true">
            <svg className="flex-none mt-px" width="22" height="22" viewBox="0 0 22 22"><path d="M4.5 15V10a6.5 6.5 0 0 1 13 0v5l2 2h-17zM9 19.5h4" fill="none" stroke="#D2A249" strokeWidth="1.6" /></svg>
            <span><span className="block text-[14px] font-bold">New overlap detected</span><span className="block mt-0.75 text-[12px] leading-[1.45] text-midnight-text">Product launch matched to claim 1, three elements met</span></span>
          </div>
          <div className="absolute -left-8 max-[1240px]:left-2 max-sm:static max-sm:mt-3.5 -bottom-7.5 bg-white border border-frame rounded-[5px] py-3.5 px-4.5 shadow-[0_30px_60px_-25px_rgba(12,26,48,.5)] flex gap-3 items-center" aria-hidden="true">
            <svg width="34" height="34" viewBox="0 0 34 34"><circle cx="17" cy="17" r="16" fill="#0C1A30" /><circle cx="17" cy="17" r="12.5" fill="none" stroke="#D2A249" strokeWidth="1" strokeDasharray="1.5 2" /><path d="M11.5 17.5l4 4 7.5-8" fill="none" stroke="#D2A249" strokeWidth="2.2" /></svg>
            <span><span className="block text-[14px] font-bold">Reviewed by attorney</span><span className="block mt-0.5 text-[12px] text-slate">Before any enforcement action</span></span>
          </div>
        </div>

        <div className="mt-24 grid grid-cols-3 max-[760px]:grid-cols-1 gap-10 border-t-2 border-t-midnight pt-9">
          <div>
            <svg width="34" height="34" viewBox="0 0 34 34" fill="none" stroke="#B8862F" strokeWidth="1.6" aria-hidden="true"><rect x="6" y="3" width="22" height="28" rx="1" /><path d="M11 11h12M11 16h12M11 21h8" /><path d="M8 11h0M8 16h0M8 21h0" strokeWidth="3" strokeLinecap="round" /></svg>
            <h3 className="mt-4 font-serif text-[28px] font-semibold">Reads claims like an attorney</h3>
            <p className="mt-2.5 text-[16px] leading-[1.65] text-slate">Language models trained on patent data break each claim into its elements and read them in context, not as keywords.</p>
          </div>
          <div>
            <svg width="34" height="34" viewBox="0 0 34 34" fill="none" stroke="#B8862F" strokeWidth="1.6" aria-hidden="true"><path d="M28 17a11 11 0 1 1-3.3-7.8M28 5v6h-6" /><path d="M17 11v6l4 3" /></svg>
            <h3 className="mt-4 font-serif text-[28px] font-semibold">Runs continuously</h3>
            <p className="mt-2.5 text-[16px] leading-[1.65] text-slate">USPTO filings, Espacenet and public product disclosures are scanned as they appear, across your entire portfolio.</p>
          </div>
          <div>
            <svg width="34" height="34" viewBox="0 0 34 34" fill="none" stroke="#B8862F" strokeWidth="1.6" aria-hidden="true"><circle cx="9" cy="9" r="4" /><circle cx="25" cy="17" r="4" /><circle cx="9" cy="25" r="4" /><path d="M13 9.8l8 5.4M13 24.2l8-5.4" /></svg>
            <h3 className="mt-4 font-serif text-[28px] font-semibold">Every finding traceable</h3>
            <p className="mt-2.5 text-[16px] leading-[1.65] text-slate">Each finding links to a specific claim, a specific source and a specific similarity level, structured for immediate legal review.</p>
          </div>
        </div>
      </div>
    </section>
  )
}
