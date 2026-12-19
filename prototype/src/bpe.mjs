const encoder = new TextEncoder();
const decoder = new TextDecoder('utf-8', {fatal:true, ignoreBOM:true});

function bytes(text) {
  if (typeof text !== 'string' || !text.isWellFormed()) throw new TypeError('Expected valid Unicode');
  return Array.from(encoder.encode(text));
}

// Replace non-overlapping occurrences left to right, including runs like "aaaa".
function merge(ids, left, right, id) {
  const result = [];
  for (let i=0; i<ids.length; i++) {
    if (ids[i]===left && ids[i+1]===right) {
      result.push(id);
      i++;
    } else result.push(ids[i]);
  }
  return result;
}

export function train(documents, limit=128) {
  if (!Number.isSafeInteger(limit) || limit<0) throw new RangeError('Invalid merge limit');
  let rows = documents.map(bytes);
  const rules = [];
  while (rules.length<limit) {
    const counts = new Map();
    for (const row of rows) {
      for (let i=1; i<row.length; i++) {
        const key = row[i-1]+','+row[i];
        counts.set(key, (counts.get(key) ?? 0)+1);
      }
    }
    // Keep the first observed pair on ties. Never memorize a singleton.
    let best, frequency=1;
    for (const [key,count] of counts) {
      if (count>frequency) {
        best=key;
        frequency=count;
      }
    }
    if (!best) break;
    const [left,right]=best.split(',').map(Number);
    rows=rows.map(row=>merge(row,left,right,256+rules.length));
    rules.push([left,right]);
  }
  return rules;
}

export function tokenizer(rules) {
  const vocab=Array.from({length:256},(_,i)=>[i]);
  const pairs=rules.map(([a,b])=>{
    if (![a,b].every(i=>Number.isInteger(i) && i>=0 && i<vocab.length)) {
      throw new RangeError('Unknown merge operand');
    }
    vocab.push(vocab[a].concat(vocab[b]));
    return [a,b];
  });
  function piece(id) {
    if (!Number.isInteger(id) || !vocab[id]) throw new RangeError('Unknown token ID');
    return vocab[id];
  }
  return {
    size:vocab.length,
    encode(text) {
      return pairs.reduce((ids,[a,b],i)=>merge(ids,a,b,256+i),bytes(text));
    },
    decode(ids) {
      return decoder.decode(Uint8Array.from(Array.from(ids).flatMap(piece)));
    },
    label(id) {
      const data=piece(id);
      try { return JSON.stringify(decoder.decode(Uint8Array.from(data))).slice(1,-1).replaceAll(' ','␣'); }
      catch { return data.map(n=>'0x'+n.toString(16).padStart(2,'0')).join(' '); }
    }
  };
}
