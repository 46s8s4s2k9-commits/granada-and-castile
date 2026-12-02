import { cue } from './route-audio.js?v=64fd94143c';
import { jaenSale, buyFood, packFood, customsDuty, granadaSale, shareFood, resourceText } from './resources.js?v=210ca01983';

// A fixed pocket for each kind of item keeps the pack legible across chapters.
const items = {
  cloth:  [0, 1, 'Bolt of cloth', 'Trade cloth carried from Jaén.'],
  letter: [1, 2, 'Family letter', 'Your wife’s letter from Granada.'],
  ration: [2, 3, 'Travel ration', 'Food packed for the journey.'],
  food:   [3, 4, 'Food parcel', 'Food bought in Jaén for your daughter.'],
  malaga: [4, 5, 'Málaga report', 'The carter’s account of the blocked relief.'],
  baza:   [4, 6, 'Baza report', 'The carter’s account of the repaired supply road.'],
  lesson: [5, 7, 'Copied lesson', 'A fasting lesson copied for the family.'],
  appeal: [5, 8, 'Copied appeal', 'A copy of the appeal from Granadan Muslims.'],
  turn:   [6, 9, 'Water turn', 'One hour of irrigation water in Mecina.'],
  entry:  [6, 10, 'Water-turn entry', 'The record of the family’s irrigation turn.']
};
const label = id => items[id][2];
const icon = index => `<span class="pack-icon" aria-hidden="true" style="--icon:${index}"></span>`;
export const bagButton = `<button type="button" class="open-backpack" aria-haspopup="dialog" aria-label="Open backpack">${icon(0)}Backpack</button>`;

export function choiceExchange(scene, choice, place) {
  switch (scene) {
    case 0: return choice === 0 ? {give:'cloth', receive:'food', person:'the cloth merchant', resources:[jaenSale, buyFood, packFood]} : null;
    case 1: return {receive: choice === 0 ? 'malaga' : 'baza', person:'the carter'};
    case 4: return {receive: choice === 0 ? 'lesson' : 'appeal', person:place === 'abroad' ? 'your cousin’s letter' : 'the family messenger'};
    case 5: return {receive:'entry', person:'the channel keeper'};
    default: return null;
  }
}

export function arrivalExchange(handoff, sale) {
  if (handoff === 'delivery') return sale === 0
    ? {give:'food', person:'your daughter', resources:[shareFood]}
    : {give:'cloth', person:'the Granada buyer', resources:[granadaSale]};
  if (handoff === 'ration') return {give:'ration', person:'your family', resources:[shareFood]};
  return null;
}

const nextPaint = () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
function center(element) {
  const box = element.getBoundingClientRect();
  return {x:box.left + box.width / 2, y:box.top + box.height / 2};
}

// Project the actual scene contact through the camera and the scaled canvas.
function contactPosition(scene) {
  const canvas = scene.game.canvas;
  const target = scene.current.targets.find(target => target.id === 'contact');
  if (!target) return center(canvas);
  const cam = scene.cameras?.main;
  if (!cam) return center(canvas);
  const point = cam.matrix.transformPoint(target.point.x - cam.scrollX, target.point.y - 19 - cam.scrollY);
  const rect = canvas.getBoundingClientRect();
  return {x:rect.left + point.x * rect.width / scene.scale.gameSize.width,
    y:rect.top + point.y * rect.height / scene.scale.gameSize.height};
}

function itemSprite(id) {
  const sprite = document.createElement('span');
  sprite.className = 'pack-icon';
  sprite.style.setProperty('--icon', items[id][1]);
  return sprite;
}

function resourceSprite(resource, delta) {
  const sprite = document.createElement('span');
  sprite.className = 'resource-flight';
  const symbol = resource === 'money' ? '<span class="credit-coin"></span>' : icon(items.ration[1]);
  sprite.innerHTML = symbol + (delta > 0 ? '+' : '−') + resourceText(resource, Math.abs(delta));
  return sprite;
}

async function fly(sprite, from, to, layer) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !Element.prototype.animate) return false;
  sprite.classList.add('pack-flight');
  sprite.setAttribute('aria-hidden', 'true');
  sprite.style.left = from.x + 'px';
  sprite.style.top = from.y + 'px';
  layer.append(sprite);
  const start = 'translate(-50%, -50%)';
  const end = `translate(calc(-50% + ${to.x - from.x}px), calc(-50% + ${to.y - from.y}px))`;
  const duration = sprite.classList.contains('resource-flight') ? 1450 : 1000;
  const anim = sprite.animate([
    {transform:start, opacity:0},
    {transform:start, opacity:1, offset:.14, easing:'ease-in-out'},
    {transform:end, opacity:1, offset:.84},
    {transform:end, opacity:0}
  ], {duration, fill:'forwards'});
  try {
    await anim.finished;
    return true;
  } catch {
    return false;
  } finally {
    sprite.remove();
  }
}

export function createBackpack({scene, canInspect, onLock, showBalance}) {
  const dialog = document.createElement('dialog');
  dialog.id = 'backpack-page';
  dialog.setAttribute('aria-labelledby', 'pack-title');
  dialog.setAttribute('aria-describedby', 'pack-message');
  dialog.innerHTML = `<div class="pack-cover"><div class="pack-emblem">${icon(0)}</div>
    <div><p class="pack-owner"></p><h2 id="pack-title" tabindex="-1">Backpack</h2></div>
    <button type="button" class="pack-close" aria-label="Close backpack">×</button></div>
    <div class="pack-tray"><p id="pack-message" role="status"></p>
    <ul class="pack-grid" aria-label="Inventory slots"></ul><p class="pack-description" aria-live="polite"></p>
    <div class="pack-footer"><span class="pack-count"></span><button type="button" class="pack-done">Close backpack</button></div></div>`;
  document.body.append(dialog);
  const notice = document.createElement('span');
  notice.className = 'pack-notice';
  notice.setAttribute('role', 'status');
  let noticeTimer;
  const get = selector => dialog.querySelector(selector);
  const grid = get('.pack-grid'), message = get('#pack-message'), description = get('.pack-description');
  const done = get('.pack-done'), closeButton = get('.pack-close');
  let status, phase = 'closed', exchange, commit, contents = [], origin;
  const slots = Array.from({length:12}, (_, index) => {
    const slot = document.createElement('li');
    slot.className = 'pack-slot';
    slot.dataset.slot = index;
    grid.append(slot);
    return slot;
  });

  function draw() {
    const bySlot = new Map(contents.map(id => [items[id][0], id]));
    slots.forEach((slot, index) => {
      const id = bySlot.get(index);
      slot.classList.toggle('pack-target', phase === 'give' && id === exchange.give);
      if (!id) {
        slot.innerHTML = '<span class="pack-sr">Empty slot</span>';
        return;
      }
      const locked = phase === 'moving' || (phase === 'give' && id !== exchange.give);
      slot.innerHTML = `<button type="button" data-item="${id}" ${locked ? 'disabled' : ''}>${icon(items[id][1])}<span>${label(id)}</span></button>`;
    });
    get('.pack-count').textContent = contents.length + ' / ' + slots.length + ' slots';
    closeButton.disabled = done.disabled = phase === 'moving';
    done.textContent = phase === 'give' ? 'Back' : 'Close backpack';
  }

  function openPage() {
    get('.pack-owner').textContent = status.traveler;
    if (!dialog.open) {
      dialog.showModal();
      cue('pack', 'bag', .42);
    }
  }
  function lock() {
    origin = document.activeElement;
    onLock(true);
  }
  function finish(completed = false) {
    if (phase === 'moving' && !completed) return;
    if (dialog.open) dialog.close();
    phase = 'closed'; exchange = commit = undefined;
    onLock(false);
    const focus = completed || !origin?.isConnected ? document.querySelector('#heading') : origin;
    if (!document.querySelector('#choice-window[open], #chapters-page[open]') || focus?.closest('dialog[open]')) focus?.focus({preventScroll:true});
  }
  function inspect() {
    if (phase !== 'closed' || !status || !canInspect()) return;
    phase = 'inspect'; lock(); contents = [...status.inventory]; description.textContent = '';
    message.textContent = 'Select an item to inspect it.';
    openPage(); draw(); get('#pack-title').focus();
  }
  function bagOnPage() {
    return document.querySelector('#app > .household-status .open-backpack');
  }
  async function showPerson() {
    const world = scene();
    const canvas = world.game?.canvas;
    if (!canvas || !world.current) return center(document.querySelector('#view'));
    canvas.scrollIntoView({behavior:'instant', block:'center'});
    await nextPaint();
    return contactPosition(world);
  }

  async function moveResources(transfers, contact, balances) {
    const totals = {...balances};
    for (const {resource, delta} of transfers) {
      const cell = document.querySelector('#app > .household-status .status-' + resource + ' dd');
      const counter = center(cell);
      const incoming = delta > 0;
      const animated = await fly(resourceSprite(resource, delta), incoming ? contact : counter, incoming ? counter : contact, document.body);
      totals[resource] += delta;
      showBalance(resource, totals[resource]);
      if (resource === 'money') cue('coin', 'money', .55);
      // Leave the updated balance on screen for a beat before the next handoff.
      if (animated) await new Promise(resolve => setTimeout(resolve, 350));
    }
  }

  // Arrival is already saved. Show the pre-duty balance until the coin reaches customs.
  async function payCustoms() {
    phase = 'moving';
    lock();
    const before = {...status, money: status.money - customsDuty.delta};
    showBalance('money', before.money);
    try {
      const dock = document.querySelector('#view.showing-map .map-dock[data-stop="frontier"] .dock-socket');
      let clerk;
      if (dock) {
        dock.scrollIntoView({behavior:'instant', block:'center'});
        await nextPaint();
        clerk = center(dock);
      } else {
        clerk = await showPerson();
      }
      await moveResources([customsDuty], clerk, before);
    } finally {
      showBalance('money', status.money);
      finish(true);
    }
  }

  async function receive() {
    phase = 'moving';
    const id = exchange.receive;
    if (['malaga', 'baza', 'appeal', 'lesson'].includes(id)) cue(id, 'story');
    const from = await showPerson();
    const bag = center(bagOnPage());
    await fly(itemSprite(id), from, bag, document.body);
    commit();
    finish(true);
    notice.textContent = label(id) + ' added to backpack';
    clearTimeout(noticeTimer);
    noticeTimer = setTimeout(() => { notice.textContent = ''; }, 3500);
  }

  async function give(id) {
    if (phase !== 'give' || id !== exchange.give) return;
    const from = center(slots[items[id][0]]);
    const sounds = {cloth:'cloth', food:'parcel', ration:'last-ration'};
    if (sounds[id]) cue(sounds[id], 'handoff');
    phase = 'moving'; draw();
    const bag = center(get('.pack-emblem'));
    await fly(itemSprite(id), from, bag, dialog);
    dialog.close();
    const to = await showPerson();
    await fly(itemSprite(id), center(bagOnPage()), to, document.body);
    contents = contents.filter(item => item !== id);
    if (exchange.resources) await moveResources(exchange.resources, to, status);
    if (exchange.receive) { await receive(); return; }
    commit();
    finish(true);
  }

  function start(transfer, apply) {
    if (phase !== 'closed' || !status) return;
    contents = [...status.inventory];
    exchange = transfer; commit = apply;
    phase = transfer.give ? 'give' : 'moving';
    lock(); description.textContent = '';
    if (transfer.give) {
      message.textContent = 'Give ' + label(transfer.give).toLowerCase() + ' to ' + transfer.person + '. Select the highlighted slot.';
      openPage(); draw(); grid.querySelector('.pack-target button')?.focus({preventScroll:true});
    } else receive();
  }
  grid.addEventListener('click', event => {
    const item = event.target.closest('button[data-item]');
    if (!item || item.disabled) return;
    if (phase === 'give') { give(item.dataset.item); return; }
    description.textContent = items[item.dataset.item][3];
    if (item.dataset.item === 'letter') cue('letter', 'story');
  });
  closeButton.onclick = done.onclick = () => finish();
  dialog.addEventListener('cancel', event => {event.preventDefault(); finish();});
  return {inspect, start, payCustoms, update(value) {
    status = value;
    if (!notice.isConnected) bagOnPage().after(notice);
  }, get active() {return phase !== 'closed';}};
}
