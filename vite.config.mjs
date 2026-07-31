import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  build: {
    // No source maps in production (§8).
    sourcemap: false,
    rollupOptions: {
      output: {
        // GSAP is large and changes far less often than app code — give it its
        // own chunk so a content edit doesn't bust the animation bundle.
        // Vite 8 runs on rolldown, which takes manualChunks as a function only;
        // the object form silently fails to type-check and throws at build.
        manualChunks(id) {
          if (id.includes('node_modules/gsap')) return 'gsap'
        },
      },
    },
  },
})
