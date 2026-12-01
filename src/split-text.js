// Divide títulos em palavras e letras para a entrada em cascata.
// O texto original fica no aria-label; as letras ficam ocultas para leitores de tela.

/** @param {HTMLElement} node */
function splitNode(node) {
  const text = node.textContent.trim().replace(/\s+/g, ' ');
  if (!text || node.dataset.splitDone) return;
  node.setAttribute('aria-label', text);
  let index = 0;
  const words = text.split(' ').map((word) => {
    const wordEl = document.createElement('span');
    wordEl.className = 'word';
    wordEl.setAttribute('aria-hidden', 'true');
    for (const letter of word) {
      const outer = document.createElement('span');
      outer.className = 'char';
      const inner = document.createElement('span');
      inner.textContent = letter;
      inner.style.setProperty('--i', String(index++));
      outer.append(inner);
      wordEl.append(outer);
    }
    return wordEl;
  });
  const parts = words.flatMap((w, i) => (i < words.length - 1 ? [w, document.createTextNode(' ')] : [w]));
  node.replaceChildren(...parts);
  node.dataset.splitDone = 'true';
}

/** @param {ParentNode} [root] */
export function splitTitles(root = document) {
  root.querySelectorAll('[data-split]').forEach(splitNode);
}
