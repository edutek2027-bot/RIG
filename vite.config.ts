import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Relative base so the build works on GitHub Pages (/RIG/) and any sub-path.
export default defineConfig({
  base: './',
  plugins: [react()],
  // Compile down so older iPhones/Android phones can run it too.
  build: {
    target: ['es2019', 'safari13', 'chrome80'],
    // Fixed file names: a phone that still has an older index.html cached
    // keeps finding the script instead of getting a 404 and a blank page.
    rollupOptions: {
      output: { entryFileNames: 'assets/app.js', chunkFileNames: 'assets/[name].js', assetFileNames: 'assets/[name][extname]' },
    },
  },
});
