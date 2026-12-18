// A 64-input, 48-hidden-unit neural network with a softmax output.
function recognise(input, model) {
  const hidden = model.b1.map((bias, h) => {
    const value = input.reduce((sum, x, i) => sum + x * model.w1[i][h], bias);
    return Math.max(0, value);
  });
  const logits = model.b2.map((bias,d) =>
    hidden.reduce((sum, x, j) => sum + x * model.w2[j][d], bias));
  const peak = Math.max(...logits);
  const exps = logits.map(x => Math.exp(x - peak));
  const total = exps.reduce((sum,x) => sum+x, 0);
  return exps.map(x => x / total);
}

function setupDrawing() {
  const get = id => document.getElementById(id);
  const canvas = get('draw'), ctx = canvas.getContext('2d');
  const raster = document.createElement('canvas');
  raster.width = raster.height = 128;
  const small = raster.getContext('2d', {willReadFrequently:true});
  const heat = get('pixels').getContext('2d');
  const strokes = [], previous = [], bars = [], cells = [];
  let pointer = null, fixed = null, sample = false, next = 7, input = null;
  for (let i = 0; i < 10; i++) {
    const row = document.createElement('li');
    const label = document.createElement('span');
    label.textContent = i;
    const track = document.createElement('div');
    const bar = document.createElement('b');
    const value = document.createElement('span');
    track.append(bar);
    row.append(label, track, value);
    get('ranking').append(row);
    bars.push({row,bar,value});
  }

  function paint(context, scale, ox, oy, width) {
    context.lineCap = context.lineJoin = 'round';
    context.lineWidth = width;
    for (const line of strokes) {
      context.beginPath();
      for (const p of line) context.lineTo(ox+p.x*scale, oy+p.y*scale);
      if (line.length === 1) context.lineTo(ox+line[0].x*scale+.01, oy+line[0].y*scale);
      context.stroke();
    }
  }

  // Centre the ink, then average each 16-by-16 block to make 64 features.
  function features() {
    if (fixed) return fixed.some(x => x > 0) ? fixed : null;
    let left = 320, top = 320, right = 0, bottom = 0;
    for (const line of strokes) {
      for (const pt of line) {
        left = Math.min(left, pt.x); right = Math.max(right, pt.x);
        top = Math.min(top, pt.y); bottom = Math.max(bottom, pt.y);
      }
    }
    const width = right-left, height = bottom-top;
    if (Math.max(width,height) < 14) return null;
    const scale = Math.min(79/Math.max(1,width),110/Math.max(1,height));
    const x = 64-scale*(left+right)/2, y = 64-scale*(top+bottom)/2;
    small.clearRect(0,0,128,128);
    small.strokeStyle = 'white';
    paint(small,scale,x,y,19);
    const rgba = small.getImageData(0,0,128,128).data;
    const values = Array(64).fill(0);
    for (let i = 0; i < 128*128; i++) {
      const row = Math.floor(i/(128*16)), col = Math.floor(i%128/16);
      values[row*8+col] += rgba[i*4+3]/(256*255);
    }
    return values;
  }

  function pad() {
    ctx.clearRect(0,0,320,320);
    ctx.strokeStyle = '#f3f7ff';
    if (fixed) {
      fixed.forEach((value,i) => {
        ctx.fillStyle = 'rgba(181,213,255,'+value+')';
        ctx.fillRect(32+i%8*32,32+Math.floor(i/8)*32,31,31);
      });
    } else paint(ctx,1,0,0,23);
    get('draw-hint').hidden = !!fixed?.some(x=>x>0) || strokes.length>0;
    get('undo').disabled = !(previous.length || strokes.length);
  }

  function render() {
    pad();
    input = features();
    const scores = input ? recognise(input,digitModel) : Array(10).fill(0);
    const best = input ? scores.indexOf(Math.max(...scores)) : -1;
    get('guess').textContent = input ? best : '–';
    get('quick').textContent = input ? 'Guess '+best : '';
    get('prediction').textContent = input
      ? (sample ? 'Recorded sample. ' : '') + 'Digit '+best+' leads with a score of '+(100*scores[best]).toFixed(1)+'%.'
      : (strokes.length ? 'Make the stroke a little longer.' : 'Draw a digit or try a recorded example.');
    heat.clearRect(0,0,96,96);
    for (let i = 0; i < 64; i++) {
      const strength = input ? input[i] : 0;
      heat.fillStyle = 'rgba(60,135,244,'+(.1+strength*.9)+')';
      heat.fillRect(i%8*12,Math.floor(i/8)*12,10,10);
      cells[i].setAttribute('aria-pressed',strength>=.5);
      cells[i].setAttribute('aria-label','Row '+(Math.floor(i/8)+1)+', column '+(i%8+1)+', '+Math.round(strength*100)+' percent ink');
    }
    bars.forEach(({row,bar,value},i) => {
      const percent = 100*scores[i];
      row.classList.toggle('best',i===best);
      bar.style.width = percent+'%';
      value.textContent = input ? percent.toFixed(1)+'%' : '–';
    });
  }

  function point(e) {
    const box = canvas.getBoundingClientRect();
    const clamp = x => Math.min(320,Math.max(0,x));
    return {x:clamp((e.clientX-box.left)*320/box.width),y:clamp((e.clientY-box.top)*320/box.height)};
  }
  canvas.addEventListener('pointerdown', e => {
    if (pointer !== null || !e.isPrimary || e.button !== 0) return;
    if (fixed) reset();
    pointer = e.pointerId;
    canvas.setPointerCapture(pointer);
    strokes.push([point(e)]);
    pad();
  });
  canvas.addEventListener('pointermove', e => {
    if (e.pointerId !== pointer) return;
    strokes.at(-1).push(point(e));
    pad();
  });
  for (const event of ['pointerup','pointercancel','lostpointercapture']) {
    canvas.addEventListener(event, e => {
      if (e.pointerId !== pointer) return;
      if (event === 'pointerup') strokes.at(-1).push(point(e));
      pointer = null;
      render();
    });
  }
  function reset() {
    pointer = fixed = null;
    sample = false;
    strokes.length = previous.length = 0;
  }
  get('clear').addEventListener('click', () => { reset(); render(); });
  get('undo').addEventListener('click', () => {
    pointer = null;
    if (previous.length) ({fixed,sample} = previous.pop());
    else strokes.pop();
    render();
  });
  get('sample').addEventListener('click', () => {
    reset();
    sample = true;
    fixed = digitModel.examples[next].map(v => v/16);
    next = (next+1)%10;
    render();
  });

  // The grid takes one tab stop. Move between cells with the arrow keys.
  let row;
  for (let i = 0; i < 64; i++) {
    if (i%8 === 0) {
      row = document.createElement('div');
      row.setAttribute('role','row');
      get('editor').append(row);
    }
    const cell = document.createElement('div');
    cell.setAttribute('role','gridcell');
    const button = document.createElement('button');
    button.type = 'button';
    button.tabIndex = i ? -1 : 0;
    cells.push(button);
    cell.append(button);
    row.append(cell);
    button.addEventListener('focus', () => cells.forEach(b => { b.tabIndex = b===button ? 0 : -1; }));
    button.addEventListener('keydown', e => {
      const move = {ArrowRight:i%8<7 ? i+1 : i, ArrowLeft:i%8 ? i-1 : i,
        ArrowUp:i-8, ArrowDown:i+8, Home:i-i%8, End:i-i%8+7};
      if (!Object.hasOwn(move,e.key)) return;
      e.preventDefault();
      cells[move[e.key]]?.focus();
    });
    button.addEventListener('click', () => {
      pointer = null;
      previous.push({fixed,sample});
      if (previous.length > 128) previous.shift();
      fixed = input ? input.slice() : Array(64).fill(0);
      fixed[i] = fixed[i] >= .5 ? 0 : 1;
      sample = false;
      render();
    });
  }
  render();
}
if (typeof document !== 'undefined') setupDrawing();
