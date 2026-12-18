(() => {
  const get = id => document.getElementById(id);
  const input = get('passage'), output = get('summary');
  const example = 'A lecture can leave a student with several pages of notes. Reviewing those notes is easier when the main ideas stand out. An extractive summariser ranks the sentences in the notes and selects the ones that best represent the main ideas. Sentences that share important words are connected in a graph. A sentence connected to several important sentences receives a higher score. The selected sentences keep their original wording, which makes them easy to check against the notes. Equations and diagrams still need a separate review.';
  let ready = false;

  function clearResult() {
    ready = false;
    get('counter').textContent = input.value.length.toLocaleString('en-US')+' / 20,000';
    get('problem').textContent = '';
    input.removeAttribute('aria-invalid');
    output.textContent = 'Your summary will appear here. Text is processed on this device.';
    output.classList.add('placeholder');
    get('stats').textContent = get('copy-status').textContent = '';
    get('copy').disabled = true;
    get('in-context').hidden = true;
    get('in-context').open = false;
    get('context').replaceChildren();
  }
  function summarise(focusResult) {
    clearResult();
    const lines = TextRank.sentences(input.value);
    if (lines.length<2 || lines.length>200) {
      get('problem').textContent = lines.length<2
        ? 'Add at least two complete sentences, or use the example.'
        : 'This passage has over 200 sentences. Try a shorter section.';
      input.setAttribute('aria-invalid','true');
      input.focus();
      return;
    }
    const count = Math.min(Number(get('length').value),lines.length-1);
    const chosen = TextRank.extract(lines,count);
    output.textContent = chosen.map(i=>lines[i]).join(' ');
    output.classList.remove('placeholder');
    get('stats').textContent = chosen.length+' of '+lines.length+' sentences selected';
    const parent = get('context');
    lines.forEach((line,i) => {
      const selected = chosen.includes(i);
      const piece = document.createElement(selected ? 'mark' : 'span');
      piece.textContent = line;
      if (selected) {
        const label = document.createElement('span');
        label.className = 'sr';
        label.textContent = 'Selected sentence. ';
        piece.prepend(label);
      }
      parent.append(piece,' ');
    });
    get('in-context').hidden = false;
    get('copy').disabled = false;
    ready = true;
    if (focusResult) {
      output.focus({preventScroll:true});
      output.scrollIntoView({block:'nearest'});
    }
  }
  input.addEventListener('input',clearResult);
  get('length').addEventListener('change', () => { if (ready) summarise(false); });
  get('summary-form').addEventListener('submit', e => { e.preventDefault(); summarise(true); });
  get('clear').addEventListener('click', () => { input.value=''; clearResult(); input.focus(); });
  get('load-example').addEventListener('click', () => { input.value=example; summarise(true); });
  get('copy').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(output.textContent);
      get('copy-status').textContent = 'Summary copied.';
    } catch {
      const selected = window.getSelection();
      const range = document.createRange();
      range.selectNodeContents(output);
      selected.removeAllRanges();
      selected.addRange(range);
      get('copy-status').textContent = 'Text selected. Use Copy on your device.';
    }
  });
  clearResult();
})();
