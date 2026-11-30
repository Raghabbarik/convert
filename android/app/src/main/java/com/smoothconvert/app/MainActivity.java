package com.smoothconvert.app;

import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.res.Configuration;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.os.Handler;
import android.os.Looper;
import android.provider.MediaStore;
import android.util.Base64;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import android.widget.Toast;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;
import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;

public class MainActivity extends BridgeActivity {
    private boolean currentIsDark = false;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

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

    private void applySystemBarTheme(final boolean isDark) {
        try {
            Window window = getWindow();
            window.clearFlags(WindowManager.LayoutParams.FLAG_TRANSLUCENT_STATUS);
            window.clearFlags(WindowManager.LayoutParams.FLAG_TRANSLUCENT_NAVIGATION);
            window.addFlags(WindowManager.LayoutParams.FLAG_DRAWS_SYSTEM_BAR_BACKGROUNDS);

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                window.setNavigationBarContrastEnforced(false);
                window.setStatusBarContrastEnforced(false);
            }

            int color = isDark ? 0xFF09090B : 0xFFFFFFFF;
            window.setStatusBarColor(color);
            window.setNavigationBarColor(color);

            WindowInsetsControllerCompat insetsController =
                WindowCompat.getInsetsController(window, window.getDecorView());
            if (insetsController != null) {
                // In light mode (!isDark is true): dark status bar icons & dark navigation bar handle/buttons
                // In dark mode (!isDark is false): light status bar icons & white navigation bar handle/buttons
                insetsController.setAppearanceLightStatusBars(!isDark);
                insetsController.setAppearanceLightNavigationBars(!isDark);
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
