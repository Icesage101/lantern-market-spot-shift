// Lantern Market: Spot the Shift, the engine.
// State lives in one object; every render rebuilds both pictures from the scene
// definition plus the set of found differences, so the two panels can never
// disagree about what has been ringed.

"use strict";

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);

const state = {
  level: 0,
  found: new Set(),
  misses: 0,
  hintsLeft: 3,
  hintsUsed: 0,
  seconds: 0,
  running: false,
  won: false,
  hintId: null,
  zoom: false,
  sound: true,
  reticle: { panel: "a", x: 400, y: 300, show: false },
};

let timerId = null;
let audioCtx = null;

function scene() {
  return SCENES[state.level];
}

function fmtTime(s) {
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

// ------------------------------------------------------------ sound, in code
function beep(freq, dur, type = "sine", gain = 0.16, when = 0) {
  if (!state.sound) return;
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === "suspended") audioCtx.resume();
    const t = audioCtx.currentTime + when;
    const osc = audioCtx.createOscillator();
    const amp = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    amp.gain.setValueAtTime(gain, t);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(amp).connect(audioCtx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  } catch (err) {
    /* sound is decoration; never let it break a guess */
  }
}
const sndFound = () => { beep(880, 0.16); beep(1318, 0.22, "sine", 0.14, 0.09); };
const sndMiss = () => beep(196, 0.2, "triangle", 0.14);
const sndHint = () => { beep(1046, 0.14); beep(1046, 0.14, "sine", 0.12, 0.18); };
const sndWin = () => [523, 659, 784, 1046].forEach((f, i) => beep(f, 0.34, "sine", 0.15, i * 0.13));

// ------------------------------------------------------------------ rendering
function ringsSvg(popId) {
  let out = "";
  for (const d of scene().diffs) {
    if (state.hintId === d.id && !state.found.has(d.id)) {
      out += `<circle class="hint-ring" cx="${d.x}" cy="${d.y}" r="${d.r}"/>
        <circle class="hint-core" cx="${d.x}" cy="${d.y}" r="${d.r}"/>`;
    }
    if (state.found.has(d.id)) {
      const pop = d.id === popId ? ' class="ring-pop"' : "";
      out += `<g${pop}><circle class="ring" cx="${d.x}" cy="${d.y}" r="${d.r}"/>
        <circle class="ring-core" cx="${d.x}" cy="${d.y}" r="${d.r - 6}"/></g>`;
    }
  }
  return out;
}

function reticleSvg(panel) {
  const r = state.reticle;
  if (!r.show || r.panel !== panel || state.won) return "";
  return `<g>
    <circle class="reticle" cx="${r.x}" cy="${r.y}" r="26"/>
    <line class="reticle" x1="${r.x - 38}" y1="${r.y}" x2="${r.x - 14}" y2="${r.y}"/>
    <line class="reticle" x1="${r.x + 14}" y1="${r.y}" x2="${r.x + 38}" y2="${r.y}"/>
    <line class="reticle" x1="${r.x}" y1="${r.y - 38}" x2="${r.x}" y2="${r.y - 14}"/>
    <line class="reticle" x1="${r.x}" y1="${r.y + 14}" x2="${r.x}" y2="${r.y + 38}"/>
    <circle class="reticle-dot" cx="${r.x}" cy="${r.y}" r="4"/>
  </g>`;
}

function render(popId = null) {
  const sc = scene();
  for (const panel of ["a", "b"]) {
    const stage = $(panel === "a" ? "stageA" : "stageB");
    stage.innerHTML =
      `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${sc.name}, picture ${panel.toUpperCase()}">` +
      sc.draw(panel, panel) + ringsSvg(popId) + reticleSvg(panel) + `</svg>`;
    stage.classList.toggle("zoomed", state.zoom);
  }
  $("nameA").textContent = sc.name;
  $("nameB").textContent = sc.name;
  const found = state.found.size, total = sc.diffs.length;
  $("counter").innerHTML = `Found <b>${found}</b> of ${total} &middot; <b>${total - found}</b> to go`;
  $("pips").innerHTML = sc.diffs
    .map((d) => `<span class="pip${state.found.has(d.id) ? " on" : ""}"></span>`).join("");
  $("time").textContent = fmtTime(state.seconds);
  $("misses").textContent = state.misses;
  $("hints").textContent = state.hintsLeft;
  $("hintBtn").disabled = state.hintsLeft <= 0 || state.won;
  document.querySelectorAll("button.level").forEach((btn, i) => {
    btn.classList.toggle("active", i === state.level);
    btn.setAttribute("aria-pressed", i === state.level ? "true" : "false");
  });
}

function say(text, bad = false) {
  const msg = $("msg");
  msg.textContent = text;
  msg.classList.toggle("bad", bad);
}

// -------------------------------------------------------------------- play
function startTimer() {
  if (timerId || state.won) return;
  state.running = true;
  timerId = setInterval(() => {
    state.seconds += 1;
    $("time").textContent = fmtTime(state.seconds);
  }, 1000);
}
function stopTimer() {
  clearInterval(timerId);
  timerId = null;
  state.running = false;
}

function loadLevel(index, keepMessage = false) {
  state.level = ((index % SCENES.length) + SCENES.length) % SCENES.length;
  state.found = new Set();
  state.misses = 0;
  state.hintsLeft = 3;
  state.hintsUsed = 0;
  state.seconds = 0;
  state.won = false;
  state.hintId = null;
  state.reticle = { panel: "a", x: 400, y: 300, show: false };
  stopTimer();
  $("overlay").classList.remove("show");
  if (!keepMessage) say(`Scene ${state.level + 1}: ${scene().name}. Seven shifts hide here.`);
  render();
}

function guess(x, y, panel) {
  if (state.won) return;
  startTimer();
  const hit = scene().diffs.find(
    (d) => !state.found.has(d.id) && Math.hypot(d.x - x, d.y - y) <= d.r + 6
  );
  if (hit) {
    state.found.add(hit.id);
    if (state.hintId === hit.id) state.hintId = null;
    const left = scene().diffs.length - state.found.size;
    if (left === 0) {
      win();
    } else {
      sndFound();
      say(`${hit.label}. ${left} to go.`);
      render(hit.id);
    }
    return;
  }
  const already = scene().diffs.some(
    (d) => state.found.has(d.id) && Math.hypot(d.x - x, d.y - y) <= d.r + 6
  );
  if (already) {
    say("That one is already ringed. Keep looking.");
    return;
  }
  state.misses += 1;
  sndMiss();
  say("No shift there. The pictures agree on that spot.", true);
  const stage = $(panel === "a" ? "stageA" : "stageB");
  stage.classList.remove("shake");
  void stage.offsetWidth;
  stage.classList.add("shake");
  render();
}

function win() {
  state.won = true;
  stopTimer();
  sndWin();
  render();
  const stars = state.misses === 0 && state.hintsUsed === 0 ? 3
    : state.misses <= 3 ? 2 : 1;
  document.querySelector(".card .stars").textContent =
    "\u2605".repeat(stars) + "\u2606".repeat(3 - stars);
  $("winText").innerHTML =
    `You cleared <b>${scene().name}</b> in <b>${fmtTime(state.seconds)}</b> ` +
    `with <b>${state.misses}</b> miss${state.misses === 1 ? "" : "es"} ` +
    `and <b>${state.hintsUsed}</b> hint${state.hintsUsed === 1 ? "" : "s"}.`;
  $("nextBtn").textContent = state.level === SCENES.length - 1 ? "Back to scene 1" : "Next scene";
  say("Every shift found. Beautifully spotted.");
  setTimeout(() => $("overlay").classList.add("show"), 650);
}

function useHint() {
  if (state.won || state.hintsLeft <= 0) return;
  const left = scene().diffs.filter((d) => !state.found.has(d.id));
  if (!left.length) return;
  state.hintsLeft -= 1;
  state.hintsUsed += 1;
  state.hintId = left[Math.floor(Math.random() * left.length)].id;
  sndHint();
  say("The gold ring marks one hiding place.");
  render();
  const id = state.hintId;
  setTimeout(() => {
    if (state.hintId === id) { state.hintId = null; render(); }
  }, 4200);
}

function toggleZoom() {
  state.zoom = !state.zoom;
  $("zoomBtn").setAttribute("aria-pressed", state.zoom ? "true" : "false");
  $("zoomBtn").textContent = state.zoom ? "Zoom out (Z)" : "Zoom (Z)";
  say(state.zoom ? "Zoomed in. Move the mouse to look around." : "Back to the full pictures.");
  render();
}

function toggleSound() {
  state.sound = !state.sound;
  $("soundBtn").setAttribute("aria-pressed", state.sound ? "true" : "false");
  $("soundBtn").textContent = state.sound ? "Sound on (M)" : "Sound off (M)";
  if (state.sound) beep(880, 0.12);
}

// -------------------------------------------------------------------- input
function scenePoint(event, stage) {
  const rect = stage.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * W,
    y: ((event.clientY - rect.top) / rect.height) * H,
  };
}

for (const panel of ["a", "b"]) {
  const stage = $(panel === "a" ? "stageA" : "stageB");
  stage.addEventListener("click", (event) => {
    const p = scenePoint(event, stage);
    state.reticle = { panel, x: p.x, y: p.y, show: false };
    guess(p.x, p.y, panel);
  });
  stage.addEventListener("mousemove", (event) => {
    if (!state.zoom) return;
    const rect = stage.getBoundingClientRect();
    const px = ((event.clientX - rect.left) / rect.width) * 100;
    const py = ((event.clientY - rect.top) / rect.height) * 100;
    const svg = stage.querySelector("svg");
    if (svg) svg.style.transformOrigin = `${px}% ${py}%`;
  });
  stage.addEventListener("focus", () => {
    state.reticle.panel = panel;
    state.reticle.show = true;
    render();
  });
}

const levelsBox = $("levels");
SCENES.forEach((sc, i) => {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "level";
  btn.textContent = `${i + 1}. ${sc.name}`;
  btn.addEventListener("click", () => loadLevel(i));
  levelsBox.appendChild(btn);
});

$("hintBtn").addEventListener("click", useHint);
$("zoomBtn").addEventListener("click", toggleZoom);
$("soundBtn").addEventListener("click", toggleSound);
$("restartBtn").addEventListener("click", () => loadLevel(state.level));
$("againBtn").addEventListener("click", () => loadLevel(state.level));
$("nextBtn").addEventListener("click", () => loadLevel(state.level + 1));

document.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();
  const step = event.shiftKey ? 42 : 18;
  const r = state.reticle;
  if (key.startsWith("arrow")) {
    event.preventDefault();
    r.show = true;
    if (key === "arrowleft") r.x = Math.max(0, r.x - step);
    if (key === "arrowright") r.x = Math.min(W, r.x + step);
    if (key === "arrowup") r.y = Math.max(0, r.y - step);
    if (key === "arrowdown") r.y = Math.min(H, r.y + step);
    render();
  } else if (key === "tab") {
    event.preventDefault();
    r.panel = r.panel === "a" ? "b" : "a";
    r.show = true;
    $(r.panel === "a" ? "stageA" : "stageB").focus({ preventScroll: true });
    render();
  } else if ((key === "enter" || key === " ") && r.show &&
             document.activeElement && document.activeElement.classList.contains("stage")) {
    event.preventDefault();
    guess(r.x, r.y, r.panel);
  } else if (key === "h") useHint();
  else if (key === "z") toggleZoom();
  else if (key === "m") toggleSound();
  else if (key === "r") loadLevel(state.level);
  else if (["1", "2", "3"].includes(key)) loadLevel(Number(key) - 1);
});

// ------------------------------------------------- deterministic maker shots
// ?shot=1..4 stages the exact states the screenshots were taken in, so anyone
// can reproduce them. Normal play never passes a shot parameter.
function stageShot(n) {
  if (n === 1) {
    loadLevel(0, true);
    state.found = new Set(["moon", "sign", "cat-tail"]);
    state.seconds = 72; state.misses = 1; state.hintsLeft = 3;
    say("The cat curled its tail the other way. 4 to go.");
  } else if (n === 2) {
    loadLevel(1, true);
    state.seconds = 9;
    say("Scene 2: Harbour Dawn. Seven shifts hide here.");
  } else if (n === 3) {
    loadLevel(2, true);
    state.found = new Set(["flowers", "stripe"]);
    state.hintId = "butterfly";
    state.seconds = 54; state.misses = 2; state.hintsLeft = 2; state.hintsUsed = 1;
    say("The gold ring marks one hiding place.");
  } else if (n === 4) {
    loadLevel(0, true);
    state.found = new Set(scene().diffs.map((d) => d.id));
    state.seconds = 118; state.misses = 2; state.hintsLeft = 2; state.hintsUsed = 1;
    state.won = true;
    document.querySelector(".card .stars").textContent = "\u2605\u2605\u2606";
    $("winText").innerHTML =
      "You cleared <b>Lantern Market</b> in <b>1:58</b> with <b>2</b> misses and <b>1</b> hint.";
    say("Every shift found. Beautifully spotted.");
    render();
    $("overlay").classList.add("show");
    return;
  }
  render();
}

const shot = Number(params.get("shot"));
if (shot >= 1 && shot <= 4) {
  stageShot(shot);
} else {
  const level = Number(params.get("level"));
  loadLevel(Number.isInteger(level) && level >= 1 && level <= 3 ? level - 1 : 0);
}

// Exposed for the maker's rehearsal checks (click every declared difference).
window.__spotShift = { state, guess, loadLevel, useHint, SCENES };
