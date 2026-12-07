import React from 'react';

interface EngineeringDetailItem {
  index: string;
  title: string;
  description: string;
  elements: string;
  image: string;
  alt: string;
}

const ENGINEERING_DETAILS: EngineeringDetailItem[] = [
  {
    index: '01',
    title: '01 — TITANIUM YOKES',
    description:
      'Sculpted brushed titanium forks diverge from a braced shoulder bridge, forming a clean V-shaped structural opening into stepped trunnion pivots.',
    elements: 'Chamfered Titanium Blades · Braced Cutout · Stepped Trunnion',
    image: '/renders/detail-yokes.png',
    alt: 'Close-up render of ORVYN ONE sculpted titanium yoke forks and V-shaped structural cutout',
  },
  {
    index: '02',
    title: '02 — PRECISION HINGES',
    description:
      'A stepped CNC-machined swivel gimbal connects cleanly to a chamfered telescopic slider blade, recessed dark friction collar, and flush fasteners.',
    elements: 'Swivel Gimbal Barrel · Detented Slider Blade · Diamond-Cut Collars',
    image: '/renders/detail-hinges.png',
    alt: 'Close-up render of ORVYN ONE precision machined hinge assembly and telescopic slider transition',
  },
  {
    index: '03',
    title: '03 — ACOUSTIC ARCHITECTURE',
    description:
      'Multi-layered earcup construction encloses a recessed phase ring and woven acoustic mesh beneath contoured black lambskin cushioning.',
    elements: 'Layered Monocoque Cup · Woven Acoustic Mesh · Lambskin Cushion',
    image: '/renders/detail-acoustic.png',
    alt: 'Close-up render of ORVYN ONE layered earcup interior, acoustic mesh chamber, and contoured cushion',
  },
  {
    index: '04',
    title: '04 — ORVYN SIGNATURE',
    description:
      'A stepped titanium outer bezel borders a deeply recessed dark shadow channel and ORVYN’s restrained crimson luminous arc along the lower quadrant.',
    elements: 'Titanium Shadow Channel · Restrained Crimson Arc · Etched Medallion',
    image: '/renders/detail-signature.png',
    alt: 'Close-up render of ORVYN ONE outer earcup shadow channel, restrained red luminous arc, and etched ORVYN wordmark',
  },
];

export const EngineeringDetailsSection: React.FC = () => {
  return (
    <section
      id="engineering"
      aria-labelledby="engineering-heading"
      className="relative border-t border-white/[0.06] bg-[#0b0c0e] py-20 sm:py-24 lg:py-32"
    >
      <div className="mx-auto max-w-[1280px] px-6 sm:px-10 lg:px-14">
        {/* Section Header */}
        <div className="max-w-3xl">
          <div className="flex items-center gap-3 text-xs font-medium tracking-[0.22em] text-[#9ca3af]">
            <span className="font-display text-[#e11d2a] tabular-nums">03</span>
            <span className="h-px w-6 bg-white/15" aria-hidden="true" />
            <span className="uppercase">Engineering Details</span>
          </div>

          <h2
            id="engineering-heading"
            className="mt-6 font-display text-[clamp(2rem,3.8vw,3.4rem)] font-medium leading-[1.06] tracking-[-0.02em] text-[#f3f4f6] text-balance"
          >
            PRECISION IN EVERY DETAIL.
          </h2>
        </div>

        {/* Alternating Editorial Sequence (No Repetitive Cards) */}
        <div className="mt-12 divide-y divide-white/[0.08] border-y border-white/[0.08] sm:mt-16">
          {ENGINEERING_DETAILS.map((item, idx) => {
            const flipDesktop = idx % 2 === 1;
            return (
              <article
                key={item.index}
                className="grid grid-cols-1 items-center gap-8 py-12 sm:gap-10 sm:py-14 lg:grid-cols-12 lg:gap-16 lg:py-16"
              >
                {/* Close-Up Studio Render (Always First on Mobile, Alternating on Desktop) */}
                <div
                  className={`lg:col-span-7 ${flipDesktop ? 'lg:order-2' : 'lg:order-1'}`}
                >
                  <div className="relative mx-auto aspect-[4/3] w-full max-w-[560px] overflow-hidden border border-white/[0.07] bg-[#0d0f13] lg:mx-0 lg:max-w-none">
                    <img
                      src={item.image}
                      alt={item.alt}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover object-center"
                    />
                  </div>
                </div>

                {/* Editorial Detail Copy */}
                <div
                  className={`lg:col-span-5 ${flipDesktop ? 'lg:order-1' : 'lg:order-2'}`}
                >
                  <div className="flex items-baseline gap-3">
                    <span
                      aria-hidden="true"
                      className="font-display text-sm font-medium tracking-[0.18em] text-[#e11d2a] tabular-nums"
                    >
                      {item.index}
                    </span>
                    <span className="h-px w-5 bg-white/15" aria-hidden="true" />
                  </div>

                  <h3 className="mt-4 font-display text-xl font-medium tracking-[0.06em] text-[#f3f4f6] sm:text-2xl">
                    {item.title}
                  </h3>

                  <p className="mt-4 max-w-[40ch] text-sm leading-[1.7] text-[#a3aab6] sm:text-base">
                    {item.description}
                  </p>

                  <p className="mt-7 border-t border-white/[0.07] pt-4 text-xs leading-relaxed tracking-[0.06em] text-[#7c8493]">
                    {item.elements}
                  </p>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default EngineeringDetailsSection;
