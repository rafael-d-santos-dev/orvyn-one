import React from 'react';
import { ArrowUp } from 'lucide-react';

export const ProductStatementSection: React.FC = () => {
  return (
    <section
      id="statement"
      aria-labelledby="statement-heading"
      className="relative border-t border-white/[0.06] bg-[#0b0c0e] py-24 sm:py-32 lg:py-40"
    >
      <div className="mx-auto max-w-[1280px] px-6 sm:px-10 lg:px-14">
        <div className="mx-auto flex max-w-4xl flex-col items-center text-center">
          <div className="flex items-center gap-3 text-xs font-medium tracking-[0.22em] text-[#9ca3af]">
            <span className="font-display text-[#e11d2a] tabular-nums">05</span>
            <span className="h-px w-6 bg-white/15" aria-hidden="true" />
            <span className="uppercase">Product Statement</span>
          </div>

          <h2
            id="statement-heading"
            className="mt-6 font-display text-[clamp(2.25rem,4.6vw,4.35rem)] font-medium leading-[1.03] tracking-[-0.02em] text-[#f3f4f6] text-balance"
          >
            ENGINEERED TO BE DISTINCT.
          </h2>

          <p className="mt-6 max-w-[46ch] text-base leading-[1.7] text-[#a3aab6] sm:text-lg">
            A study in sculptural form, material contrast and precision-driven design.
          </p>

          <div className="mt-10">
            <a
              href="#design"
              className="inline-flex min-h-[44px] items-center justify-center gap-2.5 border border-white/20 bg-[#12141a] px-7 py-3 font-display text-xs font-medium tracking-[0.18em] text-[#f3f4f6] whitespace-nowrap shrink-0 transition-colors duration-200 hover:border-[#e11d2a] hover:bg-[#171a22] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e11d2a]"
            >
              <span>EXPLORE THE DESIGN</span>
              <ArrowUp className="h-3.5 w-3.5 text-[#e11d2a]" aria-hidden="true" />
            </a>
          </div>
        </div>

        {/* Cinematic Closing Studio Composition */}
        <div className="relative mx-auto mt-16 max-w-[1120px] sm:mt-20">
          <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#0b0c0e]">
            <img
              src="/renders/statement-profile.png"
              alt="ORVYN ONE full studio silhouette showing balanced headband arch, titanium yokes, and signature crimson arc"
              loading="lazy"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover object-center"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_78%_78%_at_50%_48%,transparent_56%,rgba(11,12,14,0.72)_86%,#0b0c0e_100%)]"
            />
          </div>
        </div>
      </div>
    </section>
  );
};

export default ProductStatementSection;
