// Analyses one SymbTr score and prints what the window would say. Usage: node tests/try-one.mjs <file> [style] [json options]
import { loadEngine } from './load-engine.mjs'
import { readSymbTr, toInput } from './symbtr-input.mjs'
const [file, style = 'aeu', opt = '{}'] = process.argv.slice(2)
const { D, E, seyir } = loadEngine()
const f = file.split('/').pop().replace('.txt', '').split('--')
const meta = { title: f[3].replace(/_/g, ' '), subtitle: f[0] + ' ' + f[1], composer: f[4].replace(/_/g, ' ') }
const m = D.MAKAMS.find(x => x.id === f[0]) || { donanim: {} }
const { input } = toInput(readSymbTr(file), style, m.donanim, meta)
const r = E.analyse(input, Object.assign({ seyirData: seyir }, JSON.parse(opt)))
const { notes, ...rest } = r
console.log(JSON.stringify(rest, null, 1).slice(0, 2600))
const seen = {}
notes[0].forEach((ns, ci) => ns.forEach((n, ni) => { const ch = input.tracks[0].chords[ci], x = ch.notes[ni]; const k = n.perde + ' ' + x.acc + ' ' + n.tuning + ' ' + n.cesni; if (!seen[k]) { seen[k] = 1 } }))
console.log(Object.keys(seen).sort().join('\n'))
