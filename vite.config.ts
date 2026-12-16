import { defineConfig } from 'vite'

/** Keep Three.js in a cacheable chunk. */
export default defineConfig({
  // Keep bundles and worker URLs relative to the Pages project path.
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
