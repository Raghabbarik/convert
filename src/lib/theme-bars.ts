/**
 * Synchronize system bars (status bar at top with message/notification icons,
 * navigation bar at bottom, and browser theme-color) with the active website/app dark or light theme.
 */
export function syncSystemBars(theme: 'light' | 'dark') {
  if (typeof window === 'undefined') return;

  const isDark = theme === 'dark';
  const color = isDark ? '#09090b' : '#ffffff';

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
    if (androidBridge && typeof androidBridge.setSystemBars === 'function') {
      androidBridge.setSystemBars(isDark);
    }
  } catch (e) {}

  // 3. Call Capacitor Status Bar plugin (if loaded)
  try {
    import('@capacitor/status-bar').then(({ StatusBar, Style }) => {
      StatusBar.setOverlaysWebView({ overlay: false }).catch(() => {});
      StatusBar.setBackgroundColor({ color: isDark ? '#09090B' : '#FFFFFF' }).catch(() => {});
      StatusBar.setStyle({ style: isDark ? Style.Dark : Style.Light }).catch(() => {});
    }).catch(() => {});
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
  setTimeout(runSync, 300);
  setTimeout(runSync, 1000);
}
