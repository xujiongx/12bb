import { examples, names, preset } from './presets.js';
import { demos } from './demos.js';
import { setupScriptDialog } from './script-dialog.js';
import { $, all, face, icon, notify } from './ui.js';

const storageKey = '12bb.studio.v1';

export function createEditor({ onChange, onPreview, canRetake, onRetake }) {
  let lines = preset();
  let busy = false;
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
    const key = JSON.stringify(read());
    try {
      localStorage.setItem(storageKey, key);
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
    rows.replaceChildren();
    lines.forEach((line, i) => {
      const item = document.createElement('div');
      item.className = 'line';
      item.dataset.speaker = line.who;
      item.innerHTML = `<div class="line-top">
      <div class="speaker">${face(line.who)}<span>${names[line.who]}</span><i>${icon('down')}</i>
        <select aria-label="第 ${i + 1} 句角色"><option value="yier">一二</option><option value="bubu">布布</option></select>
      </div>
      <div class="line-tools"><em></em>
        <button class="retake" hidden title="重新生成并试听这一句" aria-label="重配第 ${i + 1} 句">重配</button>
        <button class="single" title="试听这一句" aria-label="试听第 ${i + 1} 句">${icon('play')}</button>
        <button class="remove" title="删除这一句" aria-label="删除第 ${i + 1} 句">${icon('trash')}</button>
      </div></div>
      <textarea rows="2" maxlength="120" aria-label="第 ${i + 1} 句台词" placeholder="写下想让${names[line.who]}说的话…"></textarea>`;
      const select = item.querySelector('select'),
        input = item.querySelector('textarea');
      select.value = line.who;
      select.onchange = () => {
        line.who = select.value;
        item.dataset.speaker = line.who;
        item.querySelector('.portrait').outerHTML = face(line.who);
        item.querySelector('.speaker span').textContent = names[line.who];
        input.placeholder = '写下想让' + names[line.who] + '说的话…';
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
    lines.push({ who: lines.at(-1).who === 'yier' ? 'bubu' : 'yier', text: '' });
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
        face(first[0]) + title + '<span>' + (examples[i].length - 1) + ' 句</span>';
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
        (l) => Object.hasOwn(names, l.who) && typeof l.text === 'string' && l.text.length <= 120,
      )
    ) {
      lines = saved.lines;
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
    get busy() {
      return busy;
    },
  };
}
