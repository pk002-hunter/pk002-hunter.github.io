export const backend=document.querySelector('meta[name="portfolio-api"]')?.content;

// Each panel owns its request sequence. Only the newest input may render.
export function requestFor(el) {
  let current;
  return async (name,input,render)=>{
    current?.abort();
    const controller=current=new AbortController();
    const output=el.querySelector('output');
    output.textContent='Computing…';
    const timer=setTimeout(()=>controller.abort(),8000);
    try {
      const response=await fetch('./api/'+name,{
        method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify(input),signal:controller.signal
      });
      if (!response.ok) throw new Error();
      const result=await response.json();
      if (controller===current && el.isConnected) render(result);
    } catch {
      if (controller===current) output.textContent='Server unavailable. Change the input to retry.';
    } finally {
      clearTimeout(timer);
    }
  };
}

export function brain(el) {
  const request=requestFor(el);
  const names=['Left trail','Center trail','Right trail','Distance','Angle'];
  el.innerHTML=names.map((name,i)=>
    '<label>'+name+' <input type="range" min="'+(i===4?-1:0)+'" max="1" step="0.01" value="'+(i===3?0.5:0)+'"><b></b></label>'
  ).join('')+'<label><input type="checkbox"> Carrying food</label><output></output>';
  const sliders=[...el.querySelectorAll('input[type=range]')];
  el.oninput=()=>{
    const sensors=sliders.map(slider=>{
      slider.nextElementSibling.textContent=slider.valueAsNumber.toFixed(2);
      return slider.valueAsNumber;
    });
    sensors.push(+el.querySelector('input[type=checkbox]').checked);
    request('swarm',{sensors},({generation,outputs})=>{
      const actions=['Steer','Throttle','Food signal','Home signal'];
      el.querySelector('output').textContent='Generation '+generation+' · '+
        outputs.map((v,i)=>actions[i]+' '+v.toFixed(3)).join(' · ');
    });
  };
  el.oninput();
}

export function lookup(el) {
  const request=requestFor(el);
  el.innerHTML='<label>Find in public source <input type="search" value="train" required maxlength="40" pattern="[a-zA-Z0-9_]+"></label><button>Search files</button><output></output>';
  const input=el.querySelector('input');
  const button=el.querySelector('button');
  input.onkeydown=e=>{if (e.key==='Enter') button.click();};
  button.onclick=()=>{
    if (!input.reportValidity()) return;
    request('agent',{query:input.value},({files,file,line,match})=>{
      el.querySelector('output').textContent='Listed '+files.length+' scripts → '+
        (file?'Read '+file+' at line '+line+' → '+match:'No match');
    });
  };
  button.click();
}
