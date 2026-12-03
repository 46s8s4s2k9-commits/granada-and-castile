// Each question opens the matching row of the exhibit's historical comparison.
const questions = {
  'Frontier truce': 'How could merchants trade across a disputed frontier?',
  'Resources': 'Which goods brought income to the two kingdoms?',
  'Ordinary taxes': 'Who paid the everyday taxes?',
  'Tribute': 'Did Granada owe tribute during the 1472 truce?',
  'Rival claims': 'Who competed for the throne in each kingdom?',
  'Coordination': 'How did rival claims affect the war?',
  'War taxes': 'How did both sides tax their subjects to pay for war?',
  'Outside support': 'Where did each side turn for outside support?',
  'Religious appeals': 'How did rulers use religion to rally support?',
  'Financing a siege': 'How did Castile finance the siege of Baza?',
  'Food supply': 'Why did Granada go hungry while the besiegers ate?',
  'Bargaining power': 'How did hunger shape the surrender negotiations?',
  'Political authority': 'Who received Granada’s city keys in 1492?',
  'Household taxes': 'How long did the household tax exemption last?',
  'Public worship': 'What did the surrender terms promise Muslim worshippers?',
  'Forced conversion': 'What happened to the promise against forced baptism?',
  'Leaving with property': 'When could a family leave with its belongings?',
  'Religious institutions': 'What changed for Granada’s mosques and Muslim courts?',
  'Conversion policy': 'How did pressure to convert change after the uprisings?',
  'Private observance': 'How did some families continue Islamic practices at home?',
  'Teaching children': 'What could children learn before and after the conquest?',
  'Seeking foreign help': 'Who did Granadans appeal to for help after the conquest?',
  'Mulberries and silk': 'Why did growers water mulberry trees?',
  'Land measures': 'How did officials measure irrigated land?',
  'Shared irrigation': 'How did neighbors divide one channel’s water?'
};

export function questionFor(row) {
  return questions[row[0]] ?? row[0];
}

export function topicMenu(chapters, selected, escape) {
  return chapters.map((chapter, scene) => {
    const buttons = chapter.rows.map((row, fact) =>
      `<button type="button" data-chapter="${scene}" data-fact="${fact}">${escape(questionFor(row))}</button>`);
    return `<li><details ${scene === selected ? 'open' : ''}>
      <summary><small>${scene === chapters.length - 1 ? 'Side chapter' : 'Chapter ' + (scene + 1)} · ${escape(chapter.date)}</small>
      <strong>${escape(chapter.title)}</strong></summary>
      <div class="topic-links">${buttons.join('')}</div></details></li>`;
  }).join('');
}

export function topicAnswer(chapter, fact, escape) {
  const row = chapter.rows[fact];
  return `<section class="topic-answer" aria-labelledby="topic-title">
    <h2 id="topic-title">${escape(questionFor(row))}</h2>
    <dl>${chapter.columns.map((label, i) =>
      `<div><dt>${escape(label)}</dt><dd>${escape(row[i + 1])}</dd></div>`).join('')}</dl>
    <details class="refs"><summary>Sources</summary><p>${escape(chapter.sources)}</p></details></section>`;
}

// Visits inherit actual earlier choices. For chapters the visitor has skipped,
// use the local Granada route only as scene setup, outside the main save.
export function visitChoices(mainChoices, scene) {
  return Array.from({length: scene}, (_, i) => mainChoices[i] ?? 0);
}
