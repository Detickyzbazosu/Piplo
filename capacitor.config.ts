import type { CapacitorConfig } from '@capacitor/cli'
const config: CapacitorConfig = {
  appId: 'app.piplo.learn',
  appName: 'Piplo',
  webDir: 'dist',
  plugins: {
    CapacitorHttp: { enabled: true },
    CapacitorCookies: { enabled: true },
  },
  server: { androidScheme: 'https' },
}
export default config
