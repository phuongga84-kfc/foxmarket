import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwind from '@tailwindcss/vite'
const target = 'http://127.0.0.1:' + (process.env.API_PORT || 4100)
export default defineConfig({
  root: 'apps/web',
  publicDir: '../../assets',
  plugins: [
    react(),
    tailwind(),
    VitePWA({
      registerType: 'prompt',
      injectRegister: false,
      manifest: {
        name: 'FoxMarket · Phiên chợ Tết',
        short_name: 'FoxMarket',
        lang: 'vi',
        description: 'Dựng sạp, học nghề và đón Tết cùng bạn bè.',
        theme_color: '#A82D28',
        background_color: '#FFF2DB',
        display: 'standalone',
        start_url: '/',
        scope: '/',
        icons: [192, 512].flatMap((size) =>
          ['any', 'maskable'].map((purpose) => ({
            src: '/icon-' + size + '.png',
            sizes: size + 'x' + size,
            type: 'image/png',
            purpose,
          })),
        ),
      },
      workbox: {
        cleanupOutdatedCaches: true,
        globPatterns: [
          'index.html',
          'assets/index-*.js',
          'assets/*.css',
          'assets/*-latin-*.woff2',
          'assets/*-vietnamese-*.woff2',
          'icon-*.png',
          'images/z12.webp',
        ],
        navigateFallbackDenylist: [/^\/(api|socket\.io)(\/|$)/],
        runtimeCaching: [
          {
            urlPattern: ({ url, sameOrigin }) =>
              sameOrigin &&
              /^\/(images|audio|assets)\/[^?]+\.(webp|mp3|woff2|js|css)$/.test(url.pathname),
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'fox-static-4',
              expiration: { maxEntries: 180, maxAgeSeconds: 604800 },
              cacheableResponse: { statuses: [200] },
            },
          },
        ],
      },
    }),
  ],
  server: {
    host: '127.0.0.1',
    port: 5173,
    strictPort: true,
    proxy: { '/api': target, '/socket.io': { target, ws: true } },
  },
  build: { outDir: '../../dist/web', emptyOutDir: true },
})
