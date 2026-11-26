const stops = {
  jaen: ['Jaén', 447, 63], frontier: ['Frontier customs', 462, 110],
  granada: ['Granada', 482, 195], inland: ['Inland checkpoint', 505, 258],
  malaga: ['Málaga', 348, 282], mecina: ['Mecina Bombarón', 559, 230],
  abroad: ['North Africa', 475, 347]
};
export const placeName = id => stops[id][0];

const roads = [
  ['jaen', 'frontier'], ['frontier', 'granada'], ['granada', 'inland'],
  ['inland', 'malaga'], ['inland', 'mecina'], ['granada', 'mecina'], ['malaga', 'abroad']
];
const cities = [
  ['Seville', 127, 108, 0], ['Córdoba', 332, 20, 0], ['Alhama', 431, 231, 1],
  ['Álora', 306, 249, 2], ['Ronda', 235, 271, 3], ['Marbella', 275, 318, 3],
  ['Loja', 396, 187, 4], ['Baza', 608, 123, 5], ['Guadix', 557, 166, 5],
  ['Almería', 656, 264, 5], ['Granada', 482, 224, 6]
];
const stages = { opening: 0, baza: 4, siege: 5, settle: 6, decree: 6, water: 6 };
const roadPath = (from, to) => 'M' + stops[from].slice(1).join(' ') + ' L' + stops[to].slice(1).join(' ');

export function createBoard(container, travel) {
  container.innerHTML = `<div class="board-title"><h2>Virtual map</h2><span class="pawn-location"></span></div>
  <div class="board-surface"><img class="terrain" src="./terrain.svg" alt="" draggable="false">
    <svg class="board-overlay" viewBox="78 0 640 390" aria-hidden="true">
      <g class="board-roads">${roads.map(([a,b]) => `<path d="${roadPath(a,b)}"/>`).join('')}</g>
      <path class="active-road"/><text class="sea-label" x="295" y="367" text-anchor="middle">Mediterranean Sea</text>
      ${cities.map(([name,x,y]) => `<g class="city-led" transform="translate(${x} ${y})"><circle class="led-rim" r="5.2"/><circle class="led-core" r="3.3"/>${name === 'Granada' ? '' : `<text class="led-label" x="-8" y="${name === 'Almería' ? 18 : 4}" text-anchor="end">${name}</text>`}</g>`).join('')}
      ${Object.entries(stops).map(([id,[name,x,y]]) => `<g class="map-dock" data-stop="${id}" transform="translate(${x} ${y})"><circle class="destination-ring" r="14"/><circle class="dock-socket" r="6"/><text x="${id === 'malaga' ? -11 : 11}" y="${id === 'granada' ? -4 : 5}" text-anchor="${id === 'malaga' ? 'end' : 'start'}">${id === 'abroad' ? 'To North Africa' : name}</text></g>`).join('')}
      <g class="map-pawn"><ellipse cy="1" rx="8" ry="3" fill="#322814" opacity=".35"/><path d="M-8 0 Q-8 -3 -5 -4 L-3.5 -11 Q-4 -13 -3 -14 L3 -14 Q4 -13 3.5 -11 L5 -4 Q8 -3 8 0 Z" fill="#bd873d" stroke="#392a17" stroke-width="1.4"/><circle cy="-17" r="4.7" fill="#ffdc92" stroke="#392a17" stroke-width="1.5"/></g>
    </svg>
    ${Object.entries(stops).map(([id,[name,x,y]]) => `<button type="button" class="dock-hit" data-dock="${id}" style="left:${100*(x-78)/640}%;top:${100*y/390}%" aria-label="${name}"></button>`).join('')}
  </div><div class="board-caption"><strong class="map-instruction"></strong>
    <div class="led-key" aria-label="City colors"><span class="nasrid">Nasrid Granada</span><span class="castile">Castile</span><span class="event">Changing control</span></div>
  </div><details class="lamp-details"><summary>City lights &amp; map credits</summary><ul class="lamp-list"></ul>
  <small>Terrain adapted from <a href="https://commons.wikimedia.org/wiki/File:Emirate_of_Granada.svg" target="_blank" rel="noreferrer">Emirate of Granada</a> by Amitchell125, based on Tyk and Redtony. Cropped, recolored and relabeled under <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noreferrer">CC BY-SA 4.0</a>.</small></details>`;

  const lamps = container.querySelectorAll('.city-led');
  const buttons = container.querySelectorAll('[data-dock]');
  const pawn = container.querySelector('.map-pawn');
  let stage = -1, goal = -1, timer;
  function paint(pulse) {
    container.querySelector('.lamp-list').innerHTML = cities.map(([name,,,captured], index) => {
      const state = pulse && captured === stage ? 'event' : captured <= stage ? 'castile' : 'nasrid';
      lamps[index].dataset.state = state;
      return `<li class="${state}">${name} · ${{ event: 'changing control', castile: 'Castile', nasrid: 'Granada' }[state]}</li>`;
    }).join('');
  }
  function advanceLights() {
    if (stage >= goal) return;
    stage++;
    paint(true);
    timer = setTimeout(() => { paint(false); timer = setTimeout(advanceLights, 240); }, 160);
  }
  function setLights(chapter) {
    const next = stages[chapter];
    if (next === goal) return;
    clearTimeout(timer);
    goal = next;
    if (stage < 0 || next <= stage || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      stage = next;
      paint(false);
    } else advanceLights();
  }
  container.addEventListener('click', event => {
    const button = event.target.closest('[data-dock]');
    if (button && !button.disabled) travel(button.dataset.dock);
  });
  return function show({ place, chapter, road, target, shortcut, instruction, who }) {
    setLights(chapter);
    const [name,x,y] = stops[place];
    pawn.style.transform = `translate(${x}px,${y}px)`;
    container.querySelector('.pawn-location').textContent = who + ' · ' + name;
    container.querySelector('.map-instruction').textContent = instruction;
    container.querySelector('.active-road').setAttribute('d', road && road !== place ? roadPath(place, road) : '');
    for (const button of buttons) {
      const id = button.dataset.dock;
      button.disabled = id !== target && id !== shortcut;
      const action = id === shortcut ? 'Bypass customs and go directly to ' : road ? 'Move ' + who + ' to ' : 'Enter ';
      button.setAttribute('aria-label', action + placeName(id));
      const marker = container.querySelector(`[data-stop="${id}"]`);
      marker.classList.toggle('next-dock', id === target);
      marker.classList.toggle('shortcut-dock', id === shortcut);
      marker.classList.toggle('sea-port', id === 'abroad' && id !== place && id !== road);
    }
  };
}
