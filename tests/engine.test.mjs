// Checks of the analysis on small made-up scores. Run: node tests/engine.test.mjs
import { loadEngine } from './load-engine.mjs'
const { D, E, seyir } = loadEngine()
let passed = 0, failed = 0
function check(name, ok, detail) {
    if (ok) passed++
    else { failed++; console.log('FAIL', name, detail === undefined ? '' : JSON.stringify(detail)) }
}
const near = (a, b, tol = 0.6) => Math.abs(a - b) <= tol
// tpc: C=14 G=15 D=16 A=17 E=18 B=19 F=13; sharp +7, flat -7.
const TPC = { C: 14, D: 16, E: 18, F: 13, G: 15, A: 17, B: 19 }
const SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }
function note(name, oct, acc = 'NONE', alter = 0) {
    return { tpc: TPC[name] + 7 * alter, pitch: 12 * (oct + 1) + SEMI[name] + alter, acc, tieBack: false }
}
function score(notes, meta = {}, extra = {}) {
    let tick = 0
    const chords = notes.map(n => { const c = { tick, dur: 480, notes: n ? [n] : [] }; tick += 480; return c })
    const measures = []
    for (let t = 0; t <= tick; t += 1920) measures.push(t)
    return Object.assign({ meta, mscore: { major: 4, minor: 7 }, measures, anyKeySignature: false,
                           tracks: [{ staff: 0, voice: 0, chords }] }, extra)
}

// 1. Pythagorean cents of perdes.
check('segâh is 1086.3 cents above çârgâh', near(E.pythagoreanCents(48), 1086.315, 0.01), E.pythagoreanCents(48))
check('eviç is 588.3', near(E.pythagoreanCents(26), 588.27, 0.01))
check('nîm hicâz is 90.2', near(E.pythagoreanCents(4), 90.225, 0.01))
check('dik kürdî is 1019.6', near(E.pythagoreanCents(45), 1019.55, 0.01))

// 2. MuseScore's own offsets by version.
check('bakiye flat adds -44 from 4.6', E.musescoreOffset('FLAT_SLASH', { major: 4, minor: 6 }) === -44)
check('bakiye flat adds nothing in 4.5', E.musescoreOffset('FLAT_SLASH', { major: 4, minor: 5 }) === 0)
check('koma flat adds -50', E.musescoreOffset('MIRRORED_FLAT', { major: 4, minor: 7 }) === -50)

// 3. A Rast melody in Turkish signs, AEU theory: segâh = rast + 384.4.
const rastNotes = [note('G', 4), note('A', 4), note('B', 4, 'MIRRORED_FLAT'), note('C', 5), note('D', 5),
                   note('C', 5), note('B', 4, 'MIRRORED_FLAT'), note('A', 4), note('G', 4)]
let r = E.analyse(score(rastNotes, { subtitle: 'Rast Şarkı', composer: 'Avni Anıl' }), { profile: 'aeu', seyirData: seyir })
check('Rast named in the subtitle', r.makam.id === 'rast' && r.makam.confidence === 'named', r.makam)
check('period from Avni Anıl is the AEU era', r.period.id === 'aeu', r.period)
const segah = r.notes[0][2][0]
// B4 = 7100 cents; segâh target = G4 (6700) + 384.36 = 7084.36; MuseScore adds -50 for the sign: tuning 34.36.
check('segâh in AEU theory: tuning 34.4', near(segah.tuning, 34.4), segah)
check('the karar keeps its written pitch', r.notes[0][0][0].tuning === 0, r.notes[0][0][0])

// 4. The same in the measured tuning: segâh in Rast = rast + 376.7.
r = E.analyse(score(rastNotes, { subtitle: 'Rast Şarkı' }), { profile: 'practice' })
check('segâh in Rast, measured: tuning 26.7', near(r.notes[0][2][0].tuning, 26.7), r.notes[0][2][0])

// 5. Uşşak: segâh = dügâh + 143.1 in the measured tuning, lower than in Rast.
const ussakNotes = [note('A', 4), note('B', 4, 'MIRRORED_FLAT'), note('C', 5), note('D', 5), note('C', 5),
                    note('B', 4, 'MIRRORED_FLAT'), note('A', 4), note('G', 4), note('A', 4)]
r = E.analyse(score(ussakNotes, { subtitle: 'Uşşak Şarkı' }), { profile: 'practice' })
// A4 = 6900; segâh = 6900 + 143.1 = 7043.1; written B4 = 7100, MuseScore -50: tuning -6.9.
check('segâh in Uşşak, measured: tuning -6.9', near(r.notes[0][1][0].tuning, -6.9), r.notes[0][1][0])

// 6. The 18th-19th century tuning keeps segâh where Rast has it, also in Uşşak.
r = E.analyse(score(ussakNotes, { subtitle: 'Uşşak Şarkı', composer: 'Dede Efendi' }), {})
check('Dede Efendi gives Nâsır Dede and Hamparsum\'s time', r.period.id === 'nasir_dede', r.period)
check('by default today\'s measured tuning plays', r.profile === 'practice', r.profile)
r = E.analyse(score(ussakNotes, { subtitle: 'Uşşak Şarkı', composer: 'Dede Efendi' }), { periodTuning: true })
check('with the period\'s tuning on, the 18th-19th century tuning', r.profile === 'ottoman')
// segâh fixed at rast + 376.7; anchor dügâh (A4 = 6900 at Pythagorean 905.865): 6900 + (1078.655 - 905.865) = 7072.79
check('segâh in Uşşak, 18th-19th c.: tuning 22.8', near(r.notes[0][1][0].tuning, 22.8), r.notes[0][1][0])

// 7. Custom key signature: unmarked B in Rast is segâh.
const bare = [note('G', 4), note('A', 4), note('B', 4), note('C', 5), note('D', 5), note('C', 5), note('B', 4), note('A', 4), note('G', 4)]
r = E.analyse(score(bare, { subtitle: 'Rast' }, { customKeySignature: true }), { profile: 'aeu' })
check('custom key signature read as donanım', r.keySignature === 'donanim', r.keySignature)
// No sign on the note, so MuseScore adds nothing: 7084.36 - 7100 = -15.6.
check('unmarked B under a custom key signature is segâh', near(r.notes[0][2][0].tuning, -15.6), r.notes[0][2][0])

// 8. Western notation: B-flat written for segâh in Uşşak goes to segâh.
const western = ussakNotes.map(n => n.acc === 'MIRRORED_FLAT' ? note('B', 4, 'FLAT', -1) : n)
r = E.analyse(score(western, { subtitle: 'Uşşak' }), { profile: 'aeu' })
check('Western notation is noticed', r.notation === 'western')
check('B-flat in Uşşak becomes segâh', r.notes[0][1][0].perde === 'segâh', r.notes[0][1][0])

// 9. A Turkish sign lasts to the end of the bar in a hand-typed score.
const carried = [note('G', 4), note('B', 4, 'MIRRORED_FLAT'), note('A', 4), note('B', 4), note('C', 5), note('B', 4), note('A', 4), note('G', 4)]
r = E.analyse(score(carried, { subtitle: 'Rast' }), { profile: 'aeu' })
check('a koma flat carries to the next B in the bar', r.notes[0][3][0].perde === 'segâh', r.notes[0][3][0])

// 10. Unmarked notes on the way down: eviç becomes acem in Rast when asked.
const desc = [note('G', 5), note('F', 5, 'NONE', 1), note('E', 5), note('D', 5), note('E', 5), note('F', 5, 'NONE', 1), note('G', 5),
              note('D', 5), note('B', 4, 'MIRRORED_FLAT'), note('G', 4)]
desc[1].acc = 'NONE'; desc[5].acc = 'NONE'
r = E.analyse(score(desc, { subtitle: 'Rast' }, { anyKeySignature: true }), { descendingRule: 'on' })
check('F-sharp going down becomes acem', r.notes[0][1][0].perde === 'acem', r.notes[0][1][0])
check('F-sharp going up stays eviç', r.notes[0][5][0].perde === 'eviç', r.notes[0][5][0])

// 11. Names in texts: only where they name the makam, not a word of the lyrics.
const T = (...texts) => texts.map(t => ({ text: t, where: 'subtitle' }))
check('"Hicaz Hümayun" before "Hicaz"', (E.makamFromText(T('Hicaz Hümayun Şarkı')) || {}).id === 'humayun')
check('"KÜRDİLİHİCAZKÂR" is found', (E.makamFromText(T('KÜRDİLİHİCAZKÂR ŞARKI')) || {}).id === 'kurdilihicazkar')
check('a lyric word is not a makam ("Bülbül-i hoş nevâ")', E.makamFromText([{ text: 'Bülbül-i hoş nevâ', where: 'title' }]) === null)
check('a SymbTr file name names the makam', (E.makamFromText([{ text: 'rast--sarki--semai--yine_bir_gulnihal--dede_efendi', where: 'fileName' }]) || {}).id === 'rast')
check('"Makam: Segâh"', (E.makamFromText(T('Makam: Segâh')) || {}).id === 'segah')
check('a makam the plugin doesn\'t know is named as such', (E.makamFromText(T('Karcigar Buselik Sarki')) || {}).unknown === 'Karcığar Bûselik')
check('"Acem Kürdî Şarkı" is Acemkürdî, not Kürdî', (E.makamFromText(T('Acem Kürdî Şarkı')) || {}).id === 'acemkurdi')
check('"Sultaniyegah Şarkı" is now one of the plug-in\'s makams', (E.makamFromText(T('Sultaniyegah Sarki')) || {}).id === 'sultaniyegah')
r = E.analyse(score(rastNotes, { title: 'Ey sabâ söyle', texts: ['Rast Şarkı'] }), {})
check('"Rast Şarkı" on the score wins over "sabâ" in the title', r.makam.id === 'rast' && r.makam.confidence === 'named', r.makam)

// 12. Periods by the middle of the composer's working life.
r = E.analyse(score(ussakNotes, { subtitle: 'Uşşak Şarkı', composer: 'Itrî' }), {})
check('Itrî is in Kantemiroğlu\'s time', r.period.id === 'kantemir', r.period)
r = E.analyse(score(ussakNotes, { subtitle: 'Uşşak Şarkı', composer: 'Rakım Elkutlu' }), {})
check('Rakım Elkutlu (1869-1948) is in Rauf Yekta\'s time', r.period.id === 'yekta', r.period)
r = E.analyse(score(ussakNotes, { subtitle: 'Uşşak', composer: 'Urfa' }), {})
check('a region as composer is a folk piece', r.period.id === 'aeu' && r.period.why.code === 'folk', r.period)

// 13. No key signature: never read with the makam's donanım. F unmarked in Segâh is acem, not eviç.
const segahNotes = [note('B', 4, 'MIRRORED_FLAT'), note('C', 5), note('D', 5), note('E', 5, 'MIRRORED_FLAT'), note('F', 5),
                    note('E', 5, 'MIRRORED_FLAT'), note('D', 5), note('C', 5), note('B', 4, 'MIRRORED_FLAT')]
r = E.analyse(score(segahNotes, { subtitle: 'Segâh Şarkı' }), { profile: 'aeu' })
check('no key signature is read as written', r.keySignature === 'written', r.keySignature)
check('F stays acem', r.notes[0][4][0].perde === 'acem', r.notes[0][4][0])

// 14. A custom key signature is Turkish notation: a written D-sharp (bakiye) is nîm hisâr, not moved to hisâr.
const hisar = [note('G', 4), note('A', 4), note('B', 4), note('C', 5), note('D', 5, 'SHARP', 1), note('D', 5), note('C', 5), note('B', 4), note('A', 4), note('G', 4)]
r = E.analyse(score(hisar, { subtitle: 'Rast' }, { customKeySignature: true }), {})
check('a custom key signature reads signs exactly', r.notation === 'turkish', r.notation)
check('D-sharp stays nîm hisâr', r.notes[0][4][0].perde === 'nîm hisâr', r.notes[0][4][0])

// 15. Western notation with flats for koma flats: B-flat in Rast is segâh (the makam's own perde before a visit's kürdî).
const rastFlat = rastNotes.map(n => n.acc === 'MIRRORED_FLAT' ? note('B', 4, 'FLAT', -1) : n)
r = E.analyse(score(rastFlat, { subtitle: 'Rast Şarkı' }), { profile: 'aeu' })
check('B-flat in Rast becomes segâh', r.notes[0][2][0].perde === 'segâh', r.notes[0][2][0])
// An A-sharp keeps its letter: in Uşşak it is not segâh.
const ussakSharp = ussakNotes.slice(); ussakSharp[1] = note('A', 4, 'SHARP', 1)
r = E.analyse(score(ussakSharp, { subtitle: 'Uşşak' }), { profile: 'aeu', notation: 'western' })
check('A-sharp is not taken for segâh', r.notes[0][1][0].perde !== 'segâh', r.notes[0][1][0])

// 16. In the measured tuning the karar sounds the same in every octave (tiz segâh in Segâh).
const segahHigh = [note('B', 4, 'MIRRORED_FLAT'), note('C', 5), note('D', 5), note('F', 5, 'SHARP', 1), note('G', 5), note('A', 5),
                   note('B', 5, 'MIRRORED_FLAT'), note('A', 5), note('G', 5), note('F', 5, 'SHARP', 1), note('D', 5), note('C', 5), note('B', 4, 'MIRRORED_FLAT')]
r = E.analyse(score(segahHigh, { subtitle: 'Segâh' }), { profile: 'practice' })
check('tiz segâh is the karar\'s octave', near(r.notes[0][6][0].tuning, r.notes[0][0][0].tuning, 0.2), [r.notes[0][0][0], r.notes[0][6][0]])

// 17. A transposing instrument: a G clarinet's written B-flat (küçük mücenneb) sounds as concert F, acem aşîrân.
const clar = rastNotes.map(n => ({ ...n }))
// Concert F4 (tpc 13, MIDI 65) written as B-flat 4 (tpc2 12) a fourth higher.
clar[3] = { tpc: 13, tpcShown: 12, pitch: 65, acc: 'FLAT', tieBack: false }
r = E.analyse(score(clar, { subtitle: 'Rast' }), { profile: 'aeu', notation: 'turkish' })
check('written B-flat on a G clarinet is acem aşîrân (F4)', r.notes[0][3][0].perde === 'acem aşîrân', r.notes[0][3][0])

// 19. Çeşni texts for the score: one at the end of a phrase, repeats left out; the makam's dizi with its perdes.
r = E.analyse(score(rastNotes.concat([null], rastNotes), { subtitle: 'Rast' }), {})
check('one çeşni text for two phrases in the same çeşni', r.marks.length === 1 && r.marks[0].cesni === 'Rast' && r.marks[0].perde === 'rast', r.marks)
check('Rast\'s dizi is Rast on rast and Rast on nevâ', r.makamInfo.dizi.map(d => d.name + '@' + d.perdes[0]).join(',') === 'Rast@rast,Rast@nevâ', r.makamInfo.dizi)
check('its first çeşni\'s perdes', r.makamInfo.dizi[0].perdes.join(' ') === 'rast dügâh segâh çârgâh nevâ', r.makamInfo.dizi[0].perdes)

// 18. A makam the plugin doesn't know: tuned as written, not forced into another makam.
r = E.analyse(score(ussakNotes, { subtitle: 'Karcığar Bûselik Şarkı' }), {})
check('unknown makam is "other"', r.makam.id === 'other' && r.makam.unknownName === 'Karcığar Bûselik', r.makam)
check('its notes keep their written perdes', r.notes[0][1][0].perde === 'segâh', r.notes[0][1][0])

// Makams marked auto: false are used only when named or chosen: the same Rast melody stays Rast unless the title says
// Pesendîde. A Nişâbur melody in Turkish notation, which ends on bûselik, is found from its notes.
r = E.analyse(score(rastNotes, { composer: 'Avni Anıl' }), { seyirData: seyir })
check('a named-only makam is not found from the notes', r.makam.id !== 'pesendide', r.makam)
r = E.analyse(score(rastNotes, { subtitle: 'Pesendîde Şarkı' }), { seyirData: seyir })
check('a named-only makam is used when the title names it', r.makam.id === 'pesendide' && r.makam.confidence === 'named', r.makam)
r = E.analyse(score(rastNotes), { makam: 'pesendide', seyirData: seyir })
check('a named-only makam can be chosen by hand', r.makam.id === 'pesendide' && r.makam.confidence === 'chosen', r.makam)
check('"Hicaz Zirgüle" is Zirgüleli Hicâz', (E.makamFromText(T('Hicaz Zirgüle Peşrevi')) || {}).id === 'zirguleli_hicaz')
check('"Çârgâh" in a title is the Çârgâh makam', (E.makamFromText(T('Çârgâh İlâhi')) || {}).id === 'cargah')
const nisaburNotes = [note('D', 5), note('E', 5), note('F', 5), note('E', 5), note('D', 5), note('C', 5, 'SHARP', 1),
                      note('B', 4), note('C', 5, 'SHARP', 1), note('D', 5), note('E', 5), note('D', 5),
                      note('C', 5, 'SHARP', 1), note('B', 4), null, note('B', 4)]
r = E.analyse(score(nisaburNotes), { notation: 'turkish', seyirData: seyir })
check('a Nişâbur melody ending on bûselik is Nişâbur', r.makam.id === 'nisabur', r.makam)
check('its C sharp is nîm hicâz', r.notes[0][5][0].perde === 'nîm hicâz', r.notes[0][5][0])

// A score that jumps back and ends at Fine (D.C. al Fine): the piece ends there, not on the meyan's last written note.
const meyan = [note('D', 5), note('E', 5), note('F', 5, 'SHARP', 1), note('E', 5), note('D', 5)]
r = E.analyse(score(rastNotes.concat(meyan), { subtitle: 'Rast Şarkı' }), { seyirData: seyir })
check('without Fine, the written last note (nevâ) is the end', r.makam.ends === 'nevâ' && !r.makam.endsOnKarar, r.makam)
r = E.analyse(score(rastNotes.concat(meyan), { subtitle: 'Rast Şarkı' }, { endTick: rastNotes.length * 480 }), { seyirData: seyir })
check('with D.C. al Fine, the piece ends on rast at Fine', r.makam.ends === 'rast' && r.makam.endsOnKarar, r.makam)
// A "Çârgâh" title: the notes choose between the classical Çârgâh and the C-major one (Yeni Çârgâh).
const cMajor = [note('C', 5), note('D', 5), note('E', 5), note('F', 5), note('G', 5), note('F', 5), note('E', 5),
                note('D', 5), note('C', 5), note('B', 4), note('C', 5)]
r = E.analyse(score(cMajor, { subtitle: 'Çârgâh Şarkı' }), { notation: 'turkish', seyirData: seyir })
check('a C-major "Çârgâh" is Yeni Çârgâh, named Çârgâh by the title', r.makam.id === 'yenicargah' && r.makam.namedAs === 'Çârgâh', r.makam)
const cHicaz = [note('C', 5), note('D', 5, 'FLAT_SLASH'), note('E', 5, 'MIRRORED_FLAT'), note('F', 5), note('G', 5),
                note('F', 5), note('E', 5, 'MIRRORED_FLAT'), note('D', 5, 'FLAT_SLASH'), note('C', 5), note('B', 4, 'MIRRORED_FLAT'), note('C', 5)]
r = E.analyse(score(cHicaz, { subtitle: 'Çârgâh Şarkı' }), { notation: 'turkish', seyirData: seyir })
check('a hicâz "Çârgâh" is the classical Çârgâh', r.makam.id === 'cargah' && !r.makam.namedAs, r.makam)

// Verdict 2A: in Hisarbûselik the hicâz on hüseynî sounds the same written with dik acem or with a plain F.
function hisarbuselik(f) {
    return [note('E', 5), f, note('G', 5, 'SHARP', 1), note('A', 5), note('G', 5, 'SHARP', 1), f, note('E', 5),
            note('D', 5, 'SHARP', 1), note('E', 5), note('D', 5), note('C', 5), note('B', 4), note('A', 4)]
}
const hbPlain = E.analyse(score(hisarbuselik(note('F', 5))), { makam: 'hisarbuselik', seyirData: seyir })
const hbKoma = E.analyse(score(hisarbuselik(note('F', 5, 'SHARP_SLASH'))), { makam: 'hisarbuselik', seyirData: seyir })
const hbE = 400 + hbPlain.notes[0][0][0].tuning
const plainF = 500 + hbPlain.notes[0][1][0].tuning, komaF = 550 + hbKoma.notes[0][1][0].tuning
check('Hisarbûselik: a plain F over hüseynî keeps its name', hbPlain.notes[0][1][0].perde === 'acem', hbPlain.notes[0][1][0])
check('Hisarbûselik: plain F and dik acem sound alike, about 105 c over hüseynî',
      near(plainF, komaF, 0.5) && near(plainF - hbE, 105.3, 0.5), { plainF, komaF, hbE })


// Western notation: the nearest piano key, on the note's own letter.
{
    const spell = (tpc) => ['C','D','E','F','G','A','B'][E.tpcLetter(tpc)] + (E.tpcAlter(tpc) > 0 ? '#'.repeat(E.tpcAlter(tpc)) : 'b'.repeat(-E.tpcAlter(tpc)))
    const w = (name, oct, pc) => { const n = note(name, oct); const r = E.westernNote(n, 53 * 4 + pc); return r.pitch + spell(r.tpc) }
    check('Western: segâh on B is B', w('B', 4, 48) === '71B', w('B', 4, 48))
    check('Western: dik kürdî on B is B flat', w('B', 4, 45) === '70Bb', w('B', 4, 45))
    check('Western: nîm hicâz on C is C sharp', w('C', 5, 4) === '73C#', w('C', 5, 4))
    check('Western: hicâz on C (küçük mücenneb) is C sharp', w('C', 5, 5) === '73C#', w('C', 5, 5))
    check('Western: büyük mücenneb sharp on C moves to D', w('C', 5, 8) === '74D', w('C', 5, 8))
    check('Western: büyük mücenneb flat on B moves to A', w('B', 4, 41) === '69A', w('B', 4, 41))
    check('Western: dik bûselik on B is C', E.westernNote(note('B', 4), 53 * 4 + 52).pitch === 72)
    check('Western key: Rast is one sharp', E.donanimWesternKey({ B: -1, F: 4 }) === 1)
    check('Western key: Hicâz has none', E.donanimWesternKey({ B: -4, C: 4, F: 4 }) === null)
    check('Western key: Kürdî-like B flat is one flat', E.donanimWesternKey({ B: -5 }) === -1)
    check('Western key: Uşşak (only a koma) has no signs', E.donanimWesternKey({ B: -1 }) === 0)
    let n = 0
    D.MAKAMS.forEach(m => { if (E.donanimWesternKey(m.donanim || {}) !== null) n++ })
    check('Western key: 72 makams have a standard key signature', n === 72, n)
}

console.log(`${passed} passed, ${failed} failed`)
process.exit(failed ? 1 : 0)
