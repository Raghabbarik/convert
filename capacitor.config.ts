import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.smoothconvert.app',
  appName: 'SmoothConvert',
  webDir: 'public',
  server: {
    url: 'https://smoothconvert.vercel.app',
    androidScheme: 'https',
    cleartext: false,
  },
  plugins: {
    LocalNotifications: {
      iconColor: '#6246EA',
      smallIcon: 'ic_stat_name',
    },
  },
};

export default config;
