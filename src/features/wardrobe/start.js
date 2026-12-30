import template from './page.html?raw';
import { clamp } from '../../shared/math.js';
import { Stage } from '../../render/stage.js';
import {
  names,
  headroom,
  enterAction,
  chooseAction,
  toggleSync,
} from '../../characters/actions.js';
import { pose, turnBear } from '../../characters/motion.js';
import { icon } from '../../ui/icons.js';
import { builtInCharacters, validateCharacter } from '../../characters/profiles.js';
import { characterFace, characterPortrait } from './portraits.js';
import { createCharacterLibrary } from './characters.js';
import { createControls } from '../../ui/controls.js';
import { createViewControls } from '../../ui/view.js';
import { actionArt, lookArt, setArt } from './art.js';
import { wardrobe, fitWardrobe } from './wardrobe.js';
import { createCamera } from './camera.js';
import {
  palette,
  labels,
  colors,
  hueNames,
  sets,
  tabs,
  setTab,
  currentSet,
  wearSet,
  classicLook,
  shuffleLook,
} from './catalog.js';

export function mount(root) {
  root.innerHTML = template;
  const controls = createControls(root);
  const { $, all, mark, annotate, tick, btn, notify, revealSelection } = controls;
  const canvas = $('#stage'),
    bg = $('#background'),
    modal = $('#photo');
  const characters = builtInCharacters.slice(0, 2);
  const state = {
    actor: 0,
    tab: setTab,
    characters,
    choices: characters.map((profile) => validateCharacter(profile).choices),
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
    stage = new Stage(canvas, bg, $('#view'));
  } catch (error) {
    $('#fallback').hidden = false;
    console.error(error);
    return { pause() {}, resume() {} };
  }
  all('[data-icon]').forEach((b) => {
    b.innerHTML = icon(b.dataset.icon);
    if (b.getAttribute('aria-label')) b.title = b.getAttribute('aria-label');
  });
  function repaint(i) {
    wardrobe(stage.bears[i], state.choices[i]);
    dirty = true;
  }
  function revealLook() {
    const shelf = $('#outfits');
    revealSelection(shelf);
    const selected = shelf.querySelector('button[aria-pressed="true"]');
    if (!selected) shelf.scrollTop = 0;
    else if (
      selected.offsetTop < shelf.scrollTop ||
      selected.offsetTop + selected.offsetHeight > shelf.scrollTop + shelf.clientHeight + 1
    ) {
      shelf.scrollTop = selected.offsetTop - (shelf.clientHeight - selected.offsetHeight) / 2;
    }
  }
  function select(i, tab = state.tab) {
    const switched = i !== state.actor;
    state.actor = i;
    state.tab = tab;
    refresh();
    revealLook();
    if (switched) revealSelection($('#moves'));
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
      const actor = characters[i];
      const hatHue = whole ? palette[j === item ? choices[1][1] : colors[1][sets[j].items[1]]] : hue;
      const key = [i, actor.template, actor.color, k, hue, hatHue].join('-');
      if (btn.dataset.art === key) return;
      btn.dataset.art = key;
      const label = tabs[k][j];
      const preview = whole
        ? setArt(actor.template === 'bear', id, hue, characterFace(actor), hatHue)
        : j === 0 && k === 0
          ? characterPortrait(actor)
          : lookArt(k, j, hue);
      btn.innerHTML = preview + tick + '<span>' + label + '</span>';
      annotate(btn, label);
      if (whole) btn.title = sets[j].items.map((v, t) => labels[t][v]).join(' · ');
    });
    all('#swatches button').forEach((btn, j) => {
      btn.disabled = !canTint;
      mark(btn, canTint && color === j);
    });
    if (matchMedia('(max-width: 900px)').matches) revealSelection($('#swatches'));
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
    if (i === state.actor) revealLook();
  }
  let dirty = true,
    last = performance.now();
  function drawActor(i) {
    const el = all('.actors button')[i];
    const actor = characters[i];
    el.innerHTML = characterPortrait(actor);
    const label = document.createElement('span');
    label.textContent = actor.name;
    el.append(label);
    el.title = (i ? '右侧' : '左侧') + ' · ' + actor.name;
    el.onclick = () => select(i);
    $('#brand-mark').innerHTML = characters.map(characterPortrait).join('');
    $('.brand h1').firstChild.textContent = characters.every(
      (c, index) => c.id === builtInCharacters[index].id,
    )
      ? '一二布布'
      : '多角色';
  }
  [0, 1].forEach((i) => {
    repaint(i);
    drawActor(i);
  });
  function replace(i, profile) {
    stage.replaceCharacter(i, profile);
    characters[i] = profile;
    state.choices[i] = validateCharacter(profile).choices;
    drawActor(i);
    enterAction(state, i, profile.action);
    apply(i);
    revealSelection($('#moves'));
  }
  const closeLibrary = createCharacterLibrary({ controls, state, replace });
  all('#categories button').forEach((b, k) => {
    const count = tabs[k].length - (k === setTab ? 0 : 1);
    const badge = document.createElement('span');
    badge.className = 'cast-count';
    badge.setAttribute('aria-hidden', 'true');
    badge.textContent = count;
    b.title = '共 ' + count + ' 款' + b.textContent.trim() + '，滚动查看更多';
    b.append(badge);
    b.onclick = () => select(state.actor, k);
  });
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
    const i = state.actor;
    state.choices[i] = shuffleLook(state.choices[i], state.tab);
    apply(i);
  };
  $('#restore').onclick = () => {
    const i = state.actor;
    state.choices[i] = classicLook();
    apply(i);
    notify(characters[i].name + '已换回经典造型');
  };
  function playMove(j) {
    const synced = state.sync;
    chooseAction(state, j);
    if (!synced && state.sync) notify(names[j] + '是双人动作，已开启同步');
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
    arrow.title = arrow.getAttribute('aria-label') + ' · 共 ' + names.length + ' 个动作';
    arrow.onclick = () => {
      const gap = parseFloat(getComputedStyle(moves).columnGap);
      moves.scrollBy({
        left: direction * (moves.clientWidth + gap),
        behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
      });
    };
  }
  moves.addEventListener('scroll', updateSteps, { passive: true });
  const moveObserver = new ResizeObserver(() => {
    if (!active) return;
    revealSelection(moves);
    updateSteps();
  });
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
    toggleSync(state);
    if (state.refit) dirty = true;
    notify(
      state.sync ? '已开启双人同步动作' : '现在只控制' + characters[state.actor].name + '的动作',
    );
    refresh();
    revealSelection($('#moves'));
  };

  let active = false;
  let frameId;
  const view = createViewControls({
    stage,
    state,
    controls,
    select,
    invalidate: () => {
      dirty = true;
    },
    isActive: () => active,
  });
  const { updateView } = view;
  const camera = createCamera({ stage, state, controls, view, refresh });
  const { scene, photograph } = camera;
  $('#capture').onclick = () => {
    try {
      if (!state.paused || dirty) frame(performance.now());
      const photo = photograph();
      $('#result').src = photo;
      $('#save').href = photo;
      const title = characters.map((profile) => profile.name).join('');
      $('#result').alt = title + '的合照';
      $('#save').download = title + '-' + Date.now() + '.png';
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
  const library = $('#characters');
  function frame(now, force = false) {
    const dt = clamp((now - last) / 1000, 0, 0.105);
    last = now;
    if (!force && (document.hidden || modal.open || library.open || (state.paused && !dirty)))
      return;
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
    const lift = Math.max(
      ...state.moves.map(
        (move, i) => (headroom[move] || 0) + (characters[i].template === 'rabbit' ? 0.49 : 0),
      ),
    );
    if (stage.lift !== lift) {
      stage.lift =
        state.paused || Math.abs(lift - stage.lift) < 0.001
          ? lift
          : stage.lift + (lift - stage.lift) * (1 - Math.exp(-dt * 10));
      stage.resize();
    }
    stage.bears.forEach((b, i) => {
      if (!state.paused) state.phase[i] += dt;
      pose(
        b,
        state.moves[i],
        state.time,
        state.phase[i],
        dt,
        stage.yaw,
        state.paused,
        force && state.paused,
      );
      fitWardrobe(b);
    });
    stage.render();
    dirty = false;
  }

  function loop(now) {
    if (!active) return;
    if (now - last > 1000 / 61 - 1 || dirty) frame(now);
    frameId = requestAnimationFrame(loop);
  }
  function onVisibilityChange() {
    if (document.hidden) camera.suspend();
    else {
      dirty = true;
      last = performance.now();
    }
  }
  function pause() {
    if (!active) return;
    active = false;
    cancelAnimationFrame(frameId);
    window.removeEventListener('pagehide', camera.suspend);
    document.removeEventListener('visibilitychange', onVisibilityChange);
    moveObserver.disconnect();
    view.pause();
    camera.suspend();
    if (modal.open) modal.close();
    if (library.open) closeLibrary();
    controls.clearNotice();
  }
  function resume() {
    if (active) return;
    active = true;
    window.addEventListener('pagehide', camera.suspend);
    document.addEventListener('visibilitychange', onVisibilityChange);
    moveObserver.observe(moves);
    view.resume();
    refresh();
    last = performance.now();
    frame(last, !stage.bears[0].motion);
    frameId = requestAnimationFrame(loop);
  }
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
  resume();
  return { pause, resume };
}
