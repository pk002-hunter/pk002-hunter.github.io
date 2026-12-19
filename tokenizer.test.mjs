import test from 'node:test';
import assert from 'node:assert/strict';
import {train,tokenizer} from './prototype/src/bpe.mjs';
import {corpus} from './prototype/src/corpus.mjs';

test('ordered merges, overlaps and document boundaries',()=>{
  assert.deepEqual(train(['ab','ab','ab']),[[97,98]]);
  assert.deepEqual(train(['a','b','a','b']),[]);
  const rules=train(['aaaa','aaaa']);
  assert.deepEqual(rules,[[97,97],[256,256]]);
  assert.deepEqual(tokenizer(rules).encode('aaaaa'),[257,97]);
  assert.deepEqual(train(['abc','abc'],1),[[97,98]]);
});

test('raw bytes and invalid inputs',()=>{
  const raw=tokenizer([]);
  assert.deepEqual(raw.encode('é'),[195,169]);
  assert.equal(raw.label(195),'0xc3');
  assert.throws(()=>raw.decode([195]));
  assert.throws(()=>raw.decode([256]));
  assert.throws(()=>raw.encode('\ud800'));
  assert.throws(()=>tokenizer([[256,0]]));
});

test('held-out round trips with the demo vocabulary',t=>{
  const rules=train(corpus);
  const model=tokenizer(JSON.parse(JSON.stringify(rules)));
  const samples=['नमस्ते मित्र 🌏','مرحبا يا صديقي','你好，朋友！','café e\u0301','🧑🏽‍💻','\ufeff\0\r\n\t  ','if (x) read_file("a");',''];
  for (const text of samples) {
    assert.ok(!corpus.includes(text));
    const ids=model.encode(text);
    assert.equal(model.decode(ids),text);
    t.diagnostic(JSON.stringify(text)+' → '+Buffer.byteLength(text)+' bytes / '+ids.length+' tokens');
  }
  assert.ok(model.encode('नमस्ते').length<Buffer.byteLength('नमस्ते'));
  t.diagnostic(model.size+' vocabulary entries');
});
