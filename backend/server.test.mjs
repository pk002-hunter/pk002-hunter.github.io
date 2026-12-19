import test from 'node:test';
import assert from 'node:assert/strict';
import {portfolio} from './server.mjs';
import {run} from './engines.mjs';

test('swarm evaluates both layers with bias and signed bearing',()=>{
  const weights=Array(88).fill(0);
  weights[4]=1;
  weights[6]=1;
  weights[56]=1;
  const result=run('swarm',{sensors:[0,0,0,0,-0.5,1]},{weights,generation:42});
  assert.ok(Math.abs(result.outputs[0]-Math.tanh(Math.tanh(0.5)))<1e-6);
  assert.deepEqual(result.outputs.slice(1),[0,0,0]);
  assert.throws(()=>run('swarm',{sensors:[0,0,0,0,0,0.5]}),RangeError);
});

test('project computations respond to input',()=>{
  assert.equal(run('thermal',{trace:[36,37,38],limit:37}).next,39);
  assert.deepEqual(run('graph',{id:'A'}).recommended,['D','E']);
  assert.equal(run('tokens',{text:'🌍 नमस्ते'}).exact,true);
  assert.equal(run('agent',{query:'train'}).file,'bpe.mjs');
  for (const parking of [true,false]) for (const furnished of [true,false]) {
    const {total,values,base}=run('rent',{parking,furnished});
    assert.equal(base+values[0]+values[1],total);
  }
});

test('API validates requests and isolates private assets',async t=>{
  const server=portfolio();
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(()=>server.close());
  const get=(path,options)=>fetch('http://127.0.0.1:'+server.address().port+path,options);
  const post=(name,body)=>get('/api/'+name,{method:'POST',headers:{'Content-Type':'application/json'},body});
  assert.equal((await get('/backend/champion.local.json')).status,404);
  assert.equal((await get('/.env')).status,404);
  assert.equal((await post('tokens','{')).status,400);
  assert.equal((await post('tokens','x'.repeat(9000))).status,413);
  assert.equal((await post('agent','{"query":"../"}')).status,400);
  assert.equal((await post('tokens','{"text":"abc"}')).status,200);
});
