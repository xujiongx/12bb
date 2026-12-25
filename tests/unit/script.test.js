import assert from 'node:assert/strict';
import test from 'node:test';
import { formatScript, parseScript } from '../../src/features/studio/script.js';
import { buffet } from '../fixtures/buffet.js';

test('自助餐台本按原顺序导入八句，兼容行尾和行间的反斜杠', () => {
  for (const separator of ['\n', '\\\n', '\\ \r\n', '\\']) {
    const lines = parseScript(buffet.join(separator));
    assert.deepEqual(lines.map((line) => line.who), Array(4).fill(['bubu', 'yier']).flat());
    assert.equal(formatScript(lines), buffet.join('\n'));
  }
});

test('兼容中英文冒号、空白行、连续同角色，保留正文中的冒号和空格', () => {
  assert.deepEqual(parseScript('\uFEFF 布布 :  时间：19:30  开饭！  \r\r\n　布布　：  好呀～  \\'), [
    { who: 'bubu', text: '时间：19:30  开饭！' },
    { who: 'bubu', text: '好呀～' },
  ]);
});

test('单张台词卡内的换行与原有反斜杠可往返，冒号不会产生额外角色', () => {
  const lines = [
    { who: 'yier', text: '第一行\n布布：一起吃饭吧！\n\n再见～' },
    { who: 'bubu', text: '看这里\\一二：\\n\\' },
  ];
  const text = formatScript(lines);
  assert.equal(text.split('\n').length, 2);
  assert.deepEqual(parseScript(text), lines);
});

test('未标明角色、未知角色和空台词会指出原始行号，不会遗漏部分内容', () => {
  assert.throws(() => parseScript('　\n  '), /请粘贴/);
  for (const bad of ['一二你好', '小兔：你好', '：你好', '布布：   \\']) {
    assert.throws(() => parseScript('布布：早安\n\n' + bad + '\n一二：好呀'), /第 3 行/);
  }
  assert.throws(() => formatScript([{ who: 'bubu', text: '　' }]), /第 1 行/);
});

test('每句允许 120 字，超长报错，不截断台词', () => {
  const source = '一二：' + '好'.repeat(120);
  assert.equal(formatScript(parseScript(source)), source);
  assert.throws(() => parseScript('布布：早\n' + source + '啊'), /第 2 行.*120/);
});
