// An extractive summariser using a sentence graph and PageRank.
const TextRank = (() => {
  const stop = new Set(('a an the and or so in on with is of for it by to this that its these ' +
    'those at as can more less was were when be but from than if they are have had has not i ' +
    'he she you we their who how where all will been into our your his her them do does').split(' '));
  function sentences(text) {
    const parts = typeof Intl.Segmenter === 'function'
      ? Array.from(new Intl.Segmenter('en',{granularity:'sentence'}).segment(text), s => s.segment)
      : (text.match(/[^.!?\n]+(?:[.!?]+|(?=\n|$))/g) || []);
    return parts.map(s => s.trim()).filter(s => /[\p{L}\p{N}]/u.test(s));
  }
  function extract(lines,count) {
    const n = lines.length;
    const frequency = new Map();
    const vectors = lines.map(line => {
      const words = line.toLowerCase().match(/[\p{L}\p{N}]+/gu) || [];
      const terms = new Map();
      words.forEach(word => {
        if (!stop.has(word)) terms.set(word,(terms.get(word)||0)+1);
      });
      for (const word of terms.keys()) frequency.set(word,(frequency.get(word)||0)+1);
      return terms;
    });
    // Scale by inverse document frequency and make the vectors unit length.
    for (const terms of vectors) {
      let norm = 0;
      for (const [word,times] of terms) {
        const v = (1+Math.log(times)) * (1+Math.log((1+n)/(1+frequency.get(word))));
        terms.set(word,v);
        norm += v*v;
      }
      for (const [word,v] of terms) terms.set(word,v/Math.sqrt(norm));
    }
    const graph = Array.from({length:n}, () => new Float64Array(n));
    for (let i=0; i<n; i++) {
      for (let j=0; j<i; j++) {
        let similar = 0;
        for (const [word,weight] of vectors[i]) similar += weight*(vectors[j].get(word)||0);
        graph[i][j] = graph[j][i] = Math.min(1,similar);
      }
    }
    const totals = graph.map(row => row.reduce((s,x) => s+x,0));
    let rank = Array(n).fill(1/n);
    for (let turn=0; turn<40; turn++) {
      const next = Array(n).fill(.15/n);
      for (let i=0; i<n; i++) {
        const mass = .85*rank[i];
        for (let j=0; j<n; j++) {
          next[j] += totals[i] ? mass*graph[i][j]/totals[i] : mass/n;
        }
      }
      const change = next.reduce((s,r,i) => s+Math.abs(rank[i]-r),0);
      rank = next;
      if (change<1e-7) break;
    }
    // Keep distinct sentences, returned in their original order.
    const order = lines.map((_,i)=>i).sort((a,b)=>rank[b]-rank[a] || a-b);
    const selected = [], seen = new Set();
    for (const i of order) {
      const key = lines[i].toLowerCase().replace(/\s+/g,' ');
      if (seen.has(key)) continue;
      selected.push(i);
      seen.add(key);
      if (selected.length === count) break;
    }
    return selected.sort((a,b)=>a-b);
  }
  return {sentences,extract};
})();
