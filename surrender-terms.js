// Clause numbers follow Harvey’s translation in Constable, Medieval Iberia, section 61B.
const clauses = {
  worship: {
    number: 'Clause 6',
    title: 'Worship',
    promise: 'Muslim residents may keep their faith and religious customs.',
    outcome: 'Restrictions on the call to prayer and pressure to convert later put this promise in doubt.'
  },
  passage: {
    number: 'Clauses 10–11',
    title: 'Passage',
    promise: 'Families may sail to North Africa with their belongings. Passage is free for three years. After that they must pay the fare.',
    outcome: 'By 1502 the Crown restricts departure ports and destinations and bars travelers from taking gold or silver.'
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

export function promiseComparison(selected, choice, sources) {
  const clause = clauses[validClause(selected) ?? (choice === 1 ? 'passage' : 'worship')];
  return `<section class="scene-comparison"><h3>${clause.title} · ${clause.number}</h3>
    <dl><div><dt>Surrender promise</dt><dd>${clause.promise}</dd></div>
    <div><dt>Later outcome</dt><dd>${clause.outcome}</dd></div></dl>${sources}</section>`;
}
