import { createWriteStream } from 'node:fs';
import { mkdir, readFile, readdir, rename, rm } from 'node:fs/promises';
import { pipeline } from 'node:stream/promises';

const dist = new URL('../dist/', import.meta.url);
const voice = new URL('zipvoice/', dist);
const output = new URL('../offline/', import.meta.url);
const filename = '一二布布的小屋.html';
const temp = new URL(filename + '.' + process.pid + '.tmp', output);

function invalid(name) {
  throw Error(
    '语音模型缺失或不完整（' + name + '）。请运行 pnpm model:setup 后重试 pnpm build:offline。',
  );
}

async function runtimeFile(name) {
  try {
    return await readFile(new URL('runtime/' + name, voice), 'utf8');
  } catch (error) {
    if (error.code === 'ENOENT') invalid(name);
    throw error;
  }
}

async function manifest() {
  const loader = await runtimeFile('loader.js');
  // prepare-model.py writes a JSON assignment. Never execute the generated loader in Node.
  const match = loader.match(/^window\.studioRuntime\s*=\s*(\{.*\});$/m);
  if (!match) invalid('loader.js');
  const runtime = JSON.parse(match[1]);
  const { parts, size, dataSize, program } = runtime;
  if (
    !Array.isArray(parts) ||
    !parts.length ||
    parts.some((name, i) => name !== 'part-' + String(i).padStart(2, '0') + '.js') ||
    !Number.isSafeInteger(size) ||
    !Number.isSafeInteger(dataSize) ||
    dataSize <= 0 ||
    size <= dataSize ||
    typeof program !== 'string' ||
    !program.trim()
  ) {
    invalid('loader.js');
  }
  return runtime;
}

async function licenses() {
  const names = (await readdir(voice)).filter((name) => name.endsWith('.txt')).sort();
  if (!names.length) throw Error('找不到 dist/zipvoice/ 下的许可文件。');
  const notes = [];
  for (const name of ['THIRD-PARTY.md', ...names]) {
    notes.push(name + '\n' + (await readFile(new URL(name, voice), 'utf8')));
  }
  return Buffer.from(notes.join('\n\n')).toString('base64');
}

async function* page() {
  const html = await readFile(new URL('index.html', dist), 'utf8');
  const end = html.lastIndexOf('</body>');
  if (end < 0) throw Error('dist/index.html 缺少 </body>。');
  const runtime = await manifest();
  const inline = JSON.stringify(runtime).replaceAll('<', '\\u003c');
  yield html.slice(0, end);
  yield '<script id="offline-licenses" type="text/plain">' + (await licenses()) + '</script>\n';
  yield '<script>window.studioRuntime = ' + inline + ';</script>\n';

  // Keep only one generated model part in memory and respect the loader's ordering.
  let bytes = 0;
  for (const name of runtime.parts) {
    const source = await runtimeFile(name);
    const payload = source.match(/^studioModelPart\("([A-Za-z0-9+/]+={0,2})"\);\s*$/)?.[1];
    if (!payload || payload.length % 4) invalid(name);
    bytes += Buffer.byteLength(payload, 'base64');
    yield '<script type="application/octet-stream" id="' + name + '">';
    yield payload;
    yield '</script>\n';
  }
  if (bytes !== runtime.size) invalid('模型总字节数');
  yield html.slice(end);
}

await mkdir(output, { recursive: true });
try {
  await pipeline(page(), createWriteStream(temp));
  await rename(temp, new URL(filename, output));
  console.log('已生成 offline/' + filename);
} finally {
  await rm(temp, { force: true });
}
