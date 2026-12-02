import {existsSync} from "node:fs"

import {defineConfig} from "astro/config"

if (existsSync(".env")) process.loadEnvFile()

export default defineConfig({
  server: {port: 8120},
  vite: {
    server: {strictPort: true},
    preview: {strictPort: true},
  },
})
