import { clips, rate, wav } from '../../audio/engine.js';
import { compose } from './synthesis.js';
import { names } from './presets.js';
import { $, all, icon, time, notify } from './ui.js';

export function createPlayer(demoTrack) {
  const rows = $('#rows');
  let draftKey = demoTrack.key;
  let track = demoTrack,
    preview,
    ctx,
    source,
    started,
    raf,
    position = 0;
  const current = () => preview || track;
  const canvas = $('#wave'),
    seek = $('#seek'),
    play = $('#studio-play');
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
      node.classList.toggle('reading', active?.row === i && (preview || draftKey === track.key));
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

  function updateBadge() {
    const stale = draftKey !== track.key;
    const badge = $('#badge');
    badge.textContent = preview ? preview.label : track.demo ? '示例' : stale ? '上一版' : '已生成';
    badge.title = !preview && stale ? '台本有变动，重新生成后再导出新版' : '';
    $('#studio-save').innerHTML = preview
      ? icon('undo') + '返回成品'
      : icon('download') + (stale && track.demo ? '导出示例' : '导出 WAV');
  }
  function updateDraft(key) {
    draftKey = key;
    if (preview?.row != null) restoreTrack();
    else updateBadge();
  }
  function display() {
    position = 0;
    buffer = null;
    seek.max = current().duration;
    $('#duration').textContent = time(current().duration);
    $('#track-title').textContent = preview ? (preview.ref ? '原声试听' : '单句试听') : '成品试听';
    controls();
    measure();
    updateBadge();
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
  $('#studio-save').onclick = () => {
    if (preview) return restoreTrack();
    const link = document.createElement('a');
    link.download = '一二布布-' + (track.demo ? '公园野餐' : '口播-' + Date.now()) + '.wav';
    link.href = URL.createObjectURL(wav(track.samples));
    $('#player').append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 60000);
  };

  function playResult(result, key, row, who) {
    stop();
    if (row !== undefined) preview = { ...result, row, label: names[who] };
    else {
      preview = null;
      track = { ...result, key };
      if (matchMedia('(max-width:940px)').matches)
        $('#player').scrollIntoView({ block: 'nearest' });
    }
    display();
    start();
  }

  display();
  return {
    pause: () => (preview ? restoreTrack() : stop()),
    updateDraft,
    unlock,
    restoreTrack,
    playResult,
    isPreviewing: (row) => preview?.row === row,
  };
}
