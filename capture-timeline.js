// Coordinates use the same terrain and city order as the travel map.
export const cities = [
  ['Seville', 127, 108, 0], ['Córdoba', 332, 20, 0], ['Alhama', 431, 231, 1],
  ['Álora', 306, 249, 2], ['Ronda', 235, 271, 3], ['Marbella', 275, 318, 3],
  ['Loja', 396, 187, 4], ['Baza', 608, 123, 5], ['Guadix', 557, 166, 5],
  ['Almería', 656, 264, 5], ['Granada', 482, 224, 6]
];

export const chapterStages = { opening: 0, baza: 4, siege: 5, settle: 6, decree: 6, water: 6 };
const captures = [
  ['1472', 'Seville and Córdoba are under Castilian control.'],
  ['February 1482', 'Castilian forces take Alhama.'],
  ['1484', 'Álora comes under Castilian control.'],
  ['1485', 'Ronda and Marbella come under Castilian control.'],
  ['1486', 'Castile takes Loja.'],
  ['December 1489', 'Baza surrenders. The ruler of eastern Granada gives up Guadix and Almería.'],
  ['2 January 1492', 'Granada’s last Nasrid ruler hands over the city keys.']
];
const startingText = {
  opening: captures[0][1],
  baza: 'Baza is still under siege. Baza, Guadix, Almería and Granada are red.',
  siege: 'Granada is the last red light. The city is still under Nasrid rule.',
  settle: 'All eleven cities are now under Castilian control.',
  decree: 'All eleven cities remain under Castilian control.'
};

export function captureProgress(from, to, position) {
  const first = chapterStages[from], last = chapterStages[to];
  const offset = Number.isInteger(position) ? Math.max(0, Math.min(position, last - first)) : 0;
  return { first, stage: first + offset, last };
}

// The two roads are schematic. Pulgar describes separate approaches for loaded
// pack trains and returning animals, with Isabella directing supplies from Jaén.
const roads = {
  inbound: {
    label: 'Supplies to Baza',
    path: 'M451 60 Q472 44 497 52 T544 68 Q562 72 573 88 T601 116',
    detail: 'Loaded pack trains carried grain toward the Castilian camp. When rain cut the roads, food stopped reaching the besiegers.'
  },
  return: {
    label: 'Return road',
    path: 'M600 127 Q578 128 558 107 T515 89 Q479 90 452 69',
    detail: 'The empty animals returned by a separate road. Workers repaired the crossings so the next loads could reach Baza.'
  }
};

function roadOverlay() {
  return Object.entries(roads).map(([key, road]) => `<g class="supply-road" data-road="${key}">
    <title>${road.label}</title><path class="road-hit" d="${road.path}"/><path class="road-edge" d="${road.path}"/>
    <path class="road-ink" d="${road.path}" marker-end="url(#arrow-${key})"/></g>`).join('');
}

export function bazaLegend() {
  return `<section class="road-key" aria-label="Roads at the siege of Baza"><h3>Roads to the siege camp <span>1489</span></h3>
    <div role="group" aria-label="Inspect a road">${Object.entries(roads).map(([key, road]) =>
      `<button type="button" data-road="${key}" aria-pressed="${key === 'inbound'}"><i aria-hidden="true"></i>${road.label}</button>`).join('')}</div>
    <p class="road-detail" aria-live="polite">${roads.inbound.detail}</p>
    <small>Schematic routes · Hernando del Pulgar, <i>Crónica</i>, part III, pp. 355–365.</small></section>`;
}

export function inspectRoad(body, key) {
  if (!Object.hasOwn(roads, key)) return;
  body.dataset.road = key;
  body.querySelector('.road-detail').textContent = roads[key].detail;
  body.querySelectorAll('.road-key button').forEach(button => {
    button.setAttribute('aria-pressed', String(button.dataset.road === key));
  });
}

// The player advances the same date on the physical board and the map in the dialog.
export function drawCapture(body, button, progress, from, startDate, endDate, terrain, leadsToBaza = false) {
  const { first, stage, last } = progress;
  const changed = stage > first;
  const baza = leadsToBaza && stage === last;
  const date = baza ? 'Autumn 1489' : changed ? captures[stage][0] : startDate;
  const year = Number(date.match(/\d{4}/)[0]);
  if (body.dataset.captureStage === String(stage)) return year;
  body.dataset.captureStage = String(stage);

  // If the player steps again during a fade, carry over the most visible text.
  // The new live region, map and board still update on the same game tick.
  let outgoing, opacity = 0;
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    for (const layer of body.querySelectorAll('.capture-copy-stack > div')) {
      const alpha = Number(getComputedStyle(layer).opacity);
      if (alpha > opacity) { outgoing = layer; opacity = alpha; }
    }
  }
  const heading = baza ? 'Loja fell in 1486. Now Castile must feed its army outside Baza.'
    : changed ? captures[stage][1] : startingText[from];
  const blue = cities.filter(city => city[3] <= stage).length;
  const markers = cities.map(([name,x,y,captured]) => {
    const active = changed && captured === stage;
    const label = (baza && name === 'Baza') || active || stage === 0 && captured === 0 || !changed && stage === 5 && captured === 6;
    const below = name === 'Alhama';
    const left = name === 'Ronda' || name === 'Almería';
    const labelX = below ? 0 : left ? -16 : 16;
    const anchor = below ? 'middle' : left ? 'end' : 'start';
    return `<g transform="translate(${x} ${y})" data-owner="${captured <= stage ? 'castile' : 'granada'}">
      <title>${name} · ${captured <= stage ? 'Castile' : 'Nasrid Granada'}</title>
      ${active ? '<circle class="capture-ring" r="12"/>' : ''}
      <circle class="capture-lamp" r="6.5"/>
      ${label ? `<text x="${labelX}" y="${below ? 29 : 5}" text-anchor="${anchor}">${name}</text>` : ''}
    </g>`;
  }).join('');
  body.innerHTML = `<div class="capture-copy-stack"><div class="capture-copy" aria-live="polite" aria-atomic="true">
    <p class="capture-date">${date}</p><h3>${heading}</h3>
    <div class="capture-legend"><span data-owner="castile">Castile · ${blue} blue</span>
    <span data-owner="granada">Nasrid Granada · ${cities.length - blue} red</span></div>
    </div></div><svg class="capture-map" viewBox="78 0 640 350" role="img" aria-label="City control in ${date}. ${heading}${baza ? ' The solid supply road runs from Jaén toward Baza. The dashed road returns to Jaén.' : ''}">
    <image href="${terrain}" x="78" y="0" width="640" height="390"/>${baza ? `<defs>
      <marker id="arrow-inbound" viewBox="0 0 8 8" markerWidth="4" markerHeight="4" refX="7" refY="4" orient="auto"><path d="M0 0 L8 4 L0 8z" fill="#095b4f"/></marker>
      <marker id="arrow-return" viewBox="0 0 8 8" markerWidth="4" markerHeight="4" refX="7" refY="4" orient="auto"><path d="M0 0 L8 4 L0 8z" fill="#893e19"/></marker>
      </defs>${roadOverlay()}<circle cx="447" cy="63" r="5" fill="#473c2b"/><text x="436" y="68" text-anchor="end">Jaén</text>` : ''}${markers}</svg>`;
  if (outgoing) {
    const stack = body.querySelector('.capture-copy-stack');
    const ghost = document.createElement('div');
    ghost.className = 'capture-copy-outgoing';
    ghost.setAttribute('aria-hidden', 'true');
    ghost.style.setProperty('--capture-start-opacity', opacity);
    ghost.innerHTML = outgoing.innerHTML;
    stack.append(ghost);
    stack.classList.add('changing');
    ghost.addEventListener('animationend', () => ghost.remove(), {once: true});
    ghost.addEventListener('animationcancel', () => ghost.remove(), {once: true});
  }
  const nextDate = leadsToBaza && stage + 1 === last ? 'the Baza roads' : captures[stage + 1]?.[0];
  button.textContent = stage < last ? 'Show ' + nextDate : 'Continue to ' + endDate;
  return year;
}

// Only the map frame changes during playback. The chronology, its scroll
// position, and keyboard focus stay in place while the dates advance.
export function createCapturePlayback(dialog, chaptersDialog, paint) {
  const toggle = dialog.querySelector('#capture-toggle');
  const replay = dialog.querySelector('#capture-replay');
  const controls = dialog.querySelector('.capture-playback');
  let bounds, offset, playing, timer, exitFade;

  function cancelExit() {
    exitFade?.cancel();
    exitFade = undefined;
  }

  function schedule() {
    clearTimeout(timer);
    if (!bounds || !dialog.open || document.querySelector('#backpack-page[open], #agreement-reader[open]')) return;
    const done = bounds.first + offset >= bounds.last;
    controls.hidden = bounds.first === bounds.last;
    toggle.disabled = done;
    toggle.textContent = playing && !done ? 'Pause map' : 'Play map';
    if (playing && !done && !chaptersDialog.open && !document.hidden) {
      timer = setTimeout(() => show(offset + 1), 3400);
    }
  }

  function show(nextOffset) {
    cancelExit();
    offset = Math.max(0, Math.min(nextOffset, bounds.last - bounds.first));
    paint(offset);
    schedule();
  }

  toggle.onclick = () => {
    playing = !playing;
    schedule();
  };
  replay.onclick = () => {
    playing = true;
    show(0);
  };
  document.addEventListener('visibilitychange', schedule);
  return {
    start(progress) {
      bounds = progress;
      offset = progress.stage - progress.first;
      playing = !matchMedia('(prefers-reduced-motion: reduce)').matches;
      schedule();
    },
    next() { if (bounds) show(offset + 1); },
    finish(advance) {
      if (exitFade) return;
      const copy = dialog.querySelector('.capture-copy-stack');
      if (!copy?.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) {
        advance();
        return;
      }
      exitFade = copy.animate([{opacity: 1}, {opacity: 0}], {duration: 150, easing: 'ease-in', fill: 'forwards'});
      const fade = exitFade;
      fade.onfinish = () => { if (exitFade === fade) advance(); };
    },
    suspend() { clearTimeout(timer); cancelExit(); },
    resume: schedule,
    stop() { clearTimeout(timer); cancelExit(); bounds = undefined; }
  };
}
