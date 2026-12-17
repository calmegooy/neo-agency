import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '')
  const apiTarget = env.NEO_AGENCY_API_TARGET || 'http://127.0.0.1:8194'

  return {
    plugins: [react()],
    build: {
      outDir: 'dist',
      emptyOutDir: true,
    },
    server: {
      host: '127.0.0.1', port: 5194, strictPort: true,
      fs: { deny: ['.env', '.env.*', '**/info-akun.md', '**/.git/**', '**/api/**', '**/*.{pem,crt,sqlite}'] },
      proxy: {
        '/api': apiTarget,
      },
    },
  }
})
