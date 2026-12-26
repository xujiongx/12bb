import { actions, cameras, scenes, players, newShot, readScript, writeScript } from './script.js';
import { formatScript } from '../studio/script.js';
import { face, icon } from '../studio/ui.js';

export function editor(root, { update, select, replace, saveHistory }) {
  const $ = (sel) => root.querySelector(sel);
  const rows = $('.rows'),
    modal = $('#play-dialog'),
    source = modal.querySelector('textarea');
  let shots, active;
  function highlight(i) {
    rows.children[active]?.removeAttribute('aria-current');
    active = i;
    const el = rows.children[i];
    el.setAttribute('aria-current', 'true');
    if (
      el.offsetTop < rows.scrollTop ||
      el.offsetTop + el.offsetHeight > rows.scrollTop + rows.clientHeight
    )
      rows.scrollTop = el.offsetTop - 8;
  }
  function render(script) {
    shots = script;
    rows.replaceChildren(
      ...shots.map((shot, i) => {
        const silent = shot.who === 'silent';
        const row = document.createElement('div');
        row.className = 'shot';
        row.dataset.who = shot.who;
        row.innerHTML =
          '<div class="line"><button class="locate"></button><div class="speaker"></div><div class="speech"></div><button class="remove"></button></div><div class="directions"><div class="reorder"><button class="earlier"></button><button class="later"></button></div></div>';
        const prefix = '第 ' + (i + 1) + ' 镜';
        function button(name, title, content, run) {
          const b = row.querySelector('.' + name);
          b.title = title;
          b.setAttribute('aria-label', title);
          b.innerHTML = content;
          b.onclick = run;
          return b;
        }
        function dropdown(key, options, label) {
          const el = document.createElement('select');
          el.setAttribute('aria-label', prefix + label);
          el.title = label;
          for (const [value, name] of Object.entries(options)) el.add(new Option(name, value));
          el.value = shot[key];
          el.onchange = () => {
            saveHistory();
            shot[key] = el.value;
            if (key === 'who') {
              shot.seconds ??= 2;
              render(shots);
            }
            update(i);
          };
          return el;
        }
        button('locate', '定位到' + prefix, String(i + 1).padStart(2, '0'), () => select(i));
        const speaker = row.querySelector('.speaker');
        speaker.innerHTML = silent ? icon('video') : face(shot.who);
        speaker.append(dropdown('who', players, '角色'));
        const speech = row.querySelector('.speech');
        const field = document.createElement(silent ? 'input' : 'textarea');
        field.setAttribute('aria-label', prefix + (silent ? '时长' : '台词'));
        field.spellcheck = false;
        if (silent) {
          field.type = 'number';
          field.min = 0.5;
          field.max = 15;
          field.step = 0.05;
          field.value = shot.seconds;
          speech.append('表演 ', field, ' 秒');
        } else {
          field.rows = 1;
          field.maxLength = 120;
          field.value = shot.text;
          field.placeholder = '写一句台词…';
          speech.append(field);
          field.onpaste = (e) => {
            const input = e.clipboardData?.getData('text/plain') || '';
            if (/^\s*(?:【[^】]+】)?\s*(?:一二|布布|无对白)\s*[:：]/.test(input)) {
              e.preventDefault();
              open(input);
            }
          };
        }
        field.onfocus = () => select(i);
        field.oninput = () => {
          if (silent) shot.seconds = Number(field.value);
          else shot.text = field.value;
          update(i, true);
        };
        button('remove', '删除' + prefix, icon('trash'), () => {
          saveHistory();
          shots.splice(i, 1);
          render(shots);
          update(Math.min(i, shots.length - 1));
        }).disabled = shots.length === 1;
        const move = (delta) => {
          saveHistory();
          [shots[i], shots[i + delta]] = [shots[i + delta], shots[i]];
          render(shots);
          update(i + delta);
        };
        button('earlier', '上移' + prefix, icon('down'), () => move(-1)).disabled = !i;
        button('later', '下移' + prefix, icon('down'), () => move(1)).disabled =
          i === shots.length - 1;
        const tools = row.querySelector('.directions');
        tools.prepend(
          dropdown('scene', scenes, '场景'),
          dropdown('action', actions, '动作'),
          dropdown('camera', cameras, '景别'),
        );
        row.onclick = (e) => {
          if (!e.target.closest('button,select,input,textarea')) select(i);
        };
        return row;
      }),
    );
  }
  function add(silent) {
    saveHistory();
    shots.push(newShot(shots.at(-1), silent));
    render(shots);
    update(shots.length - 1);
    rows.lastChild.querySelector('textarea,input').focus({ preventScroll: true });
  }
  $('#play-add').onclick = () => add(false);
  $('#play-silent').onclick = () => add(true);
  const problem = modal.querySelector('.error');
  function open(value) {
    source.value = value;
    problem.textContent = '';
    modal.showModal();
    source.focus();
  }
  $('#play-import').onclick = () => open('');
  $('#play-studio').onclick = () => {
    try {
      const draft = JSON.parse(localStorage.getItem('12bb.studio.v1'));
      if (draft?.lines?.some(({ who }) => who !== 'yier' && who !== 'bubu')) {
        problem.textContent = '熊熊剧场只支持一二和布布，请粘贴这两位角色的台词。';
        return;
      }
      source.value = formatScript(draft?.lines || []);
      problem.textContent = '';
    } catch {
      problem.textContent = '暂时没有可读取的录音棚台本，可以直接粘贴。';
    }
  };
  $('#play-copy').onclick = async () => {
    let text;
    try {
      text = writeScript(shots);
    } catch (e) {
      problem.textContent = e.message;
      return;
    }
    try {
      await navigator.clipboard.writeText(text);
      problem.textContent = '已复制当前剧本和分镜设置。';
    } catch {
      source.value = text;
      source.select();
      problem.textContent = '请手动复制已选中的剧本。';
    }
  };
  function apply(append) {
    try {
      const script = readScript(source.value);
      replace(append ? [...shots, ...script] : script, append ? shots.length : 0, !append);
      modal.close();
    } catch (e) {
      problem.textContent = e.message;
    }
  }
  $('#play-append').onclick = () => apply(true);
  $('#play-replace').onclick = () => apply(false);
  return { render, highlight };
}
