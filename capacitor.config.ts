import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'be.nextlab.fairplaycoach',
  appName: 'FairPlay Coach',
  webDir: 'dist',
  server: {
    androidScheme: 'https'
  }
};

export default config;
