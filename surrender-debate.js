// Report indices and council advice follow the two choices in the saved itinerary.
const reports = [
  {
    city: 'Málaga',
    yusuf: 'At Málaga, al-Zaghal sent help. Boabdil stopped the men before they reached the city.',
    neighbor: 'They had men willing to help them. Who could get grain past the siege to us?',
    challenge: 'Money kept Castile at Baza. What does it tell us that Granada’s own rulers stopped help reaching Málaga?',
    source: 'O’Callaghan, pp. 160–161',
    outcomes: [
      'Then let’s speak to the council while there’s still grain to bargain with.',
      'If the rulers make peace, perhaps help will come. Who gets it past the army outside our walls?'
    ]
  },
  {
    city: 'Baza',
    yusuf: 'Rain washed out the roads at Baza. The Crown borrowed money and paid workers to reopen them.',
    neighbor: 'I counted on winter to send them home. If they can keep their pack trains moving, why would they leave?',
    challenge: 'Even if our rulers worked together, could we outlast a camp that can still get food?',
    source: 'O’Callaghan, pp. 177–179',
    outcomes: [
      'Their camp can still get food. Our city can’t. I’ll go with you to ask the council for talks.',
      'The rain bought Baza time, but Castile paid to reopen the road. How much time would winter buy us?'
    ]
  }
];

export function debateExchange(reportChoice, turn, options) {
  const report = reports[reportChoice];
  const other = reports[1 - reportChoice];
  const tellReport = `<button class="qaction" data-report="first">Tell the neighbor about ${report.city}</button>`;
  if (turn === 'greeting') {
    return `<p class="speaker">Neighbor</p><h2 data-utterance class="speech" tabindex="-1">The road to our grain fields is cut. You spoke to a carter. What did he see?</h2>
      <div class="replies">${tellReport}<button class="ask-report" data-report="grain">Ask about food in Granada</button></div>`;
  }
  if (turn === 'grain') {
    return `<p class="last-line"><b>Yusuf</b> <span data-utterance>Can anyone still buy grain in the city?</span></p>
      <p class="speaker">Neighbor</p><h2 data-utterance class="speech" tabindex="-1">Even the wealthy are going hungry. What did your carter say about getting supplies through a siege?</h2>
      <div class="replies">${tellReport}</div>`;
  }

  const heard = turn === 'other' ? other : report;
  const followUp = turn === 'other' ? heard.challenge : heard.neighbor;
  return `<p class="last-line"><b>Yusuf</b> <span data-utterance>${heard.yusuf}</span></p>
    <p class="speaker">Neighbor</p><h2 data-utterance class="speech" tabindex="-1">${followUp}</h2>
    <div class="replies">${options}
    ${turn === 'first' ? `<button class="ask-report" data-report="other">Bring up ${other.city}</button>` : ''}</div>
    <small class="report-source">Carter’s account · ${heard.source}</small>`;
}

export function debateOutcome(reportChoice, councilChoice, next, comparison) {
  const advice = councilChoice === 0 ? 'We should ask the council to negotiate now.' : 'I think we should hold out a little longer.';
  return `<p class="last-line"><b>Yusuf</b> <span data-utterance>${advice}</span></p><p class="speaker">Neighbor</p>
    <h2 data-utterance class="speech" tabindex="-1">${reports[reportChoice].outcomes[councilChoice]}</h2>
    <div class="replies">${next}</div>
    <details class="square-evidence"><summary>Compare food supplies</summary>${comparison}</details>`;
}
