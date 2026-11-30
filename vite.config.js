import { defineConfig } from 'vite';
// base relativa: o build funciona em qualquer hospedagem estática gratuita (GitHub Pages, Netlify, Vercel).
export default defineConfig({ base: './', server: { host: true } });
