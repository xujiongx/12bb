import { backdrops } from '../../render/backdrops.js';
import { icon } from '../../ui/icons.js';

export function createCamera({ stage, state, controls, view, refresh }) {
  const { $, btn, tick, notify } = controls;
  const { pan, updateView } = view;
  const { canvas, bg } = stage;
  const video = $('#live');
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
    if (backdrops[id]) s.style.backgroundImage = 'url(' + backdrops[id] + ')';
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
    const attempt = ++ticket;
    const url = URL.createObjectURL(file);
    try {
      let source = new Image();
      source.src = url;
      await source.decode();
      if (attempt !== ticket) return;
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
      if (attempt === ticket) notify('照片无法读取，请换一张 JPG 或 PNG 图片');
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
  // Invalidate a pending permission request before leaving the page. A stream
  // returned by the browser later is stopped immediately by the ticket check.
  function suspend() {
    if (stream || stage.mode === 'camera') scene(previous);
    else ticket++;
  }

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
  return { scene, photograph, suspend };
}
