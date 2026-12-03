import { cousinPlays } from './granada-endings.js?v=1719308bc0';
import { bagButton } from './backpack.js?v=98809fd704';
import { jaenSale, buyFood, packFood, customsDuty, granadaSale, shareFood, resourceText } from './resources.js?v=210ca01983';

export const familyMemories = [
  {
    atSiege: 'Your daughter sets half the ration aside for morning. She remembers her mother doing the same with the parcel you brought from Jaén when she was small.',
    record: 'During the siege, your daughter stretched the last ration over two meals, just as her mother had done with the food you brought home in 1472.'
  },
  {
    atSiege: 'As you share the ration, your wife tells you she went back to the trader you introduced in 1472. He bought her next harvest back then. Today she found his stall empty.',
    record: 'Your introduction in 1472 helped your wife sell her next harvest. Years later, when the grain road was cut, she went back to the same trader and found his stall empty.'
  }
];

// Quick Route saves record decisions and travel stops. Rebuild the ledger from
// those events so a reload, chapter replay, or new game needs no second save.
export function householdStatus(step, choices, chapter, year, recordedWater, handoff, ending) {
  const waterEnding = step.kind === 'finish' && recordedWater !== undefined;
  if (waterEnding) {
    chapter = 'water';
    year = 1527;
  }
  const water = waterEnding ? recordedWater : choices[5];
  const emigrated = choices[3] === 1;
  if (chapter === 'water' && cousinPlays(choices, ending)) {
    // This visit follows a different fictional grower with a separate pack.
    return {
      traveler: 'Yusuf’s cousin', age: year - 1463, money: 1, provisions: 1,
      mood: water === undefined ? 'Focused' : 'Satisfied', home: 'Mecina Bombarón',
      inventory: [water === undefined ? 'turn' : 'entry', 'ration']
    };
  }

  const [sale, report, council, settlement, copy] = choices;
  const onFirstRoad = step.scene === 0 && (step.kind === 'move' || handoff === 'delivery');
  let money = 3, provisions = 1;
  const inventory = ['letter'];
  if (sale === 0) {
    money += jaenSale.delta + buyFood.delta;
    provisions += packFood.delta;
    if (onFirstRoad) inventory.push('food');
    else provisions += shareFood.delta;
  } else {
    if (sale === undefined || onFirstRoad) inventory.unshift('cloth');
    if (sale === 1) {
      if (!onFirstRoad || step.place !== 'jaen') money += customsDuty.delta;
      if (!onFirstRoad) money += granadaSale.delta;
    }
  }
  if (['siege', 'settle', 'decree', 'water'].includes(chapter) && handoff !== 'ration') provisions += shareFood.delta;
  if (provisions > 0) inventory.push('ration');
  if (report !== undefined) inventory.push(report === 0 ? 'malaga' : 'baza');
  if (chapter === 'water' && water !== undefined) inventory.push('entry');
  if (copy === 0) inventory.push('lesson');
  if (copy === 1) inventory.push('appeal');

  const sailing = chapter === 'settle' && step.kind === 'move';
  const home = emigrated ? (sailing ? 'Leaving Granada' : 'North Africa') : 'Granada';
  let mood;
  switch (chapter) {
    case 'opening':
      mood = sale === undefined ? 'Concerned' : onFirstRoad ? 'Determined' : sale === 0 ? 'Relieved' : 'Hopeful';
      break;
    case 'baza':
      mood = report === undefined ? 'Uneasy' : report === 0 ? 'Troubled' : 'Thoughtful';
      break;
    case 'siege':
      mood = council === undefined ? 'Anxious' : council === 0 ? 'Cautious' : 'Resolute';
      break;
    case 'settle':
      mood = settlement === undefined ? 'Uncertain' : sailing ? 'Apprehensive' : emigrated ? 'Homesick' : 'Relieved';
      break;
    case 'decree':
      mood = copy === undefined ? 'Concerned' : 'Reflective';
      break;
    case 'water':
      mood = water === undefined ? 'Focused' : 'Satisfied';
      break;
  }
  if (step.kind === 'finish' && ending?.cousinTakesWaterTurn) {
    return { traveler: 'Yusuf’s daughter', mood: ending.mood, money: money,
      provisions, home: 'Granada', inventory };
  }
  return { traveler: 'Yusuf', age: year - 1445, money, provisions, mood, home, inventory };
}

function chapterPaper(chapter, choices, water) {
  switch (chapter) {
    case 'baza':
    case 'siege':
      return ['Málaga report', 'Baza report'][choices[1]] ?? 'Family letter';
    case 'settle':
      return 'Surrender agreement';
    case 'decree':
      return ['Copied lesson', 'Copied appeal'][choices[4]] ?? 'Family papers';
    case 'water':
      return water === undefined ? 'Water turn' : 'Water-turn entry';
    default:
      return 'Family letter';
  }
}

const fields = [
  ['traveler', 'Traveler'], ['money', 'Money'], ['paper', 'In hand'], ['provisions', 'Provisions'],
  ['mood', 'Mood'], ['home', 'Home']
];

export function showResourceBalance(resource, amount) {
  for (const cell of document.querySelectorAll('.household-status .status-' + resource + ' dd')) {
    cell.textContent = resourceText(resource, amount);
  }
}

export function createHouseholdPanel(backpack, agreementReader) {
  const template = document.createElement('template');
  template.innerHTML = `<section class="household-status" aria-label="Traveler and possessions"><dl>${
    fields.map(([key, label]) => `<div class="status-${key}"><dt>${label}</dt><dd></dd></div>`).join('')
  }<div class="status-backpack"><dt class="pack-sr">Inventory</dt><dd>${bagButton}</dd></div></dl></section>`;
  // Native modal dialogs cover the page. Each reading surface gets the same
  // ledger, outside its scrolling text, including when Chapters covers a date.
  const panels = ['.qnav', '#choice-window', '#chapters-page'].map(selector => {
    const panel = template.content.firstElementChild.cloneNode(true);
    const host = document.querySelector(selector);
    if (host.tagName === 'DIALOG') host.prepend(panel);
    else host.after(panel);
    const bag = panel.querySelector('.open-backpack');
    bag.onclick = backpack.inspect;
    agreementReader.attach(bag);
    return panel.querySelectorAll('dd');
  });
  return function update(step, choices, chapter, year, recordedWater, handoff, ending) {
    const status = householdStatus(step, choices, chapter, year, recordedWater, handoff, ending);
    backpack.update(status);
    const currentChapter = step.kind === 'finish' && recordedWater !== undefined ? 'water' : chapter;
    agreementReader.update(['settle', 'decree', 'water'].includes(currentChapter),
      step.kind === 'finish' && recordedWater !== undefined ? 1527 : year);
    const trading = step.scene === 0 && (step.kind !== 'evidence' || (handoff === 'delivery' && choices[0] === 1));
    const values = [
      status.age === undefined ? status.traveler : `${status.traveler} · Age ${status.age}`,
      resourceText('money', status.money),
      chapterPaper(currentChapter, choices, step.kind === 'finish' ? recordedWater : choices[5]),
      resourceText('provisions', status.provisions),
      status.mood, status.home
    ];
    for (const cells of panels) {
      cells[1].parentElement.hidden = !trading;
      cells[2].parentElement.hidden = trading;
      values.forEach((value, index) => {
        if (cells[index].textContent !== value) cells[index].textContent = value;
      });
    }
  };
}
