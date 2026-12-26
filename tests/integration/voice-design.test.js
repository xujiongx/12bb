import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { decodeVoicePack, maxPackBytes } from '../../src/audio/voice-pack.js';

const script = fileURLToPath(new URL('../../scripts/design-voice.py', import.meta.url));
const transcript = '今天阳光正好，我们一起去看森林里的第一朵花吧。';

// A stub supplies PCM in place of the optional Python model. No packages or weights needed.
test('本地文字设计的声音包可直接交给浏览器验证器', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), '12bb-design-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const output = join(dir, 'sun.voice.json');
  function run(...extra) {
    const result = spawnSync('python3', [
      '-S', script, '--model', dir, '--name', '小太阳', '--description', '温暖明亮',
      '--text', transcript, '--output', output, ...extra,
    ], { encoding: 'utf8', env: { ...process.env, PYTHONPATH: dir } });
    if (result.error) throw result.error;
    return result;
  }
  assert.equal(run('--help').status, 0);
  assert.match(run().stderr, /找不到本地模型/);
  const config = join(dir, 'config.json');
  await writeFile(config, '{"tts_model_type":"base"}');
  assert.match(run().stderr, /请选择.*VoiceDesign/);
  await writeFile(config, '{"tts_model_type":"voice_design"}');
  assert.match(run().stderr, /独立环境/);
  await writeFile(join(dir, 'torch.py'), 'float32 = "float32"\n');
  await writeFile(join(dir, 'qwen_tts.py'), `
import math, os
assert os.environ['HF_HUB_OFFLINE'] == os.environ['TRANSFORMERS_OFFLINE'] == '1'
class Qwen3TTSModel:
    @classmethod
    def from_pretrained(cls, path, *, local_files_only, device_map, dtype, attn_implementation):
        assert os.path.isdir(path) and local_files_only and device_map == 'cpu' and dtype == 'float32'
        return cls()
    def generate_voice_design(self, *, text, language, instruct, max_new_tokens):
        assert language == 'Chinese' and instruct == '温暖明亮'
        if text == '静音': return [[0.] * 48000], 24000
        if text == '太短': return [[0.] * 2000], 24000
        if text == '非数': return [[float('nan')] * 48000], 24000
        return [[0.2 * math.sin(i * 0.08) for i in range(72000)]], 24000
`);
  assert.match(run('--name', '无效：').stderr, /名称/);
  assert.match(run('--text', '静音').stderr, /没有声音/);
  assert.match(run('--text', '太短').stderr, /2 至 15/);
  assert.match(run('--text', '非数').stderr, /无效采样/);
  const result = run();
  assert.equal(result.status, 0, result.stderr);
  const data = await readFile(output);
  assert.ok(data.length <= maxPackBytes);
  const { profile, samples } = decodeVoicePack(JSON.parse(data));
  assert.equal(profile.name, '小太阳');
  assert.equal(profile.transcript, transcript);
  assert.equal(samples.length, 72000);
  assert.ok(Math.abs(samples[20] - Math.sin(1.6) * 0.2) < 0.0001);
  assert.match(run().stderr, /文件已存在/);
  assert.deepEqual(await readFile(output), data);
});
