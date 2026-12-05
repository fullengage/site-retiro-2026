import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

// A landing /dna precisa do HTML próprio (noindex e og) já na primeira resposta.
function entradaDna(): Plugin {
  const reescrever = (url: string | undefined) => {
    if (!url) return url
    const caminho = url.split('?')[0]
    if (caminho !== '/dna') return url
    const consulta = url.includes('?') ? url.slice(url.indexOf('?')) : ''
    return `/dna.html${consulta}`
  }
  return {
    name: 'entrada-dna',
    configureServer(server) {
      server.middlewares.use((req, _res, next) => {
        req.url = reescrever(req.url)
        next()
      })
    },
    configurePreviewServer(server) {
      server.middlewares.use((req, _res, next) => {
        req.url = reescrever(req.url)
        next()
      })
    },
  }
}

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react(), entradaDna()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  build: {
    chunkSizeWarningLimit: 850,
    rollupOptions: {
      input: {
        main: path.resolve(__dirname, 'index.html'),
        dna: path.resolve(__dirname, 'dna.html'),
      },
      output: {
        manualChunks: {
          'three-core': ['three'],
          'r3f-drei': ['@react-three/fiber', '@react-three/drei'],
          'motion-vendor': ['framer-motion'],
        },
      },
    },
  },
})
