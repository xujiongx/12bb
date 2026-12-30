import { savedLines } from '../voices/phrases.js';
import { voiceNames } from '../../audio/registry.js';
import { formatScript, parseScript } from './script.js';
import { $, notify } from './ui.js';

export function setupScriptDialog({ read, onImport }) {
  const dialog = $('#script-dialog');
  const text = $('#script-text');
  const status = $('#script-status');
  const instructions = $('#script-instructions');
  const hint = instructions.textContent;
  const append = $('#append-script');
  const replace = $('#replace-script');
  let parsed;

  function validate() {
    parsed = null;
    let message = '每句最多 120 字，中英文冒号都可以。';
    const hasText = !!text.value.trim();
    if (hasText) {
      try {
        parsed = parseScript(text.value, voiceNames);
        const counts = new Map();
        for (const { who } of parsed) counts.set(who, (counts.get(who) || 0) + 1);
        message = [
          `共 ${parsed.length} 句`,
          ...Array.from(counts, ([who, n]) => `${voiceNames[who]} ${n} 句`),
        ].join(' · ');
      } catch (err) {
        message = err.message;
      }
    }
    status.textContent = message;
    text.setAttribute('aria-invalid', String(hasText && !parsed));
    append.disabled = replace.disabled = !parsed;
  }

  function open(value, manualCopy = false) {
    $('#script-title').textContent = manualCopy ? '复制台本' : '粘贴导入';
    instructions.textContent = manualCopy ? '请复制下方已选中的台本。' : hint;
    status.hidden = $('.script-actions').hidden = text.readOnly = manualCopy;
    const saved = $('#script-favorites');
    const lines = savedLines();
    saved.hidden = manualCopy || !lines.length;
    saved.textContent = '加入小布一二收藏的 ' + lines.length + ' 句台词';
    saved.onclick = () => {
      text.value = [text.value.trimEnd(), ...lines].filter(Boolean).join('\n');
      validate();
      text.focus();
      text.setSelectionRange(text.value.length, text.value.length);
    };
    text.value = value;
    text.removeAttribute('aria-invalid');
    if (!manualCopy) validate();
    dialog.showModal();
    text.focus();
    if (manualCopy) text.select();
    else text.setSelectionRange(0, 0);
    text.scrollTop = 0;
  }

  $('#import-script').onclick = () => open('');
  // Read the user's paste before the single-line editor enforces maxlength.
  $('#rows').onpaste = (event) => {
    const value = event.clipboardData?.getData('text/plain');
    if (!event.target.matches('textarea:enabled') || !value) return;
    const known = new Set(Object.values(voiceNames));
    const hasSpeaker = (row) => known.has(row.match(/^([^:：]+)[:：]/)?.[1].trim());
    if (!value.split(/[\r\n]/).some(hasSpeaker)) return;
    event.preventDefault();
    open(value);
  };
  text.oninput = validate;
  for (const button of [append, replace]) {
    button.onclick = () => {
      dialog.close();
      onImport(parsed, button === append);
    };
  }

  $('#copy-script').onclick = async () => {
    let value;
    try {
      value = formatScript(read().lines, voiceNames);
    } catch (err) {
      return notify(err.message);
    }
    try {
      await navigator.clipboard.writeText(value);
      notify('已复制台本');
    } catch {
      // Some browsers restrict clipboard access on a local file.
      open(value, true);
    }
  };
}
