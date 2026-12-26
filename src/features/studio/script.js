import { names } from './presets.js';

function validate(who, text, row, cast) {
  if (who === undefined || !Object.hasOwn(cast, who)) {
    const hint = cast === names
      ? '请用「一二：台词」或「布布：台词」'
      : '找不到角色，请用「声音库里的名称：台词」或先在声音库添加声音';
    throw Error('第 ' + row + ' 行' + hint);
  }
  if (!text.trim()) throw Error('第 ' + row + ' 行的台词为空，请补充内容');
  if (text.length > 120) throw Error('第 ' + row + ' 行超过 120 字，请分行并标明角色');
}

// Screen productions have a fixed cast. Only the recording studio passes the voice library.
export function parseScript(input, cast = names) {
  const speakers = new Map(Object.entries(cast).map(([who, name]) => [name, who]));
  const lines = [];
  // Markdown sometimes leaves a single backslash between speakers. Match names literally.
  const rows = input
    .replace(/(?<!\\)\\(?=([^\\\r\n:：]+)[:：])/g, (slash, name) =>
      speakers.has(name.trim()) ? '\n' : slash,
    )
    .split(/\r\n?|\n/);
  rows.forEach((raw, i) => {
    const row = raw.trim();
    if (!row) return;
    const match = row.match(/^([^:：]+)[:：](.*)$/s);
    const who = speakers.get(match?.[1].trim());
    const text = (match?.[2] ?? '')
      .replace(/(?<!\\)\\$/, '')
      .trim()
      .replace(/\\([\\n])/g, (_, c) => (c === 'n' ? '\n' : '\\'));
    validate(who, text, i + 1, cast);
    lines.push({ who, text });
  });
  if (!lines.length) throw Error('请粘贴台本，例如「一二：你好呀！」');
  return lines;
}

export function formatScript(lines, cast = names) {
  if (!lines.length) throw Error('请先写下台词');
  return lines
    .map(({ who, text }, i) => {
      validate(who, text, i + 1, cast);
      // Keep each editor card on one physical line, even when it contains a line break.
      return cast[who] + '：' + text.replace(/\\/g, '\\\\').replace(/\r\n?|\n/g, '\\n');
    })
    .join('\n');
}
