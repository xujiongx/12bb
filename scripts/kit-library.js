import { readFile, readdir, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { builtInCharacters, validateCharacter } from '../src/characters/profiles.js';
import { builtins } from '../src/audio/registry.js';
import { decodeVoicePack, maxPackBytes } from '../src/audio/voice-pack.js';
import { rate } from '../src/audio/wav.js';

async function load(directory, suffix, limit, accept) {
  const files = await readdir(directory, { withFileTypes: true });
  for (const name of files.filter((f) => f.isFile() && f.name.endsWith(suffix)).map((f) => f.name).sort()) {
    try {
      const path = join(directory, name);
      if ((await stat(path)).size > limit) throw Error('素材包过大。');
      accept(JSON.parse(await readFile(path, 'utf8')));
    } catch (error) {
      throw Error(name + ' · ' + (error instanceof SyntaxError ? '文件格式错误。' : error.message));
    }
  }
}

function unique(list, item) {
  if (list.some((p) => p.id === item.id || p.name === item.name)) {
    throw Error('名称或 ID 重复，请检查「' + item.name + '」。');
  }
  list.push(item);
}

// An explicit repository export should be self-contained. Validate before writing any output.
export async function kitLibrary(assetsDir) {
  const characters = [...builtInCharacters];
  const voices = [...builtins];
  const packs = {};
  if (assetsDir) {
    await load(join(assetsDir, 'voices'), '.voice.json', maxPackBytes, (data) => {
      const { profile, samples } = decodeVoicePack(data);
      unique(voices, { ...profile, duration: samples.length / rate });
      packs[profile.id] = { ...profile, wavBase64: data.wavBase64 };
    });
    await load(join(assetsDir, 'characters'), '.character.json', 64 * 1024, (data) => {
      const profile = validateCharacter(data);
      if (profile.voiceId && !voices.some((v) => v.id === profile.voiceId)) {
        throw Error('缺少关联音色 ' + profile.voiceId + '，请补齐声音包或取消关联。');
      }
      unique(characters, profile);
    });
  }
  return { characters, voices, packs };
}
