'use client';

import { useEffect } from 'react';
import { initializeAdMob, showBannerAd, preloadInterstitialAd } from '@/lib/admob';

export function AdmobProvider() {
  useEffect(() => {
    let cancelled = false;
    let bannerTimer: ReturnType<typeof setTimeout> | undefined;

    initializeAdMob().then(success => {
      if (!success || cancelled) return;
      // Pre-cache interstitial silently in background
      preloadInterstitialAd().catch(() => {});
      // Wait for BrandSplash (~1.35s) to settle before showing bottom banner ad
      bannerTimer = setTimeout(() => {
        if (!cancelled) {
          showBannerAd().catch(() => {});
        }
      }, 1500);
    });

    return () => {
      cancelled = true;
      if (bannerTimer) clearTimeout(bannerTimer);
    };
  }, []);

  return null;
}
