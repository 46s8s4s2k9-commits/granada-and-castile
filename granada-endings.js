const endings = {
  resist: {
    choice: 'Refuse baptism and stay in Granada',
    title: 'The key to the cloth stall',
    story: 'Yusuf tells the clerk that he is Muslim and will remain in his home. After the April deadline, officers arrest him at his stall. The Crown seizes his goods and has him executed. His daughter still carries the key. There is nothing left for it to open.',
    mood: 'Grieving',
    cousinTakesWaterTurn: true
  },
  secret: {
    choice: 'Accept baptism and practice Islam in secret',
    title: 'A visit to the prison',
    story: 'After his baptism, Yusuf still kneels to pray at home. One evening a visitor sees him and reports him. Officers arrest him, and a court sentences him to prison for practicing Islam after baptism. On market day his daughter takes bread to the jail. For the first time, she runs the cloth stall alone.',
    mood: 'Worried',
    cousinTakesWaterTurn: true
  },
  convert: {
    choice: 'Convert to Christianity',
    title: 'Two names in the family book',
    story: 'Yusuf accepts baptism. On Sunday he and his daughter go to Mass, and on Monday they open the cloth stall together. When she asks which name to write in the family book, he spells his new Christian name for her. Then he turns the page back and shows her where his father wrote “Yusuf” when he was born.',
    mood: 'Reflective',
    cousinTakesWaterTurn: false
  }
};

export function granadaEnding(choice) {
  return typeof choice === 'string' && Object.hasOwn(endings, choice) ? endings[choice] : undefined;
}

export function cousinPlays(choices, ending) {
  return choices[3] === 1 || !!ending?.cousinTakesWaterTurn;
}

export function conversionDecision(button) {
  const options = Object.entries(endings).map(([key, ending]) => button(ending.choice, key));
  return `<p class="eyebrow">A family in Granada · 1502</p>
    <h2>Will you accept baptism?</h2>
    <p>Yusuf’s daughter lays the surrender agreement on the table. “They promised we could worship here,” she says. The new decree orders Muslims to leave Castile. The family cannot afford the journey to the permitted ports in the north. Staying openly Muslim past April carries a death sentence.</p>
    <p>When the clerk comes to take down the names for baptism, how does Yusuf answer?</p>
    <div class="qchoices" role="group" aria-label="Yusuf’s response">${options.join('')}</div>`;
}

export function endingRecord(ending) {
  return `<p class="eyebrow">A family in Granada · A fictional household</p>
    <h2>${ending.title}</h2><p class="outcome">${ending.story}</p>
    <details class="refs"><summary>What the historical sources tell us</summary>
    <p>The 1491 surrender agreement protected Muslim worship. Castile’s 1502 decree ordered Muslims to leave and threatened those who stayed past the deadline with death and loss of property. Baptized people could face prosecution for continuing to practice Islam. Yusuf and his family are fictional.</p>
    <p>Granada surrender agreement, clause 6, and the Morisco appeal, in Olivia Remie Constable, <i>Medieval Iberia</i>, documents 61B and 63. Castilian decree of February 1502, reproduced in the <i>Novísima recopilación</i>, book XII, title II.</p></details>`;
}
