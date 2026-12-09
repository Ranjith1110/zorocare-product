import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { fs: { allow: [fileURLToPath(new URL('./', import.meta.url)),
    ...['validationRules.ts', 'uploadRules.ts'].map(file => fileURLToPath(new URL('../server/src/care/' + file, import.meta.url)))] } },
})
