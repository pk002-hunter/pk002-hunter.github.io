export function startSwarm(icon) {
  const canvas = document.querySelector('#swarm'), ctx = canvas.getContext('2d');
  const grid = document.querySelector('#grid'), pause = document.querySelector('#pause');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let running = !motion.matches, w, h, pointer, food = [], time = 0;
  const cell = 32, buckets = new Map(), tau = Math.PI * 2;
  const agents = Array.from({length:500}, (_,i) => ({
    angle:Math.random()*tau, radius:i%5 ? .32 + Math.random()*.63 : Math.random()*1.36,
    speed:.24+Math.random()*.48, phase:i%3*tau/3, size:.65+Math.random()*1.25,
    color:['#ff773d','#ff9b57','#ffc184','#ff6a2c','#ffe0b7'][i%5],
    dx:0, dy:0, trail:[]
  }));
  function orbit(a, t) {
    const u = a.angle + t*a.speed;
    const r = a.radius*(1+.16*Math.sin(3*u+a.phase-t*.3));
    return [w*(.5+.39*r*Math.cos(u)), h*(.49+.39*r*Math.sin(u)-.13*r*Math.cos(u)+.05*Math.sin(2*u+t*.2))];
  }
  function resize() {
    w = canvas.clientWidth; h = canvas.clientHeight;
    const scale = Math.min(devicePixelRatio,2);
    canvas.width = w*scale; canvas.height = h*scale;
    ctx.setTransform(scale,0,0,scale,0,0);
    for (const a of agents) {
      a.trail = Array.from({length:15},(_,i)=>orbit(a,time-i/60));
      [a.x,a.y] = a.trail[0]; a.dx = a.dy = 0;
    }
    pointer = null; food = []; step(0); draw();
  }
  // Direct cell lookup. Only inspect occupants of the surrounding nine cells.
  const key = (x,y)=>x+y*65536;
  function step(dt) {
    time += dt;
    buckets.clear();
    for (const a of agents) {
      const k = key(Math.floor(a.x/cell), Math.floor(a.y/cell));
      if (!buckets.has(k)) buckets.set(k,[]);
      buckets.get(k).push(a);
    }
    for (const a of agents) {
      let [x,y] = orbit(a,time);
      const cx = Math.floor(a.x/cell), cy = Math.floor(a.y/cell);
      let fx = 0, fy = 0;
      for(let i=cx-1;i<=cx+1;i++) for(let j=cy-1;j<=cy+1;j++) {
        const group = buckets.get(key(i,j));
        if (!group) continue;
        for(const b of group) {
          const dx = a.x-b.x, dy = a.y-b.y, d = dx*dx+dy*dy;
          if(d>0 && d<100) { fx += dx*40/(d+1); fy += dy*40/(d+1); }
        }
      }
      if(pointer) {
        const dx = a.x-pointer.x, dy = a.y-pointer.y;
        const force = 4*Math.exp(-(dx*dx+dy*dy)/7500);
        fx += dx*force; fy += dy*force;
      }
      let nearest, distance = Math.max(w,h)*.62;
      for(const f of food) {
        const d = Math.hypot(f.x-a.x,f.y-a.y);
        if(d<distance) { distance=d; nearest=f; }
      }
      if(nearest) {
        const pull = Math.min(1,nearest.life)*.96;
        fx += (nearest.x-x)*pull; fy += (nearest.y-y)*pull;
        if(distance<9) nearest.life -= dt*.25;
      }
      a.dx += (fx-a.dx)*dt*3; a.dy += (fy-a.dy)*dt*3;
      a.trail.unshift([x+a.dx,y+a.dy]); a.trail.pop();
    }
    for(const a of agents) [a.x,a.y] = a.trail[0];
    food = food.filter(f=>(f.life-=dt)>0);
  }
  const count=document.querySelector('#food');
  function draw() {
    if(count.textContent!==String(food.length)) count.textContent=food.length;
    ctx.clearRect(0,0,w,h);
    if(grid.getAttribute('aria-pressed')==='true') {
      for(let x=0;x<w;x+=cell) for(let y=0;y<h;y+=cell) {
        ctx.strokeStyle='#ff94574a'; ctx.strokeRect(x+.5,y+.5,cell,cell);
        ctx.fillStyle='rgba(255,125,55,'+Math.min(.24,(buckets.get(key(x/cell,y/cell))?.length||0)*.025)+')';
        ctx.fillRect(x,y,cell,cell);
      }
    }
    for(const a of agents) {
      ctx.fillStyle=a.color;
      const [tx,ty]=a.trail[14], [mx,my]=a.trail[7];
      const angle=Math.atan2(a.y-my,a.x-mx), dx=Math.sin(angle)*a.size, dy=Math.cos(angle)*a.size;
      ctx.globalAlpha=.68;
      ctx.beginPath(); ctx.moveTo(a.x-dx,a.y+dy);
      ctx.quadraticCurveTo(mx-dx*.6,my+dy*.6,tx,ty);
      ctx.quadraticCurveTo(mx+dx*.6,my-dy*.6,a.x+dx,a.y-dy); ctx.fill();
      ctx.globalAlpha=1;
      ctx.beginPath(); ctx.arc(a.x,a.y,a.size,0,tau); ctx.fill();
    }
    ctx.strokeStyle='#a3ffcf'; ctx.lineWidth=1.5;
    for(const f of food) {
      for(const r of [3,8+Math.sin(time*6)*2]) {
        ctx.beginPath(); ctx.arc(f.x,f.y,r,0,tau); ctx.stroke();
      }
    }
    if(pointer?.keyboard) ctx.strokeRect(pointer.x-7,pointer.y-7,14,14);
  }
  function feed(x,y) {
    document.querySelector('.hint').classList.add('used'); food.push({x,y,life:4}); if(food.length>6) food.shift();
    pointer=null; draw();
  }
  canvas.onpointermove=e=>{ if(e.pointerType!=='touch') pointer={x:e.offsetX,y:e.offsetY}; };
  canvas.onpointerleave=canvas.onblur=()=>{pointer=null; draw();};
  canvas.onclick=e=>feed(e.offsetX,e.offsetY);
  canvas.onkeydown=e=>{
    const move={ArrowUp:[0,-20],ArrowDown:[0,20],ArrowLeft:[-20,0],ArrowRight:[20,0]};
    if(!move[e.key] && !['Enter',' '].includes(e.key)) return;
    e.preventDefault();
    pointer ??= {x:w/2,y:h/2};
    if(!move[e.key]) return feed(pointer.x,pointer.y);
    pointer.keyboard=true;
    pointer.x=Math.max(8,Math.min(w-8,pointer.x+move[e.key][0]));
    pointer.y=Math.max(8,Math.min(h-8,pointer.y+move[e.key][1])); draw();
  };
  grid.onclick=()=>{grid.setAttribute('aria-pressed',grid.getAttribute('aria-pressed')!=='true'); draw();};
  const fps=document.querySelector('#fps'), tick=document.querySelector('#tick');
  let last, start, frames, cost, request;
  function frame(now) {
    const before=performance.now();
    step(Math.min(.04,(now-last)/1000)); last=now;
    cost+=performance.now()-before; frames++; draw();
    if(now-start>=600) {
      fps.textContent=Math.round(frames*1000/(now-start));
      tick.textContent=(cost/frames).toFixed(2);
      frames=cost=0; start=now;
    }
    request=requestAnimationFrame(frame);
  }
  function sync() {
    cancelAnimationFrame(request);
    pause.innerHTML=icon(running?'pause':'play');
    pause.title=(running?'Pause':'Resume')+' simulation';
    pause.setAttribute('aria-label',pause.title);
    const status=document.querySelector('#status');
    status.textContent=running?'Live':'Paused'; status.classList.toggle('live',running);
    fps.textContent=tick.textContent='—';
    frames=cost=0; last=start=performance.now();
    if(running && !document.hidden) request=requestAnimationFrame(frame);
  }
  pause.onclick=()=>{running=!running; sync();};
  motion.onchange=()=>{running=!motion.matches; sync();};
  document.addEventListener('visibilitychange',sync);
  new ResizeObserver(resize).observe(canvas);
  resize(); sync();
}
