import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { VitePWA } from 'vite-plugin-pwa'
import AutoImport from 'unplugin-auto-import/vite'
import Components from 'unplugin-vue-components/vite'
import { NaiveUiResolver } from 'unplugin-vue-components/resolvers'
import wasm from "vite-plugin-wasm";

const apiTarget = process.env.VITE_PROXY_TARGET || 'https://mail-api.20030405.xyz';

// https://vitejs.dev/config/
export default defineConfig({
  server: {
    proxy: {
      '/api': {
        target: apiTarget,
        changeOrigin: true,
        headers: { Origin: apiTarget },
      },
      '/open_api': {
        target: apiTarget,
        changeOrigin: true,
        headers: { Origin: apiTarget },
      },
      '/user_api': {
        target: apiTarget,
        changeOrigin: true,
        headers: { Origin: apiTarget },
      },
      '/telegram': {
        target: apiTarget,
        changeOrigin: true,
        headers: { Origin: apiTarget },
      },
      '/external': {
        target: apiTarget,
        changeOrigin: true,
        headers: { Origin: apiTarget },
      },
    },
  },
  build: {
    outDir: './dist',
  },
  test: {
    setupFiles: './src/vitest.setup.js',
  },
  plugins: [
    vue(),
    wasm(),
    AutoImport({
      imports: [
        'vue',
        {
          'naive-ui': [
            'useMessage',
            'useNotification',
            'NButton',
            'NPopconfirm',
            'NIcon',
          ]
        }
      ]
    }),
    Components({
      resolvers: [NaiveUiResolver()]
    }),
    VitePWA({
      registerType: null,
      devOptions: {
        enabled: false
      },
      workbox: {
        disableDevLogs: true,
        globPatterns: [],
        runtimeCaching: [],
        navigateFallback: null,
        cleanupOutdatedCaches: true,
      },
      manifest: {
        name: 'Email Transfer Station',
        short_name: 'Email Station',
        description: 'Email Transfer Station',
        theme_color: '#ffffff',
        background_color: '#ffffff',
        icons: [
          {
            src: '/logo.png',
            sizes: '512x512',
            type: 'image/png'
          }
        ]
      }
    })
  ],
  resolve: {
    alias: [
      {
        find: '@',
        replacement: fileURLToPath(new URL('./src', import.meta.url))
      }
    ]
  },
  define: {
    'import.meta.env.PACKAGE_VERSION': JSON.stringify(process.env.npm_package_version),
  }
})
