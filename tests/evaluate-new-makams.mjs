// Tests the makams that have fewer than 12 SymbTr pieces (profile from all of them, all: 1): each piece is analysed
// with that piece left out of its makam's profile. Also runs the usual held-out test split for the other makams, so
// the report shows whether the small makams take pieces that belong to others.
// Usage: node tests/evaluate-new-makams.mjs <SymbTr/txt> [mode]
//   mode "shipped" (default): auto: false makams take part only when named, as in the plugin;
//   mode "all-auto": every makam takes part (to decide which ones can be found on their own);
//   mode "none": the small makams added in December 2026 from Özkan take no part (the baseline).
import fs from 'fs'
import path from 'path'
import { loadEngine } from './load-engine.mjs'
import { readSymbTr, toInput } from './symbtr-input.mjs'
import { isTest, profileOf, filesOf } from './build-templates.mjs'
import { idOfFile } from './symbtr-names.mjs'
import { periodOfFile } from './build-period-prior.mjs'

const dir = process.argv[2]
const mode = process.argv[3] || 'shipped'
const { D, E, seyir } = loadEngine()
const firstNew = D.MAKAMS.findIndex(m => m.id === 'hisar')
const NEW = new Set(D.MAKAMS.slice(firstNew).map(m => m.id))
if (mode === 'all-auto') D.MAKAMS.forEach(m => { delete m.auto })
if (mode === 'none') D.MAKAMS.forEach(m => { if (NEW.has(m.id)) m.auto = false })
const small = new Set(Object.keys(D.MAKAM_PROFILES).filter(k => D.MAKAM_PROFILES[k].all))
const t0 = Date.now()
function run(f, truthId) {
    const m = D.MAKAMS.find(x => x.id === truthId)
    const ev = readSymbTr(path.join(dir, f))
    if (!ev.length) return null
    const { input, truth } = toInput(ev, 'aeu', m.donanim, { title: '', composer: (f.split('--')[4] || '').replace('.txt', '').replace(/_/g, ' ') })
    const r = E.analyse(input, { seyirData: seyir })
    if (!r.ok) return null
    const r2 = r.makam.id === truthId ? r : E.analyse(input, { makam: truthId, seyirData: seyir })
    let notes = 0, right = 0
    r2.notes[0].forEach((ns, ci) => { if (!ns.length || truth[ci] === null) return; notes++; if (ns[0].abs === truth[ci]) right++ })
    return { got: r.makam.id, gotFamily: r.makam.family, notes, right }
}
const all = fs.readdirSync(dir).filter(f => idOfFile(f))
// 1. The other makams: the held-out test split, as in evaluate-symbtr.mjs.
let n1 = 0, ok1 = 0
const stolen = {}, lost = {}
for (const f of all) {
    const id = idOfFile(f)
    if (small.has(id) || !isTest(f)) continue
    const r = run(f, id)
    if (!r) continue
    n1++
    if (r.got === id) ok1++
    else { lost[id] = (lost[id] || 0) + 1; if (small.has(r.got)) stolen[r.got] = (stolen[r.got] || 0) + 1 }
}
// 2. The small makams, one piece left out at a time.
const per = {}
for (const id of [...small]) {
    const files = filesOf(dir, id)
    const keep = D.MAKAM_PROFILES[id]
    for (const f of files) {
        const p = profileOf(dir, files.filter(x => x !== f), E)
        // A development piece also counts in its makam's period prior: take it out while it is tested.
        const per0 = !isTest(f) ? periodOfFile(E, f) : null
        if (per0 && D.MAKAM_PERIODS[per0] && D.MAKAM_PERIODS[per0][id]) { D.MAKAM_PERIODS[per0][id]--; E.periodPriorCache = {} }
        if (p.n) D.MAKAM_PROFILES[id] = p
        else delete D.MAKAM_PROFILES[id]
        const r = run(f, id)
        D.MAKAM_PROFILES[id] = keep
        if (per0 && D.MAKAM_PERIODS[per0]) { D.MAKAM_PERIODS[per0][id] = (D.MAKAM_PERIODS[per0][id] || 0) + 1; E.periodPriorCache = {} }
        if (!r) continue
        const q = per[id] = per[id] || { n: 0, ok: 0, notes: 0, right: 0, got: {} }
        q.n++; q.notes += r.notes; q.right += r.right
        if (r.got === id) q.ok++
        else { q.got[r.got] = (q.got[r.got] || 0) + 1; if (small.has(r.got)) stolen[r.got] = (stolen[r.got] || 0) + 1 }
    }
}
const pc = (a, b) => (b ? (100 * a / b).toFixed(1) : '-') + '%'
console.log(`mode ${mode}: larger makams (test split) ${n1} pieces, makam right ${pc(ok1, n1)}  (${((Date.now() - t0) / 1000).toFixed(0)} s)`)
console.log('  larger makams\' pieces lost to a small makam:', JSON.stringify(stolen))
console.log('  small makams, piece left out of its profile:')
let sn = 0, sok = 0
for (const [id, q] of Object.entries(per).sort((a, b) => b[1].n - a[1].n)) {
    sn += q.n; sok += q.ok
    const auto = D.MAKAMS.find(m => m.id === id).auto === false ? ' (named only)' : ''
    console.log(`    ${id.padEnd(20)} n=${String(q.n).padStart(2)} right ${String(q.ok).padStart(2)}  perde ${pc(q.right, q.notes).padStart(6)}  taken by others ${String(stolen[id] || 0).padStart(2)}${auto}  ${Object.entries(q.got).map(([k, v]) => k + ' ' + v).join(', ')}`)
}
console.log(`  small makams in all: ${sn} pieces, ${pc(sok, sn)} right`)
