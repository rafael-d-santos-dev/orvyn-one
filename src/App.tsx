/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { ArrowDown } from 'lucide-react';
import { OrvynOneViewer } from './components/OrvynOneViewer';
import { DesignPhilosophySection } from './components/DesignPhilosophySection';
import { EngineeringDetailsSection } from './components/EngineeringDetailsSection';
import { ProductStatementSection } from './components/ProductStatementSection';
import { SiteFooter } from './components/SiteFooter';

export default function App() {
  return (
    <div className="min-h-screen w-full overflow-x-clip bg-[#0b0c0e] text-[#f3f4f6]">
      <main>
        {/* Section 01: Frozen Approved 3D Hero */}
        <div id="hero" className="relative h-[100dvh] min-h-[600px] w-full">
          <OrvynOneViewer />

          {/* External Hero Scroll Navigation Indicator (outside protected OrvynOneViewer) */}
          <a
            href="#design"
            aria-label="Scroll to Design Philosophy"
            title="Explore Design Philosophy"
            className="group absolute bottom-[74px] right-4 z-20 inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-[#13151a]/90 text-[#d1d5db] transition-colors duration-200 hover:border-[#e11d2a]/70 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e11d2a] sm:bottom-6 sm:right-8 sm:w-auto sm:gap-2 sm:px-4"
          >
            <span className="hidden font-display text-[11px] font-medium tracking-[0.2em] uppercase sm:inline">
              Explore
            </span>
            <ArrowDown
              className="h-4 w-4 text-[#e11d2a] motion-safe:transition-transform motion-safe:duration-200 motion-safe:group-hover:translate-y-0.5"
              aria-hidden="true"
            />
          </a>
        </div>

        {/* Section 02: Design Philosophy */}
        <DesignPhilosophySection />

        {/* Section 03: Engineering Details */}
        <EngineeringDetailsSection />

        {/* Section 04: Architectural Slot Prepared for Future Dedicated Interactive 3D Section (No Second WebGL Context) */}
        <div id="experience" data-stage-slot="interactive-3d" aria-hidden="true" />

        {/* Section 05: Product Statement */}
        <ProductStatementSection />
      </main>

      {/* Section 06: Footer */}
      <SiteFooter />
    </div>
  );
}
