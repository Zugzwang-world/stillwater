import { existsSync } from 'node:fs'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const here = (path: string) => new URL(path, import.meta.url).pathname
export default defineConfig({
  root: here('.'),
  plugins: [react()],
  // The film's door only opens when the file is there.
  define: { __FILM__: JSON.stringify({ there: existsSync(here('public/film/stillwater.mp4')), poster: existsSync(here('public/film/poster.jpg')) }) },
  server: { fs: { allow: [here('..')] } },
  build: { outDir: here('dist'), emptyOutDir: true, target: 'es2022' },
})
