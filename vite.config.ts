import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// base: './' keeps the build portable: it works on GitHub Pages, Netlify,
// Vercel, or opened from a USB stick at the expo with `npm run preview`.
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  // Always revalidate, so the demo laptop never shows an old cached build after a rebuild.
  preview: { headers: { 'Cache-Control': 'no-cache' } },
})
