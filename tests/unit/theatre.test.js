import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { decodeWav, rate } from '../../src/audio/wav.js';
import { formatScript } from '../../src/features/studio/script.js';
import { ranges } from '../../src/features/theatre/episode.js';
import { episode, readScript, writeScript } from '../../src/features/theatre/script.js';
import { buffet } from '../fixtures/buffet.js';
import { inlineAssets } from '../fixtures/inline-assets.js';

const assets = inlineAssets();
const { createScore } = await import('../../src/features/theatre/score.js');
assets.deregister();

test('剧场兼容录音棚台本，分镜指令、换行和无对白时长可复制后重新导入', () => {
  for (const separator of ['\n', '\\\r\n', '\\']) {
    assert.equal(formatScript(readScript(buffet.join(separator))), buffet.join('\n'));
  }
  const shots = readScript('【草莓园/挥手/特写】布布: 来呀！\n一二：等等我！\n无对白：1.75秒');
  assert.deepEqual(shots[0], {
    who: 'bubu',
    text: '来呀！',
    scene: 'field',
    action: 'wave',
    camera: 'close',
  });
  assert.equal(shots[1].scene, 'field');
  assert.equal(shots[2].seconds, 1.75);
  shots[1].text += '\n我拿篮子。';
  for (const script of [shots, episode()]) {
    assert.deepEqual(readScript(writeScript(script)), script);
  }
});

test('非法指令和角色标出原始行号，静音镜头时长校验在计算时间线前执行', () => {
  for (const row of ['【农场/贴贴/双人】布布：嗨', '【小木屋/贴贴】一二：你好', '小兔：你好']) {
    assert.throws(() => readScript('一二：早呀！\n\n' + row), /第 3 行/);
  }
  const [silent] = readScript('无对白：0.5秒');
  const score = createScore();
  for (const seconds of [0.5, 15]) {
    assert.equal(score.plan([{ ...silent, seconds }]).length, seconds * rate);
  }
  for (const seconds of [-1, 0, 0.49, 15.01, Infinity, NaN]) {
    assert.throws(() => score.plan([silent, { ...silent, seconds }]), /第 2 镜.*时长/);
  }
});

test('剧场示例的角色、字幕与音轨按原始采样点对齐，动作镜头不占用配音', () => {
  const source = new URL('../../src/features/theatre/strawberry.wav', import.meta.url);
  const recording = decodeWav(readFileSync(source));
  const score = createScore();
  const plan = score.plan(episode());
  assert.equal(plan.missing, 0);
  const audio = score.mix(plan, false);
  let previous = 0;
  let spoken = 0;
  for (const { from, to, start, end, who, text, seconds, cues } of plan.shots) {
    assert.equal(from, previous);
    assert.ok(to > from);
    previous = to;
    if (who === 'silent') {
      assert.deepEqual(cues, []);
      assert.equal(end - start, Math.round(seconds * rate));
      assert.ok(audio.subarray(start, end).every((v) => v === 0));
    } else {
      assert.deepEqual(audio.subarray(start, end), recording.subarray(...ranges[spoken++]));
      assert.ok(cues.every((c) => c.who === who));
      assert.equal(cues.map((c) => c.text).join(''), text);
      assert.equal(cues[0].start, 0);
      assert.equal(cues.at(-1).end, (end - start) / rate);
    }
  }
  assert.equal(spoken, ranges.length);
  assert.equal(previous, audio.length / rate);
});

test('调整景别和镜头顺序可复用录音，修改角色或对白则阻止混入旧语音', async (t) => {
  const score = createScore();
  t.after(score.cancel);
  const [first] = episode();
  const [meal] = readScript(buffet[2]);
  const script = [first, meal, { ...first, camera: 'close' }];
  const plan = score.plan(script);
  assert.equal(plan.missing, 0);
  assert.deepEqual(plan.shots[0].audio, plan.shots[2].audio);
  assert.notDeepEqual(plan.shots[1].audio, plan.shots[2].audio);
  const edited = [{ ...first, who: 'bubu' }, meal, { ...first, text: '今天去哪儿玩？' }];
  const changed = score.plan(edited);
  assert.equal(changed.missing, 2);
  assert.deepEqual(
    changed.shots.map((s) => !!s.audio),
    [false, true, false],
  );
  assert.throws(() => score.mix(changed, true), /配音/);
  await assert.rejects(score.generate(edited, score.cancel, new AbortController().signal), {
    name: 'AbortError',
  });
  assert.deepEqual(score.mix(score.plan(script), false), score.mix(plan, false));
});

test('同一无对白镜头预览与导出的环境音一致，关闭环境音后完全静音', () => {
  const score = createScore();
  const plan = score.plan(readScript('【草莓园/散步/全景】无对白：1.25秒'));
  const audio = score.mix(plan, true);
  assert.ok(audio.some((v) => Math.abs(v) > 0.005));
  assert.deepEqual(score.mix(plan, true), audio);
  assert.ok(score.mix(plan, false).every((v) => v === 0));
});
