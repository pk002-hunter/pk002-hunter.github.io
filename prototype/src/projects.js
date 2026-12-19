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

export function mountProjects(icon) {
  const list = document.querySelector('#catalog');
  const detail = document.querySelector('#detail');
  const stacked = matchMedia('(max-width: 760px)');
  let selected;

  function positionDetail() {
    const focused = detail.contains(document.activeElement) && document.activeElement;
    if (stacked.matches) selected.after(detail);
    else list.after(detail);
    if (focused) focused.focus({preventScroll: true});
  }

  projects.forEach(([symbol,name,date,stack,description,title,mount],i)=>{
    const button=document.createElement('button');
    button.setAttribute('aria-controls', detail.id);
    button.setAttribute('aria-pressed', 'false');
    button.innerHTML=icon(symbol)+'<span>'+name+'</span>'+icon('right');
    list.append(button);
    function selectProject() {
      if (selected === button) return;
      selected?.setAttribute('aria-pressed', 'false');
      selected = button;
      button.setAttribute('aria-pressed', 'true');
      detail.innerHTML=`<div class="meta micro">Project / 0${i+1}<time>${date}</time></div>
        <h3 id="project-title">${name}</h3><div class="stack">${stack}</div><p>${description}</p>
        <div class="demo"><div class="meta"><strong>${title}</strong><small>Demo</small></div><div id="instrument"></div></div>`;
      mount(detail.querySelector('#instrument'));
      if (stacked.matches) positionDetail();
    }
    button.onclick = () => {
      selectProject();
      // Moving the previous panel can shift the new selection above the viewport.
      if (stacked.matches) button.scrollIntoView({block: 'start'});
    };
    if (i === 0) selectProject();
  });
  stacked.addEventListener('change', positionDetail);
}
function checkpoint(el) {
  el.innerHTML='<div class="steps">'+'<span></span>'.repeat(5)+'</div><output></output><div class="tools"><button>Advance generation</button><button>Checkpoint</button></div>';
  let n=0;
  const [advance,save]=el.querySelectorAll('button'), out=el.querySelector('output');
  function render() {
    el.querySelectorAll('.steps span').forEach((s,i)=>s.classList.toggle('on',i<((n-1)%5)+1));
    out.textContent='Generation '+n+' · '+(n && n%5===0?'WAL batch committed':n%5+' / 5 pending');
  }
  advance.onclick=()=>{n++;render();};
  save.onclick=()=>{out.textContent='Gen '+n+' · checkpoint.tmp → fsync → rename → checkpoint.dat';};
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
    output.innerHTML = row('Baseline', baseline) + row('Optimized', optimized);
  }
  select.onchange = render;
  render();
}
function thermal(el) {
  const trace=[36,39,37,40,43,45,46,43,42,40,41,44,47,48,46,44,41,39];
  el.innerHTML='<div class="trace">'+trace.map(v=>`<span style="height:${(v-30)*5}%"></span>`).join('')+'</div><label>Threshold <input type="range" min="35" max="50" value="43"></label><output></output>';
  const slider=el.querySelector('input');
  slider.oninput=()=>{
    el.querySelectorAll('.trace span').forEach((s,i)=>s.classList.toggle('on',trace[i]>=slider.valueAsNumber));
    el.querySelector('output').textContent=slider.value+' °C · '+trace.filter(v=>v>=slider.valueAsNumber).length+' samples at or above threshold';
  };
  slider.oninput();
}
function rent(el) {
  el.innerHTML=['Parking','Furnishing'].map((name,i)=>`<label>${name}<input type="range" min="-10" max="10" value="${i?-2:5}"><b></b></label>`).join('')+'<output></output>';
  el.oninput=()=>{
    let sum=0;
    for(const input of el.querySelectorAll('input')) {
      sum+=input.valueAsNumber;
      input.nextElementSibling.textContent=input.value;
    }
    el.querySelector('output').textContent='Change from baseline = '+(sum>0?'+':'')+sum;
  };
  el.oninput();
}
function react(el) {
  const states=['Thought → Find the available files','Action → list_directory(".")','Observation → notes.txt','Action → read_file("notes.txt")','Observation → “Hello, world!”'];
  el.innerHTML='<output></output><button>Next step</button>';
  let index=0;
  const button=el.querySelector('button');
  function render(){
    el.querySelector('output').textContent=states[index];
    button.textContent=index===states.length-1?'Restart':'Next step';
  }
  button.onclick=()=>{index=(index+1)%states.length;render();}; render();
}
function graph(el) {
  const edges={A:'BC',B:'AD',C:'ADE',D:'BC',E:'C'};
  el.innerHTML='<div class="tools">'+Object.keys(edges).map(k=>'<button>'+k+'</button>').join('')+'</div><output></output>';
  for(const button of el.querySelectorAll('button')) button.onclick=()=>{
    const node=button.textContent, direct=edges[node];
    const two=[...new Set([...direct].flatMap(n=>[...edges[n]]))].filter(n=>n!==node&&!direct.includes(n));
    for(const b of el.querySelectorAll('button')) b.setAttribute('aria-pressed',b===button);
    el.querySelector('output').textContent='Neighbors: '+[...direct].join(', ')+' · Two hops: '+two.join(', ');
  };
  el.querySelector('button').click();
}
