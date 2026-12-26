import { clamp } from '../shared/math.js';

export function createViewControls({ stage, state, controls, select, invalidate, isActive }) {
  const { $, annotate, mark, notify } = controls;
  const { canvas } = stage;
  const modal = $('#photo'),
    library = $('#characters');
  function updateView() {
    if (!isActive()) return;
    stage.resize();
    $('#zoom').textContent = Math.round(stage.zoom * 100) + '%';
    $('#out').disabled = stage.zoom <= 0.55;
    $('#in').disabled = stage.zoom >= 2.1;
    invalidate();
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
  function onKeyDown(e) {
    if (modal.open || library.open || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Escape' && state.focus) focus(false);
    if (
      e.key === ' ' &&
      (e.target === canvas || e.target === document.body || e.target.id === 'wardrobe-page')
    ) {
      e.preventDefault();
      $('#play').click();
    }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      stage.yaw += e.key === 'ArrowLeft' ? -0.121 : 0.121;
      invalidate();
    }
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      stage.pitch = clamp(stage.pitch + (e.key === 'ArrowUp' ? 0.04 : -0.04), 0.028, 0.65);
      updateView();
    }
  }
  const viewport = $('#view');
  const observer = new ResizeObserver(updateView);
  function resume() {
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('resize', updateView);
    observer.observe(viewport);
    updateView();
  }
  function pause() {
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('resize', updateView);
    observer.disconnect();
    for (const id of pointers.keys()) {
      if (canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id);
    }
    pointers.clear();
  }
  return { resume, pause, pan, updateView };
}
