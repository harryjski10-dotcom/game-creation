import { defineConfig } from 'vite';

export default defineConfig({
  // Relative asset URLs work on project sites such as GitHub Pages.
  base: './',
  build: { target: 'es2022' },
});
