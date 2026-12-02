'use client';

import React, { useEffect, useState } from 'react';
import { BrandLogo } from '@/components/brand-logo';
import { cn } from '@/lib/utils';

/**
 * Full-screen branded launch overlay rendered in SSR HTML and immediately
 * on Web / Capacitor Android boot so the app visibly loads inside the
 * SmoothConvert brand logo with a smooth fade-out once hydrated.
 */
export function BrandSplash() {
  const [phase, setPhase] = useState<'visible' | 'fading' | 'done'>('visible');

  useEffect(() => {
    let fadeTimer: ReturnType<typeof setTimeout> | undefined;
    let doneTimer: ReturnType<typeof setTimeout> | undefined;

    const startFadeOut = () => {
      fadeTimer = setTimeout(() => {
        setPhase('fading');
        doneTimer = setTimeout(() => {
          setPhase('done');
        }, 320);
      }, 450);
    };

    if (document.readyState === 'complete') {
      startFadeOut();
    } else {
      window.addEventListener('load', startFadeOut, { once: true });
      // Fallback safeguard in case a slow subresource delays window.load
      fadeTimer = setTimeout(() => {
        setPhase('fading');
        doneTimer = setTimeout(() => setPhase('done'), 320);
      }, 1400);
    }

    return () => {
      window.removeEventListener('load', startFadeOut);
      if (fadeTimer) clearTimeout(fadeTimer);
      if (doneTimer) clearTimeout(doneTimer);
    };
  }, []);

  if (phase === 'done') return null;

  return (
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
        className="absolute w-56 h-56 rounded-full bg-primary/15 blur-3xl animate-pulse pointer-events-none"
      />

      {/* Centered SmoothConvert Brand Logo & Wordmark */}
      <div className="relative flex flex-col items-center gap-4 px-6">
        <div className="relative flex items-center justify-center">
          <BrandLogo
            size={84}
            className="w-[84px] h-[84px] rounded-[20px] shadow-xl shadow-primary/30"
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

        {/* Sleek gliding brand progress indicator */}
        <div className="w-36 h-1 rounded-full bg-muted overflow-hidden mt-1">
          <div className="h-full w-1/2 rounded-full bg-gradient-to-r from-primary to-indigo-500 animate-sc-loader" />
        </div>
      </div>
    </div>
  );
}
