/**
 * Synchronize system bars (status bar at top with message/notification icons,
 * navigation bar at bottom, and browser theme-color) with the active website/app dark or light theme.
 */
export function syncSystemBars(theme: 'light' | 'dark') {
  if (typeof window === 'undefined') return;

  const isDark = theme === 'dark';
  const color = isDark ? '#18181b' : '#f0f0f4';

  // 1. Update web <meta name="theme-color"> for mobile Chrome, Safari, Samsung Internet
  try {
    let meta = document.getElementById('theme-color-meta') as HTMLMetaElement;
    if (!meta) {
      meta = document.querySelector('meta[name="theme-color"]:not([media])') as HTMLMetaElement;
    }
    if (meta) {
      meta.setAttribute('content', color);
    }
  } catch (e) {}

  // 2. Call Android native bridge (controls top status bar & bottom navigation bar in APK)
  try {
    const androidBridge = (window as any).AndroidSystemBars;
    if (androidBridge) {
      if (typeof androidBridge.setSystemBars === 'function') {
        androidBridge.setSystemBars(isDark);
      }
      if (typeof androidBridge.getTopInset === 'function') {
        const top = androidBridge.getTopInset();
        const bottom = androidBridge.getBottomInset();
        if (top > 0) document.documentElement.style.setProperty('--safe-area-inset-top', `${top}px`);
        if (bottom > 0) document.documentElement.style.setProperty('--safe-area-inset-bottom', `${bottom}px`);
      }
    }
  } catch (e) {}
}

// Auto-run on document ready / load to catch native interface after webview initialization
if (typeof window !== 'undefined') {
  const runSync = () => {
    const isDark =
      document.documentElement.classList.contains('dark') ||
      localStorage.getItem('smoothconvert-theme') === 'dark';
    syncSystemBars(isDark ? 'dark' : 'light');
  };

  if (document.readyState === 'loading') {
    window.addEventListener('DOMContentLoaded', runSync);
  } else {
    runSync();
  }
  window.addEventListener('load', runSync);
  // Small delayed retries for webview native bridge attachment
  setTimeout(runSync, 200);
  setTimeout(runSync, 600);
  setTimeout(runSync, 1500);
}
