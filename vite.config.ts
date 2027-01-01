import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

/** Read `APP_VERSION` directly from `src/config/changelogConfig.ts` so both stay in sync. */
function readAppVersion(): string {
  try {
    const src = readFileSync(resolve(process.cwd(), 'src/config/changelogConfig.ts'), 'utf8');
    const match = src.match(/APP_VERSION\s*=\s*['"]([^'"]+)['"]/);
    if (match?.[1]) return match[1];
  } catch {
    /* fallback below */
  }
  return '0.25.0';
}

function versionJsonPlugin(version: string): Plugin {
  const buildPayload = () => JSON.stringify({ version, buildTime: new Date().toISOString() }, null, 2);
  return {
    name: 'frae-version-json',
    configureServer(server) {
      server.middlewares.use('/version.json', (_req, res) => {
        res.statusCode = 200;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
        res.end(buildPayload());
      });
    },
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'version.json', source: buildPayload() });
    }
  };
}

const APP_VERSION = readAppVersion();

export default defineConfig({
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined;
          if (id.includes('firebase')) return 'firebase-vendor';
          if (id.includes('three') || id.includes('@react-three')) return 'three-vendor';
          if (id.includes('react') || id.includes('lucide-react')) return 'react-vendor';
          return undefined;
        }
      }
    }
  },
  plugins: [
    react(),
    versionJsonPlugin(APP_VERSION),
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
        cleanupOutdatedCaches: true,
        skipWaiting: true,
        clientsClaim: true,
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        globIgnores: ['**/version.json'],
        navigateFallbackDenylist: [/^\/version\.json/],
        // Never trap version.json or updated Blender .glb exports in a stale cache.
        runtimeCaching: [
          {
            urlPattern: /\/version\.json(\?.*)?$/i,
            handler: 'NetworkOnly'
          },
          {
            urlPattern: /\/models\/.*/i,
            handler: 'NetworkFirst',
            options: {
              cacheName: 'frae-models-cache',
              networkTimeoutSeconds: 5,
              expiration: { maxEntries: 36, maxAgeSeconds: 60 * 60 * 24 * 7 }
            }
          },
          {
            urlPattern: /\/textures\/.*/i,
            handler: 'NetworkFirst',
            options: {
              cacheName: 'frae-textures-cache',
              networkTimeoutSeconds: 5,
              expiration: { maxEntries: 32, maxAgeSeconds: 60 * 60 * 24 * 7 }
            }
          },
          {
            urlPattern: /\/assets\/.*/i,
            handler: 'NetworkFirst',
            options: {
              cacheName: 'frae-assets-cache',
              networkTimeoutSeconds: 5,
              expiration: { maxEntries: 80, maxAgeSeconds: 60 * 60 * 24 * 7 }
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
