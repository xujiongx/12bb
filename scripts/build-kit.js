import { build } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { copyFile, cp, mkdir, access, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { actionNames, pairMoves, labels, sets, palette, builtInCharacters } from '../src/characters/runtime.js';
import { colors, hueNames } from '../src/features/wardrobe/catalog.js';
import { kitLibrary } from './kit-library.js';

const root = fileURLToPath(new URL('../', import.meta.url));
const voiceDir = resolve(root, 'public/zipvoice');

export async function buildKit({
  outDir = resolve(root, 'offline/12bb-kit'), assetsDir = resolve(root, 'assets'),
  withModel = false, withAssets = false,
} = {}) {
  const { characters, voices, packs } = await kitLibrary(withAssets ? assetsDir : null);
  if (withModel) {
    await access(resolve(voiceDir, 'runtime/loader.js')).catch(() => {
      throw Error('本地模型缺失，请先运行 pnpm model:setup。');
    });
  }
  const options = { outDir, emptyOutDir: false, copyPublicDir: false, target: 'es2020', modulePreload: false };
  await mkdir(outDir, { recursive: true });
  await build({
    root, configFile: false, publicDir: false,
    build: {
      ...options,
      lib: {
        entry: { characters: 'src/characters/runtime.js', voices: 'src/audio/runtime.js' },
        formats: ['es'], fileName: (_, name) => name + '.mjs',
      },
      rolldownOptions: { external: (id) => id === 'three' || id.startsWith('three/') },
    },
  });
  await build({
    root: resolve(root, 'examples/kit'), configFile: false, publicDir: false,
    base: './', plugins: [viteSingleFile()], build: options,
  });
  // The preview must work under file:// without fetch. Keep user text out of executable JS.
  const extra = { characters: characters.slice(builtInCharacters.length), packs };
  if (extra.characters.length || Object.keys(packs).length) {
    const path = resolve(outDir, 'index.html');
    const html = await readFile(path, 'utf8');
    const data = JSON.stringify(extra).replaceAll('<', '\\u003c');
    await writeFile(path, html.replace('</head>', () =>
      '<script type="application/json" id="kit-assets">' + data + '</script></head>'));
  }
  const catalog = { version: 1, characters, voices, actionNames,
    pairMoves: [...pairMoves], sets, labels, palette, colors, hueNames };
  await writeFile(resolve(outDir, 'catalog.json'), JSON.stringify(catalog, null, 2));
  await writeFile(resolve(outDir, 'voice-packs.json'), JSON.stringify(packs));
  await copyFile(resolve(root, 'docs/THREE-LICENSE.txt'), resolve(outDir, 'THREE-LICENSE.txt'));
  await copyFile(resolve(root, 'docs/asset-library.md'), resolve(outDir, 'README.md'));
  await cp(voiceDir, resolve(outDir, 'zipvoice'), {
    recursive: true, filter: (path) => withModel || path !== resolve(voiceDir, 'runtime'),
  });
  console.log('已生成 ' + outDir + '，包含 ' + characters.length + ' 个角色，' + voices.length + ' 种音色选项。');
}

if (import.meta.main) {
  await buildKit({
    withModel: process.argv.includes('--with-model'),
    withAssets: process.argv.includes('--with-assets'),
  });
}
