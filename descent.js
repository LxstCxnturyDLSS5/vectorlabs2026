(() => {
  const get = id => document.getElementById(id);
  const rate = get('rate'), run = get('run');
  let a, b, losses, timer;
  const maxSteps = 200, tolerance = 1e-6;
  const done = () => losses.length>maxSteps || losses.at(-1)<tolerance;

  function axes(canvas, ymin, ymax, xmax) {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    const density = Math.min(window.devicePixelRatio || 1,2);
    canvas.width = Math.round(w*density);
    canvas.height = Math.round(h*density);
    const ctx = canvas.getContext('2d');
    ctx.scale(density,density);
    const style = getComputedStyle(document.documentElement);
    const ink = style.getPropertyValue('--copy'), blue = style.getPropertyValue('--accent');
    const x = i => 43 + (w-58)*i/xmax;
    const y = v => 13 + (h-42)*(ymax-v)/(ymax-ymin);
    ctx.font = '13px Inter, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillStyle = ink;
    ctx.strokeStyle = style.getPropertyValue('--border');
    for (let i=0; i<=2; i++) {
      const tick = ymin+(ymax-ymin)*i/2;
      ctx.fillText(tick.toFixed(ymin===0 ? 2 : 1),36,y(tick)+4);
      ctx.beginPath();
      ctx.moveTo(x(0),y(tick)); ctx.lineTo(x(xmax),y(tick)); ctx.stroke();
    }
    ctx.textAlign = 'center';
    const divisions = xmax===6 ? 6 : 4;
    for (let i=0; i<=divisions; i++) {
      const tick = xmax*i/divisions;
      ctx.fillText(tick,x(tick),h-6);
    }
    return {ctx,x,y,ink,blue};
  }
  function plot() {
    const bound = Math.max(1.5,Math.ceil(Math.abs(a)*2)/2);
    const wave = axes(get('curve'),-bound,bound,6);
    const c = wave.ctx;
    c.fillStyle = wave.ink;
    for (const x of Signal.xs) {
      c.beginPath();
      c.arc(wave.x(x),wave.y(Signal.target(x)),2.65,0,2*Math.PI);
      c.fill();
    }
    c.lineWidth = 2.5;
    c.strokeStyle = wave.blue;
    c.beginPath();
    for (let i=0; i<=240; i++) {
      const x = 6*i/240;
      c.lineTo(wave.x(x),wave.y(Signal.predict(a,b,x)));
    }
    c.stroke();
    const graph = axes(get('history'),0,Math.max(.5,Math.ceil(Math.max(...losses)*10)/10),
      Math.max(20,Math.ceil((losses.length-1)/20)*20));
    const g = graph.ctx;
    g.beginPath();
    g.strokeStyle = graph.blue;
    g.lineWidth = 2;
    losses.forEach((cost,i) => g.lineTo(graph.x(i),graph.y(cost)));
    g.stroke();
    g.beginPath();
    g.arc(graph.x(losses.length-1),graph.y(losses.at(-1)),3.5,0,2*Math.PI);
    g.fillStyle = graph.blue;
    g.fill();
  }

  // Both representations use the same observations and loss history.
  function table() {
    if (!get('readings').open) return;
    const data = get('data'), fit = get('series').value==='fit';
    data.caption.textContent = fit ? 'Model fit at step '+(losses.length-1) : 'Error at each step';
    function row(values,type) {
      const tr = document.createElement('tr');
      for (const v of values) {
        const item = document.createElement(type);
        if (type==='th') item.scope='col';
        item.textContent = v;
        tr.append(item);
      }
      return tr;
    }
    data.tHead.replaceChildren(row(fit ? ['x','Target','Model'] : ['Step','Mean squared error'],'th'));
    const values = fit
      ? Signal.xs.map(x => [x.toFixed(3),Signal.target(x).toFixed(4),Signal.predict(a,b,x).toFixed(4)])
      : losses.map((v,i)=>[i,v.toFixed(8)]);
    data.tBodies[0].replaceChildren(...values.map(v=>row(v,'td')));
  }
  function refresh() {
    const cost = losses.at(-1);
    const step = losses.length-1;
    const error = cost<tolerance ? 'below 0.000001' : cost.toFixed(6);
    get('steps').textContent = step;
    get('mse').textContent = cost<tolerance ? '< 0.000001' : error;
    get('amplitude').textContent = a.toFixed(4);
    get('frequency').textContent = b.toFixed(4);
    get('step').disabled = !!timer || done();
    run.textContent = timer ? 'Pause' : done() ? 'Run again' : 'Run training';
    let status = 'Ready to train.';
    if (cost<tolerance) status = 'Converged after '+step+' steps. The error is below 0.000001.';
    else if (done()) status = 'Reached 200 steps. Try a different learning rate.';
    else if (timer) status = 'Training on 64 observations.';
    else if (step) status = 'Paused at step '+step+'. Error '+error+'.';
    if (get('progress').textContent!==status) get('progress').textContent = status;
    get('chart-description').textContent = 'The model fits 64 observations with amplitude '+a.toFixed(4)+
      ' and angular frequency '+b.toFixed(4)+'. Mean squared error started at '+
      losses[0].toFixed(6)+' and is now '+error+'. The chart data table gives exact steps.';
    plot();
    table();
  }

  function pause() { clearInterval(timer); timer = null; }
  function reset() {
    pause();
    a = .3; b = 1.08;
    losses = [Signal.evaluate(a,b).cost];
    refresh();
  }
  function advance() {
    if (done()) return;
    ({a,b} = Signal.step(a,b,Number(rate.value)));
    losses.push(Signal.evaluate(a,b).cost);
    if (done()) pause();
    refresh();
  }
  run.addEventListener('click', () => {
    if (timer) pause();
    else {
      if (done()) reset();
      get('readings').open = false;
      timer = setInterval(advance,85);
    }
    refresh();
  });
  get('step').addEventListener('click',advance);
  get('reset').addEventListener('click',reset);
  rate.addEventListener('input', () => { get('rate-value').textContent = Number(rate.value).toFixed(3); });
  get('readings').addEventListener('toggle', () => {
    if (get('readings').open) { pause(); refresh(); }
  });
  get('series').addEventListener('change',table);
  reset();
  new ResizeObserver(plot).observe(document.querySelector('.charts'));
  window.addEventListener('themechange',plot);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && timer) { pause(); refresh(); }
  });
})();
