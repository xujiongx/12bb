import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

const license = readFileSync(new URL('../LICENSE', import.meta.resolve('three')), 'utf8');

export default defineConfig({
  base: './',
  // Do not scan the reference galleries or generated offline HTML for imports.
  optimizeDeps: { entries: ['index.html'] },
  plugins: [
    viteSingleFile(),
    {
      name: 'three-license',
      apply: 'build',
      transformIndexHtml(html) {
        return html.replace(
          '</head>',
          () => '<!-- Three.js and RoundedBoxGeometry\n' + license + '-->\n</head>',
        );
      },
    },
  ],
  build: { target: 'es2020', modulePreload: false },
});
