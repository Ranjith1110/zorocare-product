import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { fs: { allow: [fileURLToPath(new URL('./', import.meta.url)),
    fileURLToPath(new URL('../server/src/care/', import.meta.url))] } },
})
