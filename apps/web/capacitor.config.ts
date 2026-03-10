import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.societyapp.reporting',
  appName: 'Society Reporting',
  webDir: 'build',
  plugins: {
    Browser: {
      presentationStyle: 'popover',
    },
  },
  server: {
    // During development, point to local dev server
    // Comment out for production builds
    // url: 'http://192.168.1.x:5173',
    // cleartext: true,
  },
};

export default config;
