# Multilingual BPE tokenizer

Run `node --test tokenizer.test.mjs` with Node 22+ from the repository root.
For the live inspector, run `python -m http.server 8127 --bind 127.0.0.1 --directory prototype` and choose BPE Tokenizer under Projects.

## Train and reuse a vocabulary

Run this in a Node REPL from the root.

```js
const {train, tokenizer} = await import('./prototype/src/bpe.mjs')
const {corpus} = await import('./prototype/src/corpus.mjs')
const fs = await import('node:fs/promises')
const rules = train(corpus, 128)
await fs.writeFile('merges.json', JSON.stringify(rules), {flag:'wx'})
const model = tokenizer(JSON.parse(await fs.readFile('merges.json', 'utf8')))
const ids = model.encode('नमस्ते मित्र 🌏')
console.log(ids, model.decode(ids))
```

Replace corpus with an array of your own short training strings. Keep evaluation examples separate. Load only trusted merge files. The trainer rescans the corpus on each iteration and is intended for small experiments.

## Reading the result

IDs 0–255 are UTF-8 bytes. Each new ID represents the most frequent adjacent pair seen at least twice within documents, breaking ties by first appearance. Replacements proceed left to right without overlap. Encoding replays the learned rules in order. Decoding joins bytes before interpreting UTF-8, so even an unseen character can round-trip across token boundaries. No normalization, special tokens or whitespace splitting are applied.

The inspector limits input to 512 UTF-16 code units. It shows hexadecimal labels when a token cannot be decoded on its own. Byte counts measure the input size, not a competing tokenizer. The tests check exact reconstruction on eight short examples outside the training corpus. They do not establish performance on a language or benchmark. Token IDs belong to this vocabulary and cannot be substituted for those expected by a pretrained model.
