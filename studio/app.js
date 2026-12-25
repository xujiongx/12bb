'use strict';
(() => {
  const $ = (s) => document.querySelector(s);
  const all = (s) => [...document.querySelectorAll(s)];
  const { clips, rate, speak, dispose, wav } = studioAudio;
  const names = { yier: '一二', bubu: '布布' };
  const face = (who) => Toy.portrait(who === 'bubu');
  const paths = {
    volume: 'M4 9h4l5-5v16l-5-5H4z M16.5 8.5a5 5 0 0 1 0 7 M19.5 5.5a9 9 0 0 1 0 13',
    shirt: 'M8 3a4 4 0 0 0 8 0l6 3-2 6-3-1v10H7V11l-3 1-2-6Z',
    pen: 'M11 4H6a3 3 0 0 0-3 3v11a3 3 0 0 0 3 3h11a3 3 0 0 0 3-3v-6 M9 15l1-4 8-8a2.12 2.12 0 0 1 3 3l-8 8Z M16.5 4.5l3 3',
    magic: 'M2.5 10v4M7 6v12M11.5 3v18M16 7v10M20.5 10v4',
    speed: 'M3.8 18a10 10 0 1 1 16.4 0H3.8Z M12 14l4-6 M12 13a1 1 0 1 0 0 2 1 1 0 0 0 0-2',
    gap: 'M3 10v4M7 6v12M17 6v12M21 10v4M10.6 12h2.8',
    headphones:
      'M3 14v-2a9 9 0 0 1 18 0v2 M5 12h2a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1H5a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2ZM19 12h-2a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2a2 2 0 0 0 2-2v-4a2 2 0 0 0-2-2Z',
    help: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M9 9a3 3 0 1 1 5 2.3c-1 .8-2 1.1-2 2.5 M12 17h.04',
    cards:
      'M8 5h11a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z M16 2H5a2 2 0 0 0-2 2v12 M10 10h7m-7 4h5',
    down: 'M6 9l6 6 6-6',
    lock: 'M12 2 4 5v6c0 4.5 2.8 8 8 11 5.2-3 8-6.5 8-11V5Z M8.5 11.5l2.5 2.5 4.5-5',
    trash: 'M4 6h16 M9 6V3h6v3M6 6l1 13q0 2 2 2h6q2 0 2-2l1-13 M10 10v7m4-7v7',
    download: 'M12 3v12m-5-5 5 5 5-5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4',
  };
  function icon(id) {
    if (!paths[id]) return Toy.icon(id);
    return `<svg width="19" height="19" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round"><path d="${paths[id]}"/></svg>`;
  }
  $('#logo').innerHTML = face('yier') + face('bubu');
  for (const el of all('[data-i]')) el.innerHTML = icon(el.dataset.i);

  const examples = [
    [
      '公园野餐',
      ['yier', '布布，今天的阳光好暖呀。我们带上小蛋糕，一起去公园野餐吧！'],
      ['bubu', '一二，我把小蛋糕装好啦。还有你最喜欢的草莓牛奶！'],
    ],
    ['早安电台', ['yier', '早上好呀！今天是晴天，记得把好心情也一起带出门哦。']],
    ['布布的晚安', ['bubu', '忙了一天，辛苦啦。把今天的烦恼交给我，祝你做个甜甜的梦。']],
    [
      '奶茶暗号',
      ['bubu', '一二，你猜猜我把什么藏在了身后？'],
      ['yier', '我闻到奶茶的香味啦，是不是还加了小珍珠？'],
      ['bubu', '答对了！你的那杯加了双份珍珠。'],
    ],
  ];
  const storageKey = '12bb.studio.v1';
  const preset = (index) => examples[index].slice(1).map(([who, text]) => ({ who, text }));
  let lines = preset(0);
  const speed = $('#speed'),
    gap = $('#gap'),
    rows = $('#rows');
  const state = () => JSON.stringify({ lines, speed: speed.value, gap: gap.value });
  const initial = state();
  let lastNotice,
    busy = false;
  function notify(text, undo) {
    clearTimeout(lastNotice);
    $('#notice span').textContent = text;
    $('#notice').hidden = false;
    $('#undo').hidden = !undo;
    $('#undo').onclick = () => {
      $('#notice').hidden = true;
      undo();
    };
    lastNotice = setTimeout(() => ($('#notice').hidden = true), undo ? 7500 : 4500);
  }
  function changed() {
    try {
      localStorage.setItem(storageKey, state());
    } catch {}
    const stale = state() !== track.key;
    $('#badge').textContent = preview
      ? preview.label
      : track.demo
        ? '示例'
        : stale
          ? '上一版'
          : '已生成';
    if (!preview)
      $('#save').innerHTML = icon('download') + (stale && track.demo ? '导出示例' : '导出 WAV');
    $('#badge').title =
      $('#badge').textContent === '上一版' ? '台本有变动，重新生成后再导出新版' : '';
    $('#gap').disabled = busy || lines.length === 1;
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
    if (preview?.row != null) restoreTrack();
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
          <button class="single" title="试听这一句" aria-label="试听第 ${i + 1} 句">${icon('play')}</button>
          <button class="remove" title="删除这一句" aria-label="删除第 ${i + 1} 句">${icon('trash')}</button>
        </div></div>
        <textarea rows="2" maxlength="120" aria-label="第 ${i + 1} 句台词" placeholder="写下想让${names[line.who]}说的话…"></textarea>`;
      const select = item.querySelector('select'),
        input = item.querySelector('textarea');
      select.value = line.who;
      select.onchange = () => {
        if (preview?.row != null) restoreTrack();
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
        if (preview?.row != null) restoreTrack();
        line.text = input.value;
        count();
        changed();
      };
      item.querySelector('.single').onclick = () => {
        if (preview?.row === i) return restoreTrack();
        generate(i);
      };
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
  $('#help').onclick = () => $('#tips').showModal();
  $('#examples').onclick = () => $('#presets').showModal();
  for (const el of all('.dismiss')) el.onclick = () => el.closest('dialog').close();
  for (const dialog of all('dialog'))
    dialog.onclick = (e) => {
      const box = dialog.getBoundingClientRect();
      if (
        e.target === dialog &&
        (e.clientX < box.left ||
          e.clientX > box.right ||
          e.clientY < box.top ||
          e.clientY > box.bottom)
      )
        dialog.close();
    };
  examples.forEach(([title, first], i) => {
    const choice = document.createElement('button');
    choice.innerHTML = face(first[0]) + `<div>${title}<span>${first[1]}</span></div>`;
    choice.onclick = () => {
      $('#presets').close();
      const old = lines;
      lines = preset(i);
      render();
      notify('已换成「' + title + '」', () => {
        lines = old;
        render();
      });
    };
    $('#choices').append(choice);
  });

  // The same sample offsets drive playback, waveform, active speaker and WAV export.
  function compose(parts, silence) {
    const pause = Math.round(silence * rate);
    const total = parts.reduce((n, p) => n + p.audio.length, 0) + (parts.length - 1) * pause;
    const samples = new Float32Array(total);
    let start = 0;
    const regions = parts.map(({ who, audio, row }) => {
      samples.set(audio, start);
      const end = start + audio.length,
        region = { who, start, end, row };
      start = end + pause;
      return region;
    });
    return { samples, regions, duration: total / rate };
  }
  const sample = compose(
    lines.map(({ who }, row) => ({ who, row, audio: clips['demo_' + who] })),
    +gap.value,
  );
  let track = { ...sample, key: initial, demo: true },
    preview,
    ctx,
    source,
    started,
    raf,
    position = 0;
  const current = () => preview || track;
  const canvas = $('#wave'),
    seek = $('#seek'),
    play = $('#play');
  const time = (seconds) =>
    [Math.floor(seconds / 60), Math.floor(seconds % 60)]
      .map((x) => String(x).padStart(2, '0'))
      .join(':');
  let bars = [],
    buffer;
  function measure() {
    const width = canvas.clientWidth,
      height = canvas.clientHeight;
    canvas.width = Math.round(width * devicePixelRatio);
    canvas.height = Math.round(height * devicePixelRatio);
    const { samples, regions } = current(),
      n = Math.max(1, Math.floor(width / 5));
    const stride = samples.length / n;
    bars = Array.from({ length: n }, (_, i) => {
      let energy = 0;
      for (let j = Math.floor(i * stride); j < Math.floor((i + 1) * stride); j++)
        energy += samples[j] ** 2;
      const middle = (i + 0.5) * stride;
      const who = regions.find((r) => middle >= r.start && middle < r.end)?.who;
      return { size: Math.max(3, height * Math.min(0.99, Math.sqrt(energy / stride) * 3.18)), who };
    });
    paint();
  }
  function paint() {
    const g = canvas.getContext('2d');
    const w = canvas.clientWidth,
      h = canvas.clientHeight,
      step = w / bars.length;
    const fraction = position / current().duration;
    g.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
    g.clearRect(0, 0, w, h);
    bars.forEach(({ size, who }, i) => {
      g.fillStyle = who === 'yier' ? '#f68b75' : who === 'bubu' ? '#72beab' : '#d9ccbf';
      g.globalAlpha = i / bars.length < fraction ? 0.42 : 1;
      g.beginPath();
      g.roundRect((i + 0.5) * step - 1.55, (h - size) / 2, 3.1, size, 2);
      g.fill();
    });
    g.globalAlpha = 1;
    if (fraction > 0) {
      g.fillStyle = '#613d33';
      g.fillRect(w * fraction - 1, 0, 2, h);
    }
    seek.value = position;
    $('#elapsed').textContent = time(position);
    const active =
      source &&
      current().regions.find((r) => position * rate >= r.start && position * rate < r.end);
    for (const who of Object.keys(names))
      $('#bear-' + who).classList.toggle('speaking', active?.who === who);
    for (const [i, node] of [...rows.children].entries()) {
      node.classList.toggle('reading', active?.row === i && (preview || state() === track.key));
    }
  }
  function controls() {
    play.innerHTML = icon(source ? 'pause' : 'play');
    play.title = source ? '暂停' : '播放';
    play.setAttribute('aria-label', play.title);
    $('#room').classList.toggle('playing', !!source);
    for (const ref of all('.ref')) {
      const listening = preview?.ref === ref.dataset.speaker;
      ref.setAttribute('aria-pressed', String(listening));
      ref.querySelector('i').innerHTML = icon(listening ? 'close' : 'volume');
    }
    all('.single').forEach((el, i) => (el.innerHTML = icon(preview?.row === i ? 'close' : 'play')));
  }
  function stop() {
    cancelAnimationFrame(raf);
    if (source) {
      position = Math.max(0, ctx.currentTime - started);
      source.onended = null;
      source.stop();
      source.disconnect();
      source = null;
    }
    controls();
    paint();
  }
  function display() {
    position = 0;
    buffer = null;
    seek.max = current().duration;
    $('#duration').textContent = time(current().duration);
    $('#track-title').textContent = preview ? (preview.ref ? '原声试听' : '单句试听') : '成品试听';
    $('#save').innerHTML = preview ? icon('undo') + '返回成品' : icon('download') + '导出 WAV';
    controls();
    measure();
    changed();
  }
  function restoreTrack() {
    stop();
    preview = null;
    display();
  }
  function unlock() {
    ctx ??= new AudioContext();
    if (ctx.state !== 'running') ctx.resume().catch(() => notify('请点击播放按钮试听'));
  }
  function start() {
    unlock();
    if (position >= current().duration - 0.01) position = 0;
    if (!buffer) {
      buffer = ctx.createBuffer(1, current().samples.length, rate);
      buffer.copyToChannel(current().samples, 0);
    }
    source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);
    source.onended = restoreTrack;
    started = ctx.currentTime - position;
    source.start(0, position);
    controls();
    function tick() {
      position = Math.min(current().duration, ctx.currentTime - started);
      paint();
      raf = requestAnimationFrame(tick);
    }
    tick();
  }
  play.onclick = () => (source ? stop() : start());
  seek.oninput = () => {
    const value = +seek.value,
      resume = !!source;
    stop();
    position = value;
    paint();
    if (resume) start();
  };
  new ResizeObserver(measure).observe(canvas);
  for (const ref of all('.ref'))
    ref.onclick = () => {
      const who = ref.dataset.speaker;
      if (preview?.ref === who) return restoreTrack();
      stop();
      preview = { ...compose([{ who, audio: clips[who] }], 0), ref: who, label: names[who] };
      display();
      start();
    };
  $('#save').onclick = () => {
    if (preview) return restoreTrack();
    const link = document.createElement('a');
    link.download = '一二布布-' + (track.demo ? '公园野餐' : '口播-' + Date.now()) + '.wav';
    link.href = URL.createObjectURL(wav(track.samples));
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 60000);
  };

  const cache = new Map();
  const cacheKey = (who, text) => JSON.stringify([who, text, +speed.value]);
  for (const { who, text } of lines)
    cache.set(cacheKey(who, speechText(text)[0]), clips['demo_' + who]);
  function lock(on) {
    busy = on;
    for (const el of all('.editor :is(button,select,textarea,input)')) el.disabled = on;
    $('#cancel').disabled = false;
    $('#gap').disabled = on || lines.length === 1;
    $('#generate').hidden = on;
    $('#busy').hidden = !on;
    $('#notice').hidden = true;
  }
  function level(samples) {
    // Keep some headroom, with a short ramp at the join to prevent edge clicks.
    let peak = 0;
    for (const x of samples) peak = Math.max(peak, Math.abs(x));
    if (peak < 0.001) throw Error('这句没有发出声音，请补充中文台词再试。');
    const gain = Math.min(1.2, 0.96 / peak);
    for (let i = 0; i < samples.length; i++) {
      samples[i] *= gain * Math.min(1, i / 120, (samples.length - i - 1) / 120);
    }
    return samples;
  }
  let idleTimer;
  async function generate(index) {
    if (busy) return;
    const single = index !== undefined;
    const plan = lines
      .map(({ who, text }, row) => ({ who, parts: speechText(text), row }))
      .filter((p) => !single || p.row === index);
    const empty = plan.find((p) => !p.parts.length);
    if (empty) {
      rows.children[empty.row].querySelector('textarea').focus();
      return notify('请在第 ' + (empty.row + 1) + ' 行写下要说的话');
    }
    unlock();
    restoreTrack();
    lock(true);
    clearTimeout(idleTimer);
    const began = Date.now();
    const count = plan.reduce((n, p) => n + p.parts.length, 0);
    let done = 0;
    const tick = () =>
      ($('#running').textContent = '已用时 ' + time((Date.now() - began) / 1000) + ' · 在本机处理');
    const timer = setInterval(tick, 500);
    tick();
    const rendered = [];
    let error;
    try {
      for (const { who, parts, row } of plan) {
        const audio = [];
        for (const text of parts) {
          const id = cacheKey(who, text);
          if (!cache.has(id)) {
            const progress = (p) => {
              $('#progress').textContent =
                p < 1
                  ? '正在加载声音模型 ' + Math.round(p * 100) + '%'
                  : `正在生成${names[who]}的台词 · ${done + 1}/${count}`;
            };
            progress(0);
            const samples = await speak(text, who, +speed.value, progress);
            cache.set(id, level(samples));
            if (cache.size > 64) cache.delete(cache.keys().next().value);
          }
          audio.push({ who, audio: cache.get(id) });
          done++;
        }
        rendered.push({
          who,
          row,
          audio: audio.length === 1 ? audio[0].audio : compose(audio, 0.12).samples,
        });
      }
      stop();
      const result = compose(rendered, +gap.value);
      if (single) preview = { ...result, row: index, label: names[lines[index].who] };
      else {
        preview = null;
        track = { ...result, key: state() };
        if (matchMedia('(max-width:940px)').matches)
          $('#player').scrollIntoView({ block: 'nearest' });
      }
      display();
      start();
    } catch (e) {
      error = e;
    } finally {
      clearInterval(timer);
      lock(false);
      idleTimer = setTimeout(dispose, 180000);
    }
    if (error?.name === 'AbortError') notify('已取消，保留上次的成品');
    else if (error) {
      console.error(error);
      notify(
        /模型|台词|发出声音/.test(error.message)
          ? error.message
          : '生成失败，请尝试缩短台词，或用桌面 Chrome 重新打开。',
      );
    }
  }
  $('#generate').onclick = () => generate();
  $('#cancel').onclick = dispose;
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (
      saved?.lines?.length &&
      saved.lines.every(
        (l) => Object.hasOwn(names, l.who) && typeof l.text === 'string' && l.text.length <= 120,
      )
    ) {
      lines = saved.lines;
      speed.value = saved.speed;
      gap.value = saved.gap;
    }
  } catch {}
  sliders();
  render();
  display();
})();
