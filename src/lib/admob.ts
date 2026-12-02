import {
  AdMob,
  BannerAdOptions,
  BannerAdSize,
  BannerAdPosition,
  BannerAdPluginEvents,
  InterstitialAdPluginEvents,
  AdOptions,
} from '@capacitor-community/admob';
import { isNativeApp } from '@/lib/native-app-bridge';

/**
 * Google AdMob Integration for SmoothConvert Android App
 *
 * App ID: ca-app-pub-9257577871235579~3044148388
 */

// Production Ad Unit IDs (Testing disabled for Play Store production)
export const ADMOB_CONFIG = {
  appId: 'ca-app-pub-9257577871235579~3044148388',
  bannerAdUnitId: process.env.NEXT_PUBLIC_ADMOB_BANNER_ID || 'ca-app-pub-9257577871235579/1544820723',
  interstitialAdUnitId: process.env.NEXT_PUBLIC_ADMOB_INTERSTITIAL_ID || 'ca-app-pub-9257577871235579/3560609977',
  isTesting: false,
};

let isInitialized = false;
let initPromise: Promise<boolean> | null = null;
let listenersRegistered = false;
let isBannerVisible = false;
let bannerRetryCount = 0;
let isInterstitialLoaded = false;
let isPreloadingInterstitial = false;
let lastInterstitialShownAt = 0;
const INTERSTITIAL_COOLDOWN_MS = 90_000; // 90s policy-safe cooldown between full-screen ads

function registerAdMobListeners(): void {
  if (listenersRegistered) return;
  listenersRegistered = true;

  AdMob.addListener(BannerAdPluginEvents.Loaded, () => {
    isBannerVisible = true;
    bannerRetryCount = 0;
  }).catch(() => {});

  AdMob.addListener(BannerAdPluginEvents.FailedToLoad, err => {
    console.warn('[AdMob] Banner failed to load:', err);
    isBannerVisible = false;
    if (bannerRetryCount < 2) {
      bannerRetryCount += 1;
      setTimeout(() => {
        showBannerAd().catch(() => {});
      }, 12_000);
    }
  }).catch(() => {});

  AdMob.addListener(InterstitialAdPluginEvents.Loaded, () => {
    isInterstitialLoaded = true;
    isPreloadingInterstitial = false;
  }).catch(() => {});

  AdMob.addListener(InterstitialAdPluginEvents.FailedToLoad, err => {
    console.warn('[AdMob] Interstitial failed to load:', err);
    isInterstitialLoaded = false;
    isPreloadingInterstitial = false;
  }).catch(() => {});

  AdMob.addListener(InterstitialAdPluginEvents.Dismissed, () => {
    isInterstitialLoaded = false;
    lastInterstitialShownAt = Date.now();
    // Pre-cache the next interstitial in background
    setTimeout(() => {
      preloadInterstitialAd().catch(() => {});
    }, 3_000);
  }).catch(() => {});
}

/**
 * Initialize AdMob SDK once on native Android devices
 */
export async function initializeAdMob(): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  const isNative = await isNativeApp();
  if (!isNative) return false;
  if (isInitialized) return true;
  if (initPromise) return initPromise;

  initPromise = (async () => {
    try {
      await AdMob.initialize({
        initializeForTesting: ADMOB_CONFIG.isTesting,
      });
      registerAdMobListeners();
      isInitialized = true;
      console.log('[AdMob] Initialized in production mode');
      return true;
    } catch (err) {
      console.warn('[AdMob] Initialization notice:', err);
      initPromise = null;
      return false;
    }
  })();

  return initPromise;
}

/**
 * Preload an interstitial ad cleanly into memory so it displays instantly after tool completion
 */
export async function preloadInterstitialAd(): Promise<void> {
  const isNative = await isNativeApp();
  if (!isNative || isInterstitialLoaded || isPreloadingInterstitial) return;

  try {
    const ready = await initializeAdMob();
    if (!ready) return;

    isPreloadingInterstitial = true;
    const options: AdOptions = {
      adId: ADMOB_CONFIG.interstitialAdUnitId,
      isTesting: ADMOB_CONFIG.isTesting,
    };
    await AdMob.prepareInterstitial(options);
    isInterstitialLoaded = true;
  } catch (err) {
    isInterstitialLoaded = false;
    console.warn('[AdMob] Interstitial preload notice:', err);
  } finally {
    isPreloadingInterstitial = false;
  }
}

/**
 * Display a non-intrusive banner ad above the bottom navigation bar
 */
export async function showBannerAd(): Promise<void> {
  const isNative = await isNativeApp();
  if (!isNative) return;

  try {
    const ready = await initializeAdMob();
    if (!ready || isBannerVisible) return;

    const options: BannerAdOptions = {
      adId: ADMOB_CONFIG.bannerAdUnitId,
      adSize: BannerAdSize.BANNER,
      position: BannerAdPosition.BOTTOM_CENTER,
      margin: 92, // Clears MobileNav and floating center Scan FAB cleanly
      isTesting: ADMOB_CONFIG.isTesting,
    };

    await AdMob.showBanner(options);
    isBannerVisible = true;
  } catch (err) {
    isBannerVisible = false;
    console.warn('[AdMob] Show banner notice:', err);
  }
}

/**
 * Hide banner ad
 */
export async function hideBannerAd(): Promise<void> {
  const isNative = await isNativeApp();
  if (!isNative || !isBannerVisible) return;

  try {
    await AdMob.hideBanner();
    isBannerVisible = false;
  } catch (err) {
    console.warn('[AdMob] Hide banner notice:', err);
  }
}

/**
 * Show a policy-compliant interstitial ad after a file conversion completes
 * (enforces 90-second cooldown to satisfy Google Play Better Ads rules)
 */
export async function showInterstitialAd(): Promise<void> {
  const isNative = await isNativeApp();
  if (!isNative) return;

  const now = Date.now();
  if (now - lastInterstitialShownAt < INTERSTITIAL_COOLDOWN_MS) {
    return;
  }

  try {
    const ready = await initializeAdMob();
    if (!ready) return;

    if (!isInterstitialLoaded) {
      const options: AdOptions = {
        adId: ADMOB_CONFIG.interstitialAdUnitId,
        isTesting: ADMOB_CONFIG.isTesting,
      };
      await AdMob.prepareInterstitial(options);
    }

    await AdMob.showInterstitial();
    isInterstitialLoaded = false;
    lastInterstitialShownAt = Date.now();
  } catch (err) {
    isInterstitialLoaded = false;
    console.warn('[AdMob] Interstitial notice:', err);
  }
}
