const projects = [
  ['Swarm','ALife Swarm','Nov 2026','C++17 / SQLite3 / CMake / Linux',
   'A headless neuroevolution engine runs 500 autonomous agents with an O(1) spatial grid hash and zero runtime heap allocation. SQLite3 WAL commits are batched every five generations.',
   'Persistence cycle',checkpoint],
  ['Type','Multilingual Tokenization Optimizer for LLMs','May 2026 – Present','Python / PyTorch / Transformers',
   'The subword pipeline reduced fragmentation by 15% across multilingual evaluation datasets while preserving reconstruction fidelity. Benchmarks included BPE and WordPiece.',
   'Illustrative token splits',tokens],
  ['Phone','Smart Android Performance Monitor','Feb 2025 – Apr 2025','Python / Flask / Dash / SQLite / ADB',
   'ADB streams CPU, memory and thermal readings over USB or Wi-Fi. Indexed SQLite queries and ARIMA/LSTM forecasts help anticipate thermal throttling and battery bottlenecks.',
   'Synthetic thermal trace',thermal],
  ['House','Explainable House Rent Prediction Engine','Jan 2025 – June 2025','Python / Flask / XGBoost / SHAP',
   'An XGBoost regression pipeline achieved 90%+ accuracy. A Flask REST API serves sub-second predictions with SHAP attribution for individual amenities.',
   'Additive attribution · illustrative units',rent],
  ['terminal','First Agent','Nov 2026','Python / google-genai',
   'A four-file ReAct terminal assistant follows a Thought → Action → Observation loop. Its tools include execute_command, read_file, write_file and list_directory.',
   'Step through a mock file lookup',react],
  ['Graph','Graph-Based Network Recommender','Jan 2025 – June 2025','Python / Flask / PyTorch Geometric / NetworkX',
   'The link-prediction engine uses graph neural networks and Node2Vec, benchmarked against BFS and DFS baselines. Flask provides a live visualization interface.',
   'Explore a sample graph · two-hop links',graph]
];

const domains=['Simulation','NLP','Monitoring','Explainable ML','Agents','Graphs'];
const shortNames=['ALife Swarm','Tokenization Optimizer','Android Monitor','Rent Prediction','First Agent','Network Recommender'];

export function mountProjects(icon) {
  const list=document.querySelector('#catalog'), detail=document.querySelector('#detail');
  const mobile=matchMedia('(max-width:760px)');
  const orient=()=>{
    list.setAttribute('aria-orientation',mobile.matches?'horizontal':'vertical');
    const selected=list.querySelector('[aria-pressed=true]');
    if (mobile.matches && selected) selected.click();
  };
  orient();
  mobile.addEventListener('change',orient);
  const buttons=projects.map(([symbol,name,date,stack,description,label,mount],i)=>{
    const button=document.createElement('button');
    const number='0'+(i+1);
    button.innerHTML='<small>'+number+'</small>'+icon(symbol)+'<span>'+shortNames[i]+'</span><small>'+date.match(/\d{4}/)[0]+'</small>';
    button.title=number+' · '+name;
    button.setAttribute('aria-label',button.title);
    button.setAttribute('aria-controls','detail');
    button.tabIndex=-1;
    button.setAttribute('aria-pressed','false');
    button.onclick=()=>{
      if (mobile.matches) list.scrollLeft=button.offsetLeft-(list.clientWidth-button.offsetWidth)/2;
      if (button.tabIndex===0) return;
      for (const b of buttons) {
        b.tabIndex=b===button?0:-1;
        b.setAttribute('aria-pressed',b===button);
      }
      detail.innerHTML=`<div class="meta micro">Project / ${number} · ${date}<span>${domains[i]}</span></div>
        <h3 id="project-title" aria-live="polite">${name}</h3>
        <div class="chips">${stack.split(' / ').map(s=>'<span>'+s+'</span>').join('')}</div>
        <ul>${description.split('. ').map(s=>'<li>'+s.replace(/\.$/,'')+'.</li>').join('')}</ul>
        <div class="bay"><div class="heading"><strong>${label}</strong><small>Interactive browser simulation</small></div><div class="demo"></div></div>`;
      mount(detail.querySelector('.demo'));
    };
    button.onkeydown=e=>{
      const target={ArrowRight:i+1,ArrowLeft:i-1,Home:0,End:buttons.length-1};
      if (!mobile.matches) Object.assign(target,{ArrowUp:i-1,ArrowDown:i+1});
      if (!Object.hasOwn(target,e.key)) return;
      e.preventDefault();
      const next=buttons[(target[e.key]+buttons.length)%buttons.length];
      next.click();
      next.focus({preventScroll:mobile.matches});
    };
    list.append(button);
    return button;
  });
  buttons[0].click();
}

function checkpoint(el) {
  el.innerHTML='<div class="track"></div><output></output><div class="actions"><button>Next generation</button><button>Checkpoint</button></div>';
  const [advance,save]=el.querySelectorAll('button');
  const states=['Idle','checkpoint.tmp','fsync()','checkpoint.dat'];
  let generation=0, state=0;
  function render() {
    const progress=generation ? (generation-1)%5+1 : 0;
    el.querySelector('.track').innerHTML=Array.from({length:5},(_,i)=>`<span class="${i<progress?'filled':''}">${i+1}</span>`).join('');
    el.querySelector('output').textContent='Generation '+generation+' · '+(progress===5?'WAL batch committed':'Batch '+progress+'/5')+' · '+states[state];
  }
  advance.onclick=()=>{generation++; render();};
  save.onclick=()=>{state=(state+1)%states.length; render();};
  render();
}
function tokens(el) {
  const samples = [
    {lang: 'hi', baseline: 'न म स् ते', optimized: 'नम स्ते'},
    {lang: 'en', baseline: 'to ken iz at ion', optimized: 'token ization'},
    {lang: 'en', baseline: 're ad _ fi le ( )', optimized: 'read _file ()'}
  ];
  el.innerHTML = '<label>Sample <select id="sample"></select></label><output for="sample" aria-atomic="true"></output>';
  const select = el.querySelector('select');
  const output = el.querySelector('output');
  for (const {lang, baseline} of samples) {
    const option = new Option(baseline.replaceAll(' ', ''));
    option.lang = lang;
    select.add(option);
  }

  function render() {
    const {lang, baseline, optimized} = samples[select.selectedIndex];
    function row(label, split) {
      const parts = split.split(' ');
      const marks = parts.map(part => `<mark lang="${lang}">${part}</mark>`).join('');
      return `<span class="pieces"><span>${label}: ${parts.length} pieces</span>${marks}</span>`;
    }
    output.innerHTML = row('Baseline', baseline) + row('Optimized', optimized) + '<small>'+Math.round(100*(1-optimized.split(' ').length/baseline.split(' ').length))+'% fewer pieces in this example</small>';
  }
  select.onchange = render;
  render();
}
function thermal(el) {
  const trace=[36,39,37,40,43,45,46,43,42,40,41,44,47,48,46,44,41,39];
  el.innerHTML='<div class="trace">'+trace.map(v=>`<span title="${v} °C" style="height:${(v-30)*5}%"></span>`).join('')+
    [35,43,50].map(v=>`<small style="bottom:${(v-30)*5}%">${v}°</small>`).join('')+
    '</div><label>Threshold <input type="range" min="35" max="50" value="43"></label><output></output>';
  const slider=el.querySelector('input');
  slider.oninput=()=>{
    const t=slider.valueAsNumber;
    el.style.setProperty('--limit',(t-30)*5+'%');
    el.querySelectorAll('.trace span').forEach((s,i)=>s.classList.toggle('hot',trace[i]>=t));
    el.querySelector('output').textContent=t+' °C · '+trace.filter(v=>v>=t).length+' samples at or above threshold';
  };
  slider.oninput();
}

function rent(el) {
  const names=['Parking','Furnishing'];
  el.innerHTML=names.map((name,i)=>`<label><input type="checkbox" ${i?'':'checked'}> ${name}<span class="axis"><i></i></span><b></b></label>`).join('')+'<output></output>';
  el.onchange=()=>{
    let total=100;
    el.querySelectorAll('label').forEach((row,i)=>{
      const value=row.querySelector('input').checked?[8,15][i]:[-5,-10][i];
      total+=value;
      const bar=row.querySelector('i');
      bar.className=value<0?'negative':'';
      bar.style.width=Math.abs(value)*3+'%';
      row.querySelector('b').textContent=(value>0?'+':'')+value;
    });
    el.querySelector('output').textContent='Baseline 100 → Estimate '+total+' units';
  };
  el.onchange();
}

function react(el) {
  const lines=['Thought · Find the project files','Action · list_directory()','Observation · README.md, src/','Action · read_file("README.md")','Observation · Project overview loaded'];
  el.innerHTML='<div class="history" role="log"></div><button>Next step</button>';
  const button=el.querySelector('button'), history=el.querySelector('.history');
  button.onclick=()=>{
    if (history.children.length===lines.length) history.replaceChildren();
    const line=document.createElement('div');
    line.textContent=lines[history.children.length];
    history.append(line);
    button.textContent=history.children.length===lines.length?'Restart':'Next step';
  };
  button.click();
}

function graph(el) {
  const points={A:[14,50],B:[40,20],C:[40,80],D:[72,20],E:[86,80]};
  const edges=['AB','AC','BD','CD','CE'];
  const neighbors=id=>edges.filter(e=>e.includes(id)).map(e=>e.replace(id,''));
  el.innerHTML='<div class="graph"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"></svg></div><output></output>';
  const panel=el.querySelector('.graph');
  for (const [id,[x,y]] of Object.entries(points)) {
    const b=document.createElement('button');
    b.textContent=id;
    b.style.cssText=`left:${x}%;top:${y}%`;
    panel.append(b);
    b.onclick=()=>{
      const direct=neighbors(id);
      const recommended=[...new Set(direct.flatMap(neighbors))].filter(n=>n!==id&&!direct.includes(n));
      panel.querySelectorAll('button').forEach(btn=>btn.setAttribute('aria-pressed',btn===b));
      panel.querySelector('svg').innerHTML=edges.map(([a,c])=>{
        const type=[a,c].includes(id)?'direct':(direct.includes(a)&&recommended.includes(c))||(direct.includes(c)&&recommended.includes(a))?'hop':'';
        return `<line class="${type}" x1="${points[a][0]}" y1="${points[a][1]}" x2="${points[c][0]}" y2="${points[c][1]}"/>`;
      }).join('');
      el.querySelector('output').textContent='Direct: '+direct.join(', ')+' · Two-hop: '+recommended.join(', ');
    };
  }
  panel.querySelector('button').click();
}
