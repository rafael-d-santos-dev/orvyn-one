import React from 'react';
import { OrvynBrandMark } from './OrvynBrandMark';

const FOOTER_LINKS = [
  { label: 'Design', href: '#design' },
  { label: 'Engineering', href: '#engineering' },
  { label: 'Product Statement', href: '#statement' },
] as const;

export const SiteFooter: React.FC = () => {
  return (
    <footer className="border-t border-white/10 bg-[#090a0c] py-14 sm:py-16">
      <div className="mx-auto max-w-[1280px] px-6 sm:px-10 lg:px-14">
        <div className="flex flex-col gap-10 md:flex-row md:items-end md:justify-between">
          {/* Brand Identity & Tagline */}
          <div>
            <a
              href="#hero"
              aria-label="ORVYN ONE — Return to 3D Hero"
              className="inline-flex min-h-[44px] items-center gap-3 text-[#f3f4f6] transition-opacity hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#e11d2a]"
            >
              <OrvynBrandMark className="h-5 w-5 text-[#e5e7eb]" />
              <span className="font-display text-base font-medium tracking-[0.26em] whitespace-nowrap">
                ORVYN
              </span>
            </a>
            <p className="mt-2 font-display text-xs font-medium tracking-[0.22em] text-[#8d95a3]">
              HEAR BEYOND FORM.
            </p>
          </div>

          {/* Anchor Navigation */}
          <nav aria-label="Footer navigation" className="flex flex-wrap items-center gap-x-8 gap-y-2">
            {FOOTER_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="inline-flex min-h-[44px] items-center text-sm font-medium text-[#a3aab6] whitespace-nowrap shrink-0 underline-offset-4 transition-colors hover:text-[#f3f4f6] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e11d2a]"
              >
                {link.label}
              </a>
            ))}
          </nav>
        </div>

        {/* Concept Disclosure & Copyright */}
        <div className="mt-10 flex flex-col gap-3 border-t border-white/[0.07] pt-6 text-xs leading-relaxed text-[#7c8493] sm:flex-row sm:items-center sm:justify-between">
          <p>
            Fictional product design concept created solely for interactive 3D and editorial portfolio demonstration.
          </p>
          <p className="text-[#8d95a3] sm:whitespace-nowrap">
            © 2026 ORVYN Concept Study. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
};

export default SiteFooter;
