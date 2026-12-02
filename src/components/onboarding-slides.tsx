'use client';

import React, { useRef, useState } from 'react';
import { BrandLogo } from '@/components/brand-logo';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface OnboardingSlidesProps {
  onComplete: () => void;
}

const SLIDES = [
  {
    id: 'studio',
    titleLine1: 'All-in-One PDF',
    titleLine2: '& File Studio',
    description:
      'Merge, split, compress, edit, sign, and convert PDFs or images cleanly in seconds.',
  },
  {
    id: 'scan-qr',
    titleLine1: 'Camera Scan &',
    titleLine2: 'Instant QR Share',
    description:
      'Scan physical documents into crisp PDFs or turn photos and PDFs into scannable QR codes.',
  },
  {
    id: 'privacy',
    titleLine1: '100% Private &',
    titleLine2: 'Ready Anywhere',
    description:
      'Your files process directly on your device with fast tools, smooth workflows, and light/dark themes.',
  },
] as const;

function SlideIllustration({ slideId }: { slideId: (typeof SLIDES)[number]['id'] }) {
  if (slideId === 'studio') {
    return (
      <svg viewBox="0 0 260 220" className="w-60 h-52 mx-auto" fill="none" aria-hidden="true">
        {/* Soft warm circular backdrop matching minimalist onboarding style */}
        <circle cx="130" cy="112" r="88" className="fill-primary/10 dark:fill-primary/15" />
        <circle cx="130" cy="112" r="68" className="fill-amber-400/15 dark:fill-amber-400/10" />
        {/* Back tilted document */}
        <rect
          x="64"
          y="48"
          width="94"
          height="122"
          rx="12"
          transform="rotate(-7 64 48)"
          className="fill-card stroke-border"
          strokeWidth="2.5"
        />
        {/* Front primary PDF document card */}
        <rect
          x="88"
          y="44"
          width="102"
          height="130"
          rx="14"
          className="fill-card stroke-primary/60"
          strokeWidth="2.5"
        />
        {/* Document header bar */}
        <rect x="104" y="62" width="44" height="10" rx="5" fill="#6246EA" />
        <rect x="104" y="84" width="70" height="7" rx="3.5" className="fill-muted-foreground/30" />
        <rect x="104" y="99" width="58" height="7" rx="3.5" className="fill-muted-foreground/25" />
        <rect x="104" y="114" width="66" height="7" rx="3.5" className="fill-muted-foreground/25" />
        {/* Floating action conversion badge */}
        <circle cx="182" cy="148" r="24" fill="#6246EA" />
        <path
          d="M174 148h16m0 0-5-5m5 5-5 5"
          stroke="#FFFFFF"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Accent sparkle / badge */}
        <rect x="64" y="132" width="42" height="24" rx="8" fill="#F59E0B" />
        <text x="85" y="148" textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="bold" fontFamily="sans-serif">
          PDF
        </text>
      </svg>
    );
  }

  if (slideId === 'scan-qr') {
    return (
      <svg viewBox="0 0 260 220" className="w-60 h-52 mx-auto" fill="none" aria-hidden="true">
        <circle cx="130" cy="112" r="88" className="fill-indigo-500/10 dark:fill-indigo-500/15" />
        <circle cx="130" cy="112" r="68" className="fill-primary/10" />
        {/* Phone scanner frame */}
        <rect
          x="82"
          y="36"
          width="96"
          height="148"
          rx="18"
          className="fill-card stroke-foreground/80"
          strokeWidth="3"
        />
        <rect x="115" y="45" width="30" height="4" rx="2" className="fill-muted-foreground/40" />
        {/* QR code blocks inside phone */}
        <rect x="100" y="68" width="24" height="24" rx="4" stroke="#6246EA" strokeWidth="4" />
        <rect x="108" y="76" width="8" height="8" rx="1.5" fill="#6246EA" />
        <rect x="136" y="68" width="24" height="24" rx="4" stroke="#6246EA" strokeWidth="4" />
        <rect x="144" y="76" width="8" height="8" rx="1.5" fill="#6246EA" />
        <rect x="100" y="104" width="24" height="24" rx="4" stroke="#6246EA" strokeWidth="4" />
        <rect x="108" y="112" width="8" height="8" rx="1.5" fill="#6246EA" />
        <rect x="136" y="104" width="10" height="10" rx="2" fill="#6246EA" />
        <rect x="150" y="104" width="10" height="10" rx="2" fill="#818CF8" />
        <rect x="136" y="118" width="24" height="10" rx="2" fill="#6246EA" />
        {/* Scan laser line */}
        <line x1="92" y1="98" x2="168" y2="98" stroke="#10B981" strokeWidth="3" strokeLinecap="round" />
        {/* Status pill at bottom of phone */}
        <rect x="100" y="144" width="60" height="20" rx="10" fill="#6246EA" />
        <text x="130" y="158" textAnchor="middle" fill="#FFFFFF" fontSize="10" fontWeight="bold" fontFamily="sans-serif">
          SCAN
        </text>
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 260 220" className="w-60 h-52 mx-auto" fill="none" aria-hidden="true">
      <circle cx="130" cy="112" r="88" className="fill-emerald-500/10 dark:fill-emerald-500/15" />
      <circle cx="130" cy="112" r="68" className="fill-primary/10" />
      {/* Privacy shield */}
      <path
        d="M130 42L180 62V106C180 140.5 158.6 170.5 130 182C101.4 170.5 80 140.5 80 106V62L130 42Z"
        fill="#6246EA"
      />
      <path
        d="M130 54L168 69.5V105.5C168 132.5 151.6 156.5 130 166.5C108.4 156.5 92 132.5 92 105.5V69.5L130 54Z"
        fill="#7C3AED"
      />
      {/* Crisp check inside shield */}
      <path
        d="M113 111L125 123L149 97"
        stroke="#FFFFFF"
        strokeWidth="7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Speed badge */}
      <circle cx="178" cy="150" r="21" fill="#10B981" />
      <path
        d="M180 139L171 151H179L177 161L186 149H178L180 139Z"
        fill="#FFFFFF"
      />
    </svg>
  );
}

export function OnboardingSlides({ onComplete }: OnboardingSlidesProps) {
  const [index, setIndex] = useState(0);
  const [isExiting, setIsExiting] = useState(false);
  const touchStartX = useRef<number | null>(null);

  const current = SLIDES[index];
  const isLast = index === SLIDES.length - 1;

  const finishOnboarding = () => {
    try {
      localStorage.setItem('smoothconvert-onboarded', 'true');
    } catch {
      // Ignore storage errors in restricted webviews
    }
    setIsExiting(true);
    setTimeout(() => {
      onComplete();
    }, 260);
  };

  const handleNext = () => {
    if (isLast) {
      finishOnboarding();
    } else {
      setIndex((prev) => Math.min(SLIDES.length - 1, prev + 1));
    }
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (touchStartX.current === null) return;
    const delta = (e.changedTouches[0]?.clientX ?? touchStartX.current) - touchStartX.current;
    touchStartX.current = null;
    if (delta < -45 && !isLast) {
      setIndex((prev) => Math.min(SLIDES.length - 1, prev + 1));
    } else if (delta > 45 && index > 0) {
      setIndex((prev) => Math.max(0, prev - 1));
    }
  };

  return (
    <div
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      style={{
        paddingTop: 'max(24px, var(--safe-area-inset-top, 0px), env(safe-area-inset-top, 0px))',
        paddingBottom: 'max(28px, var(--safe-area-inset-bottom, 0px), env(safe-area-inset-bottom, 0px))',
      }}
      className={cn(
        'fixed inset-0 z-[190] flex flex-col items-center justify-between bg-background px-6 transition-all duration-250 ease-out select-none',
        isExiting ? 'opacity-0 scale-[0.98] pointer-events-none' : 'opacity-100 scale-100'
      )}
    >
      {/* Top Small Brand Header */}
      <div className="w-full max-w-md pt-3 flex items-center justify-center gap-2">
        <BrandLogo size={28} className="w-7 h-7 rounded-lg shadow-xs" />
        <span className="font-extrabold text-base tracking-tight">
          <span className="text-foreground">Smooth</span>
          <span className="bg-clip-text text-transparent bg-gradient-to-r from-primary to-indigo-500">
            Convert
          </span>
        </span>
      </div>

      {/* Center Illustration, 3-Dot Indicator, Headline & Subtitle */}
      <div className="w-full max-w-md flex flex-col items-center text-center my-auto py-4">
        <div className="mb-4 transition-all duration-300">
          <SlideIllustration slideId={current.id} />
        </div>

        {/* 3-Dot Pagination */}
        <div className="flex items-center justify-center gap-2 mb-6" role="tablist" aria-label="Onboarding steps">
          {SLIDES.map((s, i) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setIndex(i)}
              aria-label={`Go to slide ${i + 1}`}
              aria-selected={i === index}
              className={cn(
                'h-2 rounded-full transition-all duration-300',
                i === index ? 'w-6 bg-primary' : 'w-2 bg-muted-foreground/30 hover:bg-muted-foreground/50'
              )}
            />
          ))}
        </div>

        <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground leading-tight mb-3 font-headline">
          {current.titleLine1}
          <br />
          {current.titleLine2}
        </h2>

        <p className="max-w-xs sm:max-w-sm text-sm text-muted-foreground leading-relaxed">
          {current.description}
        </p>
      </div>

      {/* Bottom Controls: SKIP + NEXT on slides 1-2, centered START on slide 3 */}
      <div className="w-full max-w-md pb-3">
        {isLast ? (
          <Button
            type="button"
            onClick={finishOnboarding}
            size="lg"
            className="w-full h-12 rounded-full bg-primary hover:bg-primary/90 text-white font-bold text-sm tracking-wide shadow-lg shadow-primary/25"
          >
            START
          </Button>
        ) : (
          <div className="flex items-center justify-between gap-4">
            <Button
              type="button"
              variant="ghost"
              onClick={finishOnboarding}
              className="h-11 px-5 rounded-full text-xs font-bold tracking-wider text-muted-foreground hover:text-foreground uppercase"
            >
              SKIP
            </Button>

            <Button
              type="button"
              onClick={handleNext}
              className="h-11 px-8 rounded-full bg-primary hover:bg-primary/90 text-white font-bold text-xs tracking-wider uppercase shadow-md shadow-primary/25"
            >
              NEXT
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
