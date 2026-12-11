// Which perdes a SymbTr makam's pieces use, in shares of note time, with the last note (the karar) marked.
// Usage: node tests/makam-usage.mjs <SymbTr/txt> <symbtr name> [...more names]
import fs from 'fs'
import path from 'path'
import { loadEngine } from './load-engine.mjs'
import { readSymbTr, toInput } from './symbtr-input.mjs'
const dir = process.argv[2]
const { D, E } = loadEngine()
for (const s of process.argv.slice(3)) {
    const files = fs.readdirSync(dir).filter(f => f.split('--')[0] === s)
    const h = {}, karars = {}, firsts = {}
    let tot = 0
    for (const f of files) {
        const { input, truth } = toInput(readSymbTr(path.join(dir, f)), 'aeu', {}, {})
        const tr = input.tracks[0]
        const ns = tr.chords.map((c, i) => ({ c, t: truth[i] })).filter(x => x.t !== null)
        if (!ns.length) continue
        let pt = 0
        const hp = {}
        ns.forEach(x => { hp[x.t] = (hp[x.t] || 0) + x.c.dur; pt += x.c.dur })
        for (const k in hp) h[k] = (h[k] || 0) + hp[k] / pt / files.length
        const k = ns[ns.length - 1].t
        karars[E.perdeName ? E.perdeName(k) : k] = (karars[E.perdeName ? E.perdeName(k) : k] || 0) + 1
        const fi = E.perdeName ? E.perdeName(ns[0].t) : ns[0].t
        firsts[fi] = (firsts[fi] || 0) + 1
    }
    const list = Object.entries(h).sort((a, b) => a[0] - b[0]).filter(([k, v]) => v >= 0.003)
        .map(([k, v]) => `${E.perdeName ? E.perdeName(+k) : k}(${k}) ${(100 * v).toFixed(1)}`)
    console.log(`${s} (${files.length}): ends ${JSON.stringify(karars)} starts ${JSON.stringify(firsts)}\n   ${list.join(' · ')}`)
}
