// Runs the analysis on SymbTr scores and reports how often it finds the right makam and the right perde.
// Usage: node tests/evaluate-symbtr.mjs <path to SymbTr/txt> [style] [limit per makam]
// SymbTr is not part of this repository (CC BY-NC-SA 4.0): git clone https://github.com/MTG/SymbTr
import fs from 'fs'
import path from 'path'
import { loadEngine } from './load-engine.mjs'
import { readSymbTr, toInput } from './symbtr-input.mjs'
import { isTest } from './build-templates.mjs'

const dir = process.argv[2]
const style = process.argv[3] || 'aeu'
const limit = Number(process.argv[4] || 1e9)
const split = process.argv[5] || 'test'
const { D, E, seyir } = loadEngine()
// SymbTr's makam names for the plugin's makams.
import { NAMES, idOfFile } from './symbtr-names.mjs'
// Makams whose profile comes from all their pieces (fewer than 12 in SymbTr) would be tested on pieces they learnt
// from: they are left out here and tested by evaluate-new-makams.mjs instead.
const small = new Set(Object.keys(D.MAKAM_PROFILES).filter(k => D.MAKAM_PROFILES[k].all))
const files = fs.readdirSync(dir).filter(f => idOfFile(f) && !small.has(idOfFile(f)) && (split === 'all' || (split === 'test') === isTest(f)))
const per = {}
let pieces = 0, right = 0, notes = 0, perdeRight = 0, family = 0
const confusions = {}
const t0 = Date.now()
const count = {}
for (const f of files) {
    const truthId = idOfFile(f)
    count[truthId] = (count[truthId] || 0) + 1
    if (count[truthId] > limit) continue
    const ev = readSymbTr(path.join(dir, f))
    if (!ev.length) continue
    const m = D.MAKAMS.find(x => x.id === truthId)
    const { input, truth } = toInput(ev, style, m.donanim, { title: '', composer: (f.split('--')[4] || '').replace('.txt', '').replace(/_/g, ' ') })
    const r = E.analyse(input, { seyirData: seyir })
    if (!r.ok) continue
    pieces++
    const ok = r.makam.id === truthId
    if (ok) right++
    if (r.makam.family === m.family && m.family !== 'other') family++
    else if (ok) family++
    per[truthId] = per[truthId] || { n: 0, ok: 0, notes: 0, perde: 0 }
    per[truthId].n++
    if (ok) per[truthId].ok++
    else confusions[truthId + '→' + r.makam.id] = (confusions[truthId + '→' + r.makam.id] || 0) + 1
    // Perdes, measured with the true makam so the two checks stay apart.
    const r2 = ok ? r : E.analyse(input, { makam: truthId, seyirData: seyir })
    r2.notes[0].forEach((ns, ci) => {
        if (!ns.length || truth[ci] === null) return
        notes++; per[truthId].notes++
        if (ns[0].abs === truth[ci]) { perdeRight++; per[truthId].perde++ }
    })
}
const pc = (a, b) => (b ? (100 * a / b).toFixed(1) : '-') + '%'
console.log(`style ${style}: ${pieces} pieces in the ${Object.keys(per).length} makams with 12 or more SymbTr pieces, makam right ${pc(right, pieces)}, family right ${pc(family, pieces)}, perde right ${pc(perdeRight, notes)} of ${notes} notes (${((Date.now() - t0) / 1000).toFixed(1)} s)`)
for (const [id, v] of Object.entries(per).sort((a, b) => b[1].n - a[1].n))
    console.log(`  ${id.padEnd(16)} n=${String(v.n).padStart(3)} makam ${pc(v.ok, v.n).padStart(6)}  perde ${pc(v.perde, v.notes).padStart(6)}`)
console.log('  most common mix-ups:', Object.entries(confusions).sort((a, b) => b[1] - a[1]).slice(0, 14).map(([k, v]) => `${k} ${v}`).join(', '))
