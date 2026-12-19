import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath } from 'node:url'

const page = (file: string) => fileURLToPath(new URL(file, import.meta.url))

export default defineConfig({
  plugins: [react(), tailwindcss()],
  base: './',
  build: {
    rollupOptions: {
      // 첫 화면(index.html) + 읽은 소설 기록지(/reading/)
      input: {
        main: page('./index.html'),
        reading: page('./reading/index.html'),
      },
    },
  },
})
