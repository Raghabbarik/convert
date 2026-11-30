'use client';

import { useEffect } from 'react';
import { initializeAdMob, showBannerAd } from '@/lib/admob';

export function AdmobProvider() {
  useEffect(() => {
    initializeAdMob().then(success => {
      if (success) {
        showBannerAd();
      }
    });
  }, []);

  return null;
}
