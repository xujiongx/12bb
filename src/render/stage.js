import * as T from 'three';
import { PI, clamp } from '../shared/math.js';
import { group, mesh } from '../characters/geometry.js';
import { makeBear, disposeActor } from '../characters/bears.js';
import { backdrops } from './backdrops.js';
import { timber, shadow, props } from './props.js';

export class Stage {
  constructor(canvas, bg, viewport) {
    this.viewport = viewport;
    this.bg = bg;
    this.canvas = canvas;
    this.scene = new T.Scene();
    this.cam = new T.PerspectiveCamera(28, 1, 0.13, 70);
    this.renderer = new T.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: false,
    });
    this.renderer.outputColorSpace = T.SRGBColorSpace;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = T.PCFShadowMap;
    this.renderer.setClearColor(0, 0);
    this.ray = new T.Raycaster();
    this.zoom = 1;
    this.yaw = 0;
    this.pitch = 0.129;
    this.lift = 0;
    this.shift = [0, 0];
    const hemi = (this.hemi = new T.HemisphereLight('#fffbf7', '#f8dfd8', 1.72));
    this.scene.add(hemi);
    const key = (this.key = new T.DirectionalLight('#fff2e3', 1.73));
    key.position.set(-4.2, 7, 4.4);
    key.castShadow = true;
    Object.assign(key.shadow.camera, {
      left: -5.2,
      right: 5.2,
      top: 4.4,
      bottom: -3.5,
      near: 0.5,
      far: 19,
    });
    key.shadow.mapSize.set(1536, 1536);
    key.shadow.radius = 3.85;
    key.shadow.bias = -0.00036;
    key.shadow.normalBias = 0.019;
    this.scene.add(key);
    const glow = new T.DirectionalLight('#fff3e4', 1.756);
    glow.position.set(2.9, 4, -4.3);
    this.scene.add(glow);
    this.glow = glow;
    const fill = new T.DirectionalLight('#eaf6ff', 0.55);
    fill.position.set(3, 1.1, 3.5);
    this.scene.add(fill);
    this.table = group(this.scene, 0, 0, 0, '窗边木桌');
    const wood = new T.MeshStandardMaterial({
      map: timber(),
      color: '#f0ecea',
      roughness: 0.685,
      metalness: 0,
    });
    const desk = mesh(this.table, new T.PlaneGeometry(24, 16), wood, 0, -0.008, 2.85, false);
    desk.rotation.x = -PI / 2;
    this.setPieces = group(this.table);
    props(this.setPieces);
    const floor = (this.floor = mesh(
      this.scene,
      new T.PlaneGeometry(60, 60),
      new T.ShadowMaterial({ opacity: 0.23, color: 0x422314 }),
      0,
      0,
      0,
      false,
    ));
    floor.rotation.x = -PI / 2;
    this.pair = group(this.scene);
    this.bears = [makeBear(0), makeBear(1)];
    this.bears.forEach((b, i) => {
      this.pair.add(b.root);
      b.root.position.x = (i ? 1 : -1) * 1.134;
      b.shade = shadow(b.root, 0, 0, 2.5, 2.07, 0.531);
      b.feetShadow = [-1, 1].map((s) => shadow(b.root, s * 0.315, 0.105, 0.963, 1.19, 0.732));
    });
    this.setScene('room');
    this.resize();
  }
  replaceCharacter(slot, profile) {
    const original = this.bears[slot];
    const actor = makeBear(slot, profile);
    actor.root.position.x = (slot ? 1 : -1) * 1.134;
    // These translucent planes belong to the stage slot. Keep their maps and
    // material state, and release only the departing actor's own resources.
    actor.shade = original.shade;
    actor.feetShadow = original.feetShadow;
    actor.root.add(actor.shade, ...actor.feetShadow);
    disposeActor(original);
    this.pair.add(actor.root);
    this.bears[slot] = actor;
  }
  // Sample the mid-tones once during local import. No video pixels are read for lighting.
  matchLight(image) {
    const c = document.createElement('canvas');
    c.width = 32;
    c.height = 24;
    const ctx = c.getContext('2d');
    ctx.drawImage(image, 0, 0, 32, 24);
    const pixels = ctx.getImageData(0, 0, 32, 24).data;
    let r = 0,
      g = 0,
      b = 0;
    for (let i = 0; i < pixels.length; i += 4) {
      r += pixels[i];
      g += pixels[i + 1];
      b += pixels[i + 2];
    }
    const peak = Math.max(1, r, g, b),
      luma = (0.213 * r + 0.715 * g + 0.072 * b) / (32 * 24 * 255);
    this.photoLight = {
      power: clamp(0.55 + 0.71 * luma, 0.65, 1.09),
      hue: new T.Color(r / peak, g / peak, b / peak),
    };
  }
  setScene(id, picture) {
    this.mode = id;
    this.table.visible = !['photo', 'studio', 'camera'].includes(id);
    this.floor.visible = !this.table.visible;
    this.setPieces.visible = id !== 'garden';
    this.glow.intensity = id === 'garden' ? 2.23 : id === 'studio' ? 1.16 : 1.756;
    this.hemi.intensity = id === 'cafe' ? 1.668 : 1.72;
    this.key.color.set(id === 'garden' ? '#fff7ed' : '#fff2e3');
    this.floor.material.opacity = id === 'studio' ? 0.165 : 0.246;
    if (id === 'photo' && this.photoLight) {
      const { power, hue } = this.photoLight;
      this.hemi.intensity *= power;
      this.key.intensity = 1.73 * power;
      this.glow.intensity *= power;
      this.key.color.lerp(hue, 0.43);
    } else this.key.intensity = 1.73;
    this.bg.src = picture || backdrops[id] || backdrops.room;
    this.bg.hidden = id === 'studio';
    this.shift = [0, 0];
    this.resize();
  }
  reset() {
    this.pitch = 0.129;
    this.zoom = 1;
    this.yaw = 0;
    this.shift = [0, 0];
    this.resize();
  }
  resize() {
    const W = this.canvas.clientWidth,
      H = this.canvas.clientHeight,
      r = this.viewport.getBoundingClientRect();
    if (!W || !H) return;
    const ratio = Math.min(devicePixelRatio || 1, 1.85, Math.sqrt(3450000 / (W * H)));
    if (this.W !== W || this.H !== H || this.dpr !== ratio) {
      this.renderer.setPixelRatio(ratio);
      this.renderer.setSize(W, H, false);
      this.W = W;
      this.H = H;
      this.dpr = ratio;
    }
    const width = r.width,
      height = r.height,
      cx = r.left + width * (0.5 + this.shift[0]),
      cy = r.top + height * (0.5 + this.shift[1]);
    const distance = 11.8,
      frame = 1.475 + this.lift * 0.285;
    const scale = Math.min(width / 5.56, height / (3.94 + this.lift * 0.61)) * this.zoom;
    this.scale = scale;
    this.focus = { cx, cy, width, height };
    this.cam.position.set(
      0,
      frame + distance * Math.sin(this.pitch),
      distance * Math.cos(this.pitch),
    );
    this.cam.lookAt(0, frame, 0);
    this.cam.fov = (2 * Math.atan2(H * 0.5, scale * distance) * 180) / PI;
    this.cam.aspect = W / H;
    this.cam.setViewOffset(W, H, W * 0.5 - cx, H * 0.5 - cy, W, H);
    this.cam.updateProjectionMatrix();
    this.cam.updateMatrixWorld();
  }
  pick(x, y) {
    this.ray.setFromCamera({ x: (x * 2) / this.W - 1, y: 1 - (y * 2) / this.H }, this.cam);
    let hits = this.ray.intersectObject(this.pair, true);
    for (let hit of hits) {
      let o = hit.object;
      if (o.material.transparent) continue;
      while (o && o.visible) {
        if (o.userData.actor !== undefined) return o.userData.actor;
        o = o.parent;
      }
    }
    return -1;
  }
  render() {
    this.renderer.render(this.scene, this.cam);
  }
}
