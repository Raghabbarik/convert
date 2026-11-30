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
  const [shouldRender, setShouldRender] = useState(false);

  useEffect(() => {
    // Strictly verify if running inside native Android/Capacitor app wrapper
    const isApp = typeof window !== 'undefined' && !!(
      window.AndroidSystemBars ||
      window.AndroidDownloader ||
      (window as any).Capacitor?.isNativePlatform?.() ||
      window.location.protocol === 'capacitor:' ||
      window.location.hostname === 'localhost' ||
      /wv|Capacitor/i.test(navigator.userAgent)
    );

    // Never render AdSense inside Android mobile app
    if (isApp) {
      return;
    }

    // On web, inject AdSense library dynamically if not already loaded
    if (!document.querySelector('script[src*="adsbygoogle.js"]')) {
      const script = document.createElement('script');
      script.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-9257577871235579';
      script.async = true;
      script.crossOrigin = 'anonymous';
      document.head.appendChild(script);
    }

    setShouldRender(true);

    try {
      const adSlot = document.querySelector('.adsbygoogle');
      if (adSlot && adSlot.innerHTML.trim() === '') {
        (window.adsbygoogle = window.adsbygoogle || []).push({});
      }
    } catch (err) {
      console.error('AdSense error:', err);
    }
  }, []);

  // Return null during SSR and inside native mobile apps - 0 white space, 0 layout shifts
  if (!shouldRender) {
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
