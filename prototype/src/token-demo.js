import {train, tokenizer} from './bpe.mjs';
import {corpus} from './corpus.mjs';

let model;
export function tokens(el) {
  model ??= tokenizer(train(corpus));
  el.innerHTML = `
    <div class="actions"><button lang="hi">नमस्ते दुनिया</button><button>tokenization</button><button>read_file()</button></div>
    <label for="source-text">Your text</label>
    <textarea id="source-text" rows="2" maxlength="512" dir="auto" spellcheck="false"></textarea>
    <output for="source-text"></output>
    <div class="pieces"></div>
    <small>Token above · ID below · ␣ space · 0x partial UTF-8 bytes</small>`;
  const input=el.querySelector('textarea');
  const pieces=el.querySelector('.pieces');
  const status=el.querySelector('output');
  function render() {
    const text=input.value;
    pieces.replaceChildren();
    if (!text.isWellFormed()) {
      status.textContent='Incomplete Unicode character';
      return;
    }
    const ids=model.encode(text);
    const count=new TextEncoder().encode(text).length;
    status.textContent=count+' bytes · '+ids.length+' tokens · '+
      (model.decode(ids)===text?'Exact reconstruction':'Reconstruction failed');
    for (const id of ids) {
      const chip=document.createElement('mark');
      const number=document.createElement('small');
      number.textContent=id;
      chip.append(model.label(id),number);
      pieces.append(chip);
    }
  }
  input.oninput=render;
  for (const button of el.querySelectorAll('button')) {
    button.onclick=()=>{
      input.value=button.textContent;
      render();
    };
  }
  el.querySelector('button').click();
}
