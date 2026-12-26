import { listVoices, voiceNames, voiceRevision } from '../../audio/registry.js';
import { examples, preset } from './presets.js';
import { demos } from './demos.js';
import { setupScriptDialog } from './script-dialog.js';
import { $, all, face, icon, notify, voiceHue } from './ui.js';

const storageKey = '12bb.studio.v1';

export function createEditor({ onChange, onPreview, canRetake, onRetake }) {
  let lines = preset();
  let busy = false;
  let revision = voiceRevision();
  // Keep deleted voices identifiable even after saving the draft or reloading.
  const labels = new Map();
  const speed = $('#speed'),
    gap = $('#gap'),
    rows = $('#rows');
  const read = () => ({ lines, speed: speed.value, gap: gap.value });

  function refreshRetakes() {
    all('.retake').forEach((button, i) => {
      button.hidden = !canRetake(lines[i], speed.value);
    });
  }

  function changed() {
    const voiceLabels = Object.fromEntries(lines.map(({ who }) => [who, labels.get(who)]));
    try {
      localStorage.setItem(storageKey, JSON.stringify({ ...read(), voiceLabels }));
    } catch {
      // The current in-memory script still works when storage is disabled.
    }
    gap.disabled = busy || lines.length === 1;
    refreshRetakes();
    onChange(read());
  }

  function sliders() {
    for (const input of [speed, gap]) {
      const ratio = (input.value - input.min) / (input.max - input.min);
      input.style.setProperty('--value', ratio * 100 + '%');
    }
    $('#speed-value').value = (+speed.value).toFixed(2).replace(/0$/, '') + '×';
    $('#gap-value').value = (+gap.value).toFixed(1) + ' s';
  }
  for (const el of [speed, gap])
    el.oninput = () => {
      sliders();
      changed();
    };

  function render(focus) {
    const voices = listVoices();
    for (const { id, name } of voices) labels.set(id, name);
    rows.replaceChildren();
    lines.forEach((line, i) => {
      const item = document.createElement('div');
      item.className = 'line';
      item.innerHTML = `<div class="line-top">
      <div class="speaker"><span></span><i>${icon('down')}</i>
        <select aria-label="第 ${i + 1} 句角色"></select>
      </div>
      <div class="line-tools"><em></em>
        <button class="retake" hidden title="重新生成并试听这一句" aria-label="重配第 ${i + 1} 句">重配</button>
        <button class="single" title="试听这一句" aria-label="试听第 ${i + 1} 句">${icon('play')}</button>
        <button class="remove" title="删除这一句" aria-label="删除第 ${i + 1} 句">${icon('trash')}</button>
      </div></div>
      <textarea rows="2" maxlength="120" aria-label="第 ${i + 1} 句台词"></textarea>`;
      const select = item.querySelector('select'),
        input = item.querySelector('textarea');
      for (const { id, name } of voices) select.add(new Option(name, id));
      if (!Object.hasOwn(voiceNames, line.who)) {
        const missing = new Option('声音缺失 · ' + (labels.get(line.who) || '请重新选择'), line.who);
        missing.disabled = true;
        select.add(missing);
      }
      select.value = line.who;
      function updateSpeaker() {
        const label = select.selectedOptions[0].textContent;
        item.dataset.speaker = line.who;
        item.style.setProperty('--voice-hue', voiceHue(line.who));
        item.classList.toggle('missing', !Object.hasOwn(voiceNames, line.who));
        item.querySelector('.portrait')?.remove();
        item.querySelector('.speaker').insertAdjacentHTML('afterbegin', face(line.who));
        item.querySelector('.speaker span').textContent = label;
        select.title = label;
        input.placeholder = '写下想让' + label + '说的话…';
      }
      updateSpeaker();
      select.onchange = () => {
        line.who = select.value;
        updateSpeaker();
        changed();
      };
      input.value = line.text;
      const count = () => (item.querySelector('em').textContent = input.value.length + '/120');
      count();
      input.oninput = () => {
        line.text = input.value;
        count();
        changed();
      };
      item.querySelector('.single').onclick = () => onPreview(i);
      item.querySelector('.retake').onclick = () => onRetake(i);
      item.querySelector('.remove').onclick = () => {
        const original = lines.slice();
        if (lines.length === 1) lines = [{ who: line.who, text: '' }];
        else lines.splice(i, 1);
        render();
        notify('已删除台词', () => {
          lines = original;
          render(i);
        });
      };
      rows.append(item);
    });
    if (focus !== undefined) {
      const field = rows.children[focus].querySelector('textarea');
      field.focus({ preventScroll: true });
      field.scrollIntoView({ block: 'nearest' });
    }
    changed();
  }
  $('#add').onclick = () => {
    const speakers = [...new Set(lines.map((line) => line.who))].filter((id) =>
      Object.hasOwn(voiceNames, id),
    );
    const next = speakers[speakers.indexOf(lines.at(-1).who) + 1] ?? speakers[0];
    lines.push({ who: next ?? listVoices()[0].id, text: '' });
    render(lines.length - 1);
  };

  function changeScript(next, message, first = 0, demo = false) {
    const old = read();
    if (demo) {
      speed.value = '1';
      sliders();
    }
    const scroll = rows.scrollTop;
    lines = next;
    render();
    rows.scrollTop = rows.children[first].offsetTop - rows.children[0].offsetTop;
    notify(message, () => {
      lines = old.lines;
      speed.value = old.speed;
      gap.value = old.gap;
      sliders();
      render();
      rows.scrollTop = scroll;
    });
  }

  setupScriptDialog({
    read,
    onImport(incoming, append) {
      // Fill an empty last row left by “添加一句” instead of leaving a blank in the script.
      const current = lines.at(-1).text.trim() ? lines : lines.slice(0, -1);
      const message = (append ? '已追加 ' : '已导入 ') + incoming.length + ' 句台词';
      if (append) changeScript(current.concat(incoming), message, current.length);
      else changeScript(incoming, message);
    },
  });

  examples.forEach(([title, first], i) => {
    const choice = document.createElement('button');
    choice.innerHTML = face(first[0]) + `<div>${title}<span>${first[1]}</span></div>`;
    const select = () => {
      if ($('#presets').open) $('#presets').close();
      changeScript(preset(i), '已换成「' + title + '」', 0, !!demos[i]);
    };
    choice.onclick = select;
    $('#choices').append(choice);
    if (demos[i]) {
      const button = document.createElement('button');
      button.dataset.studioDemo = demos[i].id;
      button.title = '切换台本和配音，使用正常语速，可撤销';
      button.innerHTML =
        face(first[0]) + title.split(' · ')[0] + '<span>' + (examples[i].length - 1) + ' 句</span>';
      button.onclick = select;
      $('#studio-demos').append(button);
    }
  });

  function lock(on) {
    busy = on;
    for (const el of all('.editor :is(button,select,textarea,input), [data-studio-demo]'))
      el.disabled = on;
    $('#cancel').disabled = false;
    $('#gap').disabled = on || lines.length === 1;
    $('#generate').hidden = on;
    $('#busy').hidden = !on;
    $('#studio-notice').hidden = true;
    if (!on) refreshRetakes();
  }

  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (
      Array.isArray(saved?.lines) &&
      saved.lines.length &&
      saved.lines.every(
        (l) =>
          typeof l?.who === 'string' && l.who && typeof l.text === 'string' && l.text.length <= 120,
      )
    ) {
      lines = saved.lines;
      for (const [id, label] of Object.entries(saved.voiceLabels || {})) {
        if (typeof label === 'string') labels.set(id, label);
      }
      if (saved.speed != null) speed.value = saved.speed;
      if (saved.gap != null) gap.value = saved.gap;
    }
  } catch {
    // Start with the demo if an old draft is unreadable.
  }
  sliders();
  render();
  return {
    read,
    lock,
    refreshVoices() {
      if (revision === voiceRevision()) return;
      revision = voiceRevision();
      const scroll = rows.scrollTop;
      render();
      rows.scrollTop = scroll;
    },
    get busy() {
      return busy;
    },
  };
}
