import './styles/index.css';
import favicon from './features/home/heart.svg?inline';
import { setupHome } from './features/home/home.js';

document.querySelector('link[rel="icon"]').href = favicon;
const pages = {
  voices: {
    title: '声音库 · 一二布布的小屋',
    load: () => import('./features/voices/app.js'),
  },
  home: { title: '一二布布的小屋', start: setupHome },
  wardrobe: {
    title: '一二布布 · 3D 换装屋',
    load: () => import('./features/wardrobe/start.js'),
  },
  studio: {
    title: '一二布布 · 录音棚',
    load: () => import('./features/studio/app.js'),
  },
  broadcast: {
    title: '一二布布 · 演播室',
    load: () => import('./features/broadcast/app.js'),
  },
  theatre: {
    title: '一二布布 · 熊熊剧场',
    load: () => import('./features/theatre/app.js'),
  },
};
let current;

// Only mount a page once. Pausing a hidden page releases live resources without
// throwing away the outfit, draft, or the last completed recording.
async function navigate() {
  const name = location.hash.slice(1);
  const route = Object.hasOwn(pages, name) ? name : 'home';
  const next = pages[route];
  if (next === current) return;
  const problem = document.getElementById('load-error');
  problem.hidden = true;
  current?.instance?.pause?.();
  if (current) current.root.hidden = true;
  current = next;
  next.root = document.getElementById(route + '-page');
  document.title = next.title;
  document.body.dataset.page = route;
  window.scrollTo(0, 0);
  try {
    if (['studio', 'wardrobe', 'voices'].includes(route)) {
      const { prepareLibrary } = await import('./features/voices/setup.js');
      await prepareLibrary();
      if (current !== next) return;
    }
    if (!next.instance && next.load) {
      const feature = await next.load();
      if (current !== next || next.instance) return;
      next.start = feature.mount;
    }
    next.root.hidden = false;
    if (next.instance) next.instance.resume?.();
    else next.instance = next.start(next.root);
    next.root.focus({ preventScroll: true });
  } catch (error) {
    console.error(error);
    if (current === next) {
      next.root.hidden = true;
      problem.hidden = false;
    }
  }
}

window.addEventListener('hashchange', navigate);
navigate();
