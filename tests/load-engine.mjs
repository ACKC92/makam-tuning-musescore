// Loads the plugin's two .pragma library files into Node the way QML would see them: makam-theory-data.js as "D",
// makam-analysis.js on top of it. Nothing from MuseScore is needed.
import fs from 'fs'
import vm from 'vm'
import path from 'path'
import { fileURLToPath } from 'url'
const here = path.dirname(fileURLToPath(import.meta.url))
const dir = path.join(here, '..', 'makam-tuning')
function strip(src) { return src.split('\n').map(l => (l.startsWith('.pragma') || l.startsWith('.import')) ? '' : l).join('\n') }
export function loadEngine() {
    const D = vm.createContext({})
    vm.runInContext(strip(fs.readFileSync(path.join(dir, 'makam-theory-data.js'), 'utf8')), D)
    const E = vm.createContext({ D, console })
    vm.runInContext(strip(fs.readFileSync(path.join(dir, 'makam-analysis.js'), 'utf8')), E)
    const seyir = JSON.parse(fs.readFileSync(path.join(dir, 'period-seyir-makamnetz.json'), 'utf8'))
    return { D, E, seyir }
}
