/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useRef } from 'react';
import {
  OrvynStageFallback,
  OrvynStageProvider,
  useOrvynStage,
} from './components/OrvynOneViewer';
import { DesignPhilosophySection } from './components/DesignPhilosophySection';
import { SilenceSection } from './components/SilenceSection';
import { EngineeringDetailsSection } from './components/EngineeringDetailsSection';
import { FrequencySection } from './components/FrequencySection';
import { ProductStatementSection } from './components/ProductStatementSection';
import { SiteFooter } from './components/SiteFooter';

const HERO_SCROLL_HIDE_THRESHOLD_PX = 12;
const HERO_SCROLL_SHOW_THRESHOLD_PX = 2;

function AwakeningSection() {
  const { registerSlot, prefersReducedMotion } = useOrvynStage();
  const scrollCueRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = scrollCueRef.current;
    if (!el) return;

    let isHidden = window.scrollY > HERO_SCROLL_HIDE_THRESHOLD_PX;

    const applyCueVisibility = (hidden: boolean, immediate = false) => {
      el.style.transitionDuration = immediate || prefersReducedMotion ? '0ms' : '250ms';
      el.style.opacity = hidden ? '0' : '1';
      el.style.transform = hidden ? 'translate3d(0, -6px, 0)' : 'translate3d(0, 0, 0)';
      el.style.visibility = hidden ? 'hidden' : 'visible';
    };

    applyCueVisibility(isHidden, true);

    const onScroll = () => {
      const y = window.scrollY;
      const nextHidden = isHidden
        ? y > HERO_SCROLL_SHOW_THRESHOLD_PX
        : y > HERO_SCROLL_HIDE_THRESHOLD_PX;
      if (nextHidden !== isHidden) {
        isHidden = nextHidden;
        applyCueVisibility(isHidden);
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
    };
  }, [prefersReducedMotion]);

  return (
    <section
      id="awakening"
      data-scene="01"
      aria-labelledby="awakening-heading"
      className="relative h-[100dvh] min-h-[600px] w-full overflow-hidden bg-[var(--orvyn-black)]"
    >
      {/* Subtle Architectural Studio Backlight (keyed behind Hero silhouette for crisp obsidian separation) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_68%_60%_at_50%_48%,rgba(44,52,66,0.44)_0%,rgba(16,20,27,0.72)_48%,#08090B_100%)] lg:bg-[radial-gradient(ellipse_60%_64%_at_61%_49%,rgba(44,52,66,0.46)_0%,rgba(16,20,27,0.7)_48%,#08090B_100%)]"
      />

      {/* Persistent WebGL Stage Window Slot (bounded on mobile so outer zones scroll natively) */}
      <div
        ref={(el) => registerSlot('awakening', el)}
        data-stage-slot="awakening"
        className="absolute inset-x-0 top-[20dvh] h-[56dvh] md:inset-0 md:h-full"
      >
        <OrvynStageFallback />
      </div>

      {/* Scene 01 Campaign Typography Overlay (non-blocking over WebGL) */}
      <div className="pointer-events-none absolute left-5 right-5 top-7 z-20 sm:left-8 sm:right-auto sm:top-16 md:top-24 md:max-w-[300px] xl:max-w-[350px] lg:top-1/2 lg:-translate-y-1/2">
        <div className="orvyn-micro-label text-[11px] sm:text-xs">
          <span className="font-display text-[#E04A5B] tabular-nums">01</span>
          <span className="text-white/25" aria-hidden="true">
            /
          </span>
          <span>ORVYN ONE</span>
        </div>

        <h1
          id="awakening-heading"
          className="mt-1.5 font-display text-[clamp(1.375rem,5.4vw,3.15rem)] font-medium leading-[1.03] tracking-[-0.02em] text-[var(--orvyn-white)] sm:mt-4"
        >
          SILENCE, ENGINEERED.
        </h1>

        <p className="mt-1 font-display text-[11px] font-medium tracking-[0.18em] uppercase text-[var(--orvyn-silver)] sm:mt-3 sm:text-xs">
          ENTER YOUR OWN FREQUENCY.
        </p>
      </div>

      {/* Quiet Editorial Scroll Cue (offset to left editorial axis on desktop for clean silhouette clearance) */}
      <div
        ref={scrollCueRef}
        aria-hidden="true"
        className="pointer-events-none absolute bottom-5 left-1/2 z-20 flex -translate-x-1/2 flex-col items-center gap-2 transition-[opacity,transform,visibility] duration-[250ms] ease-out motion-reduce:transition-none sm:bottom-7 lg:bottom-8 lg:left-8 lg:translate-x-0 lg:items-start"
      >
        <span className="font-display text-[10px] font-medium tracking-[0.26em] uppercase text-[var(--orvyn-muted)]">
          Scroll
        </span>
        <span className="block h-5 w-px bg-gradient-to-b from-white/30 to-transparent lg:ml-0.5" />
      </div>
    </section>
  );
}

export default function App() {
  return (
    <OrvynStageProvider>
      <div className="min-h-screen w-full overflow-x-clip bg-[var(--orvyn-black)] text-[var(--orvyn-white)]">
        <main>
          {/* Scene 01: The Awakening */}
          <AwakeningSection />

          {/* Scene 02: The Object */}
          <DesignPhilosophySection />

          {/* Scene 03: The Silence */}
          <SilenceSection />

          {/* Scene 04: The Engineering */}
          <EngineeringDetailsSection />

          {/* Scene 05: Your Frequency */}
          <FrequencySection />

          {/* Scene 06: The Presence */}
          <ProductStatementSection />
        </main>

        {/* Unified Campaign Footer */}
        <SiteFooter />
      </div>
    </OrvynStageProvider>
  );
}
