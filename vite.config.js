import { existsSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';

const raiz = import.meta.dirname;
const ignorar = new Set(['node_modules', 'dist', 'src', 'tests', 'public']);

// Toda pasta da raiz com um index.html vira uma página: um treco novo é só uma pasta nova.
const paginas = Object.fromEntries(
  readdirSync(raiz, { withFileTypes: true })
    .filter(d => d.isDirectory() && !d.name.startsWith('.') && !ignorar.has(d.name))
    .filter(d => existsSync(resolve(raiz, d.name, 'index.html')))
    .map(d => [d.name, resolve(raiz, d.name, 'index.html')])
);

export default defineConfig({
  base: './', // funciona em usuario.github.io/repositorio/ sem configurar nada
  build: { rollupOptions: { input: { inicio: resolve(raiz, 'index.html'), ...paginas } } }
});
