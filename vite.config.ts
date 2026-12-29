import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// 顯示在設定頁，用來確認手機上是哪一版
const commit = loadEnv('', '.', 'GITHUB_').GITHUB_SHA?.slice(0, 7) ?? '本機'
const version = `${new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Taipei' })}（${commit}）`

export default defineConfig({
  define: { __APP_VERSION__: JSON.stringify(version) },
  // 用相對路徑，部署到 GitHub Pages 的子路徑時不用改設定
  base: './',
  plugins: [
    react(),
    VitePWA({
      // 由使用者按更新，避免打字打到一半被重新整理
      registerType: 'prompt',
      includeAssets: ['apple-touch-icon.png'],
      manifest: {
        name: 'speak-up',
        short_name: 'speak-up',
        lang: 'zh-Hant',
        start_url: './',
        scope: './',
        display: 'standalone',
        background_color: '#faf8f5',
        theme_color: '#faf8f5',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
        ],
      },
    }),
  ],
})
