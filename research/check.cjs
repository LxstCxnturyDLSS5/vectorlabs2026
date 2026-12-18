// Run with a recent Node.js version. No test packages are required.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname,'..');
const web = fs.existsSync(path.join(root,'dist/index.html')) ? path.join(root,'dist') : root;
const context = vm.createContext({});
for (const name of ['assets/digits-model','digits','textrank','loss']) {
  vm.runInContext(fs.readFileSync(path.join(web,name+'.js'),'utf8'),context,{filename:name+'.js'});
}
const {digitModel,recognise,TextRank,Signal} =
  vm.runInContext('({digitModel,recognise,TextRank,Signal})',context);

assert.equal(digitModel.examples.length,10);
for (const [digit,cells] of digitModel.examples.entries()) {
  const scores = recognise(cells.map(x=>x/16),digitModel);
  assert.equal(scores.length,10);
  assert.equal(scores.indexOf(Math.max(...scores)),digit);
  assert.ok(Math.abs(scores.reduce((a,b)=>a+b,0)-1)<1e-10);
}
console.log('All ten recorded digits classified correctly and scores sum to one.');
assert.equal(TextRank.sentences('   ').length,0);
assert.equal(TextRank.sentences('A value of 1.25 works. Does it? Yes!').length,3);
const lines = ['Cats chase mice.','Cats sleep.','Rain falls.','Mice hide.'];
assert.equal(TextRank.extract(lines,1)[0],0);
assert.deepEqual([...TextRank.extract(['An apple.','An apple.','A pear.'],2)],[0,2]);
assert.deepEqual([...TextRank.extract(['I am.','An an.','The.'],2)],[0,1]);
assert.equal(TextRank.extract(Array.from({length:200},(_,i)=>'Line '+i+'.'),5).length,5);
console.log('Sentence boundaries, ranking, duplicates, ties and maximum length passed.');

const cost = (a,b) => Signal.evaluate(a,b).cost;
assert.equal(cost(1.1,1.35),0);
const h = 1e-6;
for (const [a,b] of [[.3,1.08],[.7,1.5],[1.2,.1],[-.45,2]]) {
  const {da,db} = Signal.evaluate(a,b);
  assert.ok(Math.abs((cost(a+h,b)-cost(a-h,b))/(2*h)-da)<1e-7);
  assert.ok(Math.abs((cost(a,b+h)-cost(a,b-h))/(2*h)-db)<1e-7);
}
for (let i=1; i<=60; i++) {
  const rate = i*.005;
  let a=.3,b=1.08,steps=0;
  while (steps<200 && cost(a,b)>=1e-6) {
    ({a,b} = Signal.step(a,b,rate));
    assert.ok(Number.isFinite(cost(a,b)));
    steps++;
  }
  if (i===13) {
    assert.ok(cost(a,b)<1e-6);
    console.log('Default learning rate converged after '+steps+' steps to '+cost(a,b));
  }
  if (i===50) assert.ok(cost(a,b)>=1e-6);
}
console.log('Finite differences and all 60 learning rates passed.');
