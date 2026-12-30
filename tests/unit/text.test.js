import assert from 'node:assert/strict';
import test from 'node:test';
import { speechText } from '../../src/audio/text.js';

test('中文台词保留原句和姓名，空行和纯符号跳过', () => {
  const line = '布布，今天的阳光好暖呀。我们带上小蛋糕，一起去公园野餐吧！';
  assert.deepEqual(speechText(line), [line]);
  assert.deepEqual(speechText(' ！？？？… 🐻🐼 1️⃣'), []);
  assert.deepEqual(speechText('一二！❤\r\n布布。\n\n🌸\n好'), ['一二！', '布布。', '好']);
});

test('末尾波浪号按完整句子收尾，保留问句、感叹和数值区间', () => {
  assert.deepEqual(speechText('吃得开心最重要～'), ['吃得开心最重要。']);
  assert.deepEqual(speechText('好吗？～～  \n好呀！~'), ['好吗？', '好呀！']);
  assert.deepEqual(speechText('等3～5分钟～'), ['等三至五分钟。']);
});

test('年月日和时刻按语境读数', () => {
  assert.deepEqual(speechText('2027年12月25日 09:05'), ['二零二七年十二月二十五日九点零五分']);
  assert.deepEqual(speechText('2027-05-07 00:00:03'), ['二零二七年五月七日零点零分零三秒']);
  assert.deepEqual(speechText('17:30开播，18:00下播。'), ['十七点三十分开播，十八点整下播。']);
});

test('计数、千分位、小数、温度和百分比保留数值', () => {
  assert.deepEqual(speechText('10，11，111，10001，10101'), [
    '十，十一，一百一十一，一万零一，一万零一百零一',
  ]);
  assert.deepEqual(speechText('100号有123,456.5元'), ['一百号有十二万三千四百五十六点五元']);
  assert.deepEqual(speechText('-3.5℃，湿度５０.０５％。'), [
    '负三点五摄氏度，湿度百分之五十点零五。',
  ]);
});

test('电话和编号逐位朗读，保留开头的零', () => {
  assert.deepEqual(speechText('电话138-0013-8000或010-12345678'), [
    '电话一三八零零一三八零零零或零一零一二三四五六七八',
  ]);
  assert.deepEqual(speechText('热线 12345，编号 0003'), ['热线一二三四五，编号零零零三']);
});

test('中文词典以近似发音和字母拼读替代无法识别的英文', () => {
  assert.deepEqual(speechText('Hello，AI～OK？'), ['哈喽，诶艾，欧凯？']);
  assert.deepEqual(speechText('B站见！'), ['比站见！']);
});

test('长台词优先按完整句子切分，连续无标点时均匀分段', () => {
  const sentence = '一二，布布，我来了。';
  assert.deepEqual(speechText(sentence.repeat(5)), [sentence.repeat(3), sentence.repeat(2)]);
  for (let length = 1; length <= 120; length++) {
    const line = '喵'.repeat(length);
    const chunks = speechText(line);
    assert.equal(chunks.join(''), line);
    assert.ok(chunks.every((s) => s.length <= 38 && (length < 12 || s.length >= 12)));
  }
});

test('没有标点的长句尽量不从两个角色的名字中间切开', () => {
  for (const name of ['一二', '布布']) {
    for (let size = 39; size <= 120; size++) {
      const at = Math.ceil(size / Math.ceil(size / 38));
      const line = '啊'.repeat(at - 1) + name + '呀'.repeat(size - at - 1);
      const chunks = speechText(line);
      assert.ok(chunks.some(s => s.includes(name)));
      assert.equal(chunks.join(''), line);
      assert.ok(chunks.every(s => s.length >= 12 && s.length <= 38));
    }
  }
});
