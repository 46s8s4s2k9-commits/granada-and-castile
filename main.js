import { createWorld, streetRoster } from './town.js';
import { createBoard, placeName } from './board.js';
import { chapters, highlights, timeline } from './history.js';
import { sites } from './places.js';
import { mainCount, newRun, stepAt, itinerary, completed, replay, restore, persist } from './route.js';
import { contacts, documents, introductions, highlight, escapeHtml, travelText, datesList, comparison } from './text.js';

const byId = id => document.getElementById(id);
const paper = byId('paper'), map = byId('virtual-board'), view = byId('view');
const chaptersDialog = byId('chapters-page'), datesDialog = byId('choice-window');
let state = restore();
const run = () => state.visit?.run ?? state.main;
const side = () => state.visit?.scene === mainCount;
const step = () => stepAt(run(), side());
const traveler = () => side() && run().choices[3] === 1 ? 'Yusuf’s cousin' : 'Yusuf';
let mapOpen = step().kind === 'decision', talking = false, travelingTo, arrivalTimer;

const world = createWorld(byId('world'), () => {
  if (step().kind !== 'decision' || chaptersDialog.open || mapOpen || talking) return;
  talking = true;
  render();
  paper.querySelector('[data-choice]')?.focus({ preventScroll: true });
}, hint => {
  byId('hint').textContent = hint.startsWith('E ·') ? hint : 'Walk with WASD or arrows · E to speak';
  const approach = paper.querySelector('[data-command="approach"]');
  if (approach) approach.disabled = false;
});

const showBoard = createBoard(map, destination => {
  if (travelingTo) return;
  if (chaptersDialog.open) {
    if (destination === 'mecina' && completed(state.main) === mainCount && !side()) visitChapter(mainCount);
    return;
  }
  const current = step();
  if (current.kind === 'decision' && mapOpen && destination === current.place) {
    mapOpen = false;
    render();
    byId('heading').focus({ preventScroll: true });
    return;
  }
  if (current.kind !== 'move' || destination !== current.to && destination !== current.shortcut) return;
  travelingTo = destination;
  renderBoard();
  setTimeout(() => {
    travelingTo = undefined;
    if (destination === current.shortcut) run().skippedCustoms = true;
    advance();
    const caption = byId('arrival-caption');
    caption.querySelector('span').textContent = destination === current.shortcut ? 'Stopped on the road to' : 'Arrived at';
    caption.querySelector('strong').textContent = placeName(destination);
    caption.hidden = false;
    clearTimeout(arrivalTimer);
    arrivalTimer = setTimeout(() => { caption.hidden = true; }, 2000);
  }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 460);
});

function renderBoard() {
  const current = step();
  byId('chapters').disabled = !!travelingTo;
  if (chaptersDialog.open) {
    world.blocked(true);
    if (completed(state.main) !== mainCount || side()) return;
    byId('chapter-map-slot').append(map);
    map.hidden = false;
    showBoard({ place: current.place, chapter: 'water', road: 'mecina', target: 'mecina', who: 'Household pawn',
      instruction: 'Click Mecina Bombarón to visit the irrigation channel.' });
    return;
  }
  const visible = ['transition', 'move'].includes(current.kind) || mapOpen && current.kind !== 'finish';
  map.hidden = !visible;
  byId('town-view').inert = visible;
  view.classList.toggle('showing-map', visible);
  const toggle = byId('map-toggle');
  toggle.hidden = !['decision', 'evidence'].includes(current.kind) || talking;
  toggle.textContent = visible ? 'Return to town' : 'View map';
  const road = current.to;
  const target = travelingTo ? undefined : road ?? (mapOpen && current.kind === 'decision' ? current.place : undefined);
  let instruction = 'Yusuf’s route through the region.';
  if (travelingTo) instruction = 'Traveling to ' + placeName(travelingTo) + '…';
  else if (current.shortcut) instruction = 'Click Frontier customs to check in, or Granada to take the direct road.';
  else if (road) instruction = 'Click ' + placeName(road) + ' to move Yusuf.';
  else if (target) instruction = 'Click ' + placeName(target) + ' to enter town.';
  else if (current.kind === 'transition') instruction = 'Follow the dates to see which cities change hands.';
  showBoard({ place: travelingTo ?? current.place, chapter: chapters[current.scene].chapter, who: traveler(),
    road: travelingTo ? undefined : road, target, shortcut: travelingTo ? undefined : current.shortcut, instruction });
  world.blocked(visible || current.kind !== 'decision' || talking);
}

function closeChapters() {
  chaptersDialog.close();
  view.insertBefore(map, byId('map-toggle'));
  renderBoard();
}

function visitChapter(scene) {
  if (chaptersDialog.open) closeChapters();
  if (datesDialog.open) datesDialog.close();
  state.visit = scene === undefined ? undefined : replay(state.main, scene);
  mapOpen = step().kind === 'decision';
  talking = false;
  byId('arrival-caption').hidden = true;
  persist(state);
  render();
  if (!datesDialog.open) byId('heading').focus({ preventScroll: true });
}

function openChapters() {
  if (travelingTo || chaptersDialog.open) return;
  const count = completed(state.main);
  chaptersDialog.classList.toggle('side-unlocked', count === mainCount);
  byId('chapter-count').textContent = count + ' of ' + mainCount + ' main chapters complete';
  byId('chapter-list').innerHTML = chapters.slice(0, mainCount).map((chapter, index) => {
    const active = step().kind !== 'finish' && step().scene === index;
    const status = index > count ? 'Locked' : active ? 'Continue' : index === count ? 'Resume' : 'Replay';
    return `<li><button data-chapter="${index}" ${index > count ? 'disabled' : ''} ${active ? 'aria-current="step"' : ''}>
      <span><small>${index + 1} · ${chapter.date}</small><strong>${escapeHtml(chapter.title)}</strong></span><span class="chapter-state">${status}</span></button></li>`;
  }).join('');
  byId('return-record').hidden = count !== mainCount || !state.visit;
  byId('side-instruction').textContent = count < mainCount ? 'Finish all five main chapters to unlock this visit.'
    : side() ? 'Visit in progress. Close Chapters to continue at the irrigation channel.'
    : 'Click Mecina Bombarón to ' + (state.water === undefined ? 'start' : 'replay') + ' the side chapter.';
  chaptersDialog.showModal();
  renderBoard();
  byId('chapters-title').focus({ preventScroll: true });
}

function advance() {
  run().cursor++;
  talking = mapOpen = false;
  if (datesDialog.open) datesDialog.close();
  if (state.visit && (step().kind === 'finish' || step().scene !== state.visit.scene)) {
    const wasSide = side();
    if (wasSide) state.water = run().choices[mainCount];
    visitChapter();
    if (!wasSide) openChapters();
  } else {
    persist(state);
    render();
    if (!datesDialog.open) byId('heading').focus({ preventScroll: true });
  }
  window.scrollTo(0, 0);
}

function actionButton(label, command) {
  return `<button class="qaction" data-command="${command}" data-step="${run().cursor}">${escapeHtml(label)}</button>`;
}

function showDates(current) {
  const chapter = chapters[current.scene].chapter;
  const start = timeline.findIndex(entry => entry.chapter === chapters[current.scene - 1].chapter);
  const end = timeline.findIndex(entry => entry.chapter === chapter);
  const dates = timeline.slice(start, end + 1), brief = highlights[chapter];
  const sources = [...new Set([...dates, ...brief].map(entry => entry.source).filter(Boolean))];
  byId('chapter-context').textContent = placeName(current.place) + ' · ' + dates[0].date + ' – ' + dates.at(-1).date;
  byId('choice-body').innerHTML = datesList(brief, 'Chapter highlights') +
    `<details class="full-chronology"><summary>All dates and sources</summary>${datesList(dates, 'Full chronology')}
    <h3>Sources</h3><ul>${sources.map(source => `<li>${escapeHtml(source)}</li>`).join('')}</ul></details>`;
  byId('timeline-step').textContent = 'Continue to ' + dates.at(-1).date;
  datesDialog.showModal();
  byId('choice-body').scrollTop = 0;
  byId('choice-title').focus({ preventScroll: true });
}

function record() {
  const abroad = state.main.choices[3] === 1;
  const water = ['In Mecina, the family watered the food plot.', 'In Mecina, the family watered the mulberries for silk production.'][state.water] ?? '';
  return `<p class="eyebrow">Five main chapters complete</p><h2>${abroad ? 'Letters across the sea' : 'A family in Granada'}</h2>
    <p>${abroad ? 'Your household took early passage to North Africa. Letters kept the family connected.' : 'Your household stayed after the handover. Its later records trace changing rights and obligations.'} ${water}</p>
    <p class="judgment">Rivalry cost Málaga its reinforcements. Castile’s ability to finance and feed an army sustained a longer campaign. Under new rulers, families faced growing religious restrictions while growers continued sharing water by the hour.</p>
    ${actionButton(state.water === undefined ? 'Visit the Alpujarra side chapter' : 'Open chapters', 'chapters')}
    <h3 id="comparison-title">Comparison table</h3><div class="ledger-list" aria-labelledby="comparison-title">${chapters.map((chapter, i) => {
      let choice = chapter.options[state.main.choices[i]];
      if (i === mainCount) choice = chapter.options[state.water] ?? 'Alpujarra irrigation record';
      if (i === 0 && state.main.skippedCustoms) choice = state.main.choices[0] === 1 ? 'Cloth seized at the frontier' : 'Food delivered after inspection';
      return `<details ${i === 0 ? 'open' : ''}><summary>${chapter.date} · ${escapeHtml(choice)}</summary>${comparison(chapter)}</details>`;
    }).join('')}</div>${actionButton('Play again', 'restart')}`;
}

function render() {
  const current = step(), { kind, scene, place } = current;
  const chapter = chapters[scene], site = sites[place], location = placeName(place);
  const abroad = place === 'abroad', cousin = side() && run().choices[3] === 1;
  const contact = abroad ? 'Family letter' : contacts[scene];
  const stopped = current.to === 'frontier' && place === 'granada' && run().skippedCustoms;
  byId('app').dataset.page = kind;
  byId('heading').textContent = kind === 'finish' ? 'Your household record' : kind === 'transition' ? 'Between chapters'
    : stopped ? 'Stopped by frontier guards' : kind === 'move' ? 'On the road to ' + placeName(current.to) : chapter.title;
  byId('date').textContent = kind === 'finish' ? (state.water === undefined ? '1472–1502' : '1472–1527') : chapter.date;
  byId('where').textContent = (cousin ? 'Yusuf’s cousin' : 'Yusuf’s household') + ' · ' + location;
  byId('pin').textContent = location;
  const wasHidden = view.hidden;
  view.hidden = kind === 'finish';
  if (wasHidden && !view.hidden) world.scale?.refresh();
  byId('hint').hidden = kind !== 'decision' || talking;
  world.stage({ site, resetKey: place + ':' + scene, roster: streetRoster(place, chapter.year), streetTraffic: true,
    raining: place === 'inland' && scene === 1, handoverBanners: place === 'granada' && chapter.year >= 1492,
    playerCommunity: !abroad && chapter.year >= 1502 ? 'christian' : 'muslim',
    targets: kind === 'decision' ? [{ id: 'contact', label: contact, point: scene % 2 ? site.side : site.story, main: true,
      kind: abroad ? 'dispatch' : side() ? 'plot' : 'person', color: 0xdabb73 }] : [] });
  world.track(kind === 'decision' ? 'contact' : undefined);
  const panel = (eyebrow, title, body = '') => `<p class="eyebrow">${escapeHtml(eyebrow)}</p><h2>${escapeHtml(title)}</h2>${body}`;
  switch (kind) {
    case 'decision': {
      if (talking) {
        const question = cousin ? 'As Yusuf’s cousin in Mecina, you have one hour before the next grower opens the gate. Which plot will you water?'
          : abroad ? 'Your cousin in Granada sends two papers to North Africa: an earlier lesson book and an appeal. Which will you preserve?' : chapter.question;
        paper.innerHTML = panel(contact + ' · ' + location, documents[scene],
          `<p>${highlight(question)}</p><div class="qchoices">${chapter.options.map((option, index) =>
            `<button class="qaction" data-choice="${index}" data-step="${run().cursor}">${escapeHtml(option)}</button>`).join('')}</div>`);
      } else {
        const intro = cousin ? 'Yusuf’s household is in North Africa. Here you play his cousin in Mecina, whose turn at the irrigation channel is about to begin.' : introductions[scene];
        const instructions = mapOpen ? `Select <strong>${location}</strong> on the map to enter town.`
          : `Walk to <button class="walk-link" data-command="approach" ${world.sys.isActive() ? '' : 'disabled'}>${contact}</button> and press <kbd>E</kbd>, or click the marker to walk there.`;
        paper.innerHTML = panel((side() ? 'Side chapter' : 'Chapter ' + (scene + 1) + ' of ' + mainCount) + ' · ' + location,
          abroad ? 'Find the letter' : 'Find the ' + contact.toLowerCase(), `<p>${escapeHtml(intro)}</p><p class="walk-help">${instructions}</p>`);
      }
      break;
    }
    case 'move':
      paper.innerHTML = panel('Virtual map · Travel', stopped ? (run().choices[0] === 1 ? 'The cloth is confiscated' : 'Return for inspection')
        : location + ' → ' + placeName(current.to), `<p>${highlight(travelText(current, run()))}</p>` +
        (current.shortcut ? '<p class="dispatch-copy">The <strong>Frontier</strong> is the customs stop. Go straight to <strong>Granada</strong> and guards may stop you.</p>' : ''));
      break;
    case 'transition':
      paper.innerHTML = panel((side() ? 'The Alpujarra' : 'Yusuf’s household') + ' · ' + location, chapter.title);
      showDates(current);
      break;
    case 'evidence': {
      const next = itinerary(run(), side())[run().cursor + 1];
      const action = state.visit && (next.kind === 'finish' || next.scene !== scene) ? (side() ? 'Return to household record' : 'Finish replay')
        : next.kind === 'move' ? 'Take the road to ' + placeName(next.to) : next.kind === 'finish' ? 'Finish the journey' : 'Continue to ' + chapters[next.scene].date;
      const selected = run().choices[scene], seized = scene === 0 && run().skippedCustoms && selected === 1;
      const title = seized ? 'A lost sale' : scene === 0 ? (selected === 0 ? 'Food for Maryam' : 'A buyer for Amina') : chapter.options[selected];
      const outcome = seized ? 'You reach Amina empty-handed. With the cloth seized, you earn nothing from the Granada buyer.' : chapter.outcomes[selected];
      const takeaway = seized ? 'Merchants risked losing goods carried outside authorized crossings.' : chapter.takeaway;
      paper.innerHTML = panel((scene === 0 ? 'At Amina’s door' : documents[scene]) + ' · ' + location, title,
        `<p class="outcome">${highlight(outcome)}</p><p class="dispatch-copy">${highlight(takeaway)}</p>` + actionButton(action, 'next'));
      break;
    }
    case 'finish': paper.innerHTML = record(); break;
  }
  renderBoard();
}

byId('chapters').onclick = byId('timeline-chapters').onclick = openChapters;
byId('close-chapters').onclick = closeChapters;
byId('return-record').onclick = () => visitChapter();
byId('map-toggle').onclick = () => { mapOpen = !mapOpen; render(); };
byId('timeline-step').onclick = () => { if (step().kind === 'transition') advance(); };
datesDialog.addEventListener('cancel', event => event.preventDefault());
chaptersDialog.addEventListener('cancel', event => { event.preventDefault(); closeChapters(); });
byId('chapter-list').onclick = event => {
  const button = event.target.closest('[data-chapter]');
  if (!button || button.disabled) return;
  const scene = Number(button.dataset.chapter), count = completed(state.main);
  if (scene === step().scene && step().kind !== 'finish') closeChapters();
  else if (scene <= count) visitChapter(scene === count ? undefined : scene);
};
paper.onclick = event => {
  const button = event.target.closest('button');
  if (!button || datesDialog.open || chaptersDialog.open) return;
  const current = step();
  if (button.dataset.command === 'approach' && !mapOpen) { world.go('contact'); return; }
  if (Number(button.dataset.step) !== run().cursor) return;
  if (current.kind === 'decision' && talking && ['0', '1'].includes(button.dataset.choice)) {
    const choice = Number(button.dataset.choice);
    run().choices.push(choice);
    if (side()) world.water(choice === 0 ? 'food' : 'mulberries');
    if (current.scene === 1) world.sendSupplyCart();
    advance();
  } else if (current.kind === 'evidence' && button.dataset.command === 'next') advance();
  else if (current.kind === 'finish' && button.dataset.command === 'chapters') openChapters();
  else if (current.kind === 'finish' && button.dataset.command === 'restart') {
    state = { main: newRun() };
    mapOpen = true;
    world.resetPositions();
    persist(state);
    render();
    byId('heading').focus();
    window.scrollTo(0, 0);
  }
};
render();
