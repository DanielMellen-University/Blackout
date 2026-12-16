import { defineConfig } from 'vite'

/** Keep Three.js in a cacheable chunk. */
export default defineConfig({
  // Relative asset and worker URLs so the static build works under the GitHub Pages project path /Blackout/.
  base: './',
  build: {
    rollupOptions: {
      output: {
        manualChunks(id: string): string | undefined {
          if (id.includes('node_modules/three/')) return 'three'
          return undefined
        },
      },
    },
  },
})
