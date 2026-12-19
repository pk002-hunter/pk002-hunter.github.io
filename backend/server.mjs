import {createServer} from 'node:http';
import {readFileSync,existsSync,readdirSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {run} from './engines.mjs';

const root=new URL('../prototype/',import.meta.url);
const snapshot=new URL('champion.local.json',import.meta.url);
const champion=existsSync(snapshot)?JSON.parse(readFileSync(snapshot,'utf8')):null;
const types={html:'text/html',js:'text/javascript',mjs:'text/javascript',css:'text/css',
  svg:'image/svg+xml',png:'image/png'};
const assets=new Map();
for (const dir of ['','src/','assets/']) {
  for (const file of readdirSync(new URL(dir,root))) {
    const type=types[file.split('.').pop()];
    if (type && /^[\w-]+\.(html|m?js|css|svg|png)$/.test(file))
      assets.set('/'+dir+file,type);
  }
}

export function portfolio() {
  return createServer(async(req,res)=>{
    const path=req.url.split('?')[0];
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('Cache-Control','no-store');
    const json=(code,value)=>res.writeHead(code,{'Content-Type':'application/json'}).end(JSON.stringify(value));
    try {
      if (path.startsWith('/api/')) {
        if (req.method!=='POST') return json(405,{error:'POST required'});
        if (req.headers['content-type']?.split(';')[0]!=='application/json')
          return json(415,{error:'JSON required'});
        if (path==='/api/swarm' && !champion) return json(503,{error:'No checkpoint'});
        const parts=[];
        let size=0;
        for await (const chunk of req) {
          size+=chunk.length;
          if (size>8192) return json(413,{error:'Request too large'});
          parts.push(chunk);
        }
        const input=JSON.parse(Buffer.concat(parts).toString());
        return json(200,run(path.slice(5),input,champion));
      }
      const key=path==='/'?'/index.html':path;
      if (!assets.has(key) || req.method!=='GET') return json(404,{error:'Not found'});
      let body=readFileSync(new URL(key.slice(1),root));
      if (key==='/index.html') body=body.toString().replace('<head>',
        '<head><meta name="portfolio-api" content="'+(champion?'champion':'available')+'">');
      res.writeHead(200,{'Content-Type':assets.get(key)}).end(body);
    } catch (error) {
      if (error instanceof RangeError || error instanceof SyntaxError)
        return json(400,{error:'Invalid project input'});
      json(500,{error:'Project unavailable'});
    }
  });
}

if (import.meta.url===pathToFileURL(process.argv[1]).href) {
  const port=Number(process.env.PORT??4173);
  portfolio().listen(port,'127.0.0.1',()=>console.log('http://127.0.0.1:'+port+'/#projects'));
}
