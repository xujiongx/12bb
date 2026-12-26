import { clips, rate, wav } from '../../audio/engine.js';
import { voiceNames } from '../../audio/registry.js';
import { studioBundle } from './bundle.js';
import { compose, matchDemo } from './demos.js';
import { names as boothActors } from './presets.js';
import { $, all, icon, time, notify, voiceHue, download } from './ui.js';

const fadeSeconds = 0.006;

function waveColor(who) {
  if (!who) return '#d9ccbf';
  if (who === 'yier') return '#f68b75';
  if (who === 'bubu') return '#72beab';
  return `hsl(${voiceHue(who)} 54% 60%)`;
}

export function createPlayer() {
  const rows = $('#rows');
  const bundle = $('#studio-bundle');
  let lines, exporting = false;
  let track,
    generated,
    demo,
    preview,
    ctx,
    source,
    dragging = false,
    resumeAfterSeek = false,
    tailUntil = 0,
    raf,
    position = 0;
  const current = () => preview || track;
  const canvas = $('#wave'),
    seek = $('#seek'),
    play = $('#studio-play');
  let bars = [],
    buffer;
  function measure() {
    if (!current()) return;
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
      return {
        size: Math.max(3, height * Math.min(0.99, Math.sqrt(energy / stride) * 3.18)),
        color: waveColor(who),
      };
    });
    paint();
  }
  function paint() {
    const g = canvas.getContext('2d');
    const w = canvas.clientWidth,
      h = canvas.clientHeight,
      step = w / bars.length;
    const fraction = current() ? position / current().duration : 0;
    g.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
    g.clearRect(0, 0, w, h);
    bars.forEach(({ size, color }, i) => {
      g.fillStyle = color;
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
    const speaker = $('#studio-speaking');
    const label = active ? voiceNames[active.who] : '';
    if (speaker.textContent !== label) speaker.textContent = label;
    for (const who of Object.keys(boothActors))
      $('#bear-' + who).classList.toggle('speaking', active?.who === who);
    for (const [i, node] of [...rows.children].entries()) {
      const reading = active?.row === i;
      if (reading && !node.classList.contains('reading')) {
        const { top, bottom } = node.getBoundingClientRect();
        const box = rows.getBoundingClientRect();
        if (top < box.top || bottom > box.bottom) rows.scrollTop += top - box.top - 4;
      }
      node.classList.toggle('reading', reading);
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
  function playhead({ offset, startTime }) {
    return Math.min(current().duration, offset + Math.max(0, ctx.currentTime - startTime));
  }
  function stop() {
    resumeAfterSeek = false;
    cancelAnimationFrame(raf);
    if (source) {
      position = playhead(source);
      const { node, gain, startTime, endTime, fade } = source;
      source = null;
      const now = ctx.currentTime;
      if (now <= startTime) {
        // A rapid seek can replace a queued source before its first sample.
        node.stop(now);
      } else if (now >= endTime - fade) {
        // The scheduled end ramp is already running.
        tailUntil = endTime;
      } else {
        // Compute the current attack level without relying on cancelAndHoldAtTime.
        const level = Math.min(1, (now - startTime) / fade);
        tailUntil = Math.min(endTime, now + fadeSeconds);
        gain.cancelScheduledValues(now);
        gain.setValueAtTime(level, now);
        gain.linearRampToValueAtTime(0, tailUntil);
        node.stop(tailUntil);
      }
    }
    controls();
    paint();
  }

  function updateDraft(draft, key) {
    stop();
    preview = null;
    lines = draft.lines;
    demo = matchDemo(draft);
    track = generated?.key === key ? generated : demo;
    display();
  }
  function display() {
    dragging = false;
    position = 0;
    buffer = null;
    const audio = current();
    const duration = audio?.duration ?? 0;
    const save = $('#studio-save');
    seek.max = duration;
    $('#elapsed').textContent = time(0);
    $('#duration').textContent = time(duration);
    $('#track-title').textContent = preview ? (preview.ref ? '原声试听' : '单句试听') : '成品试听';
    $('#badge').textContent =
      preview?.label ?? (track?.demo ? '示例' : track ? '已生成' : '待生成');
    $('#studio-empty').hidden = !!audio;
    play.disabled = seek.disabled = save.disabled = !audio;
    bundle.hidden = Boolean(preview);
    bundle.disabled = !track || exporting;
    save.innerHTML = preview
      ? icon('undo') + (track ? '返回成品' : '关闭试听')
      : icon('download') + '导出 WAV';
    for (const button of all('[data-studio-demo]')) {
      button.setAttribute('aria-pressed', String(button.dataset.studioDemo === demo?.demo));
    }
    controls();
    measure();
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
    const node = ctx.createBufferSource();
    const envelope = ctx.createGain();
    const gain = envelope.gain;
    node.buffer = buffer;
    node.connect(envelope);
    envelope.connect(ctx.destination);
    // Keep the new source silent until the previous playback has faded out.
    const startTime = Math.max(ctx.currentTime, tailUntil);
    const remaining = buffer.duration - position;
    const endTime = startTime + remaining;
    const fade = Math.min(fadeSeconds, remaining / 2);
    gain.setValueAtTime(0, startTime);
    gain.linearRampToValueAtTime(1, startTime + fade);
    gain.setValueAtTime(1, endTime - fade);
    gain.linearRampToValueAtTime(0, endTime);
    const playback = { node, gain, startTime, endTime, fade, offset: position };
    source = playback;
    node.onended = () => {
      node.onended = null;
      node.disconnect();
      envelope.disconnect();
      if (source !== playback) return;
      source = null;
      restoreTrack();
    };
    node.start(startTime, position);
    controls();
    function tick() {
      if (source !== playback) return;
      position = playhead(playback);
      paint();
      raf = requestAnimationFrame(tick);
    }
    tick();
  }
  play.onclick = () => (source ? stop() : start());
  // A drag can dispatch dozens of inputs. Restarting at each one would play
  // little disconnected fragments of speech, even with the 6 ms gain ramps.
  seek.onpointerdown = () => (dragging = true);
  function finishSeek() {
    dragging = false;
    if (!resumeAfterSeek) return;
    resumeAfterSeek = false;
    // Seeking to the end should not trigger start()'s replay-from-zero path.
    if (position < current().duration - 0.01) start();
  }
  seek.onchange = seek.onpointerup = seek.onpointercancel = seek.onblur = finishSeek;
  seek.oninput = () => {
    const value = +seek.value;
    if (source) {
      stop();
      resumeAfterSeek = true;
    }
    position = value;
    paint();
    if (!dragging) finishSeek();
  };
  new ResizeObserver(measure).observe(canvas);
  for (const ref of all('.ref'))
    ref.onclick = () => {
      const who = ref.dataset.speaker;
      if (preview?.ref === who) return restoreTrack();
      stop();
      preview = { ...compose([{ who, audio: clips[who] }], 0), ref: who, label: voiceNames[who] };
      display();
      start();
    };
  const filename = () => demo ? '一二布布-' + demo.title : '录音棚-口播-' + Date.now();
  $('#studio-save').onclick = () => {
    if (preview) return restoreTrack();
    if (track) download(filename() + '.wav', wav(track.samples));
  };
  bundle.onclick = async () => {
    if (!track || preview || exporting) return;
    exporting = bundle.disabled = true;
    bundle.textContent = '打包中…';
    try {
      download(filename() + '.zip', await studioBundle(track, lines, voiceNames));
    } catch {
      notify('打包失败，请缩短台本或分段导出。');
    } finally {
      exporting = false;
      bundle.textContent = '分轨 ZIP';
      bundle.disabled = !track;
    }
  };

  function playResult(result, key, row, who, retake = false) {
    stop();
    // Drop the previous mix only after a replacement line has succeeded.
    if (retake) generated = track = null;
    if (row !== undefined) preview = { ...result, row, label: voiceNames[who] };
    else {
      preview = null;
      generated = track = {
        samples: result.samples,
        regions: result.regions,
        duration: result.duration,
        key,
      };
      if (matchMedia('(max-width:940px)').matches)
        $('#player').scrollIntoView({ block: 'nearest' });
    }
    display();
    start();
  }

  return {
    pause() {
      dragging = false;
      if (preview) restoreTrack();
      else stop();
    },
    updateDraft,
    unlock,
    restoreTrack,
    playResult,
    isPreviewing: (row) => preview?.row === row,
  };
}
