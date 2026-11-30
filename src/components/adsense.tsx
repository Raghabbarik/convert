'use client';

import { useEffect, useState } from 'react';

declare global {
  interface Window {
    adsbygoogle: any;
    AndroidSystemBars?: any;
    AndroidDownloader?: any;
    Capacitor?: any;
  }
}

const Adsense = () => {
  const [isMobileApp, setIsMobileApp] = useState(false);

  useEffect(() => {
    // Detect if running inside native Android APK wrapper
    const isApp = typeof window !== 'undefined' && !!(
      window.AndroidSystemBars ||
      window.AndroidDownloader ||
      window.Capacitor?.isNativePlatform?.()
    );

    if (isApp) {
      setIsMobileApp(true);
      return;
    }

    try {
      const adSlot = document.querySelector('.adsbygoogle');
      if (adSlot && adSlot.innerHTML.trim() === '') {
        (window.adsbygoogle = window.adsbygoogle || []).push({});
      }
    } catch (err) {
      console.error('AdSense error:', err);
    }
  }, []);

  // Do not render empty white ad boxes inside native Android app
  if (isMobileApp) {
    return null;
  }

  return (
    <div className="w-full flex justify-center my-2 overflow-hidden bg-transparent" style={{ padding: '0' }}>
      <ins
        className="adsbygoogle"
        style={{ display: 'block', backgroundColor: 'transparent' }}
        data-ad-format="fluid"
        data-ad-layout-key="-gk+h-16-4w+d9"
        data-ad-client="ca-pub-9257577871235579"
        data-ad-slot="5987878098"
      ></ins>
    </div>
  );
};

export default Adsense;
