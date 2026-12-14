import { defineConfig } from 'vite'

/** Keep Three.js in a cacheable chunk. */
export default defineConfig({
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
