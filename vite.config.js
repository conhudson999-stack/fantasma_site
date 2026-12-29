import { resolve } from 'path'
import { defineConfig } from 'vite'

export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        privacy: resolve(__dirname, 'privacy.html'),
        privateTraining: resolve(__dirname, 'private-soccer-training-wilmington-nc.html'),
        smallGroup: resolve(__dirname, 'small-group-soccer-training-wilmington-nc.html'),
        collegePathway: resolve(__dirname, 'college-pathway-soccer-training-wilmington-nc.html'),
      },
    },
  },
})
