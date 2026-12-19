import {readFileSync, readdirSync} from 'node:fs';
import {train, tokenizer} from '../prototype/src/bpe.mjs';
import {corpus} from '../prototype/src/corpus.mjs';

const bpe=tokenizer(train(corpus));
const source=new URL('../prototype/src/',import.meta.url);
export const files=readdirSync(source).filter(name=>/^[\w-]+\.m?js$/.test(name));

export function infer({weights,generation}, sensors) {
  let index=0;
  function layer(inputs,size) {
    return Array.from({length:size},()=>{
      let sum=0;
      for (const x of inputs) sum=Math.fround(sum+Math.fround(x*weights[index++]));
      return Math.fround(Math.tanh(sum));
    });
  }
  return {generation,outputs:layer(layer([...sensors.map(Math.fround),1],8),4)};
}

function requireInput(ok) {
  if (!ok) throw new RangeError('Invalid project input');
}

export function run(name,data,champion) {
  requireInput(data && typeof data==='object' && !Array.isArray(data));
  switch(name) {
    case 'swarm': {
      const {sensors}=data;
      requireInput(Array.isArray(sensors) && sensors.length===6 &&
        sensors.every((v,i)=>Number.isFinite(v) && v>=(i===4?-1:0) && v<=1) &&
        Number.isInteger(sensors[5]));
      return infer(champion,sensors);
    }
    case 'tokens': {
      const {text}=data;
      requireInput(typeof text==='string' && text.length<=512 && text.isWellFormed());
      const ids=bpe.encode(text);
      return {ids,labels:ids.map(bpe.label),exact:bpe.decode(ids)===text};
    }
    case 'thermal': {
      const {trace,limit}=data;
      requireInput(Array.isArray(trace) && trace.length>=3 && trace.length<=60 &&
        trace.every(t=>Number.isFinite(t) && t>=30 && t<=50) &&
        Number.isFinite(limit) && limit>=35 && limit<=50);
      // Least-squares forecast over the most recent six readings.
      const recent=trace.slice(-6);
      const center=(recent.length-1)/2;
      const sum=fn=>recent.reduce((s,t,i)=>s+fn(t,i-center),0);
      const slope=sum((t,x)=>x*t)/sum((_,x)=>x*x);
      return {hot:trace.filter(t=>t>=limit).length,
        next:sum(t=>t)/recent.length+slope*(center+1)};
    }
    case 'rent': {
      const {parking,furnished}=data;
      requireInput(typeof parking==='boolean' && typeof furnished==='boolean');
      // Synthetic observed means indexed by parking, then furnishing.
      const means=[[85,107],[96,128]];
      const p=+parking, f=+furnished;
      const total=means[p][f];
      const base=means.flat().reduce((a,b)=>a+b)/4;
      const withParking=(means[p][0]+means[p][1])/2;
      const withFurnishing=(means[0][f]+means[1][f])/2;
      // Average each feature's marginal effect across both possible orders.
      const first=(withParking-base+total-withFurnishing)/2;
      return {base,total,values:[first,total-base-first]};
    }
    case 'agent': {
      const {query}=data;
      requireInput(typeof query==='string' && /^[a-zA-Z0-9_]{1,40}$/.test(query));
      let fallback;
      for (const file of files) {
        const lines=readFileSync(new URL(file,source),'utf8').split('\n');
        for (const [index,line] of lines.entries()) {
          if (!line.toLowerCase().includes(query.toLowerCase())) continue;
          const hit={files,file,line:index+1,match:line.trim().slice(0,140)};
          if (line.includes('function '+query+'(')) return hit;
          fallback??=hit;
        }
      }
      return fallback??{files};
    }
    case 'graph': {
      const {id}=data;
      requireInput(typeof id==='string' && /^[A-E]$/.test(id));
      const edges=['AB','AC','BD','CD','CE'];
      const neighbors=n=>edges.filter(e=>e.includes(n)).map(e=>e.replace(n,''));
      const direct=neighbors(id);
      const scores={};
      for (const via of direct) {
        for (const node of neighbors(via)) {
          if (node!==id && !direct.includes(node))
            scores[node]=(scores[node]??0)+1/Math.log(neighbors(via).length);
        }
      }
      return {edges,direct,scores,recommended:Object.keys(scores).sort((a,b)=>scores[b]-scores[a])};
    }
    default: throw new RangeError('Unknown project');
  }
}
