import { names } from './presets.js';

const speakers = new Map(Object.entries(names).map(([who, name]) => [name, who]));

function validate(who, text, row) {
  if (!Object.hasOwn(names, who)) {
    throw Error('第 ' + row + ' 行请用「一二：台词」或「布布：台词」');
  }
  if (!text.trim()) throw Error('第 ' + row + ' 行的台词为空，请补充内容');
  if (text.length > 120) throw Error('第 ' + row + ' 行超过 120 字，请分行并标明角色');
}

export function parseScript(input) {
  const lines = [];
  // A copied Markdown line break can also arrive as a lone backslash between speakers.
  const rows = input.split(/\r\n?|\n|(?<!\\)\\(?=[ \t　]*(?:一二|布布)[ \t　]*[:：])/);
  rows.forEach((raw, i) => {
    const row = raw.trim();
    if (!row) return;
    const match = row.match(/^([^:：]+)[:：](.*)$/s);
    const who = speakers.get(match?.[1].trim());
    const text = (match?.[2] ?? '')
      .replace(/(?<!\\)\\$/, '')
      .trim()
      .replace(/\\([\\n])/g, (_, c) => (c === 'n' ? '\n' : '\\'));
    validate(who, text, i + 1);
    lines.push({ who, text });
  });
  if (!lines.length) throw Error('请粘贴台本，例如「一二：你好呀！」');
  return lines;
}

export function formatScript(lines) {
  if (!lines.length) throw Error('请先写下台词');
  return lines
    .map(({ who, text }, i) => {
      validate(who, text, i + 1);
      // Keep each editor card on one physical line, even when it contains a line break.
      return names[who] + '：' + text.replace(/\\/g, '\\\\').replace(/\r\n?|\n/g, '\\n');
    })
    .join('\n');
}
