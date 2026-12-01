import { AdMob, BannerAdOptions, BannerAdSize, BannerAdPosition, AdOptions } from '@capacitor-community/admob';
import { isNativeApp } from '@/lib/native-app-bridge';

/**
 * Google AdMob Integration for SmoothConvert Android App
 *
 * App ID: ca-app-pub-9257577871235579~3044148388
 */

// Production Ad Unit IDs
export const ADMOB_CONFIG = {
  appId: 'ca-app-pub-9257577871235579~3044148388',
  bannerAdUnitId: process.env.NEXT_PUBLIC_ADMOB_BANNER_ID || 'ca-app-pub-9257577871235579/1544820723',
  interstitialAdUnitId: process.env.NEXT_PUBLIC_ADMOB_INTERSTITIAL_ID || 'ca-app-pub-9257577871235579/3560609977',
  isTesting: false,
};

let isInitialized = false;
let isBannerVisible = false;
let lastInterstitialShownAt = 0;
const INTERSTITIAL_COOLDOWN_MS = 90_000; // 90s policy-safe cooldown between full-screen ads

/**
 * Initialize AdMob SDK on native Android devices
 */
export async function initializeAdMob(): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  const isNative = await isNativeApp();
  if (!isNative) return false;

  if (isInitialized) return true;

  try {
    await AdMob.initialize({
      initializeForTesting: ADMOB_CONFIG.isTesting,
    });
    isInitialized = true;
    console.log('[AdMob] Initialized successfully');
    return true;
  } catch (err) {
    console.warn('[AdMob] Initialization notice:', err);
    return false;
  }
}

/**
 * Display a non-intrusive banner ad at the bottom of the screen
 */
export async function showBannerAd(): Promise<void> {
  const isNative = await isNativeApp();
  if (!isNative) return;

  try {
    await initializeAdMob();
    if (isBannerVisible) return;

    const options: BannerAdOptions = {
      adId: ADMOB_CONFIG.bannerAdUnitId,
      adSize: BannerAdSize.BANNER,
      position: BannerAdPosition.BOTTOM_CENTER,
      margin: 82, // Clears the MobileNav bar and floating Scan button cleanly
      isTesting: ADMOB_CONFIG.isTesting,
    };

    await AdMob.showBanner(options);
    isBannerVisible = true;
  } catch (err) {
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
    await initializeAdMob();

    const options: AdOptions = {
      adId: ADMOB_CONFIG.interstitialAdUnitId,
      isTesting: ADMOB_CONFIG.isTesting,
    };

    await AdMob.prepareInterstitial(options);
    await AdMob.showInterstitial();
    lastInterstitialShownAt = Date.now();
  } catch (err) {
    console.warn('[AdMob] Interstitial notice:', err);
  }
}
