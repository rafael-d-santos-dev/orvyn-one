import React from 'react';
import { OrvynBrandMark } from './OrvynBrandMark';

const FOOTER_LINKS = [
  { label: '01 Awakening', href: '#awakening' },
  { label: '02 Object', href: '#the-object' },
  { label: '03 Silence', href: '#the-silence' },
  { label: '04 Engineering', href: '#engineering' },
  { label: '05 Frequency', href: '#your-frequency' },
  { label: '06 Presence', href: '#presence' },
] as const;

export const SiteFooter: React.FC = () => {
  return (
    <footer className="relative z-20 bg-gradient-to-b from-[#08090B] to-[#060709] pb-12 pt-10 sm:pb-14 sm:pt-12">
      {/* Tapered architectural hairline continuing softly out of THE PRESENCE */}
      <div
        aria-hidden="true"
        className="mx-auto mb-10 h-px w-full max-w-[var(--orvyn-container-max)] bg-gradient-to-r from-transparent via-white/[0.1] to-transparent sm:mb-12"
      />

      <div className="orvyn-container">
        <div className="flex flex-col gap-9 lg:flex-row lg:items-end lg:justify-between">
          {/* Brand Identity & Campaign Tagline */}
          <div>
            <a
              href="#awakening"
              aria-label="ORVYN ONE — Return to Scene 01 Awakening"
              className="inline-flex min-h-[44px] items-center gap-3 text-[var(--orvyn-white)] transition-opacity hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--orvyn-red)]"
            >
              <OrvynBrandMark className="h-5 w-5 text-[var(--orvyn-white)]" />
              <span className="font-display text-base font-medium tracking-[0.26em] whitespace-nowrap">
                ORVYN
              </span>
            </a>
            <p className="mt-1.5 font-display text-xs font-medium tracking-[0.22em] text-[var(--orvyn-muted)]">
              SILENCE, ENGINEERED.
            </p>
          </div>

          {/* Six-Scene Anchor Navigation */}
          <nav
            aria-label="Footer navigation"
            className="flex flex-wrap items-center gap-x-6 gap-y-1 sm:gap-x-7"
          >
            {FOOTER_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="inline-flex min-h-[44px] items-center text-xs font-medium tracking-[0.12em] uppercase text-[var(--orvyn-silver)] whitespace-nowrap shrink-0 underline-offset-4 transition-colors hover:text-[var(--orvyn-white)] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--orvyn-red)]"
              >
                {link.label}
              </a>
            ))}
          </nav>
        </div>

        {/* Concept Disclosure, Copyright & Author Signature */}
        <div className="mt-9 flex flex-col gap-3 border-t border-white/[0.06] pt-6 text-xs leading-relaxed text-[var(--orvyn-muted)] sm:flex-row sm:items-start sm:justify-between">
          <p className="max-w-[54ch]">
            Fictional product design concept created solely for interactive 3D and editorial portfolio demonstration.
          </p>
          <div className="flex flex-col items-start gap-0.5 sm:items-end sm:text-right sm:shrink-0">
            <p className="text-[var(--orvyn-silver)] sm:whitespace-nowrap">
              © 2026 ORVYN Concept Study. All rights reserved.
            </p>
            <p className="text-[var(--orvyn-muted)]">
              Created by{' '}
              <a
                href="https://github.com/rafael-d-santos-dev"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center text-[var(--orvyn-silver)] underline-offset-4 transition-colors hover:text-[var(--orvyn-white)] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--orvyn-red)]"
              >
                Rafael Douglas
              </a>
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default SiteFooter;
