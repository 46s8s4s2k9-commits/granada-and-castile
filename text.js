const phrases = new RegExp("(?<![\\p{L}\\p{N}])(?:cloth order|sealed cloth|frontier customs post|Granada courtyard|wartime tax receipt|inland checkpoint|Baza supply road|return to Granada|Granada square|courtyard hearing|two judges|merchant’s ledger|school doorway|house-tax receipt|collector’s stall|family register|irrigation (?:turn|channel)|water turn|Alpujarra settlement|household levy|free passage|paid passage|end of April|only Biscay ports|no gold or silver|leave or convert|forced baptism|coerced baptism|freedom of worship|protects worship|one arroba|surrender agreement|religious and cultural freedom|properties of citizens|Muslim court and Sharia law|food road is cut|forbids forced baptism|end of July|keys to Granada|give[s]? Ferdinand the keys|free passage period ends|customs rules|1472 truce|extra taxes on cereals and clothing|wartime taxes|Church funds|borrowed money|reopen the supply roads|blocked supply routes|running out of food|farms were attacked and destroyed|Boabdil stopped them|residents were enslaved|cut the road that brought grain|owed no tax on their houses|for free within three years|handed Ferdinand the keys|price of food|food costs more|siege of (?:Málaga|Baza)|[0-9]+ (?:credits?|provisions?|days left)|truce|customs|levy|baptism|marjales)(?![\\p{L}\\p{N}])", "giu");
const places = new RegExp("(?<![\\p{L}])(?:Mecina Bombarón|North Africa|Bay of Biscay|Alpujarra|Granada|Jaén|Málaga|Baza|frontier|lookout)(?![\\p{L}])", "giu");

export function escapeHtml(text) {
  const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  return String(text).replace(/[&<>"']/g, char => entities[char]);
}

export function highlight(text) {
  const matches = [...text.matchAll(phrases)].slice(0, 2);
  for (const place of text.matchAll(places)) {
    if (matches.length === 2) break;
    if (matches.every(m => place.index + place[0].length <= m.index || place.index >= m.index + m[0].length)) matches.push(place);
  }
  let from = 0, html = '';
  for (const match of matches.sort((a, b) => a.index - b.index)) {
    html += escapeHtml(text.slice(from, match.index)) + '<strong class="key-phrase">' + escapeHtml(match[0]) + '</strong>';
    from = match.index + match[0].length;
  }
  return html + escapeHtml(text.slice(from));
}

export function travelText(step, run) {
  if (step.scene === 0) {
    const cloth = run.choices[0] === 1;
    if (run.skippedCustoms && step.place === 'granada') return cloth
      ? 'On the road to Granada, guards open your pack and seize the undeclared cloth. You lose the sale. They escort you back to Frontier customs.'
      : 'Guards stop you on the road to Granada and send you back to Frontier customs. Explain who the food is for before continuing to Amina.';
    if (run.skippedCustoms && step.place === 'frontier') return cloth
      ? 'The clerk records the seized cloth and lets you continue. Go to Amina’s door to explain what happened.'
      : 'The clerk inspects your pack. Satisfied that the food is for Amina and Maryam, he lets you take it to Granada.';
    if (step.place === 'jaen') return cloth
      ? 'The cloth is still in your pack. Take it to the frontier on your way to the Granada buyer, who may buy Amina’s work too.'
      : 'The Jaén buyer pays two credits and keeps the cloth. You spend one credit on food for Amina and Maryam. Take it to them in Granada.';
    return cloth ? 'Pay one credit in customs duty, then deliver the cloth to the buyer in Granada. Amina wants to meet them.'
      : 'The clerk waves you through with the family’s food. Amina is waiting for you in Granada.';
  }
  if (step.scene === 1) return step.to === 'inland' ? 'Meet the carter at the inland checkpoint to hear how the armies were supplied.'
    : 'Bring the carter’s news back to your household in Granada while the road is still open.';
  return {
    inland: 'Your household chose passage to North Africa. Take your belongings inland to reach the Málaga road.',
    malaga: 'Follow the road to Málaga, where your household can board a ship under the surrender agreement.',
    abroad: 'Your household has reached the port. Board the ship and carry your belongings to North Africa.'
  }[step.to];
}

export const documents = ['Amina’s letter', 'Report from the supply road', 'Voices in the square', 'Household papers', 'Family letter', 'Water register'];
export const contacts = ['Cloth merchant', 'Road crew', 'Granada neighbor', 'Household elder', 'Family messenger', 'Channel keeper'];
export const introductions = [
  'Amina has sent word from Granada. Take her letter to the cloth merchant in Jaén before you decide where to sell.',
  'The supply road has reopened. A carter at the inland checkpoint has reports from Málaga and Baza.',
  'The grain road is cut. Hear what a neighbor in Granada thinks the city should do.',
  'The handover has taken place. Meet the family to decide where to make a home.',
  'Your relatives have gathered papers about what their children can learn and practice.',
  'You have come to Mecina to help your relatives. Their turn at the irrigation channel is about to begin.'
];

export function comparison(chapter) {
  return `<table><caption class="sr">Paired evidence for ${escapeHtml(chapter.title)}</caption>
    <thead><tr><th scope="col">Comparison</th>${chapter.columns.map(label => `<th scope="col">${escapeHtml(label)}</th>`).join('')}</tr></thead>
    <tbody>${chapter.rows.map(([label, left, right]) => `<tr><th scope="row">${escapeHtml(label)}</th><td>${highlight(left)}</td><td>${highlight(right)}</td></tr>`).join('')}</tbody></table>
    <details class="refs"><summary>Sources</summary><p>${escapeHtml(chapter.sources)}</p></details>`;
}

export function datesList(entries, label) {
  return `<ol class="chapter-timeline" aria-label="${label}">${entries.map(entry =>
    `<li><strong>${escapeHtml(entry.date)}</strong><span class="timeline-separator" aria-hidden="true"> — </span><span>${highlight(entry.text)}</span></li>`
  ).join('')}</ol>`;
}
