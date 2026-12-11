// Prints a SymbTr score as the QML harness's stand-in score data. Usage: node dump-symbtr-score.mjs <txt> <style>
import { readSymbTr, toInput } from './symbtr-input.mjs'
import { loadEngine } from './load-engine.mjs'
const [file, style = 'aeu', copiesArg = '1'] = process.argv.slice(2)
const copies = Math.max(1, Math.min(4, Number(copiesArg) || 1))
const f = file.split('/').pop().replace('.txt', '').split('--')
const { D } = loadEngine()
const m = D.MAKAMS.find(x => x.id === f[0]) || D.MAKAMS.find(x => f[0].startsWith(x.id)) || { donanim: {} }
const { input } = toInput(readSymbTr(file), style, m.donanim, {})
const cap = s => s.replace(/\b\w/g, c => c.toUpperCase())
const title = f[3].replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())
console.log(JSON.stringify({
    // As a typical score: the makam and form in the subtitle ("Rast Şarkı"), the composer under it.
    meta: { title, subtitle: cap(f[0].replace(/_/g, ' ')) + ' ' + cap(f[1].replace(/_/g, ' ')),
            composer: cap((f[4] || '').replace(/_/g, ' ')), fileName: f.join('--') },
    measures: input.measures,
    // More staves (a choir or an ensemble): the same melody, every second staff an octave lower.
    staves: Array.from({ length: copies }, (_, i) => ({ keySig: { key: 0, custom: style === 'donanim' },
        voices: [{ chords: input.tracks[0].chords.map(ch => ({ tick: ch.tick, dur: ch.dur,
            notes: ch.notes.map(n => Object.assign({}, n, { pitch: n.pitch - (i % 2 ? 12 : 0) })) })) }] })),
    texts: []
}))
