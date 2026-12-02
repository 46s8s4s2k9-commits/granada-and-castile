// Keep the complete line accessible and reserve its final space while the visual
// copy types. Emphasis inside the original dialogue keeps its own formatting.
function prepareLine(line) {
  const original = document.createElement('span');
  original.className = 'dialogue-reader-text';
  original.append(...line.childNodes);
  const visual = original.cloneNode(true);
  visual.className = 'dialogue-writing';
  visual.setAttribute('aria-hidden', 'true');
  line.append(original, visual);

  const walker = document.createTreeWalker(visual, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  const parts = nodes.map(node => {
    const remaining = document.createElement('span');
    remaining.className = 'dialogue-unwritten';
    node.after(remaining);
    remaining.textContent = node.data;
    node.data = '';
    if (node.parentElement.matches('.key-phrase')) {
      const ink = document.createElement('span');
      ink.className = 'dialogue-ink';
      node.before(ink);
      ink.append(node);
    }
    return { written: node, remaining: remaining.firstChild };
  });
  return { parts, restore() { line.replaceChildren(...original.childNodes); } };
}

export function createDialogueTyping(panel) {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let finish;

  motion.addEventListener('change', () => { if (motion.matches) finish?.(); });
  panel.addEventListener('click', event => {
    if (event.target.closest('[data-utterance], .reveal-dialogue')) finish?.();
  });

  return function typeTurn() {
    finish?.();
    const utterances = [...panel.querySelectorAll('[data-utterance]')];
    if (!utterances.length || motion.matches) return;

    const actions = panel.querySelector('.replies, .qchoices');
    const skip = document.createElement('button');
    skip.type = 'button';
    skip.className = 'qaction reveal-dialogue';
    skip.textContent = 'Show full text';
    const lines = utterances.map(prepareLine);
    actions.classList.add('dialogue-pending');
    actions.prepend(skip);
    const nextAction = actions.querySelector('button:not(.reveal-dialogue)');
    let timer;
    finish = () => {
      clearTimeout(timer);
      const moveFocus = document.activeElement === skip;
      lines.forEach(line => line.restore());
      actions.classList.remove('dialogue-pending');
      skip.remove();
      finish = undefined;
      if (moveFocus) nextAction?.focus({preventScroll: true});
    };

    // A turn can contain Yusuf's line followed by the neighbor's reply.
    function* letters() {
      for (const [index, line] of lines.entries()) {
        if (index > 0) yield 180;
        for (const { written, remaining } of line.parts) {
          if (!remaining) continue;
          for (const letter of remaining.data) {
            written.appendData(letter);
            remaining.deleteData(0, letter.length);
            yield /[.!?…]/.test(letter) ? 115 : /[,;—]/.test(letter) ? 65 : 20;
          }
        }
      }
    }

    const sequence = letters();
    function typeNext() {
      if (document.hidden || document.querySelector('dialog[open]')) {
        timer = setTimeout(typeNext, 150);
        return;
      }
      const step = sequence.next();
      if (step.done) finish();
      else timer = setTimeout(typeNext, step.value);
    }
    typeNext();
  };
}
