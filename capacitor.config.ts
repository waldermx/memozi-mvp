import type { CapacitorConfig } from '@capacitor/cli';

/**
 * HU-13 y RNF-08: el APK sale del mismo código que la PWA, sin Ionic (ADR-0020). El identificador lo
 * eligió el autor y no se puede cambiar después de publicar.
 */
const config: CapacitorConfig = {
  appId: 'com.gotreowen.memozi',
  appName: 'MemoZi',
  webDir: 'dist',
};

export default config;
