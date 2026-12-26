import { addBundledVoice, initLibrary, libraryWarnings } from '../../audio/library.js';
import { maxPackBytes } from '../../audio/voice-pack.js';

// Treat repository files like uploads. One malformed JSON must not break the app build.
const packs = import.meta.glob('/assets/voices/*.voice.json', {
  eager: true,
  query: '?raw',
  import: 'default',
});
for (const [path, source] of Object.entries(packs)) {
  try {
    if (source.length > maxPackBytes) throw Error('声音包过大。');
    addBundledVoice(JSON.parse(source));
  } catch (error) {
    const reason = error instanceof SyntaxError ? '文件格式有误。' : error.message;
    libraryWarnings.push(path.split('/').at(-1) + ' · ' + reason);
  }
}
export const prepareLibrary = initLibrary;
