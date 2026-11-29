package com.smoothconvert.app;

import android.content.res.Configuration;
import android.os.Bundle;
import android.view.Window;
import android.webkit.JavascriptInterface;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        // Apply initial system bar colors based on system dark mode
        int nightModeFlags = getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK;
        final boolean isSystemDark = nightModeFlags == Configuration.UI_MODE_NIGHT_YES;
        applySystemBarTheme(isSystemDark);

        // Native JS interface for real-time bar color switching from website theme toggle
        if (getBridge() != null && getBridge().getWebView() != null) {
            getBridge().getWebView().addJavascriptInterface(new Object() {
                @JavascriptInterface
                public void setSystemBars(final boolean isDark) {
                    runOnUiThread(() -> applySystemBarTheme(isDark));
                }
            }, "AndroidSystemBars");
        }
    }

    private void applySystemBarTheme(boolean isDark) {
        try {
            int color = isDark ? 0xFF09090B : 0xFFFFFFFF;
            Window window = getWindow();
            window.setStatusBarColor(color);
            window.setNavigationBarColor(color);

            WindowInsetsControllerCompat insetsController =
                WindowCompat.getInsetsController(window, window.getDecorView());
            if (insetsController != null) {
                // In dark mode: white/light icons on top status bar & bottom navigation bar
                // In light mode: dark icons on top status bar & bottom navigation bar
                insetsController.setAppearanceLightStatusBars(!isDark);
                insetsController.setAppearanceLightNavigationBars(!isDark);
            }
        } catch (Exception e) {
            e.printStackTrace();
        }
    }
}
