import * as THREE from "three";
import { waveConfig, scoreForKill, clamp, parseChallenge } from "./logic.js";

const $ = (id) => document.getElementById(id);
const canvas = $("game");
const isTouch = matchMedia("(pointer: coarse)").matches;

// ---------- Renderer / scene ----------
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0a1016);
scene.fog = new THREE.Fog(0x0a1016, 18, 72);

const camera = new THREE.PerspectiveCamera(72, innerWidth / innerHeight, 0.1, 200);
const player = { pos: new THREE.Vector3(0, 1.7, 8), yaw: 0, pitch: 0, health: 100 };
camera.position.copy(player.pos);
scene.add(camera);

scene.add(new THREE.HemisphereLight(0x8fb7ff, 0x1a2413, 0.55));
const moon = new THREE.DirectionalLight(0xcfe4ff, 1.1);
moon.position.set(-18, 30, -12);
moon.castShadow = true;
moon.shadow.mapSize.set(1024, 1024);
moon.shadow.camera.left = -34; moon.shadow.camera.right = 34;
moon.shadow.camera.top = 34; moon.shadow.camera.bottom = -34;
scene.add(moon);

// ---------- Arena ----------
function groundTexture() {
  const c = document.createElement("canvas"); c.width = c.height = 256;
  const g = c.getContext("2d");
  g.fillStyle = "#232a22"; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2600; i++) {
    g.fillStyle = `rgba(${20 + Math.random() * 40},${34 + Math.random() * 44},${18 + Math.random() * 26},.8)`;
    g.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  g.strokeStyle = "rgba(0,0,0,.35)"; g.strokeRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(16, 16);
  return t;
}
const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(90, 90),
  new THREE.MeshStandardMaterial({ map: groundTexture(), roughness: 1 })
);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

const ARENA_R = 30;
// Ruined buildings around the arena
const buildingMat = new THREE.MeshStandardMaterial({ color: 0x2b333d, roughness: 0.95 });
const windowMat = new THREE.MeshBasicMaterial({ color: 0xffca6a });
for (let i = 0; i < 22; i++) {
  const a = (i / 22) * Math.PI * 2 + Math.random() * 0.14;
  const r = 40 + Math.random() * 9;
  const w = 6 + Math.random() * 6, h = 8 + Math.random() * 17, d = 6 + Math.random() * 5;
  const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), buildingMat);
  b.position.set(Math.cos(a) * r, h / 2, Math.sin(a) * r);
  b.lookAt(0, h / 2, 0);
  scene.add(b);
  for (let k = 0; k < 7; k++) {
    if (Math.random() < 0.45) continue;
    const win = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.95), windowMat);
    win.position.set((Math.random() - 0.5) * (w - 1.4), (Math.random() - 0.5) * (h - 2), d / 2 + 0.03);
    b.add(win);
  }
}
// Street lights + barricades
const poleMat = new THREE.MeshStandardMaterial({ color: 0x39424d, roughness: 0.7, metalness: 0.5 });
for (let i = 0; i < 8; i++) {
  const a = (i / 8) * Math.PI * 2;
  const x = Math.cos(a) * 24, z = Math.sin(a) * 24;
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 5.4), poleMat);
  pole.position.set(x, 2.7, z); pole.castShadow = true; scene.add(pole);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10),
    new THREE.MeshBasicMaterial({ color: 0xffd98a }));
  bulb.position.set(x, 5.5, z); scene.add(bulb);
  const light = new THREE.PointLight(0xffc46a, 14, 17, 1.8);
  light.position.set(x, 5.4, z); scene.add(light);
}
const crateMat = new THREE.MeshStandardMaterial({ color: 0x5d4a2f, roughness: 1 });
for (let i = 0; i < 14; i++) {
  const a = Math.random() * Math.PI * 2, r = 9 + Math.random() * 17;
  const s = 0.9 + Math.random() * 0.9;
  const crate = new THREE.Mesh(new THREE.BoxGeometry(s, s, s), crateMat);
  crate.position.set(Math.cos(a) * r, s / 2, Math.sin(a) * r);
  crate.rotation.y = Math.random() * Math.PI;
  crate.castShadow = crate.receiveShadow = true;
  scene.add(crate);
}
// Moon + stars
const moonBall = new THREE.Mesh(new THREE.SphereGeometry(3.4, 24, 18),
  new THREE.MeshBasicMaterial({ color: 0xe8f1ff, fog: false }));
moonBall.position.set(-46, 42, -70); scene.add(moonBall);
{
  const starGeo = new THREE.BufferGeometry();
  const pts = [];
  for (let i = 0; i < 700; i++) {
    const a = Math.random() * Math.PI * 2, e = Math.random() * Math.PI * 0.45 + 0.12, r = 110;
    pts.push(Math.cos(a) * Math.cos(e) * r, Math.sin(e) * r, Math.sin(a) * Math.cos(e) * r);
  }
  starGeo.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
  scene.add(new THREE.Points(starGeo,
    new THREE.PointsMaterial({ color: 0xbdd2ff, size: 0.55, fog: false })));
}

// ---------- Gun (attached to camera) ----------
const gun = new THREE.Group();
{
  const dark = new THREE.MeshStandardMaterial({ color: 0x1c2126, roughness: 0.45, metalness: 0.65 });
  const accent = new THREE.MeshStandardMaterial({ color: 0x7ee83d, roughness: 0.4, emissive: 0x2a5c10 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.13, 0.52), dark);
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.34), dark);
  barrel.rotation.x = Math.PI / 2; barrel.position.set(0, 0.035, -0.4);
  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.2, 0.09), dark);
  grip.position.set(0, -0.14, 0.1); grip.rotation.x = 0.35;
  const mag = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.2, 0.085), accent);
  mag.position.set(0, -0.15, -0.08); mag.rotation.x = -0.18;
  const sight = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.07, 0.02), accent);
  sight.position.set(0, 0.1, -0.42);
  gun.add(body, barrel, grip, mag, sight);
}
const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8),
  new THREE.MeshBasicMaterial({ color: 0xffd24a, transparent: true, opacity: 0 }));
muzzle.position.set(0, 0.035, -0.62);
gun.add(muzzle);
const muzzleLight = new THREE.PointLight(0xffb84a, 0, 9, 1.6);
muzzleLight.position.copy(muzzle.position);
gun.add(muzzleLight);
gun.position.set(0.24, -0.22, -0.45);
camera.add(gun);

// ---------- Sound (synthesized, no files) ----------
let audioCtx = null;
function audio() {
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  if (audioCtx.state === "suspended") audioCtx.resume();
  return audioCtx;
}
function shotSound() {
  try {
    const ctx = audio(), t = ctx.currentTime;
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 0.14, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
    const src = ctx.createBufferSource(); src.buffer = buffer;
    const filter = ctx.createBiquadFilter(); filter.type = "lowpass";
    filter.frequency.setValueAtTime(3200, t);
    filter.frequency.exponentialRampToValueAtTime(240, t + 0.13);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.5, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
    src.connect(filter).connect(gain).connect(ctx.destination);
    src.start();
  } catch { /* sound is optional */ }
}
function groanSound() {
  try {
    const ctx = audio(), t = ctx.currentTime;
    const osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(82 + Math.random() * 30, t);
    osc.frequency.linearRampToValueAtTime(58, t + 0.7);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.07, t + 0.12);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.75);
    osc.connect(gain).connect(ctx.destination);
    osc.start(); osc.stop(t + 0.8);
  } catch { /* sound is optional */ }
}
function clickSound(freq = 660) {
  try {
    const ctx = audio(), t = ctx.currentTime;
    const osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.type = "square"; osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.08, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
    osc.connect(gain).connect(ctx.destination);
    osc.start(); osc.stop(t + 0.1);
  } catch { /* sound is optional */ }
}

// ---------- Zombies ----------
const zombies = [];
const skinTones = [0x7d9b62, 0x6d8f57, 0x8aa870, 0x74945e];
const shirtTones = [0x4a3b52, 0x33455c, 0x5c3333, 0x3d5240, 0x59503a];

function makeZombie(cfg) {
  const g = new THREE.Group();
  const skin = new THREE.MeshStandardMaterial({
    color: skinTones[(Math.random() * skinTones.length) | 0], roughness: 0.9 });
  const shirt = new THREE.MeshStandardMaterial({
    color: shirtTones[(Math.random() * shirtTones.length) | 0], roughness: 1 });
  const pants = new THREE.MeshStandardMaterial({ color: 0x2c3038, roughness: 1 });

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.78, 0.34), shirt);
  torso.position.y = 1.18;
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.44, 0.4), skin);
  head.position.y = 1.82;
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff2a2a });
  for (const dx of [-0.1, 0.1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), eyeMat);
    eye.position.set(dx, 1.88, 0.21); g.add(eye);
  }
  const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.1, 0.3), skin);
  jaw.position.set(0, 1.58, 0.06); jaw.rotation.x = 0.4;

  const arms = [], legs = [];
  for (const side of [-1, 1]) {
    const armPivot = new THREE.Group();
    armPivot.position.set(side * 0.39, 1.48, 0);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.72, 0.17), skin);
    arm.position.y = -0.3;
    armPivot.add(arm);
    armPivot.rotation.x = -1.25; // arms reaching forward
    g.add(armPivot); arms.push(armPivot);

    const legPivot = new THREE.Group();
    legPivot.position.set(side * 0.17, 0.82, 0);
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.82, 0.21), pants);
    leg.position.y = -0.41;
    legPivot.add(leg);
    g.add(legPivot); legs.push(legPivot);
  }
  g.add(torso, head, jaw);
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; } });

  // health bar
  const barBg = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.09),
    new THREE.MeshBasicMaterial({ color: 0x111111, transparent: true, opacity: 0.65, depthTest: false }));
  barBg.position.y = 2.28;
  const barFg = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.055),
    new THREE.MeshBasicMaterial({ color: 0x7ee83d, depthTest: false }));
  barFg.position.set(0, 2.28, 0.01);
  g.add(barBg, barFg);

  const a = Math.random() * Math.PI * 2;
  const r = 27 + Math.random() * 5;
  g.position.set(player.pos.x + Math.cos(a) * r, 0, player.pos.z + Math.sin(a) * r);
  const len = Math.hypot(g.position.x, g.position.z);
  if (len > ARENA_R + 4) { g.position.x *= (ARENA_R + 4) / len; g.position.z *= (ARENA_R + 4) / len; }

  const zombie = {
    group: g, head, torso, arms, legs, barFg, barBg,
    health: cfg.health, maxHealth: cfg.health,
    speed: cfg.speed * (0.85 + Math.random() * 0.35),
    damage: cfg.damage,
    phase: Math.random() * Math.PI * 2,
    attackCooldown: 0, flash: 0, dead: false, deathT: 0,
    skin, shirt,
  };
  head.userData.hit = { zombie, part: "head" };
  torso.userData.hit = { zombie, part: "body" };
  scene.add(g);
  zombies.push(zombie);
  if (Math.random() < 0.4) groanSound();
  return zombie;
}

// ---------- Game state ----------
const state = {
  mode: "menu", // menu | playing | paused | over
  wave: 1, toSpawn: 0, spawnTimer: 0, cfg: waveConfig(1),
  score: 0, kills: 0, headshots: 0, combo: 0, comboTimer: 0,
  ammo: 12, reloading: 0, fireCooldown: 0, recoil: 0, shake: 0,
  best: Number(localStorage.getItem("aoi-zombie-best") || 0),
};
const challenge = parseChallenge(location.search);
if (challenge) {
  const el = $("challenge-banner");
  el.textContent = `🏆 ${challenge.name} scored ${challenge.score}. Beat it!`;
  el.classList.remove("hidden");
}
if (state.best > 0) $("best-score").textContent = `Your best score: ${state.best}`;

function banner(text, ms = 1600) {
  const el = $("banner");
  el.textContent = text;
  el.classList.remove("hidden");
  clearTimeout(banner._t);
  banner._t = setTimeout(() => el.classList.add("hidden"), ms);
}
function updateHud() {
  $("health-fill").style.width = `${clamp(player.health, 0, 100)}%`;
  $("health-fill").style.background = player.health < 30
    ? "linear-gradient(90deg,#d93d3d,#ff7a5e)" : "linear-gradient(90deg,#57d93d,#b6ff5e)";
  $("ammo").textContent = state.reloading > 0 ? "RELOADING…" : `${state.ammo} / ∞`;
  $("wave").textContent = `WAVE ${state.wave}`;
  $("zombies-left").textContent = `Zombies left: ${zombies.filter(z => !z.dead).length + Math.max(0, state.toSpawn)}`;
  $("score").textContent = state.score;
  $("combo").textContent = state.combo >= 2 ? `🔥 COMBO ×${state.combo}` : "";
}

function startWave(wave) {
  state.wave = wave;
  state.cfg = waveConfig(wave);
  state.toSpawn = state.cfg.count;
  state.spawnTimer = 0;
  banner(wave === 1 ? "WAVE 1 — THEY'RE COMING" : `WAVE ${wave}`);
  updateHud();
}

function startGame() {
  for (const z of zombies) scene.remove(z.group);
  zombies.length = 0;
  player.pos.set(0, 1.7, 8); player.yaw = 0; player.pitch = 0; player.health = 100;
  Object.assign(state, { mode: "playing", score: 0, kills: 0, headshots: 0,
    combo: 0, comboTimer: 0, ammo: 12, reloading: 0, fireCooldown: 0, shake: 0 });
  $("menu").classList.add("hidden");
  $("gameover").classList.add("hidden");
  $("paused").classList.add("hidden");
  $("hud").classList.remove("hidden");
  $("crosshair").classList.remove("hidden");
  $("pause-btn").classList.remove("hidden");
  if (isTouch) $("touch-ui").classList.remove("hidden");
  audio();
  startWave(1);
}

function gameOver() {
  state.mode = "over";
  document.exitPointerLock?.();
  if (state.score > state.best) {
    state.best = state.score;
    localStorage.setItem("aoi-zombie-best", String(state.best));
  }
  $("final-score").textContent = state.score;
  $("final-wave").textContent = state.wave;
  $("final-kills").textContent = state.kills;
  $("final-headshots").textContent = state.headshots;
  $("final-title").textContent =
    state.wave >= 8 ? "Legend of the night." :
    state.wave >= 5 ? "You held the line." :
    state.wave >= 3 ? "The horde was too much." : "The night wins.";
  const result = $("challenge-result");
  if (challenge) {
    result.textContent = state.score > challenge.score
      ? `🏆 You beat ${challenge.name}'s ${challenge.score}!`
      : `${challenge.name}'s ${challenge.score} still stands. One more try?`;
    result.classList.remove("hidden");
  }
  $("hud").classList.add("hidden");
  $("crosshair").classList.add("hidden");
  $("pause-btn").classList.add("hidden");
  $("touch-ui").classList.add("hidden");
  $("gameover").classList.remove("hidden");
  $("share-note").textContent = "";
}

function pauseGame() {
  if (state.mode !== "playing") return;
  state.mode = "paused";
  document.exitPointerLock?.();
  $("paused").classList.remove("hidden");
}
function resumeGame() {
  if (state.mode !== "paused") return;
  state.mode = "playing";
  $("paused").classList.add("hidden");
}

// ---------- Shooting ----------
const raycaster = new THREE.Raycaster();
raycaster.far = 90;
function shoot() {
  if (state.mode !== "playing" || state.fireCooldown > 0) return;
  if (state.reloading > 0) return;
  if (state.ammo <= 0) { clickSound(220); reload(); return; }
  state.ammo--;
  state.fireCooldown = 0.16;
  state.recoil = 1;
  state.shake = Math.min(state.shake + 0.35, 1);
  muzzle.material.opacity = 0.95;
  muzzle.scale.setScalar(0.8 + Math.random() * 0.7);
  muzzleLight.intensity = 26;
  shotSound();

  raycaster.setFromCamera({ x: 0, y: 0 }, camera);
  const targets = [];
  for (const z of zombies) if (!z.dead) targets.push(z.head, z.torso);
  const hits = raycaster.intersectObjects(targets, false);
  if (hits.length) {
    const { zombie, part } = hits[0].object.userData.hit;
    const headshot = part === "head";
    zombie.health -= headshot ? 120 : 42;
    zombie.flash = 0.09;
    const hm = $("hitmarker");
    hm.style.color = headshot ? "#ff5e5e" : "#ffdf5e";
    hm.classList.remove("hidden");
    clearTimeout(shoot._t);
    shoot._t = setTimeout(() => hm.classList.add("hidden"), 110);
    if (zombie.health <= 0 && !zombie.dead) {
      zombie.dead = true; zombie.deathT = 0;
      state.kills++;
      if (headshot) state.headshots++;
      state.combo++; state.comboTimer = 3;
      state.score += scoreForKill({ headshot, combo: state.combo - 1 });
      if (headshot) banner("HEADSHOT +200", 650);
    }
  } else {
    state.combo = 0;
  }
  updateHud();
}
function reload() {
  if (state.mode !== "playing" || state.reloading > 0 || state.ammo === 12) return;
  state.reloading = 1.15;
  clickSound(440);
  setTimeout(() => clickSound(880), 500);
  updateHud();
}

// ---------- Input ----------
const keys = {};
addEventListener("keydown", (e) => {
  keys[e.code] = true;
  if (e.code === "KeyR") reload();
  if (e.code === "Space") { e.preventDefault(); shoot(); }
  if (e.code === "Escape" && state.mode === "playing") pauseGame();
});
addEventListener("keyup", (e) => { keys[e.code] = false; });

let dragging = false, lastX = 0, lastY = 0, downAt = 0, downX = 0, downY = 0;
canvas.addEventListener("pointerdown", (e) => {
  if (state.mode !== "playing") return;
  if (!isTouch && document.pointerLockElement !== canvas) {
    canvas.requestPointerLock?.();
    return;
  }
  dragging = true; lastX = e.clientX; lastY = e.clientY;
  downAt = performance.now(); downX = e.clientX; downY = e.clientY;
  if (!isTouch) shoot();
});
addEventListener("pointerup", (e) => {
  // A short tap on touch = shoot; a drag = aim.
  if (isTouch && dragging && state.mode === "playing" &&
      performance.now() - downAt < 220 &&
      Math.hypot(e.clientX - downX, e.clientY - downY) < 14) shoot();
  dragging = false;
});
addEventListener("pointermove", (e) => {
  if (state.mode !== "playing") return;
  if (document.pointerLockElement === canvas) {
    player.yaw -= e.movementX * 0.0021;
    player.pitch = clamp(player.pitch - e.movementY * 0.0021, -1.1, 1.1);
  } else if (dragging) {
    player.yaw -= (e.clientX - lastX) * 0.0042;
    player.pitch = clamp(player.pitch - (e.clientY - lastY) * 0.0042, -1.1, 1.1);
    lastX = e.clientX; lastY = e.clientY;
  }
});

// Touch joystick + buttons
const joy = { x: 0, y: 0, id: null };
{
  const base = $("joystick"), stick = $("stick");
  const setStick = (dx, dy) => {
    stick.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
  };
  base.addEventListener("pointerdown", (e) => { joy.id = e.pointerId; base.setPointerCapture(e.pointerId); });
  base.addEventListener("pointermove", (e) => {
    if (e.pointerId !== joy.id) return;
    const r = base.getBoundingClientRect();
    let dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
    const len = Math.hypot(dx, dy), max = 36;
    if (len > max) { dx *= max / len; dy *= max / len; }
    joy.x = dx / max; joy.y = dy / max;
    setStick(dx, dy);
  });
  const end = (e) => { if (e.pointerId === joy.id) { joy.id = null; joy.x = joy.y = 0; setStick(0, 0); } };
  base.addEventListener("pointerup", end);
  base.addEventListener("pointercancel", end);

  let fireTimer = null;
  $("fire-btn").addEventListener("pointerdown", (e) => {
    e.preventDefault(); shoot();
    fireTimer = setInterval(shoot, 180);
  });
  for (const ev of ["pointerup", "pointercancel", "pointerleave"])
    $("fire-btn").addEventListener(ev, () => clearInterval(fireTimer));
  $("reload-btn").addEventListener("pointerdown", (e) => { e.preventDefault(); reload(); });
}

$("start-btn").addEventListener("click", startGame);
$("restart-btn").addEventListener("click", startGame);
$("pause-btn").addEventListener("click", pauseGame);
$("resume-btn").addEventListener("click", resumeGame);
$("quit-btn").addEventListener("click", () => {
  state.mode = "menu";
  $("paused").classList.add("hidden");
  $("hud").classList.add("hidden");
  $("crosshair").classList.add("hidden");
  $("pause-btn").classList.add("hidden");
  $("touch-ui").classList.add("hidden");
  $("menu").classList.remove("hidden");
  if (state.best > 0) $("best-score").textContent = `Your best score: ${state.best}`;
});
$("share-btn").addEventListener("click", async () => {
  const url = `${location.origin}${location.pathname}?challenge=${state.score}&by=${encodeURIComponent("Aoi")}`;
  const text = `🧟 I scored ${state.score} in Aoi Zombie Shooter 3D (Wave ${state.wave}). Beat me: ${url}`;
  try {
    if (navigator.share) await navigator.share({ title: "Aoi Zombie Shooter 3D", text, url });
    else { await navigator.clipboard.writeText(text); $("share-note").textContent = "Challenge link copied — send it to a friend!"; }
  } catch { /* user cancelled */ }
});

addEventListener("resize", () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

// ---------- Main loop ----------
const clock = new THREE.Clock();
let groanTimer = 4;
function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const t = clock.elapsedTime;

  if (state.mode === "playing") {
    // Movement
    const speed = keys.ShiftLeft ? 7.2 : 5.2;
    const fwd = new THREE.Vector3(-Math.sin(player.yaw), 0, -Math.cos(player.yaw));
    const right = new THREE.Vector3(Math.cos(player.yaw), 0, -Math.sin(player.yaw));
    const move = new THREE.Vector3();
    if (keys.KeyW || keys.ArrowUp) move.add(fwd);
    if (keys.KeyS || keys.ArrowDown) move.sub(fwd);
    if (keys.KeyD || keys.ArrowRight) move.add(right);
    if (keys.KeyA || keys.ArrowLeft) move.sub(right);
    move.addScaledVector(fwd, -joy.y).addScaledVector(right, joy.x);
    if (move.lengthSq() > 0) {
      move.normalize().multiplyScalar(speed * dt);
      player.pos.add(move);
      const len = Math.hypot(player.pos.x, player.pos.z);
      if (len > ARENA_R) { player.pos.x *= ARENA_R / len; player.pos.z *= ARENA_R / len; }
    }

    // Timers
    state.fireCooldown = Math.max(0, state.fireCooldown - dt);
    if (state.reloading > 0) {
      state.reloading -= dt;
      if (state.reloading <= 0) { state.ammo = 12; updateHud(); }
    }
    if (state.comboTimer > 0) {
      state.comboTimer -= dt;
      if (state.comboTimer <= 0) { state.combo = 0; updateHud(); }
    }
    player.health = Math.min(100, player.health + dt * 1.6); // slow regen

    // Spawning
    const alive = zombies.filter(z => !z.dead).length;
    state.spawnTimer -= dt * 1000;
    if (state.toSpawn > 0 && alive < state.cfg.maxAlive && state.spawnTimer <= 0) {
      makeZombie(state.cfg);
      state.toSpawn--;
      state.spawnTimer = state.cfg.spawnEveryMs;
      updateHud();
    }
    if (state.toSpawn === 0 && alive === 0) {
      state.score += 250; // wave-clear bonus
      banner("WAVE CLEAR +250", 1400);
      clickSound(990);
      setTimeout(() => { if (state.mode === "playing") startWave(state.wave + 1); }, 1500);
      state.toSpawn = -1; // guard against re-triggering
    }

    groanTimer -= dt;
    if (groanTimer <= 0) { groanTimer = 3 + Math.random() * 5; if (alive) groanSound(); }

    // Zombies
    for (let i = zombies.length - 1; i >= 0; i--) {
      const z = zombies[i];
      if (z.dead) {
        z.deathT += dt;
        z.group.rotation.x = -Math.min(z.deathT * 2.6, Math.PI / 2);
        z.group.position.y = -Math.max(0, z.deathT - 0.7) * 0.8;
        if (z.deathT > 1.5) { scene.remove(z.group); zombies.splice(i, 1); updateHud(); }
        continue;
      }
      const toPlayer = new THREE.Vector3(
        player.pos.x - z.group.position.x, 0, player.pos.z - z.group.position.z);
      const dist = toPlayer.length();
      z.group.rotation.y = Math.atan2(toPlayer.x, toPlayer.z);
      if (dist > 1.55) {
        toPlayer.normalize().multiplyScalar(z.speed * dt);
        z.group.position.add(toPlayer);
      } else {
        z.attackCooldown -= dt;
        if (z.attackCooldown <= 0) {
          z.attackCooldown = 0.85;
          player.health -= z.damage;
          state.shake = 1;
          const dmg = $("damage");
          dmg.style.opacity = 1;
          setTimeout(() => { dmg.style.opacity = 0; }, 160);
          clickSound(120);
          updateHud();
          if (player.health <= 0) { player.health = 0; updateHud(); gameOver(); }
        }
      }
      // Walk animation
      const swing = Math.sin(t * 6.5 + z.phase);
      z.legs[0].rotation.x = swing * 0.65;
      z.legs[1].rotation.x = -swing * 0.65;
      z.arms[0].rotation.x = -1.25 + Math.sin(t * 3.2 + z.phase) * 0.14;
      z.arms[1].rotation.x = -1.25 + Math.cos(t * 2.9 + z.phase) * 0.14;
      z.group.position.y = Math.abs(Math.sin(t * 6.5 + z.phase)) * 0.05;
      z.group.rotation.z = Math.sin(t * 3.25 + z.phase) * 0.045;
      // Hit flash + health bar
      if (z.flash > 0) {
        z.flash -= dt;
        z.skin.emissive?.setHex(0x7a1414); z.shirt.emissive?.setHex(0x7a1414);
      } else { z.skin.emissive?.setHex(0x000000); z.shirt.emissive?.setHex(0x000000); }
      const frac = clamp(z.health / z.maxHealth, 0, 1);
      z.barFg.scale.x = Math.max(frac, 0.001);
      z.barFg.position.x = -(1 - frac) * 0.34;
      z.barFg.material.color.setHex(frac > 0.45 ? 0x7ee83d : frac > 0.2 ? 0xffc44a : 0xff5e5e);
      z.barBg.lookAt(camera.position); z.barFg.lookAt(camera.position);
    }
  }

  // Camera + gun feel
  state.recoil = Math.max(0, state.recoil - dt * 7);
  state.shake = Math.max(0, state.shake - dt * 3.2);
  const shakeX = (Math.random() - 0.5) * 0.03 * state.shake;
  const shakeY = (Math.random() - 0.5) * 0.03 * state.shake;
  const bob = state.mode === "playing" && (keys.KeyW || keys.KeyA || keys.KeyS || keys.KeyD || joy.x || joy.y)
    ? Math.sin(t * 9) * 0.035 : 0;
  camera.position.set(player.pos.x + shakeX, player.pos.y + bob + shakeY, player.pos.z);
  camera.rotation.order = "YXZ";
  camera.rotation.y = player.yaw;
  camera.rotation.x = player.pitch + state.recoil * 0.035;
  gun.position.z = -0.45 + state.recoil * 0.07;
  gun.position.y = -0.22 + bob * 0.6 + (state.reloading > 0 ? -0.09 : 0);
  gun.rotation.x = state.recoil * 0.16 + (state.reloading > 0 ? 0.55 : 0);
  muzzle.material.opacity = Math.max(0, muzzle.material.opacity - dt * 14);
  muzzleLight.intensity = Math.max(0, muzzleLight.intensity - dt * 320);

  // Slow menu orbit so the start screen shows the 3D city
  if (state.mode === "menu" || state.mode === "over") {
    const a = t * 0.07;
    camera.position.set(Math.cos(a) * 15, 5.5 + Math.sin(t * 0.3) * 1.2, Math.sin(a) * 15);
    camera.lookAt(0, 1.6, 0);
    gun.visible = false;
  } else gun.visible = true;

  renderer.render(scene, camera);
}
animate();
