// Clause numbers follow Harvey’s translation in Constable, Medieval Iberia, section 61B.
const clauses = {
  worship: {
    number: 'Clause 6',
    title: 'Worship',
    promise: 'Muslim residents may keep their faith and religious customs.',
    page: 345,
    original: '“… to live in their own religion, and not permit that their mosques be taken from them, nor their minarets nor their muezzins …”',
    edition: 'Translated clause, excerpt',
    year: 1499,
    outcome: 'In Granada, the archbishop of Toledo had people who had converted from Christianity to Islam jailed if they refused to convert back. After an uprising in December, thousands accepted baptism.',
    evidence: 'J. F. O’Callaghan, The Last Crusade in the West, pp. 245–246.'
  },
  passage: {
    number: 'Clauses 10–11',
    title: 'Passage',
    promise: 'Families may sail to North Africa with their belongings. Passage is free for three years. After that they must pay the fare.',
    page: 346,
    original: '“After this, and for three years, ships would be made available free at fifty days’ notice.” “After the end of the three years, they should be free to go, but would have to pay one ducat a head and also the cost of the passage.”',
    edition: 'Source 61B’s summaries of clauses 10 and 11',
    year: 1502,
    outcome: 'Castile ordered Muslims who kept their faith to leave through ports on the Bay of Biscay. They could no longer sail to North Africa or take gold or silver with them.',
    evidence: 'J. F. O’Callaghan, The Last Crusade in the West, p. 247.'
  }
};

export function validClause(value) {
  return Object.hasOwn(clauses, value) ? value : undefined;
}

export function agreement(selected) {
  const clause = clauses[selected];
  return `<section class="surrender-sheet" aria-label="Inspect the surrender agreement">
    <a class="manuscript" href="./images/history/terms.webp" target="_blank" rel="noopener" aria-label="Enlarge the December 1491 manuscript in a new tab">
      <img src="./images/history/terms.webp" alt="Two handwritten pages of the December confirmation of the surrender terms.">
    </a>
    <div><h3>Capitulations of Granada</h3>
    <p class="document-date">1491 · Terms in plain language</p>
    <div class="clause-options" role="group" aria-label="Read a protection">${Object.entries(clauses).map(([id, item]) =>
      `<button type="button" data-clause="${id}" aria-pressed="${id === selected}">${item.title}</button>`).join('')}</div></div>
    <p class="clause-copy" aria-live="polite"><b>${clause.number}</b> ${clause.promise}</p>
    <small>Text · <i>Medieval Iberia</i>, 61B. Manuscript · Archivo Histórico de la Nobleza, FRIAS,CP.285,D.18.</small>
  </section>`;
}

export function promiseComparison(selected, choice, sources, year) {
  const clause = clauses[validClause(selected) ?? (choice === 1 ? 'passage' : 'worship')];
  return `<section class="scene-comparison"><h3>${clause.title} · ${clause.number}</h3>
    <dl><div><dt>Surrender promise</dt><dd>${clause.promise}</dd></div>
    ${year >= clause.year ? `<div><dt>${clause.year}</dt><dd>${clause.outcome}</dd></div>` : ''}</dl>${sources}</section>`;
}

const agreementRows = [
  clauses.worship,
  clauses.passage,
  {
    number: 'Clause 14', title: 'House taxes', page: 346,
    promise: 'For three years, households owe no tax on their homes. Some other taxes still apply.',
    original: '“Neither Boabdil nor any other Moor of Granada would have to pay taxes on their houses, etc., for three years …”',
    edition: 'Source 61B’s summary, excerpt',
    year: 1495,
    outcome: 'When the three-year exemption ended, Ferdinand and Isabella demanded a new payment from Granada’s Muslims.',
    evidence: 'J. F. O’Callaghan, The Last Crusade in the West, p. 243.'
  },
  {
    number: 'Clause 41', title: 'Mosque income', page: 349,
    promise: 'Muslim religious leaders will decide how to spend the income set aside for mosques and schools.',
    original: '“… to distribute them as they see fit, and their highnesses and their ministers will not interfere in this nor any aspect of it …”',
    edition: 'Translated clause, excerpt',
    year: 1505,
    outcome: 'A property register in Granada recorded land that had supported mosques. Its income now went to churches.',
    evidence: 'Libro de Habices de 1505. A. M. Carballeira Debasa, “Agrarian Measures,” pp. 62–63.'
  },
  {
    number: 'Clause 44', title: 'Irrigation', page: 349,
    promise: 'Growers will keep the rules they already use to share irrigation water.',
    original: '“No changes would be made in regulations affecting water courses and irrigation channels, and anybody throwing any unclean thing in a channel would be prosecuted.”',
    edition: 'Source 61B’s summary',
    year: 1527,
    outcome: 'In Mecina Bombarón, a land record still measured a grower’s share of water by time. One entry allowed an hour of irrigation.',
    evidence: 'A. M. Carballeira Debasa, “Agrarian Measures,” pp. 67–69 and note 76.'
  }
];

export function createAgreementReader(onLock) {
  const sheet = document.createElement('dialog');
  sheet.id = 'agreement-reader';
  sheet.setAttribute('aria-labelledby', 'agreement-title');
  sheet.innerHTML = `<header><div><p>Granada · November 1491</p><h2 id="agreement-title">Surrender agreement</h2></div>
    <form method="dialog"><button autofocus>Close</button></form></header>
    <p class="agreement-guide">Select a promise to read source 61B. The second column fills in as your journey moves forward.</p>
    <table><thead><tr><th scope="col">What the Crown promised</th><th scope="col">What actually happened</th></tr></thead>
    <tbody>${agreementRows.map(row => `<tr><td><details><summary><strong>${row.title}</strong> ${row.promise}</summary>
      <blockquote>${row.original}</blockquote><small>${row.number} · p. ${row.page}<br>${row.edition}</small></details></td><td></td></tr>`).join('')}</tbody></table>
    <footer>“Capitulations of Granada (1491),” translated by L. P. Harvey in <i>Medieval Iberia</i>, edited by Olivia Remie Constable, §61B.</footer>`;
  document.body.append(sheet);
  sheet.querySelector('tbody').addEventListener('click', event => {
    // The unoccupied part of the promise cell is also a disclosure target.
    if (event.target.matches('td:first-child, td:first-child > details')) {
      event.target.closest('td').querySelector('summary').click();
    }
  });
  const outcomeCells = sheet.querySelectorAll('tbody td:last-child');
  const buttons = [];
  let unlocked;
  let visibleYear;
  let opener;
  sheet.addEventListener('close', () => {
    onLock(false);
    opener?.focus({preventScroll: true});
    opener = undefined;
  });

  return {
    get active() { return sheet.open; },
    attach(bag) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'open-agreement';
      button.hidden = true;
      button.setAttribute('aria-haspopup', 'dialog');
      button.setAttribute('aria-controls', sheet.id);
      button.innerHTML = '<span class="agreement-lock" aria-hidden="true"></span>Check surrender agreement';
      bag.after(button);
      buttons.push(button);
      button.onclick = () => {
        if (!unlocked || sheet.open) return;
        opener = button;
        sheet.showModal();
        onLock(true);
      };
      button.addEventListener('animationend', event => {
        if (event.animationName === 'agreement-arrives') button.classList.remove('just-unlocked');
      });
    },
    update(available, year) {
      if (available !== unlocked) {
        for (const button of buttons) {
          button.hidden = !available;
          button.closest('.household-status').classList.toggle('has-agreement', available);
          button.classList.toggle('just-unlocked', available && unlocked === false && button.getClientRects().length > 0);
        }
        unlocked = available;
      }
      if (visibleYear === year) return;
      visibleYear = year;
      for (const [index, row] of agreementRows.entries()) {
        outcomeCells[index].innerHTML = available && year >= row.year
          ? `<b>${row.year}</b><p>${row.outcome}</p><small>${row.evidence}</small>` : '';
      }
      if (!available) sheet.querySelectorAll('details[open]').forEach(detail => { detail.open = false; });
    }
  };
}
