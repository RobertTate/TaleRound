import { defineConfig } from 'vite';
import pkg from './package.json' with { type: 'json' };

// base './' keeps the build portable: it works from any folder or static host path
// __APP_VERSION__ is the version from package.json, shown on the TaleRound badge in the top bar
export default defineConfig({
  base: './',
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
  // tests skip CSS unless asked; themes.test.ts reads themes.css as text
  test: { css: { include: [/themes\.css/] } },
});
