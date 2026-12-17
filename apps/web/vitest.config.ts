import { defineConfig } from 'vitest/config';
export default defineConfig({
  resolve: { alias: { '@': new URL('./src', import.meta.url).pathname } },
  // tsconfig keeps JSX as-is for Next; tests that import a component need it compiled.
  oxc: { jsx: { runtime: 'automatic' } },
  test: { exclude: ['e2e/**', 'node_modules/**'], server: { deps: { inline: ['next'] } } },
});
