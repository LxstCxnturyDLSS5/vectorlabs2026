// Plot the actual model error on a rotating grid of parameter pairs.
(() => {
  const screen = document.getElementById('surface');
  const ctx = screen.getContext('2d');
  const angle = document.getElementById('angle');
  const toggle = document.querySelector('.rotate');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const points = [];
  const n = 88;
  let degrees = Number(angle.value), running = !motion.matches, visible = true;
  let frame, last, drag;
  let low = Infinity, high = 0;
  for (let j = 0; j <= n; j++) {
    for (let i = 0; i <= n; i++) {
      const x = 2*i/n-1, z = 2*j/n-1;
      const value = Signal.evaluate(1.48*x, 1.35 + z*1.28).cost;
      low = Math.min(low,value);
      high = Math.max(high,value);
      points.push({x,z,value});
    }
  }
  for (const point of points) point.y = (point.value-low)/(high-low);
  function render() {
    const light = document.documentElement.classList.contains('light');
    const rad = degrees*Math.PI/180;
    const s = Math.sin(rad), c = Math.cos(rad);
    ctx.clearRect(0,0,960,640);
    // Project the grid, centring its changing silhouette without rescaling it.
    let top = Infinity, bottom = -Infinity;
    for (const p of points) {
      p.depth = p.x*s + p.z*c;
      p.left = 480 + 318*(p.x*c - p.z*s);
      p.down = 110*p.depth - p.y*300;
      top = Math.min(top,p.down);
      bottom = Math.max(bottom,p.down);
    }
    const shift = 320-(top+bottom)/2;
    const colours = light ? ['#20439b','#1c52c7','#2569e2','#347be8','#1056bc'] :
      ['#2457d5','#3278ff','#5198ff','#80bdff','#c1e0ff'];
    for (const p of points) {
      ctx.fillStyle = colours[Math.min(4, Math.floor(p.y*5.7))];
      ctx.globalAlpha = .71 + .18*p.depth;
      ctx.beginPath();
      ctx.arc(p.left, p.down+shift, 2.15+.52*p.depth, 0, Math.PI*2);
      ctx.fill();
    }
  }
  function tick(time) {
    if (!last) last = time;
    if (time-last >= 40) {
      degrees = (degrees+Math.min(100,time-last)*.005)%360;
      last = time;
      angle.value = Math.round(degrees);
      render();
    }
    frame = requestAnimationFrame(tick);
  }
  function update() {
    cancelAnimationFrame(frame);
    last = 0;
    toggle.title = running ? 'Pause rotation' : 'Resume rotation';
    toggle.setAttribute('aria-label',toggle.title);
    toggle.classList.toggle('paused',!running);
    if (running && visible && !document.hidden) frame = requestAnimationFrame(tick);
  }
  function pause() { running = false; update(); }
  toggle.hidden = angle.hidden = false;
  toggle.addEventListener('click', () => { running = !running; update(); });
  angle.addEventListener('focus', pause);
  angle.addEventListener('input', () => { pause(); degrees = Number(angle.value); render(); });
  screen.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button !== 0) return;
    pause();
    drag = {id:e.pointerId,x:e.clientX,angle:degrees};
    screen.setPointerCapture(e.pointerId);
  });
  screen.addEventListener('pointermove', e => {
    if (!drag || drag.id !== e.pointerId) return;
    degrees = ((drag.angle+(e.clientX-drag.x)*.55)%360+360)%360;
    angle.value = Math.round(degrees);
    render();
  });
  screen.addEventListener('lostpointercapture', () => { drag = null; });
  new IntersectionObserver(([item]) => {
    visible = item.isIntersecting;
    update();
  }).observe(screen);
  document.addEventListener('visibilitychange',update);
  window.addEventListener('themechange',render);
  motion.addEventListener('change', () => { running = !motion.matches; update(); });
  render();
  update();
})();

// Preview a recorded seven, a marked passage and the optimiser's path.
function drawPreviews() {
  const canvas = id => document.getElementById(id+'-preview').getContext('2d');
  const digit = canvas('digits');
  const sample = digitModel.examples[7];
  for (let r = -2; r < 10; r++) {
    for (let c = -8; c < 16; c++) {
      const value = r >= 0 && r < 8 && c >= 0 && c < 8 ? sample[r*8+c]/16 : 0;
      const x = 350+(c-3.5)*30, y = 180+(r-3.5)*30;
      digit.fillStyle = value ? 'rgba(152,201,255,'+(.1+.9*value)+')' : '#335284';
      digit.beginPath();
      digit.arc(x,y,value ? 4+9*value : 1.7,0,2*Math.PI);
      digit.fill();
    }
  }
  const txt = canvas('summariser');
  txt.font = '29px Georgia, serif';
  const lines = [
    'Every sentence is a node in a graph.',
    'Similar sentences share a connection.',
    'A sentence gains weight when other',
    'important sentences point to it.',
    'The highest-ranked sentences form',
    'the summary, in their original order.'
  ];
  lines.forEach((line,i) => {
    const highlighted = i === 2 || i === 3;
    const x = 124, y = 83+i*42;
    if (highlighted) {
      txt.fillStyle = '#484074';
      txt.fillRect(x-5,y-28,txt.measureText(line).width+11,37);
    }
    txt.fillStyle = highlighted ? '#f4edff' : '#afaac5';
    txt.fillText(line,x,y);
  });
  const contour = canvas('descent');
  const field = [];
  const width = 350, height = 180;
  for (let y = 0; y <= height; y++) {
    const b = y/height*1.1+.78;
    // The cost is quadratic in a. Three evaluations give its coefficients.
    const base = Signal.evaluate(0,b).cost;
    const plus = Signal.evaluate(1,b).cost, minus = Signal.evaluate(-1,b).cost;
    field[y] = [];
    for (let x = 0; x <= width; x++) {
      const a = x/width*2.1-.25;
      const cost = base + (plus-minus)*a/2 + ((plus+minus)/2-base)*a*a;
      const band = Math.floor(Math.sqrt(Math.max(0,cost))*12);
      field[y][x] = band;
      if (x && y && (field[y][x-1] !== band || field[y-1][x] !== band)) {
        contour.fillStyle = 'rgba(88,202,192,'+Math.max(.2,.9-band*.029)+')';
        contour.fillRect(2*x,2*y,2,2);
      }
    }
  }
  let a = .3, b = 1.08;
  contour.strokeStyle = contour.fillStyle = '#effffa';
  contour.lineWidth = 2.6;
  contour.beginPath();
  for (let i = 0; i < 60; i++) {
    const x = (a+.25)*700/2.1, y = (b-.78)*360/1.1;
    if (i) contour.lineTo(x,y);
    else contour.moveTo(x,y);
    if (i%4 === 0 || i === 59) {
      const r = i === 0 || i === 59 ? 7 : 3;
      contour.fillRect(x-r,y-r,r*2,r*2);
    }
    ({a,b} = Signal.step(a,b,.065));
  }
  contour.stroke();
}
drawPreviews();
