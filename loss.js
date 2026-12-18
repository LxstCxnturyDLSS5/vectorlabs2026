// The home page and the optimisation demo share this model and dataset.
const Signal = (() => {
  const xs = Array.from({length:64}, (_,i) => 6*i/63);
  const target = x => 1.1 * Math.sin(1.35*x);
  const ys = xs.map(target);
  const predict = (a,b,x) => a * Math.sin(b*x);

  // Mean squared error and derivatives for amplitude and angular frequency.
  function evaluate(a,b) {
    let cost = 0, da = 0, db = 0;
    for (let i = 0; i < xs.length; i++) {
      const x = xs[i], s = Math.sin(b*x);
      const error = a*s - ys[i];
      cost += error*error;
      da += 2*error*s;
      db += 2*error*a*x*Math.cos(b*x);
    }
    return { cost: cost/xs.length, da: da/xs.length, db: db/xs.length };
  }
  function step(a,b,rate) {
    const { da, db } = evaluate(a,b);
    return { a:a-rate*da, b:b-rate*db };
  }
  return { xs, target, predict, evaluate, step };
})();
