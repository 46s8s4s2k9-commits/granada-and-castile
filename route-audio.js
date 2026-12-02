// Offline audio for the exhibit. Scene loops and short cues share one gesture-
// unlocked context. A failed or interrupted audio request never holds up play.
const directory = new URL('./audio/', import.meta.url);
const setting = 'granada-castile/quick-route/sound';
const buffers = new Map();
const voices = new Map();
const buttons = [];
let context, muted = false, room, roomLevel;
try { muted = localStorage.getItem(setting) === 'off'; } catch {}

async function buffer(name) {
  if (!buffers.has(name)) {
    buffers.set(name, fetch(new URL(name + '.wav?v=8a85bba55f', directory))
      .then(response => {
        if (!response.ok) throw new Error('Missing sound ' + name);
        return response.arrayBuffer();
      })
      .then(bytes => context.decodeAudioData(bytes))
      .catch(error => { buffers.delete(name); throw error; }));
  }
  return buffers.get(name);
}

function stop(lane) {
  const old = voices.get(lane);
  if (!old) return;
  voices.delete(lane);
  if (!old.source) return;
  const now = context.currentTime;
  old.gain.gain.cancelScheduledValues(now);
  old.gain.gain.setTargetAtTime(0, now, .012);
  old.source.stop(now + .065);
}

function stopAll() {
  for (const lane of voices.keys()) stop(lane);
}

export async function cue(name, lane = 'effect', level = .63) {
  if (!context || muted || document.hidden) return;
  stop(lane);
  const voice = {name, level};
  voices.set(lane, voice);
  try {
    const clip = await buffer(name);
    if (voices.get(lane) !== voice || muted || document.hidden || context.state !== 'running') {
      if (voices.get(lane) === voice) voices.delete(lane);
      return;
    }
    const source = context.createBufferSource(), gain = context.createGain();
    voice.source = source;
    voice.gain = gain;
    source.buffer = clip;
    source.loop = lane === 'room';
    gain.gain.value = source.loop ? 0 : level;
    if (source.loop) gain.gain.linearRampToValueAtTime(level, context.currentTime + .35);
    source.connect(gain).connect(context.destination);
    source.onended = () => {
      source.disconnect(); gain.disconnect();
      if (voices.get(lane) === voice) voices.delete(lane);
    };
    source.start();
  } catch {
    if (voices.get(lane) === voice) voices.delete(lane);
  }
}

function refreshRoom() {
  const active = voices.get('room');
  if (!room || document.hidden || muted || document.querySelector('dialog[open]')) {
    stop('room');
  } else if (context?.state === 'running' && (active?.name !== room || active.level !== roomLevel)) {
    cue(room, 'room', roomLevel);
  }
}

export function setRoom(name, level = .33) {
  room = name;
  roomLevel = level;
  refreshRoom();
}

function unlock(event) {
  if ((event && !event.isTrusted) || muted || document.hidden) return;
  try {
    if (!context) {
      context = new AudioContext();
      context.addEventListener('statechange', refreshRoom);
    }
    if (context.state !== 'running') context.resume().then(refreshRoom).catch(() => {});
    else refreshRoom();
  } catch { /* The game can run without browser audio. */ }
}

function labels() {
  for (const button of buttons) {
    button.textContent = muted ? 'Sound off' : 'Sound on';
    button.setAttribute('aria-label', 'Game sound');
    button.setAttribute('aria-pressed', String(!muted));
  }
}

export function setupSound() {
  for (const selector of ['.chapter-nav', '#timeline-controls', '.chapters-header', '.pack-footer']) {
    const host = document.querySelector(selector);
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'route-sound secondary';
    host.insertBefore(button, host.lastElementChild);
    buttons.push(button);
    button.onclick = () => {
      muted = !muted;
      try { localStorage.setItem(setting, muted ? 'off' : 'on'); } catch {}
      labels();
      if (muted) stopAll();
      else { unlock(); cue('tap', 'ui', .5); }
    };
  }
  labels();
  for (const type of ['click', 'keydown', 'pointerup']) document.addEventListener(type, unlock, true);
  const observer = new MutationObserver(refreshRoom);
  for (const dialog of document.querySelectorAll('dialog')) observer.observe(dialog, {attributes:true, attributeFilter:['open']});
  document.addEventListener('visibilitychange', () => document.hidden ? stopAll() : refreshRoom());
  window.addEventListener('pagehide', stopAll);
}

export function resetSound() { room = undefined; stopAll(); }
