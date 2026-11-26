import { chapters } from './history.js';

export const mainCount = chapters.findIndex(chapter => chapter.chapter === 'water');
export const newRun = () => ({ version: 3, choices: [], cursor: 0 });

export function itinerary(run, sideChapter = false) {
  const steps = [];
  let place = 'jaen';
  function move(scene, to, shortcut) {
    steps.push({ kind: 'move', scene, place, to, shortcut });
    place = to;
  }
  for (let scene = 0; scene < mainCount; scene++) {
    if (scene > 0) steps.push({ kind: 'transition', scene, place });
    if (scene === 1) move(scene, 'inland');
    steps.push({ kind: 'decision', scene, place });
    if (run.choices[scene] === undefined) return steps;
    if (scene === 0) {
      if (run.skippedCustoms) move(scene, 'granada');
      move(scene, 'frontier', run.skippedCustoms ? undefined : 'granada');
      move(scene, 'granada');
    }
    if (scene === 3 && run.choices[scene] === 1) {
      for (const port of ['inland', 'malaga', 'abroad']) move(scene, port);
    }
    steps.push({ kind: 'evidence', scene, place });
    if (scene === 1) move(scene, 'granada');
  }
  const scene = sideChapter ? mainCount : mainCount - 1;
  if (sideChapter) {
    place = 'mecina';
    steps.push({ kind: 'transition', scene, place }, { kind: 'decision', scene, place });
    if (run.choices[scene] === undefined) return steps;
    steps.push({ kind: 'evidence', scene, place });
  }
  steps.push({ kind: 'finish', scene, place });
  return steps;
}

export const stepAt = (run, side = false) => itinerary(run, side)[run.cursor];

export function completed(run) {
  const step = stepAt(run);
  return step.kind === 'finish' ? mainCount : step.scene;
}

export function replay(main, scene) {
  const run = { ...newRun(), choices: main.choices.slice(0, scene) };
  if (scene > 0 && main.skippedCustoms) run.skippedCustoms = true;
  run.cursor = itinerary(run, scene === mainCount).findIndex(step => step.scene === scene);
  return { scene, run };
}

const saveKey = 'granada-castile/journey';
const previousKey = 'granada-castile/quick-route/physical-v2';

function validRun(run, side = false) {
  if (!run || run.version !== 3 || !Array.isArray(run.choices) || run.choices.length > mainCount + Number(side)
      || !run.choices.every(c => c === 0 || c === 1) || !Number.isInteger(run.cursor) || run.cursor < 0) return false;
  const steps = itinerary(run, side);
  return !!steps[run.cursor] && steps.slice(0, run.cursor).filter(step => step.kind === 'decision').length === run.choices.length;
}

export function restore() {
  for (const key of [saveKey, previousKey]) {
    for (const area of ['sessionStorage', 'localStorage']) {
      try {
        const stored = JSON.parse(window[area].getItem(key));
        if (!validRun(stored)) continue;
        const { version, choices, cursor, skippedCustoms } = stored;
        const main = { version, choices, cursor, skippedCustoms: skippedCustoms === true };
        const state = { main };
        const count = completed(main);
        if (count === mainCount && [0, 1].includes(stored.water)) state.water = stored.water;
        const visit = stored.visit;
        if (visit && Number.isInteger(visit.scene) && visit.scene >= 0
            && (visit.scene < count || visit.scene === mainCount && count === mainCount)
            && validRun(visit.run, visit.scene === mainCount)
            && stepAt(visit.run, visit.scene === mainCount).scene === visit.scene
            && stepAt(visit.run, visit.scene === mainCount).kind !== 'finish'
            && main.choices.slice(0, visit.scene).every((c, i) => c === visit.run.choices[i])) state.visit = visit;
        return state;
      } catch { /* Storage can be unavailable in private browsing. */ }
    }
  }
  return { main: newRun() };
}

export function persist({ main, water, visit }) {
  const record = { ...main, water };
  for (const [area, data] of [['localStorage', record], ['sessionStorage', { ...record, visit }]]) {
    try { window[area].setItem(saveKey, JSON.stringify(data)); } catch { /* Continue playing in memory. */ }
  }
}
