import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg', 'icon-192.png', 'icon-512.png'],
      manifest: {
        name: 'Frae — Cozy Virtual Pet',
        short_name: 'Frae',
        description: 'Hang out with Freya in a cozy virtual room.',
        start_url: '/',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#FFF5EB',
        theme_color: '#FFF5EB',
        icons: [
          { src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
          { src: '/icon.svg', sizes: 'any', type: 'image/svg+xml' }
        ]
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        // Never trap updated Blender .glb exports in a stale cache; cache lightweight audio separately.
        runtimeCaching: [
          {
            urlPattern: /\/models\/.*/i,
            handler: 'NetworkFirst',
            options: {
              cacheName: 'frae-models-cache',
              networkTimeoutSeconds: 5,
              expiration: { maxEntries: 10, maxAgeSeconds: 60 * 60 * 24 * 7 }
            }
          },
          {
            urlPattern: /\/sounds\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'frae-sounds-cache',
              expiration: { maxEntries: 32, maxAgeSeconds: 60 * 60 * 24 * 30 }
            }
          }
        ]
      }
    })
  ]
});

