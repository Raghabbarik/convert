package com.smoothconvert.app;

import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.content.ContentResolver;
import android.content.ContentValues;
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
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import android.widget.Toast;
import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;
import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;

public class MainActivity extends BridgeActivity {
    private boolean currentIsDark = false;
    private static final String DOWNLOAD_CHANNEL_ID = "smoothconvert_downloads";

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        // Create download notification channel on Android 8.0+
        createNotificationChannel();

        // Apply initial system bar colors based on system dark mode
        int nightModeFlags = getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK;
        currentIsDark = (nightModeFlags == Configuration.UI_MODE_NIGHT_YES);
        applySystemBarTheme(currentIsDark);

        // Native JS interfaces for real-time bar color switching and direct mobile file downloads
        if (getBridge() != null && getBridge().getWebView() != null) {
            WebView webView = getBridge().getWebView();
            webView.addJavascriptInterface(new Object() {
                @JavascriptInterface
                public void setSystemBars(final boolean isDark) {
                    currentIsDark = isDark;
                    runOnUiThread(() -> applySystemBarTheme(isDark));
                }
            }, "AndroidSystemBars");

            webView.addJavascriptInterface(new AndroidDownloader(), "AndroidDownloader");
        }

        // Post-splash delayed checks to guarantee status bar color settles on OEM ROMs (Realme/Oppo/Xiaomi)
        new Handler(Looper.getMainLooper()).postDelayed(() -> applySystemBarTheme(currentIsDark), 150);
        new Handler(Looper.getMainLooper()).postDelayed(() -> applySystemBarTheme(currentIsDark), 600);
        new Handler(Looper.getMainLooper()).postDelayed(() -> applySystemBarTheme(currentIsDark), 1500);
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
                NotificationManager.IMPORTANCE_HIGH
            );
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

                // Clear translucent flags that force a dark scrim overlay and avoid full layout bleed
                window.clearFlags(WindowManager.LayoutParams.FLAG_TRANSLUCENT_STATUS);
                window.clearFlags(WindowManager.LayoutParams.FLAG_TRANSLUCENT_NAVIGATION);
                window.clearFlags(WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS);
                window.addFlags(WindowManager.LayoutParams.FLAG_DRAWS_SYSTEM_BAR_BACKGROUNDS);

                View contentView = findViewById(android.R.id.content);
                if (contentView != null) {
                    contentView.setFitsSystemWindows(true);
                }

                // Disable Android 10+ contrast enforcement (prevents forced black background on gesture bar)
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    window.setNavigationBarContrastEnforced(false);
                    window.setStatusBarContrastEnforced(false);
                }

                // Exact match with app CSS theme: #F0F0F4 (Light background) and #18181B (Dark background)
                int color = isDark ? 0xFF18181B : 0xFFF0F0F4;
                window.setStatusBarColor(color);
                window.setNavigationBarColor(color);
                window.setBackgroundDrawable(new ColorDrawable(color));

                // 1. Android modern InsetsController
                WindowInsetsControllerCompat insetsController =
                    WindowCompat.getInsetsController(window, decorView);
                if (insetsController != null) {
                    // Light mode: dark status bar icons & dark navigation bar icons
                    // Dark mode: light/white status bar icons & white navigation bar icons
                    insetsController.setAppearanceLightStatusBars(!isDark);
                    insetsController.setAppearanceLightNavigationBars(!isDark);
                }

                // 2. Compatibility fallback for OEM skins (Realme UI / ColorOS / MIUI / OneUI)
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
            } catch (Exception e) {
                e.printStackTrace();
            }
        });
    }

    public class AndroidDownloader {
        @JavascriptInterface
        public void downloadBase64(final String base64Data, final String filename, final String mimeType) {
            new Thread(() -> {
                try {
                    byte[] bytes = Base64.decode(base64Data, Base64.DEFAULT);
                    boolean saved = false;

                    String cleanMime = (mimeType != null && !mimeType.isEmpty() && !mimeType.equals("undefined"))
                        ? mimeType : "application/octet-stream";
                    String cleanFilename = (filename != null && !filename.isEmpty())
                        ? filename : ("download_" + System.currentTimeMillis() + ".pdf");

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
                        File downloadsDir = Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS);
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
                            new String[]{ destFile.getAbsolutePath() },
                            new String[]{ cleanMime },
                            null
                        );
                    }

                    final boolean success = saved;
                    new Handler(Looper.getMainLooper()).post(() -> {
                        if (success) {
                            Toast.makeText(MainActivity.this, "✅ Saved to Downloads: " + cleanFilename, Toast.LENGTH_LONG).show();

                            // Trigger native notification with app logo icon
                            try {
                                NotificationCompat.Builder notifBuilder =
                                    new NotificationCompat.Builder(MainActivity.this, DOWNLOAD_CHANNEL_ID)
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
                            Toast.makeText(MainActivity.this, "❌ Failed to save file to Downloads", Toast.LENGTH_SHORT).show();
                        }
                    });
                } catch (Exception e) {
                    e.printStackTrace();
                    new Handler(Looper.getMainLooper()).post(() -> {
                        Toast.makeText(MainActivity.this, "Download error: " + e.getMessage(), Toast.LENGTH_SHORT).show();
                    });
                }
            }).start();
        }
    }
}
