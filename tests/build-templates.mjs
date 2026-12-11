// Builds each makam's pitch and phrase-ending profile from SymbTr's dev split (composers whose hashed name falls in
// the first 70%), for makam-theory-data.js. The test split is left for evaluate-symbtr.mjs.
// Usage: node tests/build-templates.mjs <SymbTr/txt>  (prints the JavaScript to paste)
import fs from 'fs'
import path from 'path'
import crypto from 'crypto'
import { loadEngine } from './load-engine.mjs'
import { readSymbTr, toInput } from './symbtr-input.mjs'
export function isTest(file) {
    const composer = (file.split('--')[4] || file).replace('.txt', '')
    return crypto.createHash('sha256').update('makam-tuning:' + composer).digest()[0] < 77
}
import { NAMES, idOfFile } from './symbtr-names.mjs'
// A makam with fewer pieces than this in all of SymbTr gets its profile from all of them: a dev-only profile would be
// empty or rest on one piece. Its own pieces are then in-sample, so evaluate-symbtr.mjs reports it apart, and
// evaluate-new-makams.mjs checks it piece by piece with that piece left out of its profile.
export const SMALL = 12
export function filesOf(dir, id) {
    return fs.readdirSync(dir).filter(f => idOfFile(f) === id)
}
export function usesAll(dir, id) { return filesOf(dir, id).length < SMALL }
// The pitch and phrase-ending profile of a set of SymbTr files, relative to each piece's last note.
export function profileOf(dir, files, E) {
    const pcs = {}, ends = {}
    let np = 0
    for (const f of files) {
        const ev = readSymbTr(path.join(dir, f))
        const { input, truth } = toInput(ev, 'aeu', {}, {})
        const tr = input.tracks[0]
        const notes = tr.chords.map((c, i) => ({ c, t: truth[i] })).filter(x => x.t !== null)
        if (!notes.length) continue
        np++
        const kar = notes[notes.length - 1].t
        const h = {}, e = {}
        let tot = 0
        notes.forEach(x => { const r = ((x.t - kar) % 53 + 53) % 53; h[r] = (h[r] || 0) + x.c.dur; tot += x.c.dur })
        for (const r in h) pcs[r] = (pcs[r] || 0) + h[r] / tot
        const ph = E.phrases(tr, input.measures)
        ph.forEach(p => { const t = truth[p[p.length - 1]]; if (t !== null) { const r = ((t - kar) % 53 + 53) % 53; e[r] = (e[r] || 0) + 1 / ph.length } })
        for (const r in e) ends[r] = (ends[r] || 0) + e[r]
    }
    const norm = (o, n) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, Math.round(1000 * v / n) / 1000]).filter(([k, v]) => v >= 0.004))
    return { n: np, pcs: norm(pcs, np), ends: norm(ends, np) }
}
if (process.argv[1].endsWith('build-templates.mjs')) {
    const dir = process.argv[2]
    const { E } = loadEngine()
    const out = {}
    for (const id of Object.keys(NAMES)) {
        const all = filesOf(dir, id)
        const files = all.length < SMALL ? all : all.filter(f => !isTest(f))
        const prof = profileOf(dir, files, E)
        if (!prof.n) continue
        if (all.length < SMALL) prof.all = 1
        out[id] = prof
    }
    console.log('var MAKAM_PROFILES = ' + JSON.stringify(out).replace(/"(\w+)":/g, '$1:').replace(/\{(\d)/g, '{ $1'))
}
