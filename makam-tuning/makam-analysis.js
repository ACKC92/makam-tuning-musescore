.pragma library
.import "makam-theory-data.js" as D
// Makam Tuning for MuseScore Studio: reads a score's notes, finds its makam, its period and the çeşni of each passage,
// and works out each note's tuning in cents. Plain JavaScript with no MuseScore calls, so it is tested on its own
// (tests/). The plugin window (makam-tuning.qml) collects the notes and sets the tunings.
//
// Input (what the window collects):
//   { meta: { title, subtitle, composer, workTitle, fileName, texts: [string] },
//     mscore: { major, minor },
//     measures: [startTick, ...],
//     anyKeySignature: bool,                     // a standard key signature (sharps or flats) anywhere
//     customKeySignature: bool,                  // a custom key signature anywhere (MuseScore plays its signs as naturals)
//     tracks: [ { staff, voice, name, chords: [ { tick, dur, notes: [ { tpc, tpcShown, pitch, acc, tieBack } ] } ] } ] }
//   acc is MuseScore's accidental type name ("NONE", "FLAT", "MIRRORED_FLAT"...); tpc is the concert tpc, tpcShown the
//   one the score shows now (the written note of a transposing instrument, unless Concert pitch is on): the sign
//   belongs to that spelling.
// Options: { makam ("auto", a makam id or "other"), period, profile, keySignature: "auto"|"donanim"|"written",
//            notation: "auto"|"turkish"|"western", descendingRule: "on"|"off" (off unless "on"),
//            carrySigns: "auto"|"yes"|"no", periodTuning: bool (an automatic tuning follows the period instead of
//            today's measured practice), seyirData: (the optional period-seyir JSON) }
// Output: see analyse().

var COMMA_CENTS = 1200 / 53
var FIFTH = 701.955

function mod(a, n) { return ((a % n) + n) % n }

// ---- Notation: a note's letter, octave and comma position. ----
function tpcLetter(tpc) { return [3, 0, 4, 1, 5, 2, 6][mod(tpc + 1, 7)] }
function tpcAlter(tpc) { return Math.floor((tpc + 1) / 7) - 2 }
function writtenOctave(pitch, tpc) { return Math.floor((pitch - tpcAlter(tpc)) / 12) - 1 }

// The Western (12-tone) alteration of a sharp/flat count, read in AEU: a flat is a küçük mücenneb (5 commas), a sharp
// a bakiye (4 commas).
function westernCommas(alter) {
    if (alter === 0) return 0
    if (alter === -1) return -5
    if (alter === 1) return 4
    return alter < 0 ? -9 * (-alter / 2) - 0 : 9 * (alter / 2)
}

function accidentalInfo(name) {
    var a = D.ACCIDENTALS[name]
    if (a) return a
    var c = D.MUSESCORE_CENT_OFFSETS[name]
    if (c !== undefined) return { c: Math.round(c / COMMA_CENTS), w: 1, aeu: true }
    return null
}

// What MuseScore adds for a note's own accidental when it plays it (it is subtracted from the plugin's tuning).
function musescoreOffset(name, mscore) {
    if (!name || name === "NONE") return 0
    var newer = !mscore || mscore.major > 4 || (mscore.major === 4 && mscore.minor >= 6)
    if (newer && D.MUSESCORE_AEU_OFFSETS_FROM_4_6[name] !== undefined) return D.MUSESCORE_AEU_OFFSETS_FROM_4_6[name]
    var o = D.MUSESCORE_CENT_OFFSETS[name]
    return o === undefined ? 0 : o
}

// Pythagorean cents of a comma class: the perde's place in the chain of fifths (53 commas is that chain closed up).
function pythagoreanCents(pc) {
    var k = mod(pc * 12 + 26, 53) - 26      // 12 is 31^-1 mod 53: k fifths up from çârgâh
    return mod(k * FIFTH, 1200)
}

// ---- Text: names in titles, composers. ----
var TR = { "ç": "c", "ğ": "g", "ı": "i", "i̇": "i", "ö": "o", "ş": "s", "ü": "u", "â": "a", "î": "i", "û": "u",
           "Ç": "c", "Ğ": "g", "İ": "i", "I": "i", "Ö": "o", "Ş": "s", "Ü": "u", "Â": "a", "Î": "i", "Û": "u" }
function plain(s) {
    s = String(s || "")
    var out = ""
    for (var i = 0; i < s.length; ++i) {
        var ch = s[i]
        out += TR[ch] !== undefined ? TR[ch] : ch.toLowerCase()
    }
    return out.replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, " ").trim()
}
function hasWords(text, words) {
    var t = " " + text + " ", w = " " + words + " "
    return t.indexOf(w) >= 0
}

function makamById(id) {
    for (var i = 0; i < D.MAKAMS.length; ++i)
        if (D.MAKAMS[i].id === id) return D.MAKAMS[i]
    return null
}

// The makam a text names, if any. A name counts only where it clearly names the piece's makam: followed by a form or
// "makamı" ("Rast Şarkı", "Hicaz Hümayun Peşrevi", a SymbTr file name "rast--sarki--..."), after the word "makam"
// ("Makam: Rast"), or as the whole text (a staff text "Rast"). A title's words are often its lyrics ("Bülbül-i hoş
// nevâ"), so a name alone in a title doesn't count. Texts are looked at in order (subtitle, work title, texts on the
// score, file name, title); within one text the longest name wins ("hicaz humayun" before "hicaz"). Names of makams
// the plugin doesn't know count too, so that "Acem Kürdî Şarkı" isn't read as Kürdî: they give { unknown: name }.
// items: [{ text, where }]
function makamFromText(items) {
    for (var t = 0; t < items.length; ++t) {
        var text = plain(items[t].text)
        if (!text) continue
        var best = null
        var tryWords = function (words, res) {
            for (var k = 0; k < words.length; ++k) {
                var w = plain(words[k])
                if (w && namesMakam(text, w) && (!best || w.length > best.len)) best = { len: w.length, r: res }
            }
        }
        for (var id in D.MAKAM_NAME_WORDS) tryWords(D.MAKAM_NAME_WORDS[id], { id: id })
        D.OTHER_MAKAMS.forEach(function (o) { tryWords(o[1].concat([o[0]]), { unknown: o[0] }) })
        if (best) return { id: best.r.id || null, unknown: best.r.unknown || null, text: items[t].text, where: items[t].where }
    }
    return null
}
function namesMakam(text, w) {
    if (text === w) return true
    var t = " " + text + " ", from = 0
    for (;;) {
        var i = t.indexOf(" " + w + " ", from)
        if (i < 0) return false
        var after = t.slice(i + w.length + 2), before = t.slice(0, i + 1)
        if (/(^| )makam[a-z]* $/.test(before)) return true
        for (var k = 0; k < D.FORM_WORDS.length; ++k)
            if ((after + " ").indexOf(D.FORM_WORDS[k] + " ") === 0) return true
        from = i + 1
    }
}
function isFolk(name) {
    var p = plain(name)
    if (!p) return false
    for (var k = 0; k < D.FOLK_WORDS.length; ++k) if (hasWords(p, D.FOLK_WORDS[k])) return true
    return false
}

function composerFrom(name) {
    var p = plain(name)
    if (!p) return null
    var best = null
    for (var i = 0; i < D.COMPOSERS.length; ++i) {
        var c = D.COMPOSERS[i]
        for (var k = 0; k < c[0].length; ++k) {
            var a = plain(c[0][k])
            if (a && hasWords(p, a) && (!best || a.length > best.len))
                best = { name: c[1], born: c[2], died: c[3], approx: c[4], len: a.length }
        }
    }
    return best
}

function periodById(id) {
    for (var i = 0; i < D.PERIODS.length; ++i)
        if (D.PERIODS[i].id === id) return D.PERIODS[i]
    return null
}
// The period of a composer's working life: its middle, counted from age 25.
function periodOfComposer(c) {
    var from = c.born ? c.born + 25 : null
    var year = from !== null && c.died ? (from + c.died) / 2 : from !== null ? from + 10 : c.died - 15
    return periodForYear(year)
}
function periodForYear(y) {
    for (var i = 0; i < D.PERIODS.length; ++i)
        if (y >= D.PERIODS[i].from && y < D.PERIODS[i].to) return D.PERIODS[i]
    return D.PERIODS[D.PERIODS.length - 1]
}

// ---- Makam scales. ----
// The comma classes (mod 53, from çârgâh) of a çeşni placed at karar + rel.
function cesniPcs(type, karar, rel) {
    var c = D.CESNIS[type], p = mod(karar + rel, 53), out = [p]
    for (var i = 0; i < c.steps.length; ++i) {
        p = mod(p + c.steps[i], 53)
        out.push(p)
    }
    return out
}

var scaleCache = {}
function makamScale(m) {
    if (scaleCache[m.id]) return scaleCache[m.id]
    var core = {}, gecki = {}, i, j, pcs
    var lists = [m.dizi, m.desc || [], m.low || [], m.also || []]
    for (i = 0; i < lists.length; ++i)
        for (j = 0; j < lists[i].length; ++j) {
            pcs = cesniPcs(lists[i][j][0], m.karar, lists[i][j][1])
            pcs.forEach(function (p) { core[p] = true })
        }
    ;(m.extra || []).forEach(function (r) { core[mod(m.karar + r, 53)] = true })
    ;(m.gecki || []).forEach(function (g) {
        cesniPcs(g[0], m.karar, g[1]).forEach(function (p) { if (!core[p]) gecki[p] = true })
    })
    // A descending perde and the one it replaces on the way up: same degree of the upper çeşni in dizi and desc.
    var pairs = []
    ;(m.desc || []).forEach(function (dsc) {
        m.dizi.forEach(function (up) {
            if (mod(up[1] - dsc[1], 53) !== 0) return
            var a = cesniPcs(up[0], m.karar, up[1]), b = cesniPcs(dsc[0], m.karar, dsc[1])
            for (var k = 0; k < Math.min(a.length, b.length); ++k)
                if (a[k] !== b[k]) pairs.push({ up: a[k], down: b[k] })
        })
    })
    var s = { core: core, gecki: gecki, pairs: pairs }
    scaleCache[m.id] = s
    return s
}

// ---- Reading the notes. ----
// One pass over a track's notes, giving each its written comma position (before any snapping): abs = 53 x octave + pc.
// keyMode "donanim": notes with no accidental on a letter the makam's key signature alters take that alteration.
function decodeTracks(input, makam, keyMode, carryOpt) {
    var NAT = D.NATURAL_COMMAS
    var out = []
    var measures = input.measures || [0]
    function measureOf(tick) {
        var lo = 0, hi = measures.length - 1
        while (lo < hi) {
            var mid = (lo + hi + 1) >> 1
            if (measures[mid] <= tick) lo = mid; else hi = mid - 1
        }
        return lo
    }
    // Carried accidentals are per staff, so gather each staff's notes across its voices.
    var byStaff = {}
    input.tracks.forEach(function (tr, ti) {
        tr.chords.forEach(function (ch, ci) {
            ch.notes.forEach(function (n, ni) {
                var list = (byStaff[tr.staff] = byStaff[tr.staff] || [])
                list.push({ t: ti, c: ci, n: ni, tick: ch.tick, note: n, seq: list.length })
            })
        })
    })
    var res = input.tracks.map(function (tr) { return tr.chords.map(function (ch) { return ch.notes.map(function () { return null }) }) })
    var donanim = keyMode === "donanim" && makam ? makam.donanim : {}
    var carryByStaff = carriesSigns(byStaff, measureOf, carryOpt)
    for (var st in byStaff) {
        // In time order; notes at the same time (a grace note and its chord, voices) in the order they were read.
        var list = byStaff[st].sort(function (a, b) { return a.tick - b.tick || a.seq - b.seq })
        var carry = {}, carryMicro = carryByStaff[st]
        list.forEach(function (it) {
            var n = it.note
            // A sign belongs to the note as the score shows it: the written note of a transposing instrument, unless
            // Concert pitch is on. The shown comma class is moved to concert pitch by the instrument's interval,
            // counted in fifths (31 commas each).
            var shown = (n.tpcShown !== undefined && n.tpcShown !== null) ? n.tpcShown : n.tpc
            var letter = tpcLetter(shown), alter = tpcAlter(shown), oct = writtenOctave(n.pitch, n.tpc)
            var fifths = n.tpc - shown
            var key = measureOf(it.tick) + ":" + letter + ":" + oct
            var acc = n.acc && n.acc !== "NONE" ? n.acc : null
            var c, w, src, aeu = false
            var info = acc ? accidentalInfo(acc) : null
            if (info) {
                c = info.c; w = info.w; src = "sign"; aeu = info.aeu
                // A sharp or flat sign stands for MuseScore's own alteration (two of them for a double).
                if (acc === "FLAT2" || acc === "SHARP2") c = westernCommas(alter)
                // A Turkish sign and a natural are carried by the plugin (a natural cancels the donanım to the bar's
                // end). The ordinary sharp and flat MuseScore carries itself: the note's spelling already has them.
                if (!n.tieBack) {
                    if (aeu) carry[key] = { c: c, w: w, aeu: true }
                    else if (acc === "NATURAL") carry[key] = { c: 0, w: w, aeu: false }
                    else delete carry[key]
                }
            } else if (acc && !info) {
                c = westernCommas(alter); w = 2; src = "unknown"
            } else if (carry[key] && !n.tieBack && carryMicro && alter === 0) {
                c = carry[key].c; w = carry[key].w; aeu = carry[key].aeu; src = "carried"
            } else if (alter !== 0) {
                c = westernCommas(alter); w = 1; src = "key"
            } else if (donanim[D.LETTERS[letter]] !== undefined) {
                c = donanim[D.LETTERS[letter]]; w = 0; src = "donanim"; aeu = true
            } else {
                c = 0; w = 1; src = "natural"
            }
            var abs
            if (!fifths) abs = 53 * oct + NAT[letter] + c
            else {
                // The concert comma class, in the octave nearest the sounding pitch.
                var pc = mod(NAT[letter] + c + 31 * fifths, 53), est = (n.pitch - 12) * 100 / COMMA_CENTS
                abs = pc + 53 * Math.round((est - pc) / 53)
            }
            res[it.t][it.c][it.n] = { abs: abs, w: w, src: src, aeu: aeu, sign: acc, cents12: 100 * n.pitch,
                                     letter: tpcLetter(n.tpc), alter: tpcAlter(n.tpc), oct: oct, staff: Number(st), tick: it.tick }
        })
    }
    // Tied notes keep the first note's reading.
    input.tracks.forEach(function (tr, ti) {
        var last = {}
        tr.chords.forEach(function (ch, ci) {
            ch.notes.forEach(function (n, ni) {
                if (n.tieBack && last[n.pitch]) res[ti][ci][ni] = last[n.pitch]
                last[n.pitch] = res[ti][ci][ni]
            })
        })
    })
    res.carry = carryByStaff
    res.carryAuto = carryOpt === "yes" || carryOpt === "no" ? carriesSigns(byStaff, measureOf, "auto") : carryByStaff
    return res
}

// Does a staff rely on a sign lasting to the end of its bar? MuseScore itself only carries the ordinary sharp and
// flat (and adds the naturals that cancel them); a Turkish sign it plays on its own note only. Scores typed by hand
// write a Turkish sign once a bar, as engravers do. Scores imported from MusicXML (SymbTr's, for one) mark every
// altered note. So when a staff repeats its Turkish signs on later notes of the bar more often than it leaves the
// same letter bare, it marks every note and an unmarked note is taken as written. Decided staff by staff;
// carryOpt "yes" or "no" decides it for the whole score. Returns { staff: true when signs last to the bar's end }.
function carriesSigns(byStaff, measureOf, carryOpt) {
    var out = {}
    for (var st in byStaff) {
        if (carryOpt === "yes" || carryOpt === "no") { out[st] = carryOpt === "yes"; continue }
        var again = 0, bare = 0, last = {}
        byStaff[st].slice().sort(function (a, b) { return a.tick - b.tick || a.seq - b.seq }).forEach(function (it) {
            var n = it.note
            if (n.tieBack) return
            var key = measureOf(it.tick) + ":" + tpcLetter(n.tpc) + ":" + writtenOctave(n.pitch, n.tpc)
            var info = n.acc && n.acc !== "NONE" ? D.ACCIDENTALS[n.acc] : null
            if (last[key] && last[key].aeu) {
                if (info && info.aeu && n.acc === last[key].acc) again++
                else if (!info && tpcAlter(n.tpc) === 0) bare++
            }
            if (info) last[key] = { aeu: info.aeu, acc: n.acc }
        })
        out[st] = !(again > bare)
    }
    return out
}

// Whether the score is written with Turkish (AEU) signs at all.
function usesTurkishSigns(input) {
    var n = 0
    input.tracks.forEach(function (tr) {
        tr.chords.forEach(function (ch) {
            ch.notes.forEach(function (x) {
                var a = D.ACCIDENTALS[x.acc]
                if ((a && a.aeu) || (!a && x.acc && x.acc !== "NONE" && D.MUSESCORE_CENT_OFFSETS[x.acc] !== undefined)) ++n
            })
        })
    })
    return n > 0
}

// The comma class a decoded note lands on. In Turkish (AEU) notation every sign is read exactly; only loose signs
// (Gould arrows, signs the plugin doesn't know) may move a note, by a comma or two, onto the makam's own perdes. In
// Western (12-tone) notation a sign only says up or down: the note goes to the nearest perde of the makam on the same
// letter (a flat 1-5 commas down, a sharp 1-5 up, a natural up to 2 either way), the makam's own perdes first, then
// the perdes it usually visits. A note with no such perde keeps its AEU reading (a flat as küçük mücenneb, a sharp
// as bakiye) and counts as not in the makam.
function snap(dn, core, allowed, western) {
    var best = null, bestD = 1e9, e
    if (western) {
        var lo, hi
        if (dn.alter === 0) { lo = -2; hi = 2 } else if (dn.alter === 1) { lo = 1; hi = 5 } else if (dn.alter === -1) { lo = -5; hi = -1 }
        else return { abs: dn.abs, fit: false }
        var abs12 = (dn.cents12 - 1200) / COMMA_CENTS
        var nat = 53 * dn.oct + D.NATURAL_COMMAS[dn.letter]
        var pick = function (set) {
            var b = null, bd = 1e9
            for (var k = lo; k <= hi; ++k) {
                var a = nat + k, d = Math.abs(a - abs12)
                if (set[mod(a, 53)] && d < bd) { b = a; bd = d }
            }
            return b
        }
        best = pick(core)
        if (best === null) best = pick(allowed)
        return best === null ? { abs: dn.abs, fit: false } : { abs: best, fit: true }
    }
    var w = dn.w >= 2 ? dn.w : 0
    for (e = -w; e <= w; ++e) {
        var b2 = dn.abs + e
        var ok = e === 0 ? allowed[mod(b2, 53)] : core[mod(b2, 53)]
        if (ok && Math.abs(e) < bestD) { best = b2; bestD = Math.abs(e) }
    }
    return best === null ? { abs: dn.abs, fit: false } : { abs: best, fit: true }
}

// ---- The makam. ----
// The last sounding note of a track: before endTick when the score jumps back and ends at a Fine (D.C. or D.S. al
// Fine), where the written last bar is the end of the meyan, not of the piece.
function lastNote(track, endTick) {
    for (var i = track.chords.length - 1; i >= 0; --i)
        if (track.chords[i].notes.length && !(endTick !== undefined && endTick !== null && track.chords[i].tick >= endTick))
            return { ci: i, ni: 0 }
    return null
}

// Histogram intersection of two { comma: share } profiles.
function overlap(a, b) {
    var s = 0
    for (var k in a) if (b[k]) s += Math.min(a[k], b[k])
    return s
}

// How well one makam (with one way of reading the key signature) explains the notes. Returns a score and its parts:
// how the piece's time on each perde matches the makam's profile, whether it ends on the karar, how its phrases end,
// whether it begins where the makam's seyir usually begins, and whether a title or text names it.
// How much a makam's frequency counts against a rarer one when the notes fit both (set from the SymbTr measurements).
var PRIOR_WEIGHT = 0.045
// How common the makam was in the composer's period (SymbTr's development pieces, MAKAM_PERIODS), drawn toward how
// common it is overall where the period has few pieces; 0 for the period's most common makam, below 0 for the rest.
// A 20th-century şarkı is far likelier Mâhur than Sûz-i Dilârâ, a makam of III. Selim's time.
var PERIOD_SMOOTH = 60
var periodPriorCache = {}
function periodPrior(id, key) {
    var P = (D.MAKAM_PERIODS || {})[key]
    if (!P) return null
    if (!periodPriorCache[key]) {
        var tot = 0, share = {}, sum = 0, n, best = -Infinity, out = {}
        for (var k in P) tot += P[k]
        D.MAKAMS.forEach(function (mk) { var pr = D.MAKAM_PROFILES[mk.id]; share[mk.id] = (pr ? pr.n : 0) + 1; sum += share[mk.id] })
        D.MAKAMS.forEach(function (mk) {
            out[mk.id] = Math.log(((P[mk.id] || 0) + PERIOD_SMOOTH * share[mk.id] / sum) / (tot + PERIOD_SMOOTH))
            if (out[mk.id] > best) best = out[mk.id]
        })
        for (n in out) out[n] -= best
        periodPriorCache[key] = out
    }
    return periodPriorCache[key][id] === undefined ? null : periodPriorCache[key][id]
}
var MAX_PROFILE_N = 0
function maxProfileN() {
    if (!MAX_PROFILE_N) for (var k in D.MAKAM_PROFILES) MAX_PROFILE_N = Math.max(MAX_PROFILE_N, D.MAKAM_PROFILES[k].n)
    return MAX_PROFILE_N
}
function scoreMakam(input, m, keyMode, western, textHit, carryOpt, periodKey) {
    var dec = decodeTracks(input, m, keyMode, carryOpt)
    var sc = makamScale(m)
    var allowed = {}, p
    for (p in sc.core) allowed[p] = true
    for (p in sc.gecki) allowed[p] = true
    var prof = D.MAKAM_PROFILES ? D.MAKAM_PROFILES[m.id] : null
    var tot = 0, core = 0, first = null, firstTick = 1e18, kararVotes = 0, kararAll = 0
    var hist = {}, ends = {}, nEnds = 0
    input.tracks.forEach(function (tr, ti) {
        var ln = lastNote(tr, input.endTick)
        var snapped = tr.chords.map(function (ch, ci) {
            return ch.notes.map(function (n, ni) { return snap(dec[ti][ci][ni], sc.core, allowed, western).abs })
        })
        tr.chords.forEach(function (ch, ci) {
            ch.notes.forEach(function (n, ni) {
                var a = snapped[ci][ni], du = n.tieBack ? 0 : ch.dur
                var rel = mod(a - m.karar, 53)
                tot += du
                hist[rel] = (hist[rel] || 0) + du
                if (sc.core[mod(a, 53)]) core += du
                if (ch.tick < firstTick) { firstTick = ch.tick; first = a }
            })
        })
        phrases(tr, input.measures || [0]).forEach(function (ph) {
            var ci = ph[ph.length - 1]
            if (!tr.chords[ci].notes.length) return
            var rel = mod(snapped[ci][0] - m.karar, 53)
            ends[rel] = (ends[rel] || 0) + 1
            nEnds++
        })
        if (ln) {
            kararAll++
            if (mod(snapped[ln.ci][ln.ni], 53) === m.karar) kararVotes++
        }
    })
    if (tot <= 0) return { score: -1 }
    for (p in hist) hist[p] /= tot
    for (p in ends) ends[p] /= nEnds
    var fit = core / tot
    var karar = kararAll ? kararVotes / kararAll : 0
    var shape = prof ? overlap(hist, prof.pcs) : fit
    var endShape = prof && nEnds ? overlap(ends, prof.ends) : 0
    var startScore = 0
    var ln0 = lastNote(input.tracks[0], input.endTick)
    if (first !== null && ln0) {
        var lastAbs = snap(dec[0][ln0.ci][ln0.ni], sc.core, allowed, western).abs
        startScore = 1 - Math.min(1, Math.abs(first - lastAbs - m.start) / 31)
    }
    // How common the makam is (its number of SymbTr pieces): a rare makam has to fit a little better to win.
    var prior = periodKey && periodPrior(m.id, periodKey) !== null ? periodPrior(m.id, periodKey)
              : prof ? Math.log((prof.n + 1) / (maxProfileN() + 1)) : Math.log(1 / (maxProfileN() + 1))
    var score = 1.0 * shape + 0.6 * endShape + 0.4 * karar + 0.1 * startScore + 0.2 * fit + PRIOR_WEIGHT * prior
    if (textHit) score += 0.6
    return { score: score, fit: fit, karar: karar, shape: shape, start: startScore, tot: tot }
}

// ---- Passages (çeşnis) along a track. ----
var CESNI_NAME_TO_TYPE = { "Rast": "rast5", "Uşşak": "ussak4", "Bûselik": "buselik5", "Hicâz": "hicaz4", "Kürdî": "kurdi4",
    "Segâh": "segah4", "Hüzzam": "huzzam5", "Nikriz": "nikriz5", "Sabâ": "saba", "Hüseynî": "huseyni5", "Uzzâl": "hicaz5",
    "Çârgâh": "cargah5", "Ferahnâk": "ferahnak5", "Nişâbur": "nisabur4", "Müstear": "mustear5" }
// The çeşni a seyir step names on its perde: the usual shape, or another shape of the same name (a Hicâz with a wider
// or narrower first step) where the usual one would need a perde the 24 don't have (Hicâz on eviç in Evcârâ).
function cesniTypeAt(name, basePc) {
    var first = CESNI_NAME_TO_TYPE[name]
    if (!first) return null
    var types = [first], set = aeuSet(), t, i
    for (t in D.CESNIS)
        if (t !== first && D.CESNIS[t].name === D.CESNIS[first].name && D.CESNIS[t].steps.length === D.CESNIS[first].steps.length)
            types.push(t)
    for (i = 0; i < types.length; ++i)
        if (cesniPcs(types[i], basePc, 0).every(function (p) { return set[mod(p, 53)] })) return types[i]
    return first
}
var PERDE_NAME_TO_PC = null
function perdeNameToPc(name) {
    if (!PERDE_NAME_TO_PC) {
        PERDE_NAME_TO_PC = {}
        for (var pc in D.PERDE_NAMES) {
            PERDE_NAME_TO_PC[plain(D.PERDE_NAMES[pc][0])] = Number(pc)
            PERDE_NAME_TO_PC[plain(D.PERDE_NAMES[pc][1])] = Number(pc)
        }
        PERDE_NAME_TO_PC["irak"] = 26
        PERDE_NAME_TO_PC["huseyni asiran"] = 18
    }
    var v = PERDE_NAME_TO_PC[plain(name)]
    return v === undefined ? null : v
}

// The çeşnis a passage may be in: the makam's own (strongest), its usual visits, the period's seyir, then any çeşni on
// the makam's steady perdes.
function candidateCesnis(m, seyirSteps) {
    var list = [], seen = {}
    function add(type, basePc, prior, why) {
        var k = type + "@" + basePc
        if (seen[k] !== undefined) { if (list[seen[k]].prior < prior) list[seen[k]].prior = prior; return }
        var pcs = cesniPcs(type, basePc, 0)
        seen[k] = list.length
        list.push({ type: type, base: basePc, pcs: pcs, set: pcs.reduce(function (o, p) { o[p] = true; return o }, {}),
                    span: D.CESNIS[type].steps.reduce(function (a, b) { return a + b }, 0), prior: prior, why: why })
    }
    m.dizi.forEach(function (c) { add(c[0], mod(m.karar + c[1], 53), 0.3, "dizi") })
    ;(m.desc || []).forEach(function (c) { add(c[0], mod(m.karar + c[1], 53), 0.25, "desc") })
    ;(m.low || []).forEach(function (c) { add(c[0], mod(m.karar + c[1], 53), 0.2, "low") })
    ;(m.also || []).forEach(function (c) { add(c[0], mod(m.karar + c[1], 53), 0.25, "also") })
    ;(m.gecki || []).forEach(function (c) { add(c[0], mod(m.karar + c[1], 53), 0.12, "gecki") })
    ;(seyirSteps || []).forEach(function (step) {
        var parts = step.split("/"), pc = perdeNameToPc(parts[0]), type = pc === null ? null : cesniTypeAt(parts[1], pc)
        if (type && pc !== null) add(type, pc, 0.15, "period")
    })
    var steady = [0, 9, 18, 31, 40]
    var types = ["rast5", "rast4", "ussak4", "huseyni5", "buselik5", "buselik4", "kurdi4", "kurdi5", "hicaz4", "hicaz5",
                 "cargah5", "cargah4"]
    steady.forEach(function (b) { types.forEach(function (t) { add(t, b, -0.05, "any") }) })
    return list
}

// Is comma class p inside the arc of a çeşni (from its base up to its top)?
function inArc(c, p) { return mod(p - c.base, 53) <= c.span }

// Splits a track into phrases: after a rest, after a long note, and at most every two bars. Each phrase is a list of
// chord indexes; .cut is true when it was cut at two bars rather than ending by itself.
function phrases(track, measures) {
    var durs = []
    track.chords.forEach(function (ch) { if (ch.notes.length) durs.push(ch.dur) })
    durs.sort(function (a, b) { return a - b })
    var med = durs.length ? durs[durs.length >> 1] : 480
    var out = [], cur = [], startBar = -1
    function barOf(t) { var i = 0; while (i + 1 < measures.length && measures[i + 1] <= t) ++i; return i }
    function close(cut) { if (cur.length) { cur.cut = cut; out.push(cur); cur = [] } }
    track.chords.forEach(function (ch, ci) {
        if (!ch.notes.length) { close(false); return }
        var bar = barOf(ch.tick)
        if (cur.length && bar - startBar >= 2) close(true)
        if (!cur.length) startBar = bar
        cur.push(ci)
        if (ch.dur >= 1.5 * med && ch.dur >= 240) close(false)
    })
    close(false)
    return out
}

// ---- Tuning. ----
// Cents of comma class pc above çârgâh, by profile, without context.
function plainCents(pc, profile) {
    if (profile === "tet53") return pc * COMMA_CENTS
    if (profile === "edvar") {
        var best = 0, bd = 99
        D.EDVAR_PCS.forEach(function (e) { var d = Math.abs(mod(pc - e + 26, 53) - 26); if (d < bd) { bd = d; best = e } })
        return pythagoreanCents(best)
    }
    return pythagoreanCents(pc)
}

// Cents of comma class pc inside a çeşni (practice and 18th-19th century profiles): the steady degree from the plain
// frame, the others placed from it by the measured sizes. Returns null when the çeşni has no measurements.
var STEADY = { 0: true, 9: true, 18: true, 22: true, 31: true, 40: true, 49: true }
function cesniCents(cand, pc) {
    var t = D.CESNIS[cand.type]
    if (!t.measured) return null
    // A hicâz written with a bakiye first step (plain F over hüseynî in Hisarbûselik, çârgâh over bûselik in
    // Sûzidil) is played like the hicâz spelled with a küçük mücenneb: its second degree leaves the plain frame.
    if (STEADY[pc] && !(t.bakiyeFirst && cand.pcs.indexOf(pc) === 1)) return null
    // Segâh and Hüzzam were measured as makams on the segâh perde; elsewhere (a Segâh çeşni on eviç) their wide
    // fourth isn't known, so they keep the theory's pitches there.
    if (t.anchor && cand.base !== 48) return null
    var deg = cand.pcs.indexOf(pc)
    if (deg < 0) return null
    var a = t.anchor || 0
    var anchorPc = cand.pcs[a]
    var c = pythagoreanCents(anchorPc) + (t.measured[deg] - t.measured[a])
    // Keep it in the octave the comma class says.
    var est = pc * COMMA_CENTS
    while (c - est > 600) c -= 1200
    while (est - c > 600) c += 1200
    return c
}

function noteCents(pc, cand, profile, ctx) {
    ctx = ctx || {}
    if (profile === "practice" || profile === "ottoman") {
        // The karar sounds the same in every octave, whatever çeşni a passage is in.
        if (ctx.kararPc === pc && ctx.kararCents !== undefined) return ctx.kararCents
        if (profile === "ottoman") {
            if (D.OTTOMAN_FIXED[pc] !== undefined) return D.OTTOMAN_FIXED[pc]
            // The sabâ perde, one height wherever it falls (the sabâ çeşni or the hicâz above it).
            if (ctx.makamId === "saba" && pc === 5) return D.OTTOMAN_SABA_CENTS
        }
        var c = cand ? cesniCents(cand, pc) : null
        if (c === null) c = pythagoreanCents(pc)
        // Sabâ: segâh may sink by as much as a quarter tone on the way down to dügâh (Yarman & Karaosmanoğlu 2014).
        if (cand && cand.type === "saba" && cand.pcs.indexOf(pc) === 1 && ctx.toKarar) c -= 25
        return c
    }
    return plainCents(pc, profile)
}

// ---- Analysis. ----
// The makam the window offers for a piece in a makam the plugin doesn't know: no scale of its own, so every note is
// read as written and tuned by the çeşnis its passages show.
function otherMakam(name, kararPc) {
    return { id: "other", name: name || "", family: "other", karar: kararPc, guclu: null, start: 0, seyir: "both",
             dizi: [], desc: [], low: [], gecki: [], donanim: {} }
}
var AEU_SET = null
function aeuSet() {
    if (!AEU_SET) { AEU_SET = {}; D.PERDE_PCS.forEach(function (p) { AEU_SET[p] = true }) }
    return AEU_SET
}
function mainTrackOf(input) {
    var main = 0, most = -1
    input.tracks.forEach(function (tr, ti) {
        var n = 0
        tr.chords.forEach(function (ch) { n += ch.notes.length })
        if (n > most) { most = n; main = ti }
    })
    return main
}
function barOfTick(measures, tick) {
    var lo = 0, hi = measures.length - 1
    while (lo < hi) {
        var mid = (lo + hi + 1) >> 1
        if (measures[mid] <= tick) lo = mid; else hi = mid - 1
    }
    return lo + 1
}
// Bar numbers as ranges: [3, 4, 5, 9] -> [[3, 5], [9, 9]].
function barRanges(bars) {
    var list = Object.keys(bars).map(Number).sort(function (a, b) { return a - b })
    var out = []
    list.forEach(function (b) {
        var last = out[out.length - 1]
        if (last && b <= last[1] + 1) last[1] = b; else out.push([b, b])
    })
    return out
}

function analyse(input, options) {
    options = options || {}
    var warnings = []
    var meta = input.meta || {}
    var measures = input.measures || [0]
    var items = [{ text: meta.subtitle, where: "subtitle" }, { text: meta.workTitle, where: "workTitle" }]
        .concat((meta.texts || []).map(function (x) { return { text: x, where: "text" } }))
        .concat([{ text: meta.fileName, where: "fileName" }, { text: meta.title, where: "title" }])
    var hint = makamFromText(items)
    // A custom key signature is Turkish notation even when the notes carry no Turkish sign of their own.
    var westernAuto = !usesTurkishSigns(input) && !input.customKeySignature
    var western = options.notation === "western" ? true : options.notation === "turkish" ? false : westernAuto
    // The makam's donanım is read into unmarked notes only where the score has a custom key signature (MuseScore
    // plays none of its signs). A score without one writes what it means.
    var keyMode = options.keySignature === "donanim" ? "donanim" : options.keySignature === "written" ? "written"
                : (input.customKeySignature ? "donanim" : "written")
    var carryOpt = options.carrySigns || "auto"
    var mainTrack = mainTrackOf(input)

    // 1. The makam. The composer's period, when known, tells which makams were in use then.
    var composer0 = composerFrom(meta.composer) || composerFrom((meta.texts || []).join(" "))
    var periodKey = options.period && options.period !== "auto" && periodById(options.period) ? options.period
                  : composer0 ? periodOfComposer(composer0).id : null
    var cands = []
    var wantedId = options.makam && options.makam !== "auto" ? options.makam : null
    // The makams the title names: the one its words name, and any other that goes by the same name (a "Çârgâh" title
    // may mean the classical Çârgâh or the C-major one); the notes choose between them.
    var namedIds = {}
    if (hint && hint.id) {
        namedIds[hint.id] = true
        ;((D.NAMED_TWINS || {})[hint.id] || []).forEach(function (id) { namedIds[id] = true })
    }
    D.MAKAMS.forEach(function (mk) {
        // A makam marked auto: false is too close to another to be told apart by its notes: it is used only when it is
        // chosen or named in the title or a text.
        if (mk.auto === false && wantedId !== mk.id && !namedIds[mk.id]) return
        var r = scoreMakam(input, mk, keyMode, western, !!namedIds[mk.id], carryOpt, periodKey)
        if (r.score > -1) cands.push({ makam: mk, r: r })
    })
    cands.sort(function (a, b) { return b.r.score - a.r.score })
    if (!cands.length) return { ok: false, error: "noNotes" }
    var wanted = options.makam && options.makam !== "auto" ? options.makam : null
    var chosen = cands[0]
    if (wanted && wanted !== "other") {
        var fixed = cands.filter(function (c) { return c.makam.id === wanted })
        if (fixed.length) chosen = fixed[0]
    }
    var m = chosen.makam
    var isOther = wanted === "other" || (!wanted && !!(hint && hint.unknown))
    var decW = decodeTracks(input, null, "written", carryOpt)
    var lnMain = lastNote(input.tracks[mainTrack], input.endTick)
    if (isOther) {
        var lastPc = 31
        if (lnMain) lastPc = mod(snap(decW[mainTrack][lnMain.ci][lnMain.ni], aeuSet(), aeuSet(), western).abs, 53)
        m = otherMakam(hint && hint.unknown ? hint.unknown : "", lastPc)
        if (keyMode === "donanim" && input.customKeySignature) warnings.push({ code: "customKeyOther" })
    }
    var seenM = {}, ranking = []
    cands.forEach(function (c) { if (!seenM[c.makam.id]) { seenM[c.makam.id] = true; ranking.push(c) } })
    var second = ranking.filter(function (c) { return c.makam.id !== m.id })[0]
    var margin = second && !isOther ? chosen.r.score - second.r.score : 1
    var confidence = isOther ? (wanted ? "chosen" : "unknown")
                   : wanted ? "chosen"
                   : namedIds[m.id] ? "named" : margin > 0.15 ? "high" : margin > 0.05 ? "medium" : "low"
    // The title's name stands for another makam too and the notes chose that one: say which name the title used.
    var namedAs = !wanted && hint && hint.id && namedIds[m.id] && hint.id !== m.id ? (makamById(hint.id) || {}).name || "" : ""

    // 2. The period.
    var composer = composerFrom(meta.composer) || composerFrom((meta.texts || []).join(" "))
    var period, periodWhy
    if (options.period && options.period !== "auto" && periodById(options.period)) {
        period = periodById(options.period); periodWhy = { code: "chosen" }
    } else if (composer) {
        period = periodOfComposer(composer)
        periodWhy = { code: "composer", composer: composer.name, born: composer.born, died: composer.died, approx: composer.approx }
    } else {
        period = periodById("aeu")
        periodWhy = { code: !meta.composer ? "noComposer" : isFolk(meta.composer) ? "folk" : "composerUnknown",
                      composer: meta.composer || "" }
    }
    // The tuning: today's measured practice, unless asked to follow the period's own norms.
    var profile = options.profile && options.profile !== "auto" ? options.profile
                : options.periodTuning ? period.profile : "practice"

    // 3. The period's seyir for this makam (when the optional MakamNetz file is there).
    var seyir = null, seyirSteps = []
    var sd = options.seyirData
    if (!isOther && sd && sd.SEYIR && sd.SEYIR[m.id]) {
        var order = ["edvar", "kantemir", "nasir_dede", "hasim_bey", "yekta", "aeu"]
        var pi = order.indexOf(period.id)
        // This period's source, else the nearest one (earlier first when equally near).
        for (var dist = 0; dist < order.length && !seyir; ++dist) {
            [pi - dist, pi + dist].forEach(function (k) {
                if (seyir || k < 0 || k >= order.length) return
                var srcs = sd.SOURCES_FOR_PERIOD[order[k]] || []
                for (var q = 0; q < srcs.length; ++q)
                    if (sd.SEYIR[m.id][srcs[q]]) {
                        var s3 = sd.SEYIR[m.id][srcs[q]]
                        // A middle step that repeats where the seyir begins or ends adds nothing to the line.
                        var middle = s3[1].filter(function (x) { return s3[0].indexOf(x) < 0 && s3[2].indexOf(x) < 0 })
                        seyir = { source: sd.SOURCES[srcs[q]], sourceId: srcs[q], samePeriod: dist === 0,
                                  begin: s3[0], middle: middle, end: s3[2] }
                        break
                    }
            })
        }
        if (seyir) seyirSteps = seyir.begin.concat(seyir.middle, seyir.end)
    }
    var seyirKeys = {}
    seyirSteps.forEach(function (st) { var p2 = st.split("/"); seyirKeys[plain(p2[1]) + "@" + plain(p2[0])] = true })

    // 4. Passages, perdes and tunings, track by track.
    var dec = isOther ? decW : decodeTracks(input, m, keyMode, carryOpt)
    var sc = isOther ? { core: {}, gecki: {}, pairs: [] } : makamScale(m)
    var cl = candidateCesnis(m, seyirSteps)
    var descRule = options.descendingRule === "on"
    var anchorPc = [0, 9, 18, 22, 31, 40, 49].indexOf(m.karar) >= 0 ? m.karar : 31
    var mscore = input.mscore || { major: 4, minor: 7 }
    var notesOut = input.tracks.map(function (tr) { return tr.chords.map(function (ch) { return ch.notes.map(function () { return null }) }) })
    var found = {}, foundList = []
    var marks = [], lastMark = "", usedCesnis = {}, usedList = []
    var stats = { notes: 0, changedByDirection: 0, unfit: 0, maxCents: 0, unfitBars: {}, directionBars: {}, moved: {} }
    // The anchor: the karar (or rast) keeps its written pitch. Its octave comes from the main track's last note.
    var anchorAbs = null
    if (lnMain) {
        var dl = dec[mainTrack][lnMain.ci][lnMain.ni]
        anchorAbs = 53 * dl.oct + anchorPc
        if (Math.abs(anchorAbs - dl.abs) > 26) anchorAbs += dl.abs > anchorAbs ? 53 : -53
    } else anchorAbs = 53 * 4 + anchorPc
    var anchorOct = Math.floor(anchorAbs / 53)
    var kararAbs = anchorAbs - anchorPc + m.karar
    if (Math.abs(kararAbs - anchorAbs) > 26) kararAbs += kararAbs > anchorAbs ? -53 : 53
    var kararName = perdeName(kararAbs)
    var anchorLetter = D.NATURAL_COMMAS.indexOf(anchorPc)
    var anchorMidi = 12 * (anchorOct + 1) + [0, 2, 4, 5, 7, 9, 11][anchorLetter]
    var backbone = profile === "tet53" ? anchorPc * COMMA_CENTS : pythagoreanCents(anchorPc)
    var anchorCents = 1200 * anchorOct + backbone

    var allowedAll = {}
    var p0
    if (isOther) allowedAll = aeuSet()
    else { for (p0 in sc.core) allowedAll[p0] = true; for (p0 in sc.gecki) allowedAll[p0] = true }
    var coreSet = isOther ? aeuSet() : sc.core
    // The karar's pitch, the same in every octave and every passage.
    var kararCand = cl.filter(function (c) { return c.why === "dizi" && c.set[m.karar] })[0] || null
    var cctx = { kararPc: m.karar, makamId: m.id }
    cctx.kararCents = noteCents(m.karar, kararCand, profile, { makamId: m.id })
    // Whether the piece ends on the karar: its last note, or one of its last three phrase endings (a şarkı written
    // with repeats or a "dal segno" may end in the middle of the page).
    var endsAbs = null, endsOnKarar = true
    if (lnMain) {
        var mt = input.tracks[mainTrack]
        endsAbs = snap(dec[mainTrack][lnMain.ci][lnMain.ni], coreSet, allowedAll, western).abs
        var lastEnds = phrases(mt, measures).slice(-3).map(function (ph) {
            var ci = ph[ph.length - 1]
            return mt.chords[ci].notes.length ? mod(snap(dec[mainTrack][ci][0], coreSet, allowedAll, western).abs, 53) : -1
        })
        endsOnKarar = mod(endsAbs, 53) === m.karar || lastEnds.indexOf(m.karar) >= 0
    }

    input.tracks.forEach(function (tr, ti) {
        var phr = phrases(tr, measures)
        phr.forEach(function (ph) {
            // Readings of the phrase's notes, snapped to the makam first, to find the phrase's çeşnis.
            var items = []
            ph.forEach(function (ci) {
                tr.chords[ci].notes.forEach(function (n, ni) {
                    var dn = dec[ti][ci][ni]
                    var sn = snap(dn, coreSet, allowedAll, western)
                    items.push({ ci: ci, ni: ni, dn: dn, abs: sn.abs, fit: sn.fit, dur: n.tieBack ? 0 : tr.chords[ci].dur })
                })
            })
            if (!items.length) return
            var lastPc = mod(items[items.length - 1].abs, 53)
            // Pick up to two çeşnis that explain the phrase best.
            var left = items.slice(), picked = []
            var phraseDur = items.reduce(function (a, it) { return a + it.dur }, 0)
            for (var round = 0; round < 2 && left.length; ++round) {
                // A second çeşni only for a good part of the phrase (a few leftover notes are passing notes).
                if (round === 1 && left.reduce(function (a, it) { return a + it.dur }, 0) < 0.3 * phraseDur) break
                var best = null, bestScore = 0
                cl.forEach(function (c) {
                    var on = 0, against = 0, tot = 0, distinct = {}
                    left.forEach(function (it) {
                        var pc = mod(it.abs, 53)
                        tot += it.dur
                        if (c.set[pc]) { on += it.dur; distinct[pc] = true }
                        else if (inArc(c, pc)) against += it.dur
                    })
                    if (Object.keys(distinct).length < (c.why === "any" || round === 1 ? 3 : 2) || tot <= 0) return
                    // A phrase that ends by itself on the çeşni's first perde stops there (an asma karar).
                    var sco = (on - 2 * against) / tot + c.prior + (!ph.cut && lastPc === c.base ? 0.1 : 0)
                    if (sco > bestScore) { bestScore = sco; best = c }
                })
                if (!best) break
                picked.push(best)
                left = left.filter(function (it) { return !best.set[mod(it.abs, 53)] })
            }
            // Each note: its çeşni (by direction when two share it), its perde and its tuning.
            items.forEach(function (it, k) {
                var dn = it.dn
                var nextAbs = null
                for (var j = k + 1; j < items.length; ++j) if (items[j].abs !== it.abs) { nextAbs = items[j].abs; break }
                if (nextAbs === null) {
                    // Look past the phrase: the next chord in the track.
                    var ci2 = it.ci + 1
                    while (ci2 < tr.chords.length && nextAbs === null) {
                        var ch2 = tr.chords[ci2]
                        if (ch2.notes.length) {
                            var d2 = dec[ti][ci2][0]
                            if (d2.abs !== it.abs) nextAbs = snap(d2, coreSet, allowedAll, western).abs
                        }
                        ci2++
                    }
                }
                var dir = nextAbs === null ? "end" : nextAbs > it.abs ? "up" : "down"
                var abs = it.abs
                var bar = barOfTick(measures, tr.chords[it.ci].tick)
                // The makam's descending perde for unmarked notes on the way down (acem for eviç in Rast...), only
                // when asked for: a score usually writes what it means.
                if (descRule && dir === "down" && (dn.src === "natural" || dn.src === "key" || dn.src === "donanim")) {
                    var pc0 = mod(abs, 53)
                    sc.pairs.forEach(function (pr) {
                        if (pr.up === pc0 && nextAbs !== null && nextAbs < abs) {
                            abs = abs + mod(pr.down - pr.up + 26, 53) - 26
                            stats.changedByDirection++
                            stats.directionBars[bar] = true
                        }
                    })
                }
                var pc = mod(abs, 53)
                var cand = null
                picked.forEach(function (c) { if (!cand && c.set[pc]) cand = c })
                if (cand && (cand.why === "dizi" || cand.why === "desc")) {
                    // Between the makam's ascending and descending çeşni, go by the melody's direction.
                    var alt = cl.filter(function (c) { return c.set[pc] && c !== cand && (c.why === "dizi" || c.why === "desc") && c.base === cand.base })[0]
                    if (alt && ((dir === "down" && alt.why === "desc") || (dir === "up" && alt.why === "dizi"))) cand = alt
                }
                if (!cand) cand = cl.filter(function (c) { return c.set[pc] && (c.why === "dizi" || c.why === "low") })[0] || null
                cctx.toKarar = dir === "down" && nextAbs !== null && mod(nextAbs, 53) === m.karar
                var c = noteCents(pc, cand, profile, cctx)
                var octAbs = Math.floor(abs / 53)
                var absCents = 1200 * octAbs + c
                // Keep the comma class's own octave (a perde near C may sit just below 0 or above 1200).
                var est = abs * COMMA_CENTS
                while (absCents - est > 600) absCents -= 1200
                while (est - absCents > 600) absCents += 1200
                var target = 100 * anchorMidi + (absCents - anchorCents)
                var n = tr.chords[it.ci].notes[it.ni]
                var tuning = target - dn.cents12 - musescoreOffset(n.acc, mscore)
                tuning = Math.round(tuning * 10) / 10
                stats.notes++
                if (!it.fit && !isOther) { stats.unfit++; stats.unfitBars[bar] = true }
                if (Math.abs(tuning) > stats.maxCents) stats.maxCents = Math.abs(tuning)
                // A note that plays on another perde than its AEU reading (two commas or more away).
                if (Math.abs(abs - dn.abs) >= 2 && !n.tieBack) {
                    var mk = (dn.sign || "") + "|" + dn.letter + "|" + dn.alter + "|" + perdeName(abs).replace(/^(kaba|tiz) /, "")
                    var mv = stats.moved[mk] || (stats.moved[mk] = { sign: dn.sign || "", letter: dn.letter, alter: dn.alter,
                        to: perdeName(abs).replace(/^(kaba|tiz) /, ""), count: 0, bars: {} })
                    mv.count++
                    mv.bars[bar] = true
                }
                var baseAbs = cand ? abs - mod(abs - cand.base, 53) : null
                notesOut[ti][it.ci][it.ni] = { tuning: tuning, perde: perdeName(abs), abs: abs, dir: dir,
                                              cesni: cand ? D.CESNIS[cand.type].name + " / " + perdeName(baseAbs) : "", fit: it.fit }
            })
            if (ti === mainTrack && picked.length) {
                // The phrase's main çeşni, for a text at its end (a repeat of the one before is left out).
                var c0 = picked[0], b0abs = null, cov0 = -1
                items.forEach(function (it) {
                    if (!c0.set[mod(it.abs, 53)]) return
                    var bb = it.abs - mod(it.abs - c0.base, 53), cv = 0
                    items.forEach(function (x) { var d = x.abs - bb; if (d >= 0 && d <= c0.span && c0.set[mod(x.abs, 53)]) cv += x.dur + 1 })
                    if (cv > cov0) { cov0 = cv; b0abs = bb }
                })
                if (b0abs !== null) {
                    var name0 = D.CESNIS[c0.type].name, perde0 = perdeName(b0abs), key0 = name0 + "@" + b0abs
                    if (key0 !== lastMark) {
                        var endCi = ph[ph.length - 1]
                        marks.push({ tick: tr.chords[endCi].tick, cesni: name0, perde: perde0 })
                        lastMark = key0
                    }
                    if (!usedCesnis[c0.type]) { usedCesnis[c0.type] = { type: c0.type, phrases: 0 }; usedList.push(usedCesnis[c0.type]) }
                    usedCesnis[c0.type].phrases++
                }
            }
            if (ti === mainTrack) {
                // What the passage shows besides the makam's own çeşnis: a çeşni of the makam's dizi, descending,
                // lower or other own çeşnis, or one made only of the makam's own perdes, is the makam itself.
                picked.forEach(function (c) {
                    if (c.why === "dizi" || c.why === "desc" || c.why === "low" || c.why === "also") return
                    if (!isOther && c.pcs.every(function (q) { return sc.core[q] })) return
                    // The çeşni's octave: the base that holds most of the phrase's notes inside the çeşni's span.
                    var bAbs = null, bestCover = -1
                    items.forEach(function (it) {
                        if (!c.set[mod(it.abs, 53)]) return
                        var b0 = it.abs - mod(it.abs - c.base, 53), cover = 0
                        items.forEach(function (x) { var d = x.abs - b0; if (d >= 0 && d <= c.span && c.set[mod(x.abs, 53)]) cover += x.dur + 1 })
                        if (cover > bestCover) { bestCover = cover; bAbs = b0 }
                    })
                    if (bAbs === null) return
                    var name = D.CESNIS[c.type].name, perde = perdeName(bAbs)
                    var key = name + "@" + bAbs
                    var g = found[key]
                    if (!g) {
                        g = found[key] = { cesni: name, perde: perde, firstTick: tr.chords[ph[0]].tick, bars: {},
                                           inSeyir: !!seyirKeys[plain(name) + "@" + plain(perde)] }
                        foundList.push(g)
                    }
                    for (var b = barOfTick(measures, tr.chords[ph[0]].tick); b <= barOfTick(measures, tr.chords[ph[ph.length - 1]].tick); ++b)
                        g.bars[b] = true
                })
            }
        })
    })
    var passages = foundList.sort(function (a, b) { return a.firstTick - b.firstTick }).map(function (g) {
        return { cesni: g.cesni, perde: g.perde, bars: barRanges(g.bars), inSeyir: g.inSeyir }
    })
    var moved = Object.keys(stats.moved).map(function (k) {
        var mv = stats.moved[k]
        return { sign: mv.sign, letter: mv.letter, alter: mv.alter, to: mv.to, count: mv.count, bars: barRanges(mv.bars) }
    }).sort(function (a, b) { return b.count - a.count })

    // Warnings.
    if (hint && hint.id && !namedIds[m.id] && !wanted)
        warnings.push({ code: "textDisagrees", makam: (makamById(hint.id) || {}).name || hint.id, text: hint.text })
    if (!isOther && chosen.r.fit < 0.85) warnings.push({ code: "poorFit", fit: chosen.r.fit })
    if (!isOther && !endsOnKarar) {
        warnings.push({ code: "kararMismatch", ends: perdeName(endsAbs), karar: kararName, makam: m.name })
        if (confidence === "high" || confidence === "medium") confidence = "low"
    }

    // The makam's own çeşnis with their perdes, and how each çeşni in the piece is built.
    function cesniInfo(type, baseAbs) {
        var t = D.CESNIS[type], perdes = [perdeName(baseAbs)], a = baseAbs
        t.steps.forEach(function (st) { a += st; perdes.push(perdeName(a)) })
        return { type: type, name: t.name, eksik: !!t.eksik, size: t.steps.length + 1, steps: t.steps.slice(), perdes: perdes }
    }
    var info = { dizi: [], desc: [], also: [], seyir: m.seyir || "" }
    ;["dizi", "desc", "also"].forEach(function (k) {
        (m[k] || []).forEach(function (c) { info[k].push(cesniInfo(c[0], kararAbs + c[1])) })
    })
    info.used = usedList.sort(function (a, b) { return b.phrases - a.phrases }).map(function (u) {
        var x = cesniInfo(u.type, 0)
        return { type: x.type, name: x.name, eksik: x.eksik, size: x.size, steps: x.steps, phrases: u.phrases }
    })

    return {
        ok: true,
        makamInfo: info,
        marks: marks,
        markTrack: mainTrack,
        makam: { id: m.id, name: m.name, family: m.family, familyName: D.FAMILIES[m.family] || "", confidence: confidence,
                 namedAs: namedAs,
                 karar: kararName, guclu: m.guclu === null ? "" : perdeName(kararAbs + m.guclu),
                 hint: hint ? hint.text : "", hintWhere: hint ? hint.where : "", unknownName: hint && hint.unknown ? hint.unknown : "",
                 fit: isOther ? 1 : chosen.r.fit, endsOnKarar: endsOnKarar, ends: endsAbs === null ? "" : perdeName(endsAbs) },
        candidates: ranking.slice(0, 6).map(function (c) { return { id: c.makam.id, name: c.makam.name, score: Math.round(c.r.score * 100) / 100 } }),
        keySignature: keyMode,
        notation: western ? "western" : "turkish",
        notationAuto: westernAuto ? "western" : "turkish",
        turkishSigns: usesTurkishSigns(input),
        descendingRule: descRule,
        carrySigns: carryOpt,
        carryAuto: (function () {
            var v = Object.keys(decW.carryAuto).map(function (k) { return decW.carryAuto[k] })
            return v.every(function (x) { return x }) ? "yes" : v.every(function (x) { return !x }) ? "no" : "mixed"
        })(),
        period: { id: period.id, name: period.name, sources: period.sources, why: periodWhy },
        profile: profile,
        seyir: seyir,
        passages: passages,
        anchor: perdeName(anchorAbs),
        stats: { notes: stats.notes, unfit: stats.unfit, unfitBars: barRanges(stats.unfitBars), maxCents: stats.maxCents,
                 changedByDirection: stats.changedByDirection, directionBars: barRanges(stats.directionBars), moved: moved },
        warnings: warnings,
        notes: notesOut
    }
}

// ---- Names for the window. ----
function perdeName(abs) {
    var oct = Math.floor(abs / 53), pc = mod(abs, 53)
    var names = D.PERDE_NAMES[pc]
    if (!names) return "(" + pc + ")"
    if (oct === 4) return names[0]
    if (oct === 5) return names[1]
    if (oct === 6) return "tiz " + names[1]
    if (oct === 3) return "kaba " + names[0]
    return names[1] + " (" + oct + ")"
}

// ---- Western notation (Convert to Western notation). ----
// The nearest key of an equal-tempered piano to a perde, by its AEU (Pythagorean) pitch, spelt on the note's own letter
// (a büyük mücenneb, two semitones from its letter, moves to the next letter). n: { tpc (concert), pitch }; abs: the
// perde the plugin reads (comma position, its octave may differ from the written one). Returns { pitch, tpc } (concert).
var LETTER_SEMITONES = [0, 2, 4, 5, 7, 9, 11]
var LETTER_TPC = [14, 16, 18, 13, 15, 17, 19]
function westernNote(n, abs) {
    var cls = mod(Math.round(pythagoreanCents(mod(abs, 53)) / 100), 12)
    // The octave nearest the written note (a perde is at most a whole tone from its written letter's key).
    var target = n.pitch + mod(cls - n.pitch + 6, 12) - 6
    var L = tpcLetter(n.tpc)
    var oct = writtenOctave(n.pitch, n.tpc)
    var alter = target - (12 * (oct + 1) + LETTER_SEMITONES[L])
    while (alter >= 2) {
        if (L === 6) { L = 0; oct++ } else L++
        alter = target - (12 * (oct + 1) + LETTER_SEMITONES[L])
    }
    while (alter <= -2) {
        if (L === 0) { L = 6; oct-- } else L--
        alter = target - (12 * (oct + 1) + LETTER_SEMITONES[L])
    }
    return { pitch: target, tpc: LETTER_TPC[L] + 7 * alter }
}

// A makam's donanım (letter -> commas) on a piano: each altered letter moved to its nearest key. Returns the standard key
// signature with the same sharps or flats (sharps > 0, flats < 0, 0 for none), or null when there is none (Hicâz's
// B flat with C and F sharp, for one).
function donanimWesternKey(donanim) {
    var alt = {}
    for (var l in donanim) {
        var L = D.LETTERS.indexOf(l)
        if (L < 0) continue
        var c = Math.round(pythagoreanCents(mod(D.NATURAL_COMMAS[L] + donanim[l], 53)) / 100)
        var a = mod(c - LETTER_SEMITONES[L] + 6, 12) - 6
        if (a) alt[l] = a
    }
    var keys = Object.keys(alt)
    if (!keys.length) return 0
    var sharps = "FCGDAEB", flats = "BEADGCF"
    var dir = alt[keys[0]]
    if (dir !== 1 && dir !== -1) return null
    var order = dir > 0 ? sharps : flats
    for (var i = 0; i < keys.length; ++i) {
        if (alt[keys[i]] !== dir) return null
        if (order.indexOf(keys[i]) >= keys.length) return null
    }
    return dir * keys.length
}

// ---- Makam notation (Convert to makam notation). ----
// The AEU sign for a distance in commas from the natural letter, and the semitones MuseScore's own pitch moves by for
// it (only the sharp and flat move it: MuseScore plays the other signs as the natural note plus some cents).
var COMMA_SIGN = { "0": "NATURAL", "-1": "MIRRORED_FLAT", "1": "SHARP_SLASH", "-4": "FLAT_SLASH", "4": "SHARP",
                   "-5": "FLAT", "5": "SHARP_SLASH3", "-8": "FLAT_SLASH2", "8": "SHARP_SLASH2" }
var SIGN_SEMITONES = { NATURAL: 0, MIRRORED_FLAT: 0, SHARP_SLASH: 0, FLAT_SLASH: 0, SHARP: 1, FLAT: -1,
                       SHARP_SLASH3: 0, FLAT_SLASH2: 0, SHARP_SLASH2: 0 }

// A perde written in AEU on the note's own letter, or on the next letter when AEU has no sign for it there (a perde two
// or three commas from the letter). n: { tpc (concert), pitch }; abs: the perde the plugin reads. Returns
// { pitch, tpc (concert), letter, oct, commas, sign } or null.
function makamNote(n, abs) {
    var L0 = tpcLetter(n.tpc), oct0 = writtenOctave(n.pitch, n.tpc), best = null
    ;[0, -1, 1].forEach(function (dl) {
        var L = L0 + dl, oct = oct0
        if (L < 0) { L = 6; oct-- }
        if (L > 6) { L = 0; oct++ }
        var c = mod(abs - D.NATURAL_COMMAS[L] + 26, 53) - 26
        var sign = COMMA_SIGN[String(c)]
        if (!sign) return
        if (best && (dl !== 0 && (best.dl === 0 || Math.abs(c) >= Math.abs(best.commas)))) return
        var alter = SIGN_SEMITONES[sign]
        best = { dl: dl, letter: L, oct: oct, commas: c, sign: sign,
                 pitch: 12 * (oct + 1) + LETTER_SEMITONES[L] + alter, tpc: LETTER_TPC[L] + 7 * alter }
    })
    if (!best || Math.abs(best.pitch - n.pitch) > 2) return null
    delete best.dl
    return best
}
