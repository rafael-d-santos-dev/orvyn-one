import React from 'react';
import { useOrvynStage } from './OrvynOneViewer';

export const SilenceSection: React.FC = () => {
  const { registerSlot } = useOrvynStage();

  return (
    <section
      id="the-silence"
      data-scene="03"
      aria-labelledby="the-silence-heading"
      className="relative overflow-hidden bg-[var(--orvyn-black)] pt-[var(--orvyn-section-y)] pb-[clamp(3.5rem,7vh,5rem)] md:flex md:min-h-[100dvh] md:flex-col md:justify-center md:py-20"
    >
      {/* Desktop-only subtle silhouette stage slot (mobile & reduced-motion keep pure dark treatment) */}
      <div
        ref={(el) => registerSlot('the-silence', el)}
        data-stage-slot="the-silence"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 hidden md:block"
      />

      {/* Dark radial veil with soft vertical edge mask so stillness integrates seamlessly across 02/03 and 03/04 transitions */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[6] bg-[radial-gradient(ellipse_62%_58%_at_50%_50%,rgba(8,9,11,0.58)_0%,rgba(8,9,11,0.88)_65%,#08090B_100%)]"
        style={{
          maskImage:
            'linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.92) 20%, black 34%, black 56%, rgba(0,0,0,0.52) 76%, rgba(0,0,0,0.14) 90%, transparent 100%)',
          WebkitMaskImage:
            'linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.92) 20%, black 34%, black 56%, rgba(0,0,0,0.52) 76%, rgba(0,0,0,0.14) 90%, transparent 100%)',
        }}
      />

      <div className="orvyn-container relative z-20">
        <div className="mx-auto flex max-w-3xl flex-col items-center text-center">
          <div className="orvyn-micro-label justify-center">
            <span className="font-display text-[var(--orvyn-red)] tabular-nums">03</span>
            <span className="text-white/25" aria-hidden="true">
              /
            </span>
            <span>THE SILENCE</span>
          </div>

          <h2
            id="the-silence-heading"
            className="mt-8 font-display text-[length:var(--orvyn-text-display)] font-medium leading-[1.03] tracking-[-0.02em] text-[var(--orvyn-white)] text-balance"
          >
            STILLNESS AS FORM.
          </h2>

          {/* Static Architectural Horizon Rule & Restrained Crimson Point */}
          <div
            aria-hidden="true"
            className="my-10 flex w-full max-w-[420px] items-center justify-center gap-4 sm:my-12"
          >
            <span className="h-px flex-1 bg-white/[0.12]" />
            <span className="h-1.5 w-1.5 rounded-full bg-[var(--orvyn-red)]" />
            <span className="h-px flex-1 bg-white/[0.12]" />
          </div>

          <p className="max-w-[44ch] text-[length:var(--orvyn-text-body)] leading-[1.75] text-[var(--orvyn-silver)]">
            Before sound begins, there is architecture—quiet weight, balanced tension, and room to
            listen.
          </p>

          {/* Quiet Architectural Meridian Stem bridging Scene 03 into Scene 04 */}
          <div
            aria-hidden="true"
            className="mt-10 flex flex-col items-center sm:mt-12"
          >
            <span className="block h-12 w-px bg-gradient-to-b from-white/[0.16] via-[var(--orvyn-red)]/50 to-white/[0.1]" />
          </div>
        </div>
      </div>
    </section>
  );
};

export default SilenceSection;
