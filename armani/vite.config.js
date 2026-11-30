import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';

// Espelho do Armani Residences. Usa as mesmas texturas e o mesmo céu do Poly Haven
// que o Vista Artefacto (pasta public/assets na raiz do repositório).
// Arquivos só do Armani ficam em public/assets/armani/.
export default defineConfig({
  root: fileURLToPath(new URL('.', import.meta.url)),
  base: './',
  publicDir: fileURLToPath(new URL('../public/assets', import.meta.url)),
  server: { host: true },
  envDir: fileURLToPath(new URL('.', import.meta.url)),
});
