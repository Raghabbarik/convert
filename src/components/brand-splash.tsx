'use client';

import React, { useEffect, useState } from 'react';
import { BrandLogo } from '@/components/brand-logo';
import { OnboardingSlides } from '@/components/onboarding-slides';
import { cn } from '@/lib/utils';

/**
 * Full-screen branded launch overlay rendered in SSR HTML and on Web / Android boot.
 * Shows the SmoothConvert brand logo + progress bar clearly on startup (even on instant
 * local Android WebView loads), then smoothly hands off to the 3-slide first-run
 * onboarding for new users or straight into the app for returning users.
 */
export function BrandSplash() {
  const [phase, setPhase] = useState<'visible' | 'fading' | 'done'>('visible');
  const [progress, setProgress] = useState<number>(18);
  const [showOnboarding, setShowOnboarding] = useState<boolean>(false);

  useEffect(() => {
    let needsOnboarding = false;
    try {
      needsOnboarding = localStorage.getItem('smoothconvert-onboarded') !== 'true';
    } catch {
      needsOnboarding = false;
    }

    if (needsOnboarding) {
      setShowOnboarding(true);
    }

    // Drive smooth deterministic fill so the loader is clearly visible on fast local APKs & Web
    const p1 = setTimeout(() => setProgress(52), 160);
    const p2 = setTimeout(() => setProgress(84), 520);
    const p3 = setTimeout(() => setProgress(100), 980);

    let doneTimer: ReturnType<typeof setTimeout> | undefined;
    const minVisibleMs = needsOnboarding ? 1200 : 1250;
    const fadeTimer = setTimeout(() => {
      setPhase('fading');
      doneTimer = setTimeout(() => {
        setPhase('done');
      }, 340);
    }, minVisibleMs);

    return () => {
      clearTimeout(p1);
      clearTimeout(p2);
      clearTimeout(p3);
      clearTimeout(fadeTimer);
      if (doneTimer) clearTimeout(doneTimer);
    };
  }, []);

  return (
    <>
      {showOnboarding && <OnboardingSlides onComplete={() => setShowOnboarding(false)} />}

      {phase !== 'done' && (
        <div
          role="status"
          aria-label="Loading SmoothConvert"
          className={cn(
            'fixed inset-0 z-[200] flex flex-col items-center justify-center bg-background select-none transition-all duration-300 ease-out',
            phase === 'fading' ? 'opacity-0 scale-[1.03] pointer-events-none' : 'opacity-100 scale-100'
          )}
        >
          {/* Subtle branded ambient glow */}
          <div
            aria-hidden="true"
            className="absolute w-64 h-64 rounded-full bg-primary/15 blur-3xl animate-pulse pointer-events-none"
          />

          {/* Centered SmoothConvert Brand Logo & Wordmark */}
          <div className="relative flex flex-col items-center gap-4 px-6">
            <div className="relative flex items-center justify-center animate-in zoom-in-95 duration-500">
              <BrandLogo
                size={88}
                className="w-[88px] h-[88px] rounded-[22px] shadow-xl shadow-primary/30"
              />
            </div>

            <div className="text-center space-y-1">
              <div className="font-extrabold text-2xl tracking-tight">
                <span className="text-foreground">Smooth</span>
                <span className="bg-clip-text text-transparent bg-gradient-to-r from-primary to-indigo-500">
                  Convert
                </span>
              </div>
              <p className="text-[11px] font-medium text-muted-foreground tracking-wide">
                All-in-One PDF &amp; File Studio
              </p>
            </div>

            {/* Smooth fill progress bar + subtle indeterminate sheen */}
            <div className="w-40 h-1.5 rounded-full bg-muted overflow-hidden mt-1 relative">
              <div
                style={{ width: `${progress}%` }}
                className="h-full rounded-full bg-gradient-to-r from-primary via-indigo-500 to-purple-500 transition-all duration-500 ease-out"
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
