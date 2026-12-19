import {startSwarm} from './swarm.js';
import {mountProjects} from './projects.js';

const paths={
  terminal:'M4 5l7 7-7 7m9 0h8', command:'M9 9H6a3 3 0 1 1 3-3v12a3 3 0 1 1-3-3h12a3 3 0 1 1-3 3V6a3 3 0 1 1 3 3Z',
  pin:'M20 10q0 5-8 12-8-7-8-12a8 8 0 1 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  down:'M12 3v17m-7-7 7 7 7-7',external:'M5 19 19 5M6 5h13v13',right:'M9 6l6 6-6 6',
  github:'M9 22v-4q-5 1-6-3m12 7v-4q0-2-1-2.4c7-.8 9-7 5-11L18.7 2 15 3.6a13 13 0 0 0-6 0L5.3 2 5 4.6c-4 4-2 10.2 5 11Q9 16 9 18',
  activity:'M1 12h5l4-10 4 20 4-10h5', pointer:'M4 3l6 18 3-8 8-3Z',
  grid:'M3 3h18v18H3ZM9 3v18m6 0V3M3 9h18M3 15h18',pause:'M8 5v14m8 0V5',play:'M6 4l13 8-13 8Z',
  Swarm:'M2 12l10-5 10 5-10 5ZM2 7l10-5 10 5M2 17l10 5 10-5',
  Type:'M3 6V3h18v3M12 3v18m-5 0h10',Phone:'M5 4q0-2 2-2h10q2 0 2 2v16q0 2-2 2H7q-2 0-2-2ZM11 18h2',
  House:'M2 11l10-9 10 9M5 9v12h5v-7h4v7h5V9',Graph:'M9 3h6v6H9ZM2 16h6v6H2Zm14 0h6v6h-6ZM12 9v4M5 16v-3h14v3'
};
function icon(name) {
  return `<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${paths[name]}"/></svg>`;
}
document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon));
startSwarm(icon);
mountProjects(icon);

const dialog=document.querySelector('dialog'), search=dialog.querySelector('input');
const results=document.querySelector('#results'), notice=document.querySelector('#notice');
if(/Mac/.test(navigator.platform)) document.querySelector('kbd').textContent='⌘ K';
let timeout;
async function copy(id) {
  const link=document.getElementById(id).href.replace(/^mailto:/,'');
  try {
    await navigator.clipboard.writeText(link);
    notice.textContent='Copied '+link;
    clearTimeout(timeout); timeout=setTimeout(()=>notice.textContent='',2800);
  } catch { window.prompt('Copy this link',link); }
}
const commands=[
  ...['Home','Projects','About','Contact'].map(name=>['Go to '+name,()=>location.hash=name.toLowerCase()]),
  ['Toggle spatial grid',()=>document.querySelector('#grid').click()],
  ['Pause / resume swarm',()=>document.querySelector('#pause').click()],
  ...['GitHub','LinkedIn','Email'].map(name=>['Copy '+name,()=>copy(name.toLowerCase())])
];
function filter() {
  results.replaceChildren();
  for(const [name,run] of commands) {
    if(!name.toLowerCase().includes(search.value.trim().toLowerCase())) continue;
    const b=document.createElement('button');
    b.textContent=name; b.onclick=()=>{dialog.close();run();}; results.append(b);
  }
  if(!results.children.length) results.textContent='No matching commands';
}
function openPalette() {search.value=''; filter(); dialog.showModal(); search.focus();}
document.querySelector('#commands').onclick=openPalette;
document.querySelector('#close').onclick=()=>dialog.close();
search.oninput=filter;
document.addEventListener('keydown',e=>{
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k') {
    e.preventDefault(); return dialog.open?dialog.close():openPalette();
  }
  if(!dialog.open) return;
  if(e.key==='Escape') {e.preventDefault();dialog.close();}
  if(e.key==='Enter' && e.target===search) results.firstElementChild?.click();
  if(['ArrowDown','ArrowUp'].includes(e.key)) {
    e.preventDefault();
    const items=[search,...results.children], i=items.indexOf(e.target);
    items[(i+(e.key==='ArrowDown'?1:-1)+items.length)%items.length].focus();
  }
});
