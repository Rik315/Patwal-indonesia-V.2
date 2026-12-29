import path from 'node:path'
import { defineConfig } from 'vite'
import tailwind from '@tailwindcss/vite'
import fs from 'node:fs'
import { createRequire } from 'node:module'
const api = createRequire(import.meta.url)('./board.cjs')
const files = ['data', 'models', 'city', 'district', 'simulation', 'director', 'game']
function serve(server) {
  server.middlewares.use(api.createBoard())
}
export default defineConfig({
  plugins: [
    tailwind(),
    {
      name: 'patwal-engine',
      resolveId(id) {
        if (id === 'virtual:patwal') return '\0patwal'
      },
      load(id) {
        if (id !== '\0patwal') return
        for (const f of files) this.addWatchFile(path.resolve(f + '.js'))
        return (
          "import * as THREE from 'three';import {Reflector} from 'three/addons/objects/Reflector.js';import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';\n" +
          files.map((f) => fs.readFileSync(f + '.js', 'utf8')).join('\n;\n') +
          '\nexport {cfg,menu,vehicle,people,fleets,plate,startGame,full,cinema,tour,missions,emergency,origins,plateTypes,cities,buildPerson,save,changeCity};'
        )
      },
      configureServer: serve,
      configurePreviewServer: serve,
    },
  ],
  build: { chunkSizeWarningLimit: 2400 },
  server: { fs: { deny: ['.env', '.env.*', '*.sqlite*', '**/.git/**'] } },
})
