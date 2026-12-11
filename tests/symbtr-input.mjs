// Turns a SymbTr .txt score (https://github.com/MTG/SymbTr, CC BY-NC-SA 4.0; not included here) into the input the
// plugin's window would collect from MuseScore, written in one of several ways, and gives the true perde of each note
// (SymbTr's KomaAE column) to check against.
//   style "aeu":      every altered note carries its Turkish sign (as MuseScore shows SymbTr's MusicXML).
//   style "donanim":  the makam's key signature is a custom one MuseScore can't play: notes it covers carry no sign,
//                     the others carry their sign (a natural where the key signature is cancelled).
//   style "western":  12-tone notation, each perde written as the nearest semitone.
//   style "westernflat": 12-tone notation where koma-flat notes are written as flats (B-flat for segâh).
import fs from 'fs'

const LETTER_INDEX = { C: 0, D: 1, E: 2, F: 3, G: 4, A: 5, B: 6 }
const NAT = [0, 9, 18, 22, 31, 40, 49]
const SEMI = [0, 2, 4, 5, 7, 9, 11]
// tpc of a letter with an alteration (-2..2): C=14, G=15, D=16, A=17, E=18, B=19, F=13 (natural).
const TPC_NAT = [14, 16, 18, 13, 15, 17, 19]
function tpcOf(letter, alter) { return TPC_NAT[letter] + 7 * alter }

const SIGN = { 'b1': 'MIRRORED_FLAT', 'b4': 'FLAT_SLASH', 'b5': 'FLAT', 'b8': 'FLAT_SLASH2',
               '#1': 'SHARP_SLASH', '#4': 'SHARP', '#5': 'SHARP_SLASH3', '#8': 'SHARP_SLASH2' }
const SIGN_ALTER = { FLAT: -1, SHARP: 1 }

export function readSymbTr(file) {
    const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/)
    const head = lines[0].split('\t'), ix = Object.fromEntries(head.map((h, i) => [h, i]))
    const events = []
    for (const line of lines.slice(1)) {
        const r = line.split('\t')
        if (r.length < head.length || r[ix.Kod] !== '9') continue
        const pay = Number(r[ix.Pay]), payda = Number(r[ix.Payda])
        if (!payda) continue
        const dur = Math.round(1920 * pay / payda)
        if (dur <= 0) continue
        const kae = Number(r[ix.KomaAE]), name = r[ix.NotaAE]
        events.push({ dur, rest: kae < 0, kae, name, offset: Number(r[ix.Offset]), lyric: r[ix.Soz1] })
    }
    return events
}

function parseName(name) {
    const m = /^([A-G])(\d)([#b]\d+)?$/.exec(name)
    if (!m) return null
    return { letter: LETTER_INDEX[m[1]], oct: Number(m[2]), sign: m[3] || '' }
}

// The truth: our absolute comma (53 x octave + comma from C). SymbTr counts one octave more.
export function truthAbs(kae) { return kae - 53 }

export function toInput(events, style, donanim, meta) {
    const chords = [], truth = [], measures = [0]
    let tick = 0, lastBar = 0
    let barState = {}   // letter+octave -> commas in force in this bar (what a reader sees)
    for (const e of events) {
        const bar = Math.floor(e.offset + 1e-6)
        if (bar > lastBar && tick > 0) { measures.push(tick); lastBar = bar; barState = {} }
        if (e.rest) { chords.push({ tick, dur: e.dur, notes: [] }); truth.push(null); tick += e.dur; continue }
        const p = parseName(e.name)
        if (!p) { chords.push({ tick, dur: e.dur, notes: [] }); truth.push(null); tick += e.dur; continue }
        const commas = p.sign ? (p.sign[0] === '#' ? 1 : -1) * Number(p.sign.slice(1)) : 0
        let acc = 'NONE', alter = 0
        if (style === 'aeu' || style === 'donanim') {
            const s = p.sign ? SIGN[p.sign] : null
            if (p.sign && !s) { acc = 'NONE' }
            else if (s) { acc = s; alter = SIGN_ALTER[s] || 0 }
            const key = p.letter + ':' + p.oct
            if (style === 'donanim') {
                // As an engraver writes against a key signature: a sign only where the pitch differs from what the
                // key signature and the bar's earlier signs give.
                const L = 'CDEFGAB'[p.letter]
                const inForce = barState[key] !== undefined ? barState[key] : (donanim[L] !== undefined ? donanim[L] : 0)
                if (commas === inForce) { acc = 'NONE'; alter = SIGN_ALTER[SIGN[p.sign]] || 0 }
                else if (commas === 0) { acc = 'NATURAL'; alter = 0 }
                barState[key] = commas
            } else if (commas === 0 && barState[key] !== undefined && barState[key] !== 0 && Math.abs(barState[key]) >= 4) {
                // MuseScore adds the natural itself after an ordinary sharp or flat in the bar.
                acc = 'NATURAL'
            }
            if (style === 'aeu') barState[key] = commas
        } else {
            // 12-tone: the nearest semitone to the AEU pitch, spelled on the same letter where possible.
            const cents = (NAT[p.letter] + commas) * 1200 / 53
            const natC = SEMI[p.letter] * 100
            alter = Math.round((cents - natC) / 100)
            if (style === 'westernflat' && commas < 0 && alter === 0) alter = -1
            alter = Math.max(-2, Math.min(2, alter))
            acc = alter === 0 ? 'NONE' : alter === -1 ? 'FLAT' : alter === 1 ? 'SHARP' : alter === -2 ? 'FLAT2' : 'SHARP2'
        }
        const pitch = 12 * (p.oct + 1) + SEMI[p.letter] + alter
        chords.push({ tick, dur: e.dur, notes: [{ tpc: tpcOf(p.letter, alter), pitch, acc, tieBack: false }] })
        truth.push(truthAbs(e.kae))
        tick += e.dur
    }
    return {
        input: { meta: meta || {}, mscore: { major: 4, minor: 7 }, measures, anyKeySignature: false, customKeySignature: style === 'donanim',
                 tracks: [{ staff: 0, voice: 0, name: 'Melody', chords }] },
        truth
    }
}
