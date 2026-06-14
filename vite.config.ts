import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react-swc'
import path from 'path'

export default defineConfig({
  base: '/',

  plugins: [react()],

  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },

  server: {
    proxy: {
      '/api': {
        target: 'https://backend-api-lzw0.onrender.com',
        changeOrigin: true,
        secure: true,
        ws: false,
        configure: (proxy) => {
          proxy.on('proxyReq', (proxyReq, req) => {
            if (req.headers['authorization']) {
              proxyReq.setHeader('authorization', req.headers['authorization'])
            }

            proxyReq.method = req.method ?? proxyReq.method
          })

          proxy.on('error', (err) => {
            console.error('[proxy error]', err)
          })

          proxy.on('proxyRes', (proxyRes, req) => {
            console.log('[proxy]', req.method, req.url, '→', proxyRes.statusCode)
          })
        },
      },
    },
  },
})