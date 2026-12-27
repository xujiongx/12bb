import { Scene, HemisphereLight, DirectionalLight, WebGLRenderer, PerspectiveCamera } from 'three';
import {
  builtInCharacters, createCharacter, validateCharacter, sets, wearSet, actionNames, pairMoves, headroom,
} from '../../src/characters/runtime.js';
import {
  builtInVoices, createAudition, generateVoice, decodeVoicePack, disposeVoice, decodeWav, mouthOpenness,
} from '../../src/audio/runtime.js';

const $ = (sel) => document.querySelector(sel);
const canvas = $('canvas');
const audio = $('audio');
const extra = JSON.parse($('#kit-assets')?.textContent ?? '{"characters":[],"packs":{}}');
const actors = new Map([...builtInCharacters, ...extra.characters].map((profile) => [profile.id, profile]));
const voices = new Map([...builtInVoices.map(({ id }) => [id, id]), ...Object.entries(extra.packs)]);
const scene = new Scene();
const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
scene.add(new HemisphereLight(0xfff7ee, 0xffeadc, 2.1));
const sun = new DirectionalLight(0xfffaf0, 1.85);
sun.position.set(2, 5, 4);
scene.add(sun);
const camera = new PerspectiveCamera(33, 1, 0.1, 50);
const message = (s) => $('#message').textContent = s;
let actor, partner, profile, start, generated;
function frameScene() {
  const { clientWidth: w, clientHeight: h } = canvas;
  if (!w || !h) return;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  const lift = headroom[+$('#move').value] || 0;
  const z = Math.max(8.2 + lift, (partner ? 10.4 : 5.6) / camera.aspect);
  camera.position.set(0, 2.6 + lift / 4, z);
  camera.lookAt(0, 1.95 + lift / 4, 0);
  camera.updateProjectionMatrix();
}
new ResizeObserver(frameScene).observe(canvas);

function putOption(select, item) {
  const existing = [...select.options].find((o) => o.value === item.id);
  if (existing) existing.textContent = item.name;
  else select.add(new Option(item.name, item.id));
}
for (const p of actors.values()) {
  putOption($('#actor'), p);
  putOption($('#partner'), p);
}
for (const v of [...builtInVoices, ...Object.values(extra.packs)]) putOption($('#voice'), v);
actionNames.forEach((name, id) => $('#move').add(new Option(name, id)));
$('#look').add(new Option('角色原搭配', ''));
sets.forEach((s, i) => $('#look').add(new Option(s.name, i)));

const listen = $('#audition');
const audition = createAudition((playing, transcript) => {
  const wasPlaying = listen.getAttribute('aria-pressed') === 'true';
  listen.textContent = playing ? '停止试听' : '听声音';
  listen.setAttribute('aria-pressed', String(playing));
  if (playing) message(transcript);
  else if (wasPlaying) message('试听已结束。');
}, (error) => message(error.message));
listen.onclick = () => {
  if (audition.active) return audition.stop();
  const voice = voices.get($('#voice').value);
  if (!voice) return message('请选择音色。');
  audio.pause();
  audition.play(voice);
};
audio.onplay = () => { if (!audio.paused) audition.stop(); };
window.addEventListener('pagehide', audition.stop);
function clearClip() {
  audition.stop();
  audio.pause();
  generated = null;
  if (audio.src) URL.revokeObjectURL(audio.src);
  audio.removeAttribute('src');
  $('#download').removeAttribute('href');
  $('.clip').hidden = true;
  message(!$('#voice').value ? '请选择音色，或导入关联的声音包。' : '可以试读这句台词了。');
}
function changeLook() {
  const value = $('#look').value;
  actor.wear(value ? wearSet(sets[+value]) : profile.choices);
}
function cast() {
  const paired = pairMoves.has(+$('#move').value);
  $('#partner-row').hidden = !paired;
  actor?.dispose();
  partner?.dispose();
  actor = createCharacter(profile, { slot: 0, paired });
  scene.add(actor.root);
  if ($('#look').value) changeLook();
  partner = paired ? createCharacter(actors.get($('#partner').value), { slot: 1, paired }) : null;
  if (partner) scene.add(partner.root);
  start = performance.now();
  frameScene();
}
function switchActor() {
  profile = actors.get($('#actor').value);
  $('#move').value = profile.action;
  $('#look').value = '';
  $('#voice').value = profile.voiceId ?? '';
  clearClip();
  cast();
}
$('#actor').onchange = switchActor;
$('#partner').onchange = cast;
$('#move').onchange = () => {
  if (pairMoves.has(+$('#move').value) !== Boolean(partner)) return cast();
  start = performance.now();
  frameScene();
};
$('#look').onchange = changeLook;
$('#voice').onchange = $('#words').oninput = clearClip;
$('#actor').value = 'yoyo';
$('#partner').value = 'bobo';
switchActor();
renderer.setAnimationLoop(() => {
  const seconds = (performance.now() - start) / 1000;
  const action = +$('#move').value;
  const mouth = generated && !audio.paused && !audio.ended && !audio.seeking
    ? mouthOpenness(generated, audio.currentTime)
    : audition.openness();
  actor.pose(seconds, action, 0, mouth);
  partner?.pose(seconds, action);
  renderer.render(scene, camera);
});
for (const kind of ['actor', 'voice']) {
  $('#load-' + kind).onclick = () => {
    const input = $('#file');
    input.value = '';
    input.onchange = async () => {
      const [file] = input.files;
      if (!file) return;
      try {
        const character = kind === 'actor';
        if (file.size > (character ? 64 * 1024 : 1100000)) throw Error('素材包过大。');
        const data = JSON.parse(await file.text());
        const item = character ? validateCharacter(data) : decodeVoicePack(data).profile;
        const map = character ? actors : voices;
        const select = $('#' + kind);
        map.set(item.id, character ? item : data);
        putOption(select, item);
        select.value = item.id;
        if (character) {
          putOption($('#partner'), item);
          switchActor();
        } else {
          clearClip();
          message('已载入「' + item.name + '」。');
        }
      } catch (error) { message(error instanceof SyntaxError ? '请选择有效的素材包 JSON。' : error.message); }
    };
    input.click();
  };
}
function lock(busy) {
  for (const control of document.querySelectorAll('#actor,#voice,#load-actor,#load-voice,#words,#say,#audition')) {
    control.disabled = busy;
  }
}
$('#say').onclick = async () => {
  const voice = voices.get($('#voice').value);
  if (!voice) return message('请选择音色。');
  lock(true);
  clearClip();
  try {
    const blob = await generateVoice({ voice, text: $('#words').value, onProgress: ({ fraction }) => {
      message(fraction < 1 ? '正在加载模型 ' + Math.round(fraction * 100) + '%' : '正在合成…');
    } });
    generated = decodeWav(await blob.arrayBuffer());
    audio.src = URL.createObjectURL(blob);
    $('#download').href = audio.src;
    $('#download').download = profile.name + '-' + $('#voice').selectedOptions[0].textContent + '.wav';
    $('.clip').hidden = false;
    message('合成完成。');
    await audio.play().catch(() => message('合成完成，请点击播放。'));
  } catch (error) { message(error.name === 'AbortError' ? '已停止。' : error.message); }
  finally { lock(false); }
};
$('#stop').onclick = () => { disposeVoice(); audition.stop(); audio.pause(); message('已停止播放，模型已释放。'); };
