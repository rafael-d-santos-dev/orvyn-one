import React from 'react';

const ARCHITECTURAL_PRINCIPLES = [
  {
    label: 'Monocoque Silhouette',
    detail: 'Continuous headband curvature flowing uninterrupted into sculpted earcups.',
  },
  {
    label: 'Material Contrast',
    detail: 'Matte graphite surfaces balanced against directional brushed titanium.',
  },
  {
    label: 'Restrained Signature',
    detail: 'Recessed dark shadow channels paired with a calibrated crimson optical arc.',
  },
] as const;

export const DesignPhilosophySection: React.FC = () => {
  return (
    <section
      id="design"
      aria-labelledby="design-heading"
      className="relative border-t border-white/[0.06] bg-[#0b0c0e] py-24 sm:py-32 lg:py-40"
    >
      <div className="mx-auto max-w-[1280px] px-6 sm:px-10 lg:px-14">
        <div className="grid grid-cols-1 items-center gap-14 lg:grid-cols-12 lg:gap-16">
          {/* Editorial Narrative Column */}
          <div className="lg:col-span-6">
            <div className="flex items-center gap-3 text-xs font-medium tracking-[0.22em] text-[#9ca3af]">
              <span className="font-display text-[#e11d2a] tabular-nums">02</span>
              <span className="h-px w-6 bg-white/15" aria-hidden="true" />
              <span className="uppercase">Design Philosophy</span>
            </div>

            <h2
              id="design-heading"
              className="mt-6 font-display text-[clamp(2.25rem,4.3vw,4rem)] font-medium leading-[1.03] tracking-[-0.02em] text-[#f3f4f6] text-balance"
            >
              SCULPTED WITH INTENT.
            </h2>

            <p className="mt-6 max-w-[44ch] text-base leading-[1.7] text-[#a3aab6] sm:text-lg">
              Every surface, transition and mechanical detail serves a purpose. ORVYN ONE brings
              precision engineering into a distinctive sculptural form.
            </p>

            {/* Unboxed Editorial Architecture List */}
            <dl className="mt-12 divide-y divide-white/[0.08] border-y border-white/[0.08]">
              {ARCHITECTURAL_PRINCIPLES.map((item) => (
                <div
                  key={item.label}
                  className="grid grid-cols-1 gap-1.5 py-4 sm:grid-cols-12 sm:items-baseline sm:gap-6"
                >
                  <dt className="font-display text-xs font-medium tracking-[0.14em] uppercase text-[#e5e7eb] sm:col-span-5">
                    {item.label}
                  </dt>
                  <dd className="text-sm leading-relaxed text-[#9ca3af] sm:col-span-7">
                    {item.detail}
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          {/* Product-Focused Studio Frame */}
          <div className="lg:col-span-6">
            <figure className="overflow-hidden border border-white/[0.07] bg-[#0d0f13]">
              <div className="relative aspect-[1000/1150] w-full bg-[#0b0c0e]">
                <img
                  src="/renders/design-silhouette.png"
                  alt="ORVYN ONE sculptural three-quarter profile showing continuous headband arch, brushed titanium yokes, and matte graphite earcups"
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover object-center"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0b0c0e]/45 via-transparent to-transparent"
                />
              </div>
              <figcaption className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 border-t border-white/[0.07] px-5 py-3.5 text-xs tracking-[0.12em] text-[#8d95a3]">
                <span className="whitespace-nowrap">ORVYN ONE</span>
                <span className="hidden text-[#6b7280] sm:inline" aria-hidden="true">
                  ·
                </span>
                <span className="whitespace-nowrap">Sculptural Profile</span>
                <span className="hidden text-[#6b7280] sm:inline" aria-hidden="true">
                  ·
                </span>
                <span className="whitespace-nowrap">01 Graphite</span>
              </figcaption>
            </figure>
          </div>
        </div>
      </div>
    </section>
  );
};

export default DesignPhilosophySection;
