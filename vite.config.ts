import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'
import { META_DESCRIPTION, OG_DESCRIPTION } from './src/config/shareMeta'

// Grava description, og:description e twitter:description a partir de shareMeta.ts.
function shareMetaHtml(): Plugin {
  return {
    name: 'share-meta-html',
    transformIndexHtml(html) {
      return html
        .replaceAll('__META_DESCRIPTION__', META_DESCRIPTION)
        .replaceAll('__OG_DESCRIPTION__', OG_DESCRIPTION)
    },
  }
}

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react(), shareMetaHtml()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  build: {
    chunkSizeWarningLimit: 1100,
    // O three entra só no chunk da sala. Sem isto, o manualChunk puxava o React
    // para dentro do pacote 3D e a home esperava esse download para abrir.
    modulePreload: {
      resolveDependencies(_filename, deps) {
        return deps.filter(dep => !dep.includes('Experience3D'))
      },
    },
    rollupOptions: {
      output: {
        manualChunks: {
          'motion-vendor': ['framer-motion'],
        },
      },
    },
  },
})
