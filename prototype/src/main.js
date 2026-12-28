import {startSwarm} from './swarm.js';
import {mountProjects} from './projects.js';
import {mountMotherboard} from './motherboard.js';

const paths={
  terminal:'M4 5l7 7-7 7m9 0h8', command:'M9 9H6a3 3 0 1 1 3-3v12a3 3 0 1 1-3-3h12a3 3 0 1 1-3 3V6a3 3 0 1 1 3 3Z',
  pin:'M20 10q0 5-8 12-8-7-8-12a8 8 0 1 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  down:'M12 3v17m-7-7 7 7 7-7',external:'M5 19 19 5M6 5h13v13',right:'M9 6l6 6-6 6',
  github:'M9 22v-4q-5 1-6-3m12 7v-4q0-2-1-2.4c7-.8 9-7 5-11L18.7 2 15 3.6a13 13 0 0 0-6 0L5.3 2 5 4.6c-4 4-2 10.2 5 11Q9 16 9 18',
  activity:'M1 12h5l4-10 4 20 4-10h5', pointer:'M4 3l6 18 3-8 8-3Z',
  cpu:'M9 9h6v6H9ZM4 9h2m-2 6h2m12-6h2m-2 6h2M9 4v2m6-2v2M9 18v2m6-2v2M6 6h12v12H6Z',
  grid:'M3 3h18v18H3ZM9 3v18m6 0V3M3 9h18M3 15h18',pause:'M8 5v14m8 0V5',play:'M6 4l13 8-13 8Z',
  Swarm:'M2 12l10-5 10 5-10 5ZM2 7l10-5 10 5M2 17l10 5 10-5',
  Type:'M3 6V3h18v3M12 3v18m-5 0h10',Phone:'M5 4q0-2 2-2h10q2 0 2 2v16q0 2-2 2H7q-2 0-2-2ZM11 18h2',
  House:'M2 11l10-9 10 9M5 9v12h5v-7h4v7h5V9',Graph:'M9 3h6v6H9ZM2 16h6v6H2Zm14 0h6v6h-6ZM12 9v4M5 16v-3h14v3'
};
function icon(name) {
  return `<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${paths[name]}"/></svg>`;
}
document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon));
const board=mountMotherboard(document.querySelector('#board-stage'));
startSwarm(icon);
mountProjects(icon);

const $ = selector => document.querySelector(selector);
const heroTitle = $('#hero-title');
function fitHeroTitle() {
  if (!heroTitle) return;
  if (innerWidth <= 760) {
    heroTitle.style.fontSize = '';
    return;
  }
  heroTitle.style.fontSize = '100px';
  const measured = heroTitle.getBoundingClientRect().width;
  if (measured > 0) {
    const targetW = innerWidth * 0.955;
    const fitted = Math.max(40, Math.min(260, (100 * targetW) / measured));
    heroTitle.style.fontSize = `${fitted.toFixed(1)}px`;
  }
}
if (document.fonts?.ready) document.fonts.ready.then(fitHeroTitle);
addEventListener('resize', fitHeroTitle);
fitHeroTitle();
const skills = {
  Languages: ['Python','C++17','Java','JavaScript','SQL'],
  'Systems & Backend': ['Flask','Dash','REST APIs','SQLite3 (WAL)','CMake','Linux/Bash','systemd','ADB'],
  'AI & Data': ['PyTorch','TensorFlow','Scikit-Learn','XGBoost','SHAP','Transformers','LLMs','ReAct Agents (google-genai)','Pandas','NetworkX'],
  'Core CS': ['Data Structures & Algorithms','Object-Oriented Programming','System Design','DBMS']
};
for (const [title,items] of Object.entries(skills)) {
  $('#skills').insertAdjacentHTML('beforeend', '<h3>'+title+'</h3><div class="chips">'+items.map(s=>'<span>'+s+'</span>').join('')+'</div>');
}
const sectionIds = ['#home', '#projects', '#lab', '#about', '#skills', '#contact'];
const sectionNames = ['INTRO', 'PROJECTS', 'LAB', 'ABOUT', 'SKILLS', 'CONTACT'];
const secNum = $('#sec-num'), secName = $('#sec-name'), secFill = $('#sec-fill');
function updateNav() {
  const bottom = scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
  let activeIdx = 0;
  for (let i = 0; i < sectionIds.length; i++) {
    const el = $(sectionIds[i]);
    if (el && el.getBoundingClientRect().top <= innerHeight * 0.45) activeIdx = i;
  }
  if (bottom) activeIdx = sectionIds.length - 1;
  if (secNum) secNum.textContent = `0${activeIdx + 1} / 0${sectionIds.length}`;
  if (secName) secName.textContent = sectionNames[activeIdx];
  if (secFill) secFill.style.width = `${((activeIdx + 1) / sectionIds.length) * 100}%`;
}
addEventListener('scroll',updateNav,{passive:true});
addEventListener('resize',updateNav);
addEventListener('hashchange',updateNav);
updateNav();

const dialog=$('dialog'), search=$('.search input'), results=$('#results');
const kbdEl = $('kbd');
if (kbdEl && /Mac/.test(navigator.platform)) kbdEl.textContent='⌘ K';
let timeout;
async function copy(a) {
  try {
    await navigator.clipboard.writeText(a.href.replace(/^mailto:/,''));
    $('#notice').textContent='Copied to clipboard';
  } catch {
    window.prompt('Copy this value',a.href.replace(/^mailto:/,''));
  }
  clearTimeout(timeout);
  timeout=setTimeout(()=>$('#notice').textContent='',2600);
}
$('#contacts').prepend($('#github').cloneNode(true));
$('#contacts a').removeAttribute('id');
const links=[...document.querySelectorAll('#contacts a')];
for (const a of links) {
  const row=document.createElement('div');
  const button=document.createElement('button');
  button.textContent='Copy';
  button.setAttribute('aria-label','Copy '+a.textContent);
  button.onclick=()=>copy(a);
  a.replaceWith(row);
  row.append(a,button);
}
const groups={
  Navigation:['Home','Projects','Lab','About','Skills','Contact'].map(name=>[name,()=>location.hash=name.toLowerCase()]),
  ...(board?{'3D Motherboard':[
    ['Explode / assemble board',()=>board.toggleExplode()],
    ['Standard view',()=>board.setMode(0)],
    ['X-Ray view (illustrative)',()=>board.setMode(1)],
    ['Thermal view (illustrative)',()=>board.setMode(2)],
    ['Zoom in (+)',()=>board.zoomIn()],
    ['Zoom out (−)',()=>board.zoomOut()],
    ['Reset 3D camera',()=>board.reset()]
  ]}:{}),
  Projects:[...document.querySelectorAll('#catalog button')].map(b=>[b.title,()=>{
    b.click();
    $('#projects').scrollIntoView();
    b.focus({preventScroll:true});
  }]),
  Simulation:[['Toggle spatial grid','#grid'],['Pause / resume swarm','#pause']].map(([label,id])=>[label,()=>{
    $(id).click();
    $('#lab .console').scrollIntoView({block:'center'});
  }]),
  'Copy links':links.map(a=>[a.id==='email'?'Copy email address':'Copy '+a.textContent,()=>copy(a)])
};
let options, current;
function highlight(index) {
  if (!options.length) return;
  current=(index+options.length)%options.length;
  options.forEach((el,i)=>el.setAttribute('aria-selected',i===current));
  search.setAttribute('aria-activedescendant',options[current].id);
  options[current].scrollIntoView({block:'nearest'});
}
function filter() {
  results.replaceChildren();
  search.removeAttribute('aria-activedescendant');
  options=[];
  for (const [group,items] of Object.entries(groups)) {
    const matches=items.filter(([label])=>(group+' '+label).toLowerCase().includes(search.value.trim().toLowerCase()));
    if (!matches.length) continue;
    const section=document.createElement('div');
    section.setAttribute('role','group');
    section.setAttribute('aria-label',group);
    section.innerHTML='<small>'+group+'</small>';
    results.append(section);
    for (const [name,run] of matches) {
      const item=document.createElement('div'), index=options.length;
      item.id='option-'+index;
      item.setAttribute('role','option');
      item.textContent=name;
      item.onpointermove=()=>highlight(index);
      item.onclick=()=>{dialog.close();run();};
      section.append(item);
      options.push(item);
    }
  }
  if (!options.length) results.textContent='No matching commands';
  highlight(0);
}
search.oninput=filter;
search.onkeydown=e=>{
  if (['ArrowDown','ArrowUp'].includes(e.key)) {
    e.preventDefault();
    highlight(current+(e.key==='ArrowDown'?1:-1));
  } else if (e.key==='Enter') options[current]?.click();
};
$('#close').onclick=()=>dialog.close();
$('#commands').onclick=()=>{
  search.value='';
  dialog.showModal();
  search.focus();
  results.scrollTop=0;
  filter();
};
document.addEventListener('keydown',e=>{
  if ((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k') {
    e.preventDefault();
    if (dialog.open) dialog.close();
    else $('#commands').click();
  }
});
