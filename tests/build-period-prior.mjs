// How many SymbTr development pieces each makam has in each period, by the composer's dates (the composers the
// plugin knows; folk and unknown composers are left out). Prints "var MAKAM_PERIODS = …" for makam-theory-data.js.
// Usage: node tests/build-period-prior.mjs <SymbTr/txt>
import fs from 'fs'
import { loadEngine } from './load-engine.mjs'
import { isTest } from './build-templates.mjs'
import { idOfFile } from './symbtr-names.mjs'
export function composerOfFile(f) { return (f.split('--')[4] || '').replace('.txt', '').replace(/_/g, ' ') }
export function periodOfFile(E, f) {
    const c = E.composerFrom(composerOfFile(f))
    return c ? E.periodOfComposer(c).id : null
}
if (process.argv[1].endsWith('build-period-prior.mjs')) {
    const dir = process.argv[2]
    const { E } = loadEngine()
    const out = {}
    let n = 0, skipped = 0
    for (const f of fs.readdirSync(dir)) {
        const id = idOfFile(f)
        if (!id || isTest(f)) continue
        const p = periodOfFile(E, f)
        if (!p) { skipped++; continue }
        out[p] = out[p] || {}
        out[p][id] = (out[p][id] || 0) + 1
        n++
    }
    console.error(`${n} pieces with a known composer, ${skipped} without`)
    console.log('var MAKAM_PERIODS = ' + JSON.stringify(out).replace(/"(\w+)":/g, '$1:'))
}
