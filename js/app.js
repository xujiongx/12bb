'use strict';
(() => {
  const $ = (s) => document.querySelector(s),
    all = (s) => Array.from(document.querySelectorAll(s));
  const { icon, portrait, lookArt, actionArt, labels, palette, colors, names, clamp } = Toy;
  const sets = [
    { name: '樱花祭', items: [6, 6, 6] },
    { name: '晚安云朵', items: [7, 7, 7] },
    { name: '棒球小将', items: [8, 8, 8] },
    { name: '小侦探', items: [9, 9, 9] },
    { name: '面包师', items: [10, 10, 10] },
    { name: '星月精灵', items: [11, 11, 11] },
  ];
  const setTab = labels.length;
  const tabs = [...labels, sets.map((s) => s.name)];
  const currentSet = (choices) =>
    sets.findIndex(({ items }) => items.every((id, k) => id === choices[k][0]));
  const wearSet = ({ items }) => items.map((id, k) => [id, colors[k][id]]);
  const { pairMoves, turnBear } = Toy;
  // Extra headroom for jumping, dancing, running, stretching and high fives.
  const headroom = { 2: 1.34, 3: 0.18, 11: 0.42, 12: 0.42, 16: 0.42 };
  const canvas = $('#stage'),
    bg = $('#background'),
    video = $('#live'),
    modal = $('#photo');
  const state = {
    actor: 0,
    tab: setTab,
    choices: [wearSet(sets[0]), wearSet(sets[3])],
    moves: [0, 0],
    phase: [0, 0],
    time: 0,
    paused: matchMedia('(prefers-reduced-motion: reduce)').matches,
    sync: true,
    pan: false,
    focus: false,
  };
  let stage;
  try {
    stage = new Toy.Stage(canvas, bg, $('#view'));
  } catch (error) {
    $('#fallback').hidden = false;
    console.error(error);
    return;
  }
  const mark = (b, val) => b.setAttribute('aria-pressed', String(!!val));
  function annotate(b, label) {
    b.title = label;
    b.setAttribute('aria-label', label);
  }
  const tick = '<span class="badge">' + icon('check', 13) + '</span>';
  let noticeTimer;
  function notify(text) {
    let n = $('#notice');
    clearTimeout(noticeTimer);
    n.textContent = text;
    n.hidden = false;
    noticeTimer = setTimeout(() => (n.hidden = true), 2450);
  }
  const btn = (el, title, html, cb) => {
    let b = document.createElement('button');
    annotate(b, title);
    b.innerHTML = html;
    b.onclick = cb;
    $(el).append(b);
    return b;
  };
  all('[data-icon]').forEach((b) => {
    b.innerHTML = icon(b.dataset.icon);
    if (b.getAttribute('aria-label')) b.title = b.getAttribute('aria-label');
  });
  $('#brand-mark').innerHTML = portrait(false) + portrait(true);
  function repaint(i) {
    Toy.wardrobe(stage.bears[i], state.choices[i]);
    dirty = true;
  }
  function select(i, tab = state.tab) {
    const switched = i !== state.actor;
    state.actor = i;
    state.tab = tab;
    refresh();
    revealSelection($('#outfits'));
    if (switched) revealSelection($('#moves'));
  }
  // Keep horizontal shelves reachable on phones and with a keyboard.
  function revealSelection(shelf) {
    const active = shelf.querySelector('[aria-pressed="true"]');
    if (!active) shelf.scrollLeft = 0;
    else if (
      active.offsetLeft < shelf.scrollLeft ||
      active.offsetLeft + active.offsetWidth > shelf.scrollLeft + shelf.clientWidth + 1
    )
      shelf.scrollLeft = active.offsetLeft - (shelf.clientWidth - active.offsetWidth) / 2;
  }
  function refresh() {
    let i = state.actor,
      k = state.tab,
      choices = state.choices[i],
      whole = k === setTab,
      [item, color] = whole ? [currentSet(choices), choices[0][1]] : choices[k];
    const canTint = whole ? item >= 0 : item > 0;
    all('.actors button').forEach((btn, j) => mark(btn, j === i));
    all('#categories button').forEach((btn, j) => mark(btn, j === k));
    $('#outfits').classList.toggle('sets', whole);
    $('#color-title').textContent = whole ? '套装色' : '配色';
    all('#outfits button').forEach((btn, j) => {
      btn.hidden = j >= tabs[k].length;
      mark(btn, item === j);
      if (btn.hidden) return;
      const id = whole ? sets[j].items[0] : j;
      const hue = palette[j === item ? color : colors[whole ? 0 : k][id]];
      const key = [i, k, hue].join('-');
      if (btn.dataset.art === key) return;
      btn.dataset.art = key;
      const label = tabs[k][j];
      const preview = whole
        ? Toy.setArt(!!i, id, hue)
        : j === 0 && k === 0
          ? portrait(!!i)
          : lookArt(k, j, hue);
      btn.innerHTML = preview + tick + '<span>' + label + '</span>';
      annotate(btn, label);
      if (whole) btn.title = sets[j].items.map((v, t) => labels[t][v]).join(' · ');
    });
    all('#swatches button').forEach((btn, j) => {
      btn.disabled = !canTint;
      mark(btn, canTint && color === j);
    });
    all('#moves button').forEach((btn, j) => mark(btn, state.moves[i] === j));
    mark($('#sync'), state.sync);
    $('#sync').title = state.sync
      ? '同时控制两只角色，点击改为单独控制'
      : '只控制当前角色，点击改为双人同步';
    $('#play').innerHTML = icon(state.paused ? 'play' : 'pause', 18);
    annotate($('#play'), state.paused ? '播放动作' : '暂停动作');
    all('#locations button').forEach((b) => mark(b, b.dataset.id === stage.mode));
    const live = stage.mode === 'camera';
    mark($('#webcam'), live);
    $('#camera-label').textContent = live ? '关闭相机' : '打开相机';
  }
  function apply(i) {
    repaint(i);
    refresh();
    if (i === state.actor) revealSelection($('#outfits'));
  }
  let dirty = true,
    last = performance.now();
  [0, 1].forEach((i) => {
    repaint(i);
    let el = all('.actors button')[i];
    el.insertAdjacentHTML('afterbegin', portrait(!!i));
    el.onclick = () => select(i);
  });
  all('#categories button').forEach((b, k) => (b.onclick = () => select(state.actor, k)));
  const shelfSize = Math.max(...tabs.map((tab) => tab.length));
  for (let j = 0; j < shelfSize; j++)
    btn('#outfits', '', '', () => {
      let { actor: i, tab: k } = state;
      if (k === setTab) {
        state.choices[i] = wearSet(sets[j]);
      } else {
        if (state.choices[i][k][0] === j) return;
        state.choices[i][k] = [j, colors[k][j]];
      }
      apply(i);
    });
  const hueNames = ['樱花粉', '奶酪黄', '薄荷绿', '天空蓝', '香芋紫', '草莓红', '可可棕'];
  palette.forEach((hex, j) => {
    const b = btn('#swatches', hueNames[j], icon('check', 15), () => {
      let i = state.actor;
      if (state.tab === setTab) {
        for (const pair of state.choices[i]) pair[1] = j;
      } else state.choices[i][state.tab][1] = j;
      apply(i);
    });
    b.style.setProperty('--hue', hex);
  });
  $('#shuffle').onclick = () => {
    let i = state.actor,
      r = (n) => Math.floor(Math.random() * n);
    if (state.tab === setTab) {
      const worn = currentSet(state.choices[i]);
      const other = sets.filter((_, j) => j !== worn);
      state.choices[i] = wearSet(other[r(other.length)]);
    } else {
      const count = labels[0].length - 1;
      let suit = 1 + r(count);
      if (suit === state.choices[i][0][0]) suit = (suit % count) + 1;
      const hat = 1 + r(labels[1].length - 1),
        acc = r(labels[2].length);
      const hue = r(palette.length);
      state.choices[i] = [
        [suit, hue],
        [hat, r(2) ? hue : colors[1][hat]],
        [acc, acc < 3 || r(2) ? colors[2][acc] : hue],
      ];
    }
    apply(i);
  };
  $('#restore').onclick = () => {
    let i = state.actor;
    state.choices[i] = [
      [0, 0],
      [0, 0],
      [0, 0],
    ];
    apply(i);
    notify((i ? '布布' : '一二') + '已换回经典造型');
  };
  function playMove(j) {
    if (pairMoves.has(j) && !state.sync) {
      state.sync = true;
      notify(names[j] + '是双人动作，已开启同步');
    }
    for (let i of state.sync ? [0, 1] : [state.actor]) {
      state.moves[i] = j;
      state.phase[i] = 0;
    }
    state.paused = false;
    dirty = true;
    refresh();
    revealSelection($('#moves'));
  }
  names.forEach((label, i) =>
    btn('#moves', label, actionArt(i) + '<span>' + label + '</span>', () => playMove(i)),
  );
  const moves = $('#moves');
  function updateSteps() {
    $('#prev-moves').disabled = moves.scrollLeft < 1;
    $('#next-moves').disabled = moves.scrollLeft + moves.clientWidth >= moves.scrollWidth - 1;
  }
  for (const [direction, id] of [
    [-1, '#prev-moves'],
    [1, '#next-moves'],
  ]) {
    const arrow = $(id);
    arrow.title = arrow.getAttribute('aria-label');
    arrow.onclick = () => {
      const gap = parseFloat(getComputedStyle(moves).columnGap);
      moves.scrollBy({
        left: direction * (moves.clientWidth + gap),
        behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
      });
    };
  }
  moves.addEventListener('scroll', updateSteps, { passive: true });
  new ResizeObserver(() => {
    revealSelection(moves);
    updateSteps();
  }).observe(moves);
  for (const shelf of [moves, $('#outfits')]) {
    shelf.addEventListener('keydown', (e) => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
      e.preventDefault();
      e.stopPropagation();
      const styles = [...shelf.querySelectorAll('button:not([hidden])')];
      const next = styles.indexOf(e.target) + (e.key === 'ArrowLeft' ? -1 : 1);
      const lastIndex = styles.length - 1;
      styles[
        e.key === 'Home' ? 0 : e.key === 'End' ? lastIndex : clamp(next, 0, lastIndex)
      ].focus();
    });
  }
  $('#play').onclick = () => {
    state.paused = !state.paused;
    if (!state.paused) last = performance.now();
    refresh();
  };
  $('#sync').onclick = () => {
    state.sync = !state.sync;
    if (!state.sync && state.moves.some((id) => pairMoves.has(id))) {
      state.moves = [0, 0];
      state.refit = true;
      dirty = true;
    }
    if (state.sync) {
      const i = state.actor;
      state.moves[1 - i] = state.moves[i];
      state.phase[1 - i] = state.phase[i];
      state.refit = true;
      dirty = true;
    }
    notify(
      state.sync ? '已开启双人同步动作' : '现在只控制' + (state.actor ? '布布' : '一二') + '的动作',
    );
    refresh();
    revealSelection($('#moves'));
  };
  function updateView() {
    stage.resize();
    $('#zoom').textContent = Math.round(stage.zoom * 100) + '%';
    $('#out').disabled = stage.zoom <= 0.55;
    $('#in').disabled = stage.zoom >= 2.1;
    dirty = true;
  }
  function zoom(k) {
    stage.zoom = clamp(k, 0.55, 2.1);
    updateView();
  }
  function pan(toggle) {
    state.pan = toggle;
    mark($('#drag-mode'), toggle);
    canvas.classList.toggle('moving', toggle);
    annotate($('#drag-mode'), toggle ? '切换至旋转模式' : '切换至平移模式');
  }
  $('#in').onclick = () => zoom(stage.zoom + 0.1);
  $('#out').onclick = () => zoom(stage.zoom - 0.1);
  $('#zoom').onclick = () => zoom(1);
  $('#home').onclick = () => {
    stage.reset();
    pan(false);
    updateView();
  };
  $('#drag-mode').onclick = () => {
    pan(!state.pan);
    notify(state.pan ? '拖动调整两只角色的位置' : '拖动旋转角色，滚轮或双指缩放');
  };
  function focus(yes) {
    state.focus = yes;
    $('#world').classList.toggle('focused', yes);
    $('#reopen').hidden = !yes;
    updateView();
  }
  $('#focus').onclick = () => focus(true);
  $('#reopen').onclick = () => focus(false);
  const pointers = new Map();
  let dragged = false,
    translating = false;
  function pinch() {
    let [a, b] = Array.from(pointers.values());
    return Math.hypot(a[0] - b[0], a[1] - b[1]);
  }
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, [e.clientX, e.clientY]);
    dragged = pointers.size > 1;
    translating = state.pan || e.button === 2 || e.shiftKey;
  };
  canvas.oncontextmenu = (e) => e.preventDefault();
  canvas.onpointermove = (e) => {
    const pos = pointers.get(e.pointerId);
    if (!pos) return;
    let dx = e.clientX - pos[0],
      dy = e.clientY - pos[1];
    if (!dragged && Math.hypot(dx, dy) < 3) return;
    const dist = pointers.size === 2 ? pinch() : 0;
    pointers.set(e.pointerId, [e.clientX, e.clientY]);
    dragged = true;
    if (dist > 0) {
      zoom((stage.zoom * pinch()) / dist);
      return;
    }
    if (translating) {
      let f = stage.focus;
      stage.shift = [
        clamp(stage.shift[0] + dx / f.width, -0.42, 0.42),
        clamp(stage.shift[1] + dy / f.height, -0.42, 0.42),
      ];
    } else {
      stage.yaw += dx * 0.011;
      stage.pitch = clamp(stage.pitch + dy * 0.005, 0.028, 0.65);
    }
    updateView();
  };
  canvas.onpointerup = (ev) => {
    if (pointers.has(ev.pointerId) && !dragged) {
      let a = stage.pick(ev.clientX, ev.clientY);
      if (a >= 0) select(a);
    }
    pointers.delete(ev.pointerId);
  };
  canvas.onpointercancel = canvas.onlostpointercapture = (e) => pointers.delete(e.pointerId);
  canvas.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      zoom(stage.zoom * Math.exp(-clamp(e.deltaY, -200, 200) * 0.00138));
    },
    { passive: false },
  );
  window.addEventListener('keydown', (e) => {
    if (modal.open || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Escape' && state.focus) focus(false);
    if (e.key === ' ' && (e.target === canvas || e.target === document.body)) {
      e.preventDefault();
      $('#play').click();
    }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      stage.yaw += e.key === 'ArrowLeft' ? -0.121 : 0.121;
      dirty = true;
    }
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      stage.pitch = clamp(stage.pitch + (e.key === 'ArrowUp' ? 0.04 : -0.04), 0.028, 0.65);
      updateView();
    }
  });
  window.addEventListener('resize', updateView);
  new ResizeObserver(updateView).observe($('#view'));
  let custom = '',
    stream = null,
    previous = 'room',
    ticket = 0;
  const locs = [
    ['room', '窗边'],
    ['cafe', '咖啡馆'],
    ['garden', '花园'],
    ['studio', '纯色'],
    ['photo', '导入'],
  ];
  for (const [id, name] of locs) {
    let b = btn(
      '#locations',
      id === 'photo' ? '导入本地照片' : name,
      '<span class="sample">' +
        (id === 'photo' ? icon('plus', 21) : '') +
        tick +
        '</span><span>' +
        name +
        '</span>',
      () => (id === 'photo' ? $('#file').click() : scene(id)),
    );
    b.dataset.id = id;
    let s = b.firstChild;
    if (PLATES[id]) s.style.backgroundImage = 'url(' + PLATES[id] + ')';
    else s.classList.add(id === 'studio' ? 'plain' : 'import');
  }
  function stop() {
    if (stream) stream.getTracks().forEach((track) => track.stop());
    stream = null;
    video.pause();
    video.srcObject = null;
    video.hidden = true;
  }
  function scene(id) {
    ticket++;
    stop();
    stage.setScene(id, id === 'photo' ? custom : undefined);
    previous = id;
    pan(id === 'photo');
    updateView();
    refresh();
  }
  $('#file').onchange = async (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    const url = URL.createObjectURL(file);
    try {
      let source = new Image();
      source.src = url;
      await source.decode();
      const c = document.createElement('canvas'),
        r = Math.min(1, 3840 / Math.max(source.naturalWidth, source.naturalHeight));
      c.width = Math.round(source.naturalWidth * r);
      c.height = Math.round(source.naturalHeight * r);
      c.getContext('2d').drawImage(source, 0, 0, c.width, c.height);
      stage.matchLight(c);
      custom = c.toDataURL('image/jpeg', 0.94);
      let t = $('[data-id=photo] .sample');
      t.style.backgroundImage = 'url(' + custom + ')';
      t.classList.remove('import');
      t.classList.add('custom');
      scene('photo');
      notify('背景已导入，可拖动角色调整位置');
    } catch {
      notify('照片无法读取，请换一张 JPG 或 PNG 图片');
    } finally {
      URL.revokeObjectURL(url);
    }
  };
  $('#webcam').onclick = async () => {
    if (stream || stage.mode === 'camera') {
      scene(previous);
      return;
    }
    let attempt = ++ticket;
    if (!navigator.mediaDevices?.getUserMedia) {
      notify('浏览器未提供摄像头权限，可以导入实景照片');
      return;
    }
    try {
      const result = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      });
      if (document.hidden || ticket !== attempt) {
        result.getTracks().forEach((t) => t.stop());
        return;
      }
      stream = result;
      video.srcObject = result;
      await video.play();
      if (ticket !== attempt) return;
      video.hidden = false;
      stage.setScene('camera');
      bg.hidden = true;
      result.getVideoTracks()[0].onended = () => {
        if (stream === result) scene(previous);
      };
      pan(true);
      updateView();
      refresh();
      notify('相机已开启，可拖动调整位置');
    } catch (error) {
      if (ticket === attempt) {
        scene(previous);
        notify('无法打开相机，请检查权限或导入本地照片');
      }
    }
  };
  window.addEventListener('pagehide', () => {
    ticket++;
    if (stream) scene(previous);
  });
  // Crop to the visible scene, excluding interface controls. The background stays outside
  // WebGL to allow both offline file URLs and live camera frames with no network access.
  function photograph() {
    const { W, H } = stage;
    const box = $('#view').getBoundingClientRect();
    const crop = { x: 0, y: 0, w: W, h: H };
    if (!state.focus) {
      if (matchMedia('(max-width:900px)').matches) {
        crop.h = box.bottom + 14;
      } else {
        crop.w = Math.round(box.right + box.left);
      }
    }
    const out = document.createElement('canvas');
    const ratio = Math.min(2, 2400 / Math.max(crop.w, crop.h));
    out.width = Math.round(crop.w * ratio);
    out.height = Math.round(crop.h * ratio);
    const ctx = out.getContext('2d');
    ctx.scale(ratio, ratio);
    if (stage.mode === 'studio') {
      const grad = ctx.createLinearGradient(W * 0.4, 0, W * 0.5, H);
      grad.addColorStop(0, '#fff2dd');
      grad.addColorStop(0.52, '#ffead6');
      grad.addColorStop(0.75, '#f8dcca');
      grad.addColorStop(1, '#fff5df');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);
    } else {
      const src = stage.mode === 'camera' ? video : bg,
        sw = src.videoWidth || src.naturalWidth,
        sh = src.videoHeight || src.naturalHeight,
        r = Math.max(W / sw, H / sh);
      if (!sw || !sh) throw Error('等待背景加载');
      ctx.drawImage(src, (W - sw * r) / 2, (H - sh * r) / 2, sw * r, sh * r);
    }
    const renderer = stage.renderer;
    try {
      if (stage.dpr < ratio) renderer.setPixelRatio(ratio);
      stage.render();
      ctx.drawImage(canvas, 0, 0, W, H);
    } finally {
      renderer.setPixelRatio(stage.dpr);
      stage.render();
    }
    return out.toDataURL('image/png');
  }
  $('#capture').onclick = () => {
    try {
      if (!state.paused || dirty) frame(performance.now());
      const photo = photograph();
      $('#result').src = photo;
      $('#save').href = photo;
      $('#save').download = '一二布布-' + Date.now() + '.png';
      modal.showModal();
    } catch (error) {
      notify('暂时无法拍照，请等画面加载后再试');
      console.error(error);
    }
  };
  $('#dismiss').onclick = $('#retake').onclick = () => modal.close();
  modal.onclose = () => {
    $('#result').removeAttribute('src');
    $('#save').removeAttribute('href');
    dirty = true;
  };
  function frame(now, force = false) {
    const dt = clamp((now - last) / 1000, 0, 0.105);
    last = now;
    if (!force && (document.hidden || modal.open || (state.paused && !dirty))) return;
    if (!state.paused) state.time += dt;
    // While paused, changing view or costume must preserve the exact pose.
    if (state.paused && !force && !state.refit) {
      stage.bears.forEach((b) => {
        if (b.motion) turnBear(b, stage.yaw);
      });
      stage.render();
      dirty = false;
      return;
    }
    state.refit = false;
    // Frame the higher of the two poses, leaving the tallest hats visible.
    const lift = Math.max(headroom[state.moves[0]] || 0, headroom[state.moves[1]] || 0);
    if (stage.lift !== lift) {
      stage.lift =
        state.paused || Math.abs(lift - stage.lift) < 0.001
          ? lift
          : stage.lift + (lift - stage.lift) * (1 - Math.exp(-dt * 10));
      stage.resize();
    }
    stage.bears.forEach((b, i) => {
      if (!state.paused) state.phase[i] += dt;
      Toy.pose(
        b,
        state.moves[i],
        state.time,
        state.phase[i],
        dt,
        stage.yaw,
        state.paused,
        force && state.paused,
      );
    });
    stage.render();
    dirty = false;
  }
  function loop(now) {
    if (now - last > 1000 / 61 - 1 || dirty) frame(now);
    requestAnimationFrame(loop);
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && stream) scene(previous);
    if (!document.hidden) {
      dirty = true;
      last = performance.now();
    }
  });
  // Public controls are useful for embedded scenes and deterministic pose tests.
  window.workspace = {
    stage,
    state,
    scene,
    select,
    apply,
    playMove,
    updateView,
    photograph,
    draw() {
      frame(performance.now(), true);
    },
  };
  refresh();
  updateView();
  frame(performance.now(), true);
  requestAnimationFrame(loop);
})();
