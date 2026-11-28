import path from 'node:path'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// Builds the content script as one classic (IIFE) file plus content.css; Chrome loads both from dist/.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { alias: { '@': path.resolve(import.meta.dirname, './src') } },
  define: { 'process.env.NODE_ENV': '"production"', __VERSION__: JSON.stringify(process.env.VERSION || '0.0.0') },
  build: {
    outDir: '../dist',
    emptyOutDir: true,
    cssCodeSplit: false, assetsInlineLimit: 1e6,
    lib: { entry: 'src/main.tsx', formats: ['iife'], name: 'SeatFinder', fileName: () => 'content.js', cssFileName: 'content' },
  },
})
