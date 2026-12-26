import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

const licenses = ['three', 'mp4-muxer', 'webm-muxer', 'fflate'].map((pkg) => {
  const name = pkg === 'three' ? 'Three.js and RoundedBoxGeometry' : pkg;
  const text = readFileSync(new URL('../LICENSE', import.meta.resolve(pkg)), 'utf8');
  return '<!-- ' + name + '\n' + text + '-->\n';
});

export default defineConfig({
  base: './',
  // Do not scan the reference galleries or generated offline HTML for imports.
  optimizeDeps: { entries: ['index.html'] },
  plugins: [
    viteSingleFile(),
    {
      name: 'third-party-licenses',
      apply: 'build',
      transformIndexHtml(html) {
        return html.replace('</head>', () => licenses.join('') + '</head>');
      },
    },
  ],
  build: { target: 'es2020', modulePreload: false },
});
