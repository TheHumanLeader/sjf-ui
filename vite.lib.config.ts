import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

const require = createRequire(import.meta.url)

export default defineConfig({
  plugins: [
    vue({ features: { vapor: true, optionsAPI: false } }),
    {
      name: 'sjf-material-symbols-license',
      generateBundle() {
        this.emitFile({
          type: 'asset',
          fileName: 'LICENSE.material-symbols.txt',
          source: readFileSync(require.resolve('@material-symbols/font-400/LICENSE')),
        })
      },
    },
  ],
  build: {
    lib: {
      entry: fileURLToPath(new URL('./src/index.ts', import.meta.url)),
      formats: ['es'],
      fileName: 'sjf-ui',
      cssFileName: 'style',
    },
    rolldownOptions: { external: ['vue'] },
  },
})
