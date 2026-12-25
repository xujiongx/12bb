// Optional build step. All paths are relative to this file, no npm install required.
import { readFileSync, writeFileSync } from 'node:fs';
const file = (path) => new URL(path, import.meta.url);
const read = (path) => readFileSync(file(path), 'utf8');
const credits = [
  'Three.js r180 and RoundedBoxGeometry',
  read('vendor/THREE-LICENSE.txt'),
  'Real photographic backgrounds from Poly Haven (CC0)',
  'Sergej Majboroda · https://polyhaven.com/a/brown_photostudio_02 · https://polyhaven.com/a/comfy_cafe',
  'Dimitrios Savva, Jarod Guest · https://polyhaven.com/a/garden_nook',
  '角色原作者为黄小B。本地模型依照用户提供的三视图和动作参考制作。',
].join('\n');
const single = read('index.html')
  .replace('<head>', () => '<head>\n<!-- ' + credits + ' -->')
  .replace(
    /<link rel="stylesheet" href="style.css"\s*\/?>/,
    () => '<style>\n' + read('style.css') + '\n</style>',
  )
  .replace(
    /<script src="([\w./-]+)"><\/script>/g,
    (_, path) =>
      '<script>\n/* ' + path + ' */\n' + read(path).replace(/<\/script/gi, '<\\/script') + '\n</script>',
  );
if (single.includes('script src=') || single.includes('rel="stylesheet"'))
  throw Error('Unbundled external file');
writeFileSync(file('一二布布换装屋.html'), single);
