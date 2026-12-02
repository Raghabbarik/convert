package com.smoothconvert.app;

import android.animation.Animator;
import android.animation.AnimatorListenerAdapter;
import android.animation.ValueAnimator;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Intent;
import android.content.SharedPreferences;
import androidx.core.content.FileProvider;
import android.content.res.Configuration;
import android.graphics.drawable.ColorDrawable;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.os.Handler;
import android.os.Looper;
import android.provider.MediaStore;
import android.util.Base64;
import android.view.View;
import android.view.Window;
import android.view.WindowManager;
import android.view.animation.AccelerateDecelerateInterpolator;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import android.widget.Toast;
import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;
import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;

public class MainActivity extends BridgeActivity {
    private boolean currentIsDark = false;
    private static final String DOWNLOAD_CHANNEL_ID = "smoothconvert_downloads";
    private static final String PREFS_NAME = "smoothconvert_prefs";
    private static final String KEY_IS_DARK = "is_dark";
    private int cachedTopDp = 36;
    private int cachedBottomDp = 24;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        // Calculate initial status bar height from Android system resources
        try {
            int resId = getResources().getIdentifier("status_bar_height", "dimen", "android");
            if (resId > 0) {
                float density = getResources().getDisplayMetrics().density;
                int h = Math.round(getResources().getDimensionPixelSize(resId) / density);
                if (h > 0)
                    cachedTopDp = h;
            }
        } catch (Exception ignored) {
        }

        // Enable edge-to-edge drawing so app background seamlessly reaches screen edges
        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);

        // Default strictly to Light Mode unless user explicitly toggled Dark Mode
        SharedPreferences prefs = getSharedPreferences(PREFS_NAME, MODE_PRIVATE);
        currentIsDark = prefs.getBoolean(KEY_IS_DARK, false);

        // Keep content view unpadded so WebView draws edge-to-edge under status & nav
        // bars
        View contentView = findViewById(android.R.id.content);
        if (contentView != null) {
            contentView.setPadding(0, 0, 0, 0);
        }

        // Dynamically track window insets (status bars, camera punch-holes/cutouts,
        // navigation bars)
        View decorView = getWindow().getDecorView();
        ViewCompat.setOnApplyWindowInsetsListener(decorView, (v, insets) -> {
            try {
                Insets statusBarInsets = insets.getInsets(
                        WindowInsetsCompat.Type.statusBars() | WindowInsetsCompat.Type.displayCutout());
                Insets navBarInsets = insets.getInsets(WindowInsetsCompat.Type.navigationBars());
                float density = getResources().getDisplayMetrics().density;

                if (statusBarInsets.top > 0) {
                    cachedTopDp = Math.round(statusBarInsets.top / density);
                }
                if (navBarInsets.bottom > 0) {
                    cachedBottomDp = Math.round(navBarInsets.bottom / density);
                }
                injectSafeAreasIntoWebView();
            } catch (Exception e) {
                e.printStackTrace();
            }
            return insets;
        });

        // Create download notification channel on Android 8.0+
        createNotificationChannel();

        // Apply initial system bar theme immediately
        applySystemBarTheme(currentIsDark);

        // Native JS interfaces for real-time bar color switching, safe areas, and
        // direct mobile downloads
        if (getBridge() != null && getBridge().getWebView() != null) {
            WebView webView = getBridge().getWebView();

            // Clear stale WebView cache whenever the app versionCode upgrades
            try {
                int currentVersionCode = getPackageManager().getPackageInfo(getPackageName(), 0).versionCode;
                int savedVersionCode = prefs.getInt("last_version_code", -1);
                if (savedVersionCode != currentVersionCode) {
                    webView.clearCache(true);
                    prefs.edit().putInt("last_version_code", currentVersionCode).apply();
                }
            } catch (Exception ignored) {
            }

            webView.addJavascriptInterface(new Object() {
                @JavascriptInterface
                public void setSystemBars(final boolean isDark) {
                    currentIsDark = isDark;
                    getSharedPreferences(PREFS_NAME, MODE_PRIVATE)
                            .edit()
                            .putBoolean(KEY_IS_DARK, isDark)
                            .apply();
                    runOnUiThread(() -> applySystemBarTheme(isDark));
                }

                @JavascriptInterface
                public int getTopInset() {
                    return cachedTopDp;
                }

                @JavascriptInterface
                public int getBottomInset() {
                    return cachedBottomDp;
                }
            }, "AndroidSystemBars");

            webView.addJavascriptInterface(new AndroidDownloader(), "AndroidDownloader");
        }

        // Post-splash delayed checks to guarantee status bar color settles on OEM ROMs
        // (Realme/Oppo/Xiaomi)
        new Handler(Looper.getMainLooper()).postDelayed(() -> {
            applySystemBarTheme(currentIsDark);
            injectSafeAreasIntoWebView();
        }, 150);
        new Handler(Looper.getMainLooper()).postDelayed(() -> {
            applySystemBarTheme(currentIsDark);
            injectSafeAreasIntoWebView();
        }, 600);
        new Handler(Looper.getMainLooper()).postDelayed(() -> {
            applySystemBarTheme(currentIsDark);
            injectSafeAreasIntoWebView();
        }, 1500);
    }

    private void injectSafeAreasIntoWebView() {
        runOnUiThread(() -> {
            try {
                if (getBridge() != null && getBridge().getWebView() != null) {
                    WebView webView = getBridge().getWebView();
                    String js = String.format(
                            "document.documentElement.style.setProperty('--safe-area-inset-top', '%dpx');" +
                                    "document.documentElement.style.setProperty('--safe-area-inset-bottom', '%dpx');",
                            cachedTopDp, cachedBottomDp);
                    webView.evaluateJavascript(js, null);
                }
            } catch (Exception ignored) {
            }
        });
    }

    @Override
    public void onResume() {
        super.onResume();
        applySystemBarTheme(currentIsDark);
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) {
            applySystemBarTheme(currentIsDark);
        }
    }

    private void createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel channel = new NotificationChannel(
                    DOWNLOAD_CHANNEL_ID,
                    "SmoothConvert File Downloads",
                    NotificationManager.IMPORTANCE_HIGH);
            channel.setDescription("Notifications when your converted files finish downloading");
            NotificationManager manager = getSystemService(NotificationManager.class);
            if (manager != null) {
                manager.createNotificationChannel(channel);
            }
        }
    }

    private void applySystemBarTheme(final boolean isDark) {
        runOnUiThread(() -> {
            try {
                Window window = getWindow();
                View decorView = window.getDecorView();

                // Clear translucent flags that force a dark scrim overlay
                window.clearFlags(WindowManager.LayoutParams.FLAG_TRANSLUCENT_STATUS);
                window.clearFlags(WindowManager.LayoutParams.FLAG_TRANSLUCENT_NAVIGATION);
                window.addFlags(WindowManager.LayoutParams.FLAG_DRAWS_SYSTEM_BAR_BACKGROUNDS);

                // Disable Android 10+ contrast enforcement (prevents forced grey/black
                // background on bars)
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    window.setNavigationBarContrastEnforced(false);
                    window.setStatusBarContrastEnforced(false);
                    decorView.setForceDarkAllowed(false);
                }

                // Exact match with app CSS theme:
                // Light mode: #F0F0F4
                // Dark mode: #18181B
                final int targetColor = isDark ? 0xFF18181B : 0xFFF0F0F4;

                // Status bar & Nav bar draw completely transparent to let app's own header and
                // bottom nav show edge-to-edge
                window.setStatusBarColor(android.graphics.Color.TRANSPARENT);
                window.setNavigationBarColor(android.graphics.Color.TRANSPARENT);
                window.setBackgroundDrawable(new ColorDrawable(targetColor));

                if (getBridge() != null && getBridge().getWebView() != null) {
                    getBridge().getWebView().setBackgroundColor(targetColor);
                }

                updateBarIconBrightness(window, decorView, isDark);
            } catch (Exception e) {
                e.printStackTrace();
            }
        });
    }

    private void updateBarIconBrightness(Window window, View decorView, boolean isDark) {
        try {
            // Android modern InsetsController for light/dark icon appearances
            WindowInsetsControllerCompat insetsController = WindowCompat.getInsetsController(window, decorView);
            if (insetsController != null) {
                // In light mode: dark icons on light bar (!isDark = true)
                // In dark mode: light icons on dark bar (!isDark = false)
                insetsController.setAppearanceLightStatusBars(!isDark);
                insetsController.setAppearanceLightNavigationBars(!isDark);
            }

            // Compatibility fallback for API < 30
            if (Build.VERSION.SDK_INT < Build.VERSION_CODES.R) {
                int flags = decorView.getSystemUiVisibility();
                if (!isDark) {
                    flags |= View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                        flags |= View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
                    }
                } else {
                    flags &= ~View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                        flags &= ~View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
                    }
                }
                decorView.setSystemUiVisibility(flags);
            }
        } catch (Exception e) {
            e.printStackTrace();
        }
    }

    public class AndroidDownloader {
        @JavascriptInterface
        public void downloadBase64(final String base64Data, final String filename, final String mimeType) {
            new Thread(() -> {
                try {
                    byte[] bytes = Base64.decode(base64Data, Base64.DEFAULT);
                    boolean saved = false;

                    String cleanMime = (mimeType != null && !mimeType.isEmpty() && !mimeType.equals("undefined"))
                            ? mimeType
                            : "application/octet-stream";
                    String cleanFilename = (filename != null && !filename.isEmpty())
                            ? filename
                            : ("download_" + System.currentTimeMillis() + ".pdf");

                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                        ContentResolver resolver = getContentResolver();
                        ContentValues contentValues = new ContentValues();
                        contentValues.put(MediaStore.Downloads.DISPLAY_NAME, cleanFilename);
                        contentValues.put(MediaStore.Downloads.MIME_TYPE, cleanMime);
                        contentValues.put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS);

                        Uri uri = resolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, contentValues);
                        if (uri != null) {
                            try (OutputStream outputStream = resolver.openOutputStream(uri)) {
                                if (outputStream != null) {
                                    outputStream.write(bytes);
                                    outputStream.flush();
                                    saved = true;
                                }
                            }
                        }
                    } else {
                        File downloadsDir = Environment
                                .getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS);
                        if (!downloadsDir.exists()) {
                            downloadsDir.mkdirs();
                        }
                        File destFile = new File(downloadsDir, cleanFilename);
                        try (FileOutputStream fos = new FileOutputStream(destFile)) {
                            fos.write(bytes);
                            fos.flush();
                            saved = true;
                        }
                        android.media.MediaScannerConnection.scanFile(
                                MainActivity.this,
                                new String[] { destFile.getAbsolutePath() },
                                new String[] { cleanMime },
                                null);
                    }

                    final boolean success = saved;
                    new Handler(Looper.getMainLooper()).post(() -> {
                        if (success) {
                            Toast.makeText(MainActivity.this, "✅ Saved to Downloads: " + cleanFilename,
                                    Toast.LENGTH_LONG).show();

                            // Trigger native notification with app logo icon
                            try {
                                NotificationCompat.Builder notifBuilder = new NotificationCompat.Builder(
                                        MainActivity.this, DOWNLOAD_CHANNEL_ID)
                                        .setSmallIcon(R.drawable.ic_stat_name)
                                        .setContentTitle("Download Complete")
                                        .setContentText("Saved to Downloads: " + cleanFilename)
                                        .setPriority(NotificationCompat.PRIORITY_HIGH)
                                        .setAutoCancel(true);

                                NotificationManagerCompat.from(MainActivity.this)
                                        .notify((int) System.currentTimeMillis(), notifBuilder.build());
                            } catch (Exception notifEx) {
                                // Notification permission optional on older Android
                            }
                        } else {
                            Toast.makeText(MainActivity.this, "❌ Failed to save file to Downloads", Toast.LENGTH_SHORT)
                                    .show();
                        }
                    });
                } catch (Exception e) {
                    e.printStackTrace();
                    new Handler(Looper.getMainLooper()).post(() -> {
                        Toast.makeText(MainActivity.this, "Download error: " + e.getMessage(), Toast.LENGTH_SHORT)
                                .show();
                    });
                }
            }).start();
        }

        private File writeTempFileForIntent(String base64Data, String filename) throws Exception {
            byte[] bytes = Base64.decode(base64Data, Base64.DEFAULT);
            File shareDir = new File(getCacheDir(), "shared_files");
            if (!shareDir.exists()) {
                shareDir.mkdirs();
            } else {
                File[] oldFiles = shareDir.listFiles();
                if (oldFiles != null) {
                    long cutoff = System.currentTimeMillis() - 10 * 60 * 1000L;
                    for (File old : oldFiles) {
                        if (old.lastModified() < cutoff) {
                            old.delete();
                        }
                    }
                }
            }
            String safeName = (filename != null && !filename.isEmpty())
                    ? filename.replaceAll("[^a-zA-Z0-9._-]", "_")
                    : ("document_" + System.currentTimeMillis() + ".pdf");
            File destFile = new File(shareDir, safeName);
            try (FileOutputStream fos = new FileOutputStream(destFile)) {
                fos.write(bytes);
                fos.flush();
            }
            return destFile;
        }

        @JavascriptInterface
        public void shareBase64(final String base64Data, final String filename, final String mimeType) {
            new Thread(() -> {
                try {
                    String cleanMime = (mimeType != null && !mimeType.isEmpty() && !mimeType.equals("undefined")
                            && !mimeType.equals("application/octet-stream"))
                            ? mimeType
                            : "application/pdf";
                    String cleanFilename = (filename != null && !filename.isEmpty()) ? filename : "document.pdf";
                    File destFile = writeTempFileForIntent(base64Data, cleanFilename);
                    Uri contentUri = FileProvider.getUriForFile(
                            MainActivity.this,
                            getPackageName() + ".fileprovider",
                            destFile);

                    Intent shareIntent = new Intent(Intent.ACTION_SEND);
                    shareIntent.setType(cleanMime);
                    shareIntent.putExtra(Intent.EXTRA_STREAM, contentUri);
                    shareIntent.putExtra(Intent.EXTRA_SUBJECT, cleanFilename);
                    shareIntent.putExtra(Intent.EXTRA_TEXT, "Shared from SmoothConvert: " + cleanFilename);
                    shareIntent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);

                    Intent chooser = Intent.createChooser(shareIntent, "Share " + cleanFilename);
                    runOnUiThread(() -> startActivity(chooser));
                } catch (Exception e) {
                    e.printStackTrace();
                    runOnUiThread(() -> Toast.makeText(
                            MainActivity.this,
                            "Share error: " + e.getMessage(),
                            Toast.LENGTH_SHORT).show());
                }
            }).start();
        }

        @JavascriptInterface
        public void openBase64(final String base64Data, final String filename, final String mimeType) {
            new Thread(() -> {
                try {
                    String cleanMime = (mimeType != null && !mimeType.isEmpty() && !mimeType.equals("undefined")
                            && !mimeType.equals("application/octet-stream"))
                            ? mimeType
                            : "application/pdf";
                    String cleanFilename = (filename != null && !filename.isEmpty()) ? filename : "document.pdf";
                    File destFile = writeTempFileForIntent(base64Data, cleanFilename);
                    Uri contentUri = FileProvider.getUriForFile(
                            MainActivity.this,
                            getPackageName() + ".fileprovider",
                            destFile);

                    Intent viewIntent = new Intent(Intent.ACTION_VIEW);
                    viewIntent.setDataAndType(contentUri, cleanMime);
                    viewIntent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);

                    Intent chooser = Intent.createChooser(viewIntent, "Open " + cleanFilename);
                    runOnUiThread(() -> startActivity(chooser));
                } catch (Exception e) {
                    e.printStackTrace();
                    runOnUiThread(() -> Toast.makeText(
                            MainActivity.this,
                            "No app found to open " + filename,
                            Toast.LENGTH_SHORT).show());
                }
            }).start();
        }

        @JavascriptInterface
        public void openExternalUrl(final String url) {
            runOnUiThread(() -> {
                try {
                    if (url == null || url.trim().isEmpty()) return;
                    Uri uri = Uri.parse(url.trim());
                    Intent chromeIntent = new Intent(Intent.ACTION_VIEW, uri);
                    chromeIntent.setPackage("com.android.chrome");
                    chromeIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    try {
                        startActivity(chromeIntent);
                    } catch (Exception noChrome) {
                        Intent browserIntent = new Intent(Intent.ACTION_VIEW, uri);
                        browserIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                        startActivity(browserIntent);
                    }
                } catch (Exception e) {
                    Toast.makeText(MainActivity.this, "Cannot open URL: " + e.getMessage(), Toast.LENGTH_SHORT).show();
                }
            });
        }
    }
}
