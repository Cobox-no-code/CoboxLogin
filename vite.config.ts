// vite.config.ts
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'path'

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src'),
      './wallet/globalThis.safe/image.js': resolve(__dirname, 'src/empty-module.js'),
      './wallet/globalThis.safe/index.js': resolve(__dirname, 'src/empty-module.js'),
      './wallet/window.safe/image.js': resolve(__dirname, 'src/empty-module.js'),
      './wallet/window.safe/index.js': resolve(__dirname, 'src/empty-module.js'),
      process: 'process/browser',
      buffer: 'buffer/',
    },
  },  
  server: {
    fs: { strict: false },
    proxy: {
      '/api/loginUser': {
        target: 'https://us-central1-nocodestudio-6a434.cloudfunctions.net/loginUser',
        changeOrigin: true,
        rewrite: (path) => path.replace('/api/loginUser', ''),
        secure: true,
      },
      '/api/verifyToken': {
        target: 'https://us-central1-nocodestudio-6a434.cloudfunctions.net/verifyToken',
        changeOrigin: true,
        rewrite: (path) => path.replace('/api/verifyToken', ''),
        secure: true,
      },
      '/api': {
        target: 'https://us-central1-nocodestudio-6a434.cloudfunctions.net/',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, ''),
        secure: true,
      },
    },
  },
  define: {
    // global: 'globalThis',
    global: 'window',      
    'process.env.NODE_ENV': JSON.stringify(process.env.NODE_ENV),
  },
  optimizeDeps: {
    include: ['react', 'react-dom'],
  },
  build: {
    rollupOptions: {
      external: [],
    },
  },
})