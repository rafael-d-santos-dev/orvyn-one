import React from 'react';
import { ArrowUp } from 'lucide-react';
import { OrvynStageFallback, useOrvynStage } from './OrvynOneViewer';

export const ProductStatementSection: React.FC = () => {
  const { registerSlot } = useOrvynStage();

  return (
    <section
      id="presence"
      data-scene="06"
      aria-labelledby="presence-heading"
      className="relative flex min-h-[82dvh] w-full flex-col justify-between overflow-hidden border-t border-white/[0.06] bg-[var(--orvyn-black)] lg:h-[88dvh] lg:min-h-[600px] lg:max-h-[780px] lg:justify-center"
    >
      {/* Subtle Studio Rim Lighting */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_68%_62%_at_50%_54%,rgba(38,44,56,0.34)_0%,rgba(197,31,50,0.05)_42%,rgba(8,9,11,0.92)_74%,#08090B_100%)] lg:bg-[radial-gradient(ellipse_62%_68%_at_64%_48%,rgba(40,46,58,0.36)_0%,rgba(197,31,50,0.05)_38%,rgba(8,9,11,0.92)_72%,#08090B_100%)]"
      />

      {/* Atmospheric Fade into Footer */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-28 bg-gradient-to-b from-transparent via-[#08090B]/65 to-[#08090B] sm:h-36"
      />

      <div className="orvyn-container relative flex flex-1 flex-col justify-between py-14 sm:py-16 lg:static lg:flex-none lg:justify-center lg:py-0">
        {/* Closing Statement & Product Signature */}
        <div className="relative z-20 flex flex-col items-center text-center lg:max-w-[310px] xl:max-w-[360px] lg:items-start lg:text-left">
          <div className="orvyn-micro-label justify-center lg:justify-start">
            <span className="font-display text-[var(--orvyn-red)] tabular-nums">06</span>
            <span className="text-white/25" aria-hidden="true">
              /
            </span>
            <span>THE PRESENCE</span>
          </div>

          <h2
            id="presence-heading"
            className="mt-5 font-display text-[clamp(1.875rem,3.8vw,3.25rem)] font-medium leading-[1.03] tracking-[-0.02em] text-[var(--orvyn-white)]"
          >
            HEAR LESS.
            <br />
            FEEL MORE.
          </h2>

          <div className="mt-5 flex items-center gap-3">
            <span className="h-px w-6 bg-[var(--orvyn-red)]/85" aria-hidden="true" />
            <p className="font-display text-xs font-medium tracking-[0.28em] uppercase text-[var(--orvyn-silver)]">
              ORVYN ONE
            </p>
          </div>
        </div>

        {/* Persistent 3D Closing Stage Slot (bounded between copy & CTA on mobile, full-bleed on desktop) */}
        <div
          ref={(el) => registerSlot('presence', el)}
          data-stage-slot="presence"
          className="relative my-2 h-[42dvh] min-h-[250px] max-h-[340px] w-full lg:pointer-events-none lg:absolute lg:inset-0 lg:my-0 lg:h-full lg:max-h-none"
        >
          <OrvynStageFallback />
        </div>

        {/* Quiet, Recognizable Return-to-Finishes CTA */}
        <div className="relative z-20 flex justify-center lg:mt-9 lg:max-w-[310px] xl:max-w-[360px] lg:justify-start">
          <a
            href="#your-frequency"
            aria-label="Explore the finishes in Scene 05 Your Frequency"
            className="group inline-flex min-h-[44px] items-center justify-center gap-2.5 border border-white/20 bg-[#0E1014]/75 px-5 py-2.5 font-display text-[11px] font-medium tracking-[0.2em] uppercase text-[var(--orvyn-white)] whitespace-nowrap shrink-0 backdrop-blur-xs transition-colors duration-200 hover:border-[var(--orvyn-red)] hover:bg-[#171A20]/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--orvyn-red)]"
          >
            <span>EXPLORE THE FINISHES</span>
            <ArrowUp
              className="h-3.5 w-3.5 text-[var(--orvyn-red)] motion-safe:transition-transform motion-safe:duration-200 motion-safe:group-hover:-translate-y-0.5"
              aria-hidden="true"
            />
          </a>
        </div>
      </div>
    </section>
  );
};

export default ProductStatementSection;
