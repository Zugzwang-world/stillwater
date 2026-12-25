import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const here = (path: string) => new URL(path, import.meta.url).pathname
export default defineConfig({
  root: here('.'),
  plugins: [react()],
  server: { fs: { allow: [here('..')] } },
  build: { outDir: here('dist'), emptyOutDir: true, target: 'es2022' },
})
