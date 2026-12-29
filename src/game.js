// The game itself: driving, walking, camera, deliveries, sound, controls and picture quality.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { createSky } from './sky.js';
import * as City from './city.js';
import { carMaterials, createPlayerCar, createTraffic } from './vehicles.js';
import { createPeople } from './people.js';

const $ = (id) => document.getElementById(id), { clamp, lerp } = THREE.MathUtils, { line, N, P, ROAD, HALF } = City;
const saved = (() => { try { return JSON.parse(localStorage.getItem('habesha-play-city') || '{}'); } catch { return {}; } })();
const save = () => { try { localStorage.setItem('habesha-play-city', JSON.stringify({ money, best, sound, quality: chosen })); } catch { /* Private browsing. */ } };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, still = new URLSearchParams(location.search).has('test');

// --- Picture ---------------------------------------------------------------
const renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: true, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.info.autoReset = false;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(58, 1, 0.3, 1400);
const sky = createSky(renderer, scene), city = City.createCity(scene), paints = carMaterials();
const auto = createPlayerCar(scene, paints, city.glowMap), traffic = createTraffic(scene, paints, city.glowMap, City), people = createPeople(scene, city, City);

const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }));
const bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.34, 0.6, 1.0);
composer.addPass(new RenderPass(scene, camera)); composer.addPass(bloom); composer.addPass(new OutputPass());
composer.addPass(new ShaderPass({
  uniforms: { tDiffuse: { value: null } },
  vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: `varying vec2 u; uniform sampler2D tDiffuse; void main(){ vec3 c = texture2D(tDiffuse, u).rgb; float l = dot(c, vec3(.3,.59,.11));
    c = mix(vec3(l), c, 1.07); c += (vec3(.035,-.005,-.03) * smoothstep(.35,1.,l) + vec3(-.02,.0,.03) * smoothstep(.5,0.,l)) * .8;
    vec2 q = u - .5; c *= 1. - dot(q, q) * .5; gl_FragColor = vec4(c, 1.); }`,
}));
let level = 1, chosen = saved.quality ?? 'auto';
const levels = [{ ratio: 0.72, shadow: 0 }, { ratio: 1, shadow: 1024 }, { ratio: 1.6, shadow: 2048, effects: true }];
function resize() {
  const w = innerWidth, h = innerHeight, q = levels[level], ratio = Math.min(devicePixelRatio, q.ratio);
  renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); composer.setPixelRatio(ratio); composer.setSize(w, h);
  camera.aspect = w / h; camera.updateProjectionMatrix();
}
function setLevel(next) {
  level = clamp(next, 0, 2);
  const s = levels[level].shadow;
  renderer.shadowMap.enabled = s > 0; sky.sun.castShadow = s > 0;
  if (s) { sky.sun.shadow.mapSize.set(s, s); sky.sun.shadow.map?.dispose(); sky.sun.shadow.map = null; }
  scene.traverse((o) => { if (o.material) o.material.needsUpdate = true; });
  resize(); labels();
}
addEventListener('resize', resize);

// --- State -----------------------------------------------------------------
let mode = 'title', driving = true, money = saved.money ?? 0, best = saved.best ?? 0, sound = saved.sound ?? true;
const car = { x: -HALF + 26, z: 3.2, h: Math.PI / 2, v: 0, slide: 0, y: 0, steer: 0, spin: 0, lean: 0, dive: 0 };
car.x = 90; car.h = -Math.PI / 2; car.z = -3.2;
const me = people.walkers[0];
Object.assign(me, { x: 0, z: 0, y: 0, visible: false, size: 1.02 });
const view = { yaw: 0, pitch: 0.16, idle: 9, x: 0, y: 0, z: 0, h: car.h, fov: 58, bump: 0 };

// --- Controls ----------------------------------------------------------------
const keys = new Set(), touch = { x: 0, y: 0, gas: false, brake: false, drift: false };
addEventListener('keydown', (e) => {
  if (/^(Arrow|Space)/.test(e.code) && mode === 'play') e.preventDefault();
  if (e.repeat) return;
  keys.add(e.code);
  if (mode !== 'play') return;
  if (e.code === 'KeyE' || e.code === 'Enter') swap(); if (e.code === 'KeyR') recover(); if (e.code === 'KeyT') nextTime();
});
addEventListener('keyup', (e) => keys.delete(e.code));
addEventListener('blur', () => { keys.clear(); Object.assign(touch, { x: 0, y: 0, gas: false, brake: false, drift: false }); });
const held = (...codes) => codes.some((c) => keys.has(c));
for (const [id, key] of [['gas', 'gas'], ['brake', 'brake'], ['drift', 'drift']]) {
  const on = (v) => (e) => { e.preventDefault(); touch[key] = v; $(id).classList.toggle('on', v); if (v) $(id).setPointerCapture?.(e.pointerId); };
  $(id).addEventListener('pointerdown', on(true)); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) $(id).addEventListener(n, on(false));
}
let stick = null;
const pad = $('pad');
const drag = (e) => {
  const b = pad.getBoundingClientRect(), r = b.width / 2, x = (e.clientX - b.left - r) / (r * 0.72), y = (e.clientY - b.top - r) / (r * 0.72), l = Math.max(1, Math.hypot(x, y));
  touch.x = x / l; touch.y = y / l; $('knob').style.transform = `translate(${touch.x * r * 0.55}px,${touch.y * r * 0.55}px)`;
};
pad.addEventListener('pointerdown', (e) => { e.preventDefault(); stick = e.pointerId; pad.setPointerCapture(stick); drag(e); });
pad.addEventListener('pointermove', (e) => e.pointerId === stick && drag(e));
for (const n of ['pointerup', 'pointercancel']) pad.addEventListener(n, (e) => { if (e.pointerId !== stick) return; stick = null; touch.x = touch.y = 0; $('knob').style.transform = ''; });
let look = null;
$('view').addEventListener('pointerdown', (e) => { look = [e.pointerId, e.clientX, e.clientY]; $('view').setPointerCapture(e.pointerId); });
$('view').addEventListener('pointermove', (e) => { if (look?.[0] !== e.pointerId) return; view.yaw -= (e.clientX - look[1]) * 0.006; view.pitch = clamp(view.pitch + (e.clientY - look[2]) * 0.004, -0.08, 0.9); look = [e.pointerId, e.clientX, e.clientY]; view.idle = 0; });
for (const n of ['pointerup', 'pointercancel']) $('view').addEventListener(n, () => (look = null));
document.addEventListener('contextmenu', (e) => e.preventDefault());

// --- Sound: made by the browser, so there are no files ---------------------------
let audio = null;
function startSound() {
  if (audio) return void audio.ctx.resume();
  try {
    const ctx = new AudioContext(), out = ctx.createGain(); out.gain.value = sound ? 0.5 : 0; out.connect(ctx.destination);
    const filter = ctx.createBiquadFilter(), engine = ctx.createGain(); filter.type = 'lowpass'; engine.gain.value = 0; filter.connect(engine).connect(out);
    const tones = [['sawtooth', 1], ['square', 0.5], ['sawtooth', 2.01]].map(([type, k]) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; g.gain.value = k === 2.01 ? 0.12 : 0.3; o.connect(g).connect(filter); o.start(); return [o, k]; });
    const buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), data = buffer.getChannelData(0); for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const noise = ctx.createBufferSource(), band = ctx.createBiquadFilter(), skid = ctx.createGain(); noise.buffer = buffer; noise.loop = true; band.type = 'bandpass'; band.frequency.value = 1500; band.Q.value = 3; skid.gain.value = 0; noise.connect(band).connect(skid).connect(out); noise.start();
    audio = { ctx, out, filter, engine, tones, skid };
  } catch { audio = null; }
}
function chime(...notes) {
  if (!audio) return;
  notes.forEach((f, i) => { const o = audio.ctx.createOscillator(), g = audio.ctx.createGain(), t = audio.ctx.currentTime + i * 0.11; o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.35, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5); o.connect(g).connect(audio.out); o.start(t); o.stop(t + 0.55); });
}

// --- Deliveries ------------------------------------------------------------------
const job = { state: 'free', stops: 0, total: 3, left: 0, target: null, round: 1 };
const beacon = new THREE.Group();
{
  const c = document.createElement('canvas'); c.width = 4; c.height = 128; const g = c.getContext('2d'), s = g.createLinearGradient(0, 0, 0, 128); s.addColorStop(0, 'rgba(255,255,255,0)'); s.addColorStop(1, 'rgba(255,255,255,.85)'); g.fillStyle = s; g.fillRect(0, 0, 4, 128);
  const m = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), color: '#ffc23d', transparent: true, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  beacon.add(new THREE.Mesh(new THREE.CylinderGeometry(2.5, 2.5, 9, 32, 1, true).translate(0, 4.5, 0), m), new THREE.Mesh(new THREE.RingGeometry(2.3, 2.75, 40).rotateX(-Math.PI / 2).translate(0, 0.05, 0), m));
  scene.add(beacon);
}
const seat = () => (driving ? car : me);
function goTo(spot) { job.target = spot; beacon.visible = Boolean(spot); if (spot) beacon.position.set(spot[0], 0, spot[1]); }
function randomStop() {
  const at = seat();
  for (let k = 0; k < 60; k++) {
    const i = 1 + ((Math.random() * (N - 1)) | 0), j = (Math.random() * N) | 0, s = line(j) + P * (0.3 + Math.random() * 0.4), side = Math.random() > 0.5 ? 3.4 : -3.4, spot = Math.random() > 0.5 ? [line(i) + side, s] : [s, line(i) + side], d = Math.hypot(spot[0] - at.x, spot[1] - at.z);
    if (d > 95 && d < 260) return spot;
  }
  return [line(2) + 3.4, line(3) + 38];
}
function openJob() { job.state = 'free'; goTo([line(3) + 38, 3.4]); say('ናብ ብርሃን ብጫ ኪድ', 'Go to the golden light to collect coffee'); }
function reach() {
  if (job.state === 'free') { job.state = 'run'; job.stops = 0; job.left = 0; nextStop(); say('ቡን ኣብጽሕ!', `Deliver coffee to ${job.total} coffee houses`); chime(392, 523, 659); return; }
  job.stops++; const pay = 40 + job.round * 10 + Math.round(job.left); money += pay; toast(`+${pay} ናቕፋ`); chime(523, 659, 784);
  if (job.stops < job.total) return void nextStop();
  best = Math.max(best, job.round); job.round++; money += 100; job.total = Math.min(6, 2 + job.round); say('ጽቡቕ ስራሕ!', 'All delivered. Bonus 100 nakfa'); chime(523, 659, 784, 1047); save(); job.state = 'rest'; goTo(null); setTimeout(() => job.state === 'rest' && openJob(), 4500);
}
function nextStop() { const s = randomStop(), at = seat(); goTo(s); job.left += (Math.abs(s[0] - at.x) + Math.abs(s[1] - at.z)) / Math.min(15, 9.5 + job.round * 0.7) + 10; }

let sayTimer = 0;
function say(ti, en) { $('sayTi').textContent = ti; $('sayEn').textContent = en; $('say').classList.add('show'); sayTimer = 4.5; }
function toast(text) { $('toast').textContent = text; $('toast').classList.remove('pop'); void $('toast').offsetWidth; $('toast').classList.add('pop'); }

// --- Buttons ---------------------------------------------------------------------
function swap() {
  if (driving) {
    if (Math.abs(car.v) > 6) return say('መጀመርታ ደው በል', 'Stop the car first');
    const s = { x: car.x + Math.cos(car.h) * 1.9, z: car.z - Math.sin(car.h) * 1.9 }; if (city.inside(s.x, s.z)) { s.x = car.x - Math.cos(car.h) * 1.9; s.z = car.z + Math.sin(car.h) * 1.9; }
    Object.assign(me, { x: s.x, z: s.z, h: car.h, visible: true, speed: 0, y: city.ground(s.x, s.z) }); driving = false; car.v = 0;
  } else {
    if (Math.hypot(me.x - car.x, me.z - car.z) > 5) return say('መኪናኻ ርሑቕ ኣላ', 'Your car is too far away. Use Reset car');
    me.visible = false; driving = true;
  }
  view.yaw = 0; view.idle = 9; labels();
}
function recover() {
  const at = seat(), road = clamp(Math.round(at.z / P + N / 2), 0, N), x = clamp(at.x, -HALF + 20, HALF - 20);
  Object.assign(car, { x, z: line(road) - 3.2, h: -Math.PI / 2, v: 0, slide: 0 }); for (let k = 0; k < 8 && traffic.cars.some((c) => Math.hypot(c.x - car.x, c.z - car.z) < 7); k++) car.x += car.x > 0 ? -9 : 9;
  if (!driving) { me.visible = false; driving = true; labels(); }
}
const times = [[17.15, 'ዕራርቦ', 'Sunset'], [20, 'ለይቲ', 'Night'], [6.6, 'ወጋሕታ', 'Dawn'], [11, 'መዓልቲ', 'Day']]; let timeAt = 0;
function nextTime() { timeAt = (timeAt + 1) % 4; sky.state.hour = times[timeAt][0]; say(times[timeAt][1], times[timeAt][2]); }
function labels() {
  $('swapTi').textContent = driving ? 'ውጻእ' : 'እቶ'; $('swapEn').textContent = driving ? 'Get out' : 'Drive';
  document.body.classList.toggle('walk', !driving); $('gasTi').textContent = driving ? 'ሂድ' : 'ጉየ'; $('gasEn').textContent = driving ? 'Go' : 'Run';
  $('soundB').textContent = sound ? 'Sound on' : 'Sound off'; $('qualityB').textContent = `Picture: ${chosen === 'auto' ? 'auto' : ['fast', 'good', 'best'][chosen]}`;
}
const tap = (id, f) => $(id).addEventListener('click', f);
tap('swap', swap); tap('resetB', () => { recover(); menu(false); }); tap('timeB', nextTime);
tap('soundB', () => { sound = !sound; if (audio) audio.out.gain.value = sound ? 0.5 : 0; labels(); save(); });
tap('qualityB', () => { chosen = chosen === 'auto' ? 0 : chosen === 2 ? 'auto' : chosen + 1; if (chosen !== 'auto') setLevel(chosen); else { watch.time = 0; watch.done = false; } labels(); save(); });
const menu = (open) => { $('menu').hidden = !open; $('menuB').setAttribute('aria-expanded', open); };
tap('menuB', () => menu($('menu').hidden));
tap('paintB', () => { const c = ['#c21f1a', '#e0a21a', '#0f5f6b', '#f0e9dc', '#23262b', '#5c2f7a']; car.color = ((car.color ?? 0) + 1) % c.length; auto.paint.color.set(c[car.color]); });
// Silence the engine while the app is in the background.
document.addEventListener('visibilitychange', () => { if (audio) document.hidden ? audio.ctx.suspend() : audio.ctx.resume(); });
tap('start', () => { mode = 'play'; document.body.classList.add('play'); startSound(); if (matchMedia('(pointer: coarse)').matches) document.documentElement.requestFullscreen?.().catch(() => {}); view.h = car.h; openJob(); labels(); });

// --- Driving and walking -----------------------------------------------------------
const spot = { x: 0, z: 0 };
function drive(dt) {
  const on = mode === 'play' && driving, gas = on && (touch.gas || held('KeyW', 'ArrowUp')) ? 1 : 0, back = on && (touch.brake || held('KeyS', 'ArrowDown')) ? 1 : 0, drift = on && (touch.drift || held('Space'));
  const turn = on ? clamp((held('KeyA', 'ArrowLeft') ? 1 : 0) - (held('KeyD', 'ArrowRight') ? 1 : 0) - touch.x, -1, 1) : 0;
  const top = 44, rough = city.ground(car.x, car.z) < -0.01 ? 0.6 : 1, before = car.v;
  if (gas) car.v += (car.v < 0 ? 22 : 10.5 * (1 - Math.max(0, car.v) / (top * rough))) * dt;
  if (back) car.v -= (car.v > 0.5 ? 21 : 6 * (1 + Math.min(0, car.v) / 11)) * dt;
  if (!gas && !back) car.v -= Math.sign(car.v) * Math.min(Math.abs(car.v), (1.6 + Math.abs(car.v) * 0.1) * dt);
  if (drift) car.v -= Math.sign(car.v) * Math.min(Math.abs(car.v), 5.5 * dt);
  car.steer += (turn * lerp(0.58, 0.1, Math.min(1, Math.abs(car.v) / 36)) * (drift ? 1.5 : 1) - car.steer) * Math.min(1, dt * 7);
  const yaw = (car.v / 2.62) * Math.tan(car.steer);
  car.h += yaw * dt; car.slide -= yaw * car.v * dt * (drift ? 0.85 : 0.22); car.slide *= Math.exp(-(drift ? 1.6 : 7.5) * dt); car.slide = clamp(car.slide, -14, 14);
  const s = Math.sin(car.h), c = Math.cos(car.h);
  car.x += (s * car.v + c * car.slide) * dt; car.z += (c * car.v - s * car.slide) * dt;
  let hit = 0;
  for (const o of [1.35, -1.35]) {
    spot.x = car.x + s * o; spot.z = car.z + c * o; const ox = spot.x, oz = spot.z, n = city.push(spot, 0.98);
    for (const t of traffic.cars) for (const k of t.f.g.length > 3 ? [-2.6, 0, 2.6] : [-0.9, 0.9]) {
      const dx = spot.x - t.x - Math.sin(t.h) * k, dz = spot.z - t.z - Math.cos(t.h) * k, d = Math.hypot(dx, dz), R = t.f.g.length > 3 ? 2.3 : 1.85;
      if (d < R && d > 0.01) { spot.x += (dx / d) * (R - d); spot.z += (dz / d) * (R - d); hit = Math.max(hit, Math.abs(car.v - t.v) * 0.5); car.v *= 0.93; t.v *= 0.5; }
    }
    const dx = spot.x - ox, dz = spot.z - oz; car.x += dx; car.z += dz;
    if (n) { const into = -(s * n[0] + c * n[1]) * Math.sign(car.v || 1); if (into > 0) { hit = Math.max(hit, Math.abs(car.v) * into); car.v *= 1 - Math.min(0.94, into * 1.1); } car.h += (n[0] * c - n[1] * s) * dt * Math.min(6, Math.abs(before)) * Math.sign(o) * 0.32; }
  }
  const edge = HALF + 120; car.x = clamp(car.x, -edge, edge); car.z = clamp(car.z, -edge, edge);
  if (hit > 3) { view.bump = Math.min(0.5, hit * 0.03); chime(70, 55); }
  const gy = city.ground(car.x, car.z); car.y += (gy - car.y) * Math.min(1, dt * 12);
  car.lean += (clamp(yaw * car.v * 0.006, -0.07, 0.07) - car.lean) * Math.min(1, dt * 6); car.dive += (clamp((before - car.v) / Math.max(dt, 0.001) * 0.0022, -0.035, 0.05) - car.dive) * Math.min(1, dt * 6);
  auto.group.position.set(car.x, car.y, car.z); auto.group.rotation.y = car.h; auto.tilt.rotation.set(car.dive, 0, car.lean);
  car.spin += (car.v / auto.r) * dt; auto.wheels.forEach((w, i) => { w.rotation.y = i < 2 ? car.steer : 0; w.children[0].rotation.x = car.spin; });
  const night = sky.state.night; auto.beam.intensity = night > 0.3 ? 260 * night : 0; auto.beam.visible = night > 0.3; auto.brake.material.opacity = (back && car.v > 0.5) || drift ? 0.85 : night * 0.4;
  if (audio) {
    const now = audio.ctx.currentTime, speed = Math.abs(car.v), gear = [0, 8, 16, 25, 35, 60].findIndex((g, i, a) => speed < a[i + 1]), low = [0, 8, 16, 25, 35][gear] ?? 0, high = [8, 16, 25, 35, 46][gear] ?? 46, rev = 0.32 + 0.68 * ((speed - low) / (high - low)), f = 34 + rev * 92;
    audio.tones.forEach(([o, k]) => o.frequency.setTargetAtTime(f * k, now, 0.05)); audio.filter.frequency.setTargetAtTime(260 + rev * 900 + gas * 700, now, 0.08);
    audio.engine.gain.setTargetAtTime(driving && mode === 'play' ? 0.1 + gas * 0.1 : 0, now, 0.1); audio.skid.gain.setTargetAtTime(driving ? clamp((Math.abs(car.slide) - 2.2) * 0.06, 0, 0.3) : 0, now, 0.05);
  }
}
function walk(dt) {
  if (driving) { me.x = car.x; me.z = car.z; return; }
  const fx = clamp((held('KeyD', 'ArrowRight') ? 1 : 0) - (held('KeyA', 'ArrowLeft') ? 1 : 0) + touch.x, -1, 1), fz = clamp((held('KeyW', 'ArrowUp') ? 1 : 0) - (held('KeyS', 'ArrowDown') ? 1 : 0) - touch.y, -1, 1), l = Math.min(1, Math.hypot(fx, fz));
  const goal = l > 0.12 ? l * (touch.gas || held('ShiftLeft', 'ShiftRight') ? 6.2 : 2.1) : 0; me.speed += (goal - me.speed) * Math.min(1, dt * 9); if (me.speed < 0.03) me.speed = 0;
  if (goal) { const h = view.h + view.yaw + Math.atan2(-fx, fz), t = Math.atan2(Math.sin(h - me.h), Math.cos(h - me.h)); me.h += t * Math.min(1, dt * 11); }
  me.x += Math.sin(me.h) * me.speed * dt; me.z += Math.cos(me.h) * me.speed * dt; city.push(me, 0.34);
  const dx = me.x - car.x, dz = me.z - car.z, s = Math.sin(car.h), c = Math.cos(car.h), a = dx * s + dz * c, b = dx * c - dz * s;
  if (Math.abs(a) < 2.5 && Math.abs(b) < 1.3) { const o = 1.3 * Math.sign(b || 1); me.x = car.x + s * a + c * o; me.z = car.z + c * a - s * o; }
  me.y += (city.ground(me.x, me.z) - me.y) * Math.min(1, dt * 14);
}

// --- Camera --------------------------------------------------------------------------
const eye = new THREE.Vector3(), aim = new THREE.Vector3(); let first = true;
function film(dt, now) {
  if (mode === 'title') {
    // A slow pass over the avenue towards the sunset.
    const t = calm || still ? 0 : now * 0.03, x = 104 - Math.sin(t) * 20;
    camera.position.set(x, 2.3, 1.2 + Math.sin(t * 1.7) * 0.8); camera.lookAt(x - 30, 4.4, -1.6); camera.fov = innerWidth < innerHeight ? 72 : 50; camera.updateProjectionMatrix(); return;
  }
  const at = seat(), fast = Math.abs(car.v); view.idle += dt;
  if (view.idle > 1.6 && (driving ? fast > 2 : me.speed > 0.5)) { view.yaw *= Math.exp(-dt * 2.2); view.pitch += ((driving ? 0.15 : 0.2) - view.pitch) * dt * 1.5; }
  const want = driving ? car.h + (car.v < -1.5 ? Math.PI : 0) + clamp(car.slide * 0.03, -0.35, 0.35) : me.h, diff = Math.atan2(Math.sin(want - view.h), Math.cos(want - view.h));
  if (driving || (view.idle > 1.6 && me.speed > 0.5 && Math.abs(touch.x) < 0.75)) view.h += diff * Math.min(1, dt * (driving ? 4.2 : 0.9));
  const dist = driving ? 5.9 + Math.min(2, fast * 0.05) : 3.5, y = (driving ? 1.15 : 1.5) + (at.y || 0), h = view.h + view.yaw, cp = Math.cos(view.pitch), dx = -Math.sin(h) * cp, dz = -Math.cos(h) * cp;
  let d = dist; for (let k = 1; k <= 8; k++) { const q = (k / 8) * dist; if (city.inside(at.x + dx * q, at.z + dz * q)) { d = Math.max(1.4, q - dist / 8); break; } }
  view.d = first ? d : lerp(view.d, d, Math.min(1, dt * (d < view.d ? 14 : 3)));
  aim.set(at.x + Math.sin(h) * (driving ? 1.4 : 0.3), y + 0.1, at.z + Math.cos(h) * (driving ? 1.4 : 0.3));
  const side = driving ? 0 : 0.45; eye.set(at.x + dx * view.d - Math.cos(h) * side, y + Math.sin(view.pitch) * view.d + 0.25, at.z + dz * view.d + Math.sin(h) * side); eye.y = Math.max(eye.y, city.ground(eye.x, eye.z) + 0.35);
  camera.position.lerp(eye, first ? 1 : Math.min(1, dt * 16)); view.bump *= Math.exp(-dt * 7);
  if (!calm) { camera.position.x += (Math.random() - 0.5) * view.bump; camera.position.y += (Math.random() - 0.5) * view.bump; }
  camera.lookAt(aim); view.fov = lerp(view.fov, (innerWidth < innerHeight ? 74 : 58) + (driving ? Math.min(14, fast * 0.36) : 0), Math.min(1, dt * 3)); camera.fov = view.fov; camera.updateProjectionMatrix(); first = false;
}

// --- Map and figures on screen ------------------------------------------------------
const plan = document.createElement('canvas'), scale = 1.1, size = Math.ceil((HALF * 2 + 60) * scale); plan.width = plan.height = size;
{
  const g = plan.getContext('2d'), m = (v) => (v + HALF + 30) * scale; g.fillStyle = '#3b3024'; g.fillRect(0, 0, size, size); g.fillStyle = '#cfc2a8';
  for (let i = 0; i <= N; i++) { g.fillRect(m(line(i) - 7), m(-HALF - 7), 14 * scale, (HALF * 2 + 14) * scale); g.fillRect(m(-HALF - 7), m(line(i) - 7), (HALF * 2 + 14) * scale, 14 * scale); }
  g.fillStyle = '#75573c'; for (const [a, b, c, d] of city.walls) g.fillRect(m(a), m(b), (c - a) * scale, (d - b) * scale);
  g.fillStyle = '#6f8240'; const [x, z] = city.landmarks.park; g.fillRect(m(x - 25), m(z - 25), 50 * scale, 50 * scale);
}
const mapView = $('map').getContext('2d');
function drawMap() {
  const at = seat(), W = 180, k = 1.05, h = view.h + view.yaw; mapView.save(); mapView.clearRect(0, 0, W, W); mapView.beginPath(); mapView.arc(90, 90, 88, 0, 7); mapView.clip(); mapView.fillStyle = '#3b3024'; mapView.fillRect(0, 0, W, W);
  mapView.translate(90, 104); mapView.rotate(h - Math.PI); mapView.scale(k, k); mapView.drawImage(plan, -(at.x + HALF + 30) * scale, -(at.z + HALF + 30) * scale);
  const dot = (x, z, r, c) => { mapView.fillStyle = c; mapView.beginPath(); mapView.arc((x - at.x) * scale, (z - at.z) * scale, r, 0, 7); mapView.fill(); };
  if (!driving) dot(car.x, car.z, 5, '#e2372c');
  if (job.target) { let dx = job.target[0] - at.x, dz = job.target[1] - at.z; const l = Math.hypot(dx, dz), m = Math.min(1, 66 / l); dot(at.x + dx * m, at.z + dz * m, 9, '#2b1a08'); dot(at.x + dx * m, at.z + dz * m, 7, '#ffc23d'); }
  mapView.restore(); mapView.save(); mapView.translate(90, 104); mapView.rotate(-(seat().h - h)); mapView.fillStyle = '#fff'; mapView.strokeStyle = '#1b120a'; mapView.lineWidth = 2; mapView.beginPath(); mapView.moveTo(0, -11); mapView.lineTo(8, 8); mapView.lineTo(0, 4); mapView.lineTo(-8, 8); mapView.closePath(); mapView.fill(); mapView.stroke(); mapView.restore();
}
function figures() {
  $('speed').textContent = Math.round(Math.abs(driving ? car.v : me.speed) * 3.6); $('money').textContent = money;
  const at = seat(); $('far').textContent = job.target ? `${Math.round(Math.hypot(job.target[0] - at.x, job.target[1] - at.z))} m` : '';
  $('job').hidden = job.state !== 'run'; if (job.state === 'run') { $('left').textContent = Math.ceil(job.left); $('stops').textContent = `${job.stops}/${job.total}`; $('job').classList.toggle('late', job.left < 10); }
}

// --- Every frame ---------------------------------------------------------------------
const watch = { time: 0, frames: 0, done: false }; let last = performance.now(), clock = 0, tick = 0;
function step(dt) {
  clock += dt; if (mode === 'play') sky.state.hour += dt / 95;
  drive(dt); walk(dt); traffic.update(dt, driving ? car : me); people.update(dt, driving ? car : { x: 1e4, z: 1e4, v: 0 });
  if (mode === 'play' && job.target) {
    const at = seat(); if (Math.hypot(at.x - job.target[0], at.z - job.target[1]) < 4.6 && Math.abs(driving ? car.v : 0) < 16) reach();
    if (job.state === 'run') { job.left -= dt; if (job.left <= 0) { say('ግዜ ኣኺሉ', 'Time is up. Try again'); chime(330, 262); job.state = 'rest'; goTo(null); setTimeout(() => job.state === 'rest' && openJob(), 3500); } }
  }
  if (sayTimer > 0 && (sayTimer -= dt) <= 0) $('say').classList.remove('show');
  beacon.children[0].rotation.y = clock; beacon.children[0].material.opacity = 0.5 + Math.sin(clock * 3) * 0.14;
  film(dt, clock); sky.update(mode === 'title' ? camera.position : { x: seat().x, y: 0, z: seat().z }, clock); city.setNight(sky.state.night);
}
function draw() { renderer.info.reset(); levels[level].effects ? composer.render() : renderer.render(scene, camera); }
function frame(now) {
  requestAnimationFrame(frame);
  const real = (now - last) / 1000; last = now; const dt = Math.min(0.05, real);
  step(dt); draw(); if (++tick % 3 === 0 && mode === 'play') { drawMap(); figures(); }
  // Finds the best picture that still runs smoothly on this device.
  if (chosen === 'auto' && !watch.done && !document.hidden && real < 0.5 && clock > 1.5) {
    watch.time += real; watch.frames++;
    if (watch.time > 3) { const fps = watch.frames / watch.time; watch.time = watch.frames = 0; if (fps < 27 && level > 0) setLevel(level - 1); else if (fps < 24 && levels[0].ratio > 0.5) { levels[0].ratio -= 0.12; resize(); } else if (fps > 54 && level < 2 && !watch.up) { watch.up = true; setLevel(level + 1); } else if (mode === 'play' && fps >= 27) watch.done = clock > 40; }
  }
}
goTo(null); setLevel(chosen === 'auto' ? 1 : chosen); step(0.016); draw(); document.body.classList.add('ready');
if (still) window.game = { scene, step, draw, car, me, sky, job, view, setLevel, swap, traffic, info: () => ({ calls: renderer.info.render.calls, triangles: renderer.info.render.triangles }), play: () => { mode = 'play'; document.body.classList.add('play'); view.h = car.h; openJob(); labels(); }, hud: () => { drawMap(); figures(); }, keys, camera };
else requestAnimationFrame(frame);
