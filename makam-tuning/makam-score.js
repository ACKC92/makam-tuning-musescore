.pragma library
.import "makam-analysis.js" as Makam
// Makam Tuning: the part that reads the score and writes to it (notes' tunings, çeşni texts). The window
// (makam-tuning.qml) and makam-api.qml (the same work without a window, for programs that drive the score) both use it,
// so they always do the same thing.
//
// Every function takes env, what the caller has from the plugin API:
//   { score, Element, Accidental, SCORE_START (Cursor.SCORE_START), KEYSIG (Segment.KeySig),
//     newElement(type), removeElement(element), colorEqual(a, b) (Qt.colorEqual), mscore: { major, minor } }

// The plugin's çeşni texts have a colour of their own, so that they (and only they) can be removed again.
var MARK_COLOR = "#7a4bb0"

// A çeşni text: "Bûselik on nevâ", "Nevâ'da Bûselik".
var MARK_TEMPLATE = { en: "%1 on %2", tr: "%2 %1" }

// ---- Reading the score. ----
var accNames = []
function accidentalName(env, v) {
    if (!accNames.length) {
        var list = ["NONE", "FLAT", "NATURAL", "SHARP", "SHARP2", "FLAT2", "SHARP3", "FLAT3", "NATURAL_FLAT",
            "NATURAL_SHARP", "SHARP_SHARP", "FLAT_ARROW_UP", "FLAT_ARROW_DOWN", "NATURAL_ARROW_UP", "NATURAL_ARROW_DOWN",
            "SHARP_ARROW_UP", "SHARP_ARROW_DOWN", "SHARP2_ARROW_UP", "SHARP2_ARROW_DOWN", "FLAT2_ARROW_UP",
            "FLAT2_ARROW_DOWN", "ARROW_DOWN", "ARROW_UP", "MIRRORED_FLAT", "MIRRORED_FLAT2", "SHARP_SLASH",
            "SHARP_SLASH4", "FLAT_SLASH2", "FLAT_SLASH", "SHARP_SLASH3", "SHARP_SLASH2", "SORI", "KORON",
            "ONE_COMMA_FLAT", "ONE_COMMA_SHARP", "TWO_COMMA_FLAT", "TWO_COMMA_SHARP", "THREE_COMMA_FLAT",
            "THREE_COMMA_SHARP", "FOUR_COMMA_FLAT", "FIVE_COMMA_SHARP"]
        var a = []
        list.forEach(function (n) {
            var v2 = env.Accidental[n]
            if (v2 !== undefined) a.push({ v: v2, n: n })
        })
        accNames = a
    }
    for (var i = 0; i < accNames.length; ++i)
        if (accNames[i].v === v) return accNames[i].n
    return "OTHER"
}

function textOf(e) {
    try { return String(e.plainText !== undefined ? e.plainText : e.text || "") } catch (x) { return "" }
}

function isMark(env, e) {
    try { return e.type === env.Element.STAFF_TEXT && env.colorEqual(e.color, MARK_COLOR) } catch (x) { return false }
}

function isPartTab(env) {
    try {
        var ex = env.score.excerpts
        for (var i = 0; i < ex.length; ++i)
            if (ex[i].partScore && ex[i].partScore.is(env.score)) return true
    } catch (e) {}
    return false
}

// A range selection: only its notes are tuned (the makam is found from the whole score).
function inSelection(sel, staff, tick) {
    return !sel || (staff >= sel.staff0 && staff < sel.staff1 && tick >= sel.tick0 && tick < sel.tick1)
}

function durationOf(e) {
    try { return e.actualDuration.ticks } catch (x) {}
    try { return e.duration.ticks } catch (x) {}
    return 480
}

function addChord(env, out, chords, trefs, ch, tick, dur) {
    var ns = [], rs = []
    var notes = ch.notes
    for (var i = 0; notes && i < notes.length; ++i) {
        var n = notes[i]
        // tpc1 is the concert spelling; tpc the one shown now (a transposing instrument's written note, unless
        // Concert pitch is on), which the note's sign belongs to.
        ns.push({ tpc: n.tpc1, tpcShown: n.tpc, tpc2: n.tpc2, pitch: n.pitch, acc: accidentalName(env, n.accidentalType),
                  tieBack: !!n.tieBack, tuning: Number(n.tuning) || 0 })
        if (Math.abs(Number(n.tuning) || 0) > 0.05) out.alreadyTuned++
        rs.push(n)
    }
    chords.push({ tick: tick, dur: dur, notes: ns })
    trefs.push(rs)
}

// Reads the score into the analysis' input. Returns { input, refs (the notes, in the input's order), sel,
// alreadyTuned (notes that already had a tuning), marksInScore (çeşni texts the plugin wrote), scoreTitle }.
function collect(env) {
    var score = env.score
    var out = { alreadyTuned: 0, marksInScore: 0, sel: null }
    try {
        var cs = score.selection
        if (cs && cs.isRange && cs.startSegment)
            out.sel = { tick0: cs.startSegment.tick, tick1: cs.endSegment ? cs.endSegment.tick : 1e12,
                        staff0: cs.startStaff, staff1: cs.endStaff }
    } catch (e) { out.sel = null }
    var measures = []
    // A jump that plays until a marker (D.C. al Fine, D.S. al Fine): the piece ends at the end of the bar that holds
    // that marker, not at the last written bar, which then ends the meyan.
    var untilLabel = "", markerEnd = {}
    for (var m = score.firstMeasure; m; m = m.nextMeasure) {
        measures.push(m.firstSegment.tick)
        try {
            var mels = m.elements
            for (var j = 0; mels && j < mels.length; ++j) {
                var me = mels[j]
                if (me.type === env.Element.JUMP) {
                    var until = String(me.playUntil || "").toLowerCase()
                    if (until && until !== "end") untilLabel = until
                } else if (me.type === env.Element.MARKER && me.label) {
                    markerEnd[String(me.label).toLowerCase()] = m.nextMeasure ? m.nextMeasure.firstSegment.tick : null
                }
            }
        } catch (e) {}
    }
    var endTick = untilLabel && markerEnd[untilLabel] ? markerEnd[untilLabel] : null
    var texts = []
    // Texts in the frames above the first bar (title, subtitle, composer as printed; MuseScore 4.6 and later).
    try {
        for (var mb = score.firstMeasure.prev; mb; mb = mb.prev) {
            var els = mb.elements
            for (var k = 0; els && k < els.length; ++k) texts.push(textOf(els[k]))
        }
    } catch (e) {}
    var anyKey = false, customKey = false
    var tracks = [], refs = [], keySigs = []
    var c = score.newCursor()
    for (var st = 0; st < score.nstaves; ++st) {
        var staff = score.staves[st]
        try { if (staff.part && staff.part.hasDrumStaff && !staff.part.hasPitchedStaff) continue } catch (e) {}
        for (var v = 0; v < 4; ++v) {
            c.track = st * 4 + v
            c.rewind(env.SCORE_START)
            var chords = [], trefs = []
            while (c.segment) {
                var e = c.element
                if (e && e.type === env.Element.CHORD) {
                    var graces = e.graceNotes
                    for (var g = 0; graces && g < graces.length; ++g)
                        addChord(env, out, chords, trefs, graces[g], c.tick, 0)
                    addChord(env, out, chords, trefs, e, c.tick, durationOf(e))
                } else if (e && e.type === env.Element.REST) {
                    chords.push({ tick: c.tick, dur: durationOf(e), notes: [] })
                    trefs.push([])
                }
                // Texts written over the notes (staff, system and tempo texts): the makam's name is often there.
                if (v === 0 && texts.length < 300) {
                    var ann = c.segment.annotations
                    for (var a = 0; ann && a < ann.length; ++a) {
                        if (isMark(env, ann[a])) { out.marksInScore++; continue }
                        var tx = textOf(ann[a])
                        if (tx) texts.push(tx)
                    }
                }
                c.next()
            }
            var has = chords.some(function (x) { return x.notes.length > 0 })
            if (has) {
                tracks.push({ staff: st, voice: v, chords: chords })
                refs.push(trefs)
            }
        }
        // Key signatures: a standard one (sharps or flats), or a custom one MuseScore plays as naturals.
        for (var s = score.firstSegment(env.KEYSIG); s; s = s.next) {
            if (s.segmentType !== env.KEYSIG) continue
            var ks = s.elementAt(st * 4)
            if (!ks || ks.type !== env.Element.KEYSIG) continue
            var name = ""
            try { name = String(ks.subtypeName()) } catch (e) {}
            var custom = !!name && name.indexOf("/") < 0
            keySigs.push({ staff: st, tick: s.tick, custom: custom, el: ks })
            if (custom) customKey = true
            else if (ks.concertKey !== undefined && ks.concertKey !== 0) anyKey = true
        }
    }
    out.scoreTitle = String(score.title || "") || texts[0] || String(score.scoreName || "")
    out.input = {
        meta: {
            title: String(score.title || ""),
            subtitle: String(score.metaTag("subtitle") || ""),
            composer: String(score.composer || score.metaTag("composer") || ""),
            workTitle: String(score.metaTag("workTitle") || ""),
            fileName: String(score.scoreName || ""),
            texts: texts
        },
        mscore: { major: env.mscore.major, minor: env.mscore.minor },
        measures: measures.length ? measures : [0],
        endTick: endTick,
        anyKeySignature: anyKey,
        customKeySignature: customKey,
        tracks: tracks
    }
    out.refs = refs
    out.keySigs = keySigs
    return out
}

// ---- Writing to the score. Each is one undo step (Edit > Undo takes it back). ----

// Sets every note's tuning from the analysis (only the selection's notes when there is one). Returns how many.
function applyTunings(env, col, result) {
    var n = 0
    env.score.startCmd("Makam tuning")
    try {
        for (var ti = 0; ti < col.refs.length; ++ti)
            for (var ci = 0; ci < col.refs[ti].length; ++ci)
                for (var ni = 0; ni < col.refs[ti][ci].length; ++ni) {
                    var r = result.notes[ti][ci][ni]
                    if (!r || !inSelection(col.sel, col.input.tracks[ti].staff, col.input.tracks[ti].chords[ci].tick)) continue
                    col.refs[ti][ci][ni].tuning = r.tuning
                    ++n
                }
    } finally {
        env.score.endCmd()
    }
    return n
}

// Sets every note's tuning back to 0 (only the selection's notes when there is one). Returns how many.
function removeTunings(env, col) {
    var n = 0
    env.score.startCmd("Remove makam tuning")
    try {
        for (var ti = 0; ti < col.refs.length; ++ti)
            for (var ci = 0; ci < col.refs[ti].length; ++ci)
                for (var ni = 0; ni < col.refs[ti][ci].length; ++ni) {
                    if (!inSelection(col.sel, col.input.tracks[ti].staff, col.input.tracks[ti].chords[ci].tick)) continue
                    col.refs[ti][ci][ni].tuning = 0
                    ++n
                }
    } finally {
        env.score.endCmd()
    }
    return n
}

// Turkish locative after a perde name, as a proper noun: "Nevâ'da", "Rast'ta", "Eviç'te", "Hüseynî'de".
function locative(name) {
    var words = String(name).split(" ").map(function (w) { return w.charAt(0).toLocaleUpperCase("tr-TR") + w.slice(1) })
    var w = words.join(" "), lower = w.toLocaleLowerCase("tr-TR")
    var vowel = "a"
    for (var i = lower.length - 1; i >= 0; --i) {
        var ch = lower[i]
        if ("aıouâû".indexOf(ch) >= 0) { vowel = "a"; break }
        if ("eiöüî".indexOf(ch) >= 0) { vowel = "e"; break }
    }
    var hard = "çfhkpsşt".indexOf(lower[lower.length - 1]) >= 0
    return w + "'" + (hard ? "t" : "d") + vowel
}

function markText(mk, lang) {
    var tr = lang === "tr"
    return (tr ? MARK_TEMPLATE.tr : MARK_TEMPLATE.en).split("%1").join(mk.cesni).split("%2").join(tr ? locative(mk.perde) : mk.perde)
}

// Removes the plugin's çeşni texts (no undo step of its own). Returns how many.
function removeMarksIn(env) {
    var n = 0, c = env.score.newCursor()
    for (var st = 0; st < env.score.nstaves; ++st) {
        c.track = st * 4
        c.rewind(env.SCORE_START)
        while (c.segment) {
            var ann = c.segment.annotations
            for (var i = ann ? ann.length - 1 : -1; i >= 0; --i)
                if (isMark(env, ann[i])) { env.removeElement(ann[i]); n++ }
            c.next()
        }
    }
    return n
}

// Writes each phrase's çeşni above its last note (replacing earlier ones). Returns how many.
function writeMarks(env, col, result, lang) {
    if (!result || !result.ok || !result.marks.length) return 0
    var tr = col.input.tracks[result.markTrack]
    var n = 0
    env.score.startCmd("Makam tuning: çeşni texts")
    try {
        removeMarksIn(env)
        var c = env.score.newCursor()
        c.track = tr.staff * 4 + tr.voice
        result.marks.forEach(function (mk) {
            c.rewindToTick(mk.tick)
            var e = env.newElement(env.Element.STAFF_TEXT)
            e.text = markText(mk, lang)
            e.color = MARK_COLOR
            c.add(e)
            ++n
        })
    } finally {
        env.score.endCmd()
    }
    return n
}

// Removes the plugin's çeşni texts as one undo step. Returns how many.
function removeMarks(env) {
    var n = 0
    env.score.startCmd("Makam tuning: remove çeşni texts")
    try { n = removeMarksIn(env) } finally { env.score.endCmd() }
    return n
}

// ---- Western notation: Convert to Western notation / Back to makam notation. ----
// The notes' makam spelling, sign and tuning are kept in the score (a meta tag, saved with the file), so the makam
// notation can come back after the file is closed and opened again. A hidden donanım is shown again. One a standard key
// signature took the place of cannot be made again by a plugin (plugins can only make standard ones): its signs are
// written on the notes instead.
var STATE_TAG = "makamTuningNotation"
var SIGN_FOR_COMMAS = { "-1": "MIRRORED_FLAT", "1": "SHARP_SLASH", "-4": "FLAT_SLASH", "4": "SHARP", "-5": "FLAT",
                        "5": "SHARP_SLASH3", "-8": "FLAT_SLASH2", "8": "SHARP_SLASH2", "0": "NATURAL",
                        "-9": "FLAT2", "9": "SHARP2" }
var LETTERS = ["C", "D", "E", "F", "G", "A", "B"]

function readState(env) {
    var s = null
    try { s = JSON.parse(String(env.score.metaTag(STATE_TAG) || "")) } catch (e) {}
    if (!s || s.v !== 1 || !s.notes) s = { v: 1, makam: "", donanim: {}, notes: {}, keys: [] }
    return s
}

function writeState(env, s) {
    var empty = !Object.keys(s.notes).length && !s.keys.length
    env.score.setMetaTag(STATE_TAG, empty ? "" : JSON.stringify(s))
}

// A note's place in the score that survives saving: track, tick and its order among the track's notes at that tick.
function noteKeys(col) {
    return col.refs.map(function (tr, ti) {
        var t = col.input.tracks[ti], seen = {}
        return tr.map(function (ch, ci) {
            var tick = t.chords[ci].tick
            return ch.map(function () {
                var k = seen[tick] || 0
                seen[tick] = k + 1
                return (t.staff * 4 + t.voice) + ":" + tick + ":" + k
            })
        })
    })
}

// Where a stored note stands now. A note the plugin wrote in Western notation (d "w", or none in older files):
// "western" (as converted), "makam" (as before), "same" or "edited" (changed since). One it wrote in makam notation
// (d "m"): "makamConv" (as converted, whatever its tuning: Apply may tune it again), "westernOrig" (as before), "same"
// or "edited".
function entryState(env, e, n) {
    // The sign is not compared: MuseScore puts in the sharps, flats and naturals a note needs by itself.
    var tu = Number(n.tuning) || 0
    if (e.d === "m") {
        var conv = n.pitch === e.np && n.tpc1 === e.nt
        var orig = n.pitch === e.p && n.tpc1 === e.t1 && Math.abs(tu - e.tu) < 0.05
        if (conv && orig) {
            // A B koma flat and a plain B have the same pitch and spelling: the sign or the tuning tells them apart.
            if (e.na !== "NONE" && e.na !== e.a && accidentalName(env, n.accidentalType) === e.na) return "makamConv"
            return Math.abs(tu - e.tu) >= 0.05 ? "makamConv" : "same"
        }
        return conv ? "makamConv" : orig ? "westernOrig" : "edited"
    }
    var western = n.pitch === e.np && n.tpc1 === e.nt && Math.abs(tu) < 0.05
    var makam = n.pitch === e.p && n.tpc1 === e.t1 && Math.abs(tu - e.tu) < 0.05
    if (western && makam) {
        // The same note in both: its sign tells them apart, when it had one of its own (a koma flat on a B, say).
        if (e.a === "NONE" || e.a === e.na) return "same"
        return accidentalName(env, n.accidentalType) === e.a ? "makam" : "western"
    }
    return western ? "western" : makam ? "makam" : "edited"
}

function forEachNote(col, fn) {
    var keys = noteKeys(col)
    for (var ti = 0; ti < col.refs.length; ++ti)
        for (var ci = 0; ci < col.refs[ti].length; ++ci)
            for (var ni = 0; ni < col.refs[ti][ci].length; ++ni)
                fn(ti, ci, ni, keys[ti][ci][ni], col.refs[ti][ci][ni],
                   inSelection(col.sel, col.input.tracks[ti].staff, col.input.tracks[ti].chords[ci].tick))
}

// Is the score (or the selection) in a notation the plugin wrote? { western: notes it wrote in Western notation that
// are still so, makamConv: notes it wrote in makam notation that are still so, edited: notes changed since, and the
// same counts for the selection (InScope) }.
function notationState(env, col) {
    var s = readState(env)
    var out = { western: 0, makam: 0, edited: 0, westernInScope: 0, makamInScope: 0, makamConv: 0, makamConvInScope: 0 }
    if (!Object.keys(s.notes).length) return out
    forEachNote(col, function (ti, ci, ni, key, n, inSel) {
        var e = s.notes[key]
        if (!e) return
        var st = entryState(env, e, n)
        if (st === "western") { out.western++; if (inSel) out.westernInScope++ }
        else if (st === "makam") { out.makam++; if (inSel) out.makamInScope++ }
        else if (st === "makamConv") { out.makamConv++; if (inSel) out.makamConvInScope++ }
        else if (st === "edited") out.edited++
    })
    return out
}

// Key signatures of a staff, in time order: [{ tick, custom, key (concert sharps > 0, flats < 0) }].
function keysOfStaff(env, st) {
    var list = []
    for (var s = env.score.firstSegment(env.KEYSIG); s; s = s.next) {
        if (s.segmentType !== env.KEYSIG) continue
        var ks = s.elementAt(st * 4)
        if (!ks || ks.type !== env.Element.KEYSIG) continue
        var name = ""
        try { name = String(ks.subtypeName()) } catch (e) {}
        list.push({ tick: s.tick, custom: !!name && name.indexOf("/") < 0, key: Number(ks.concertKey) || 0, el: ks })
    }
    return list
}

function keyAt(list, tick) {
    var k = null
    for (var i = 0; i < list.length && list[i].tick <= tick; ++i) k = list[i]
    return k || { tick: 0, custom: false, key: 0 }
}

// The commas a standard key signature gives a letter (a sharp is a bakiye, a flat a küçük mücenneb, as MuseScore reads them).
function keyCommas(key, letter) {
    if (key > 0) return "FCGDAEB".indexOf(letter) < key && "FCGDAEB".indexOf(letter) >= 0 ? 4 : 0
    if (key < 0) return "BEADGCF".indexOf(letter) < -key && "BEADGCF".indexOf(letter) >= 0 ? -5 : 0
    return 0
}

// Writes the score (or the selection) in the nearest equal-tempered notes. result: the analysis (each note's perde).
// With no selection, a custom key signature (donanım) is replaced by the standard one with the same sharps and flats,
// or hidden when there is none. Returns { notes, key (the standard key signature put in, or null), removed (true when
// a donanım was hidden) }.
function toWestern(env, col, result) {
    var out = { notes: 0, key: null, removed: false }
    if (!result || !result.ok) return out
    var makam = Makam.makamById(result.makam.id) || {}
    var donanim = makam.donanim || {}
    var s = readState(env)
    // A new makam forgets notes stored for another one that are back in makam notation.
    s.makam = result.makam.id
    s.donanim = donanim
    var std = Makam.donanimWesternKey(donanim)
    env.score.startCmd("Convert to Western notation")
    try {
        var staffKeys = {}
        if (!col.sel) {
            var cur = env.score.newCursor()
            col.keySigs.forEach(function (ks) {
                if (!ks.custom || !ks.el.visible) return
                if (std === null) {
                    // No standard key signature has the same sharps and flats: the donanım is hidden (it stays in the
                    // score, so it can come back exactly), and the notes it alters get their signs.
                    ks.el.visible = false
                    s.keys.push({ staff: ks.staff, tick: ks.tick, hidden: true })
                    out.removed = true
                } else {
                    var k = env.newElement(env.Element.KEYSIG)
                    k.concertKey = std
                    cur.track = ks.staff * 4
                    cur.rewindToTick(ks.tick)
                    cur.add(k)
                    s.keys.push({ staff: ks.staff, tick: ks.tick })
                    out.key = std
                }
            })
        }
        forEachNote(col, function (ti, ci, ni, key, n, inSel) {
            if (!inSel) return
            var r = result.notes[ti][ci][ni]
            if (!r) return
            var old = s.notes[key]
            if (old && (entryState(env, old, n) === "western" || (old.d === "m" && entryState(env, old, n) !== "westernOrig"))) return
            var w = Makam.westernNote({ pitch: n.pitch, tpc: n.tpc1 }, r.abs)
            var na = "NONE"
            // Where the donanım stays (in a selection, or hidden), a letter it alters gets its sign on the note.
            {
                var st = col.input.tracks[ti].staff
                var ksl = staffKeys[st] || (staffKeys[st] = keysOfStaff(env, st))
                var at = keyAt(ksl, col.input.tracks[ti].chords[ci].tick)
                var letter = LETTERS[Makam.tpcLetter(w.tpc)]
                if (at.custom && donanim[letter] !== undefined) {
                    var alt = Makam.tpcAlter(w.tpc)
                    // A hidden donanım's koma and bakiye signs aren't counted by MuseScore, and it adds the naturals its
                    // sharps and flats need by itself: so a natural is written only under one that shows.
                    na = alt === 0 ? (at.el && !at.el.visible ? "NONE" : "NATURAL") : alt === 1 ? "SHARP" : alt === -1 ? "FLAT" : alt === 2 ? "SHARP2" : "FLAT2"
                }
            }
            var e = { a: accidentalName(env, n.accidentalType), p: n.pitch, t1: n.tpc1, t2: n.tpc2,
                      tu: Math.round((Number(n.tuning) || 0) * 10) / 10, np: w.pitch, nt: w.tpc, na: na }
            n.accidentalType = env.Accidental[na]
            n.pitch = w.pitch
            n.tpc1 = w.tpc
            n.tpc2 = w.tpc + (e.t2 - e.t1)
            n.tuning = 0
            s.notes[key] = e
            out.notes++
        })
    } finally {
        env.score.endCmd()
    }
    writeState(env, s)
    return out
}

// Brings the makam notation back (the selection's notes only when there is one). Returns { notes, edited (notes changed since the conversion, left as they are),
// keys (custom key signatures put back), signsWritten (notes that got the donanım's sign because it could not come back) }.
function restoreNotation(env, col) {
    var out = { notes: 0, edited: 0, keys: 0, signsWritten: 0 }
    var s = readState(env)
    env.score.startCmd("Back to makam notation")
    try {
        var cur = env.score.newCursor()
        if (!col.sel) {
            var keep = []
            s.keys.forEach(function (k) {
                if (k.d === "m") { keep.push(k); return }
                if (k.hidden) {
                    var list = keysOfStaff(env, k.staff)
                    for (var i = 0; i < list.length; ++i)
                        if (list[i].tick === k.tick && list[i].custom) { list[i].el.visible = true; out.keys++ }
                    return
                }
                cur.track = k.staff * 4
                cur.rewindToTick(k.tick)
                // A custom donanım a standard key signature took the place of cannot be made again by a plugin: the
                // part of it a standard key signature can show stays (or none), and the rest goes on the notes.
                var plain = {}
                for (var l in s.donanim) if (s.donanim[l] === 4 || s.donanim[l] === -5) plain[l] = s.donanim[l]
                var std = Makam.donanimWesternKey(plain)
                var k2 = env.newElement(env.Element.KEYSIG)
                k2.concertKey = std === null ? 0 : std
                cur.add(k2)
            })
            s.keys = keep
        }
        var staffKeys = {}
        forEachNote(col, function (ti, ci, ni, key, n, inSel) {
            if (!inSel) return
            var e = s.notes[key]
            if (!e || e.d === "m") return
            var st0 = entryState(env, e, n)
            if (st0 === "edited") { out.edited++; return }
            if (st0 !== "western" && st0 !== "same") return
            var acc = e.a
            if (acc === "NONE") {
                var letter = LETTERS[Makam.tpcLetter(e.t1)]
                var c = s.donanim[letter]
                if (c !== undefined) {
                    var st = col.input.tracks[ti].staff
                    var ksl = staffKeys[st] || (staffKeys[st] = keysOfStaff(env, st))
                    var at = keyAt(ksl, col.input.tracks[ti].chords[ci].tick)
                    if (!at.custom && keyCommas(at.key, letter) !== c && SIGN_FOR_COMMAS[String(c)]) {
                        acc = SIGN_FOR_COMMAS[String(c)]
                        out.signsWritten++
                    }
                }
            }
            n.accidentalType = env.Accidental[acc]
            n.pitch = e.p
            n.tpc1 = e.t1
            n.tpc2 = e.t2
            n.tuning = Math.round((e.tu + Makam.musescoreOffset(e.a, env.mscore) - Makam.musescoreOffset(acc, env.mscore)) * 10) / 10
            // The note as it is now is its makam notation (with the sign written on it).
            e.a = acc
            e.tu = n.tuning
            out.notes++
        })
    } finally {
        env.score.endCmd()
    }
    writeState(env, s)
    return out
}

// ---- Makam notation: Convert to makam notation / Back to Western notation. ----
// The other way: a score written with Western sharps and flats gets the AEU sign of the perde the plugin reads for each
// note, once a bar as engravers write it, and its tuning. The Western notation is kept in the same meta tag (d "m").

// The bar a tick is in (col.input.measures holds each bar's first tick).
function barOf(col, tick) {
    var ms = col.input.measures, lo = 0, hi = ms.length - 1
    while (lo < hi) {
        var mid = (lo + hi + 1) >> 1
        if (ms[mid] <= tick) lo = mid; else hi = mid - 1
    }
    return lo
}

// Writes the score (or the selection) in makam notation and tunes it. result: the analysis of the score as it is now
// (Western notation: each note's perde and tuning). With no selection, a standard key signature stays where its sharps
// and flats are the makam's perdes too (Rast's F sharp is eviç), and is taken out where they aren't (Hicâz's B flat is
// dik kürdî, not kürdî): its signs then go on the notes. Returns { notes, keysRemoved, skipped (notes with no AEU sign
// for their perde, left as they are) }.
function toMakamNotation(env, col, result) {
    var out = { notes: 0, keysRemoved: 0, skipped: 0 }
    if (!result || !result.ok) return out
    var s = readState(env)
    var mscore = env.mscore
    // Each note's new spelling, staff by staff in time order.
    var byStaff = {}
    forEachNote(col, function (ti, ci, ni, key, n, inSel) {
        var tr = col.input.tracks[ti], tick = tr.chords[ci].tick
        var r = result.notes[ti][ci][ni]
        var item = { ti: ti, ci: ci, ni: ni, key: key, n: n, tick: tick, inSel: inSel, r: r, mk: null,
                     tieBack: !!n.tieBack, seq: 0 }
        var old = s.notes[key]
        var busy = old && (old.d === "m" ? entryState(env, old, n) !== "westernOrig" : entryState(env, old, n) === "western")
        if (inSel && r && !busy) item.mk = Makam.makamNote({ pitch: n.pitch, tpc: n.tpc1 }, r.abs)
        if (inSel && r && !busy && !item.mk) out.skipped++
        var list = byStaff[tr.staff] || (byStaff[tr.staff] = [])
        item.seq = list.length
        list.push(item)
    })
    env.score.startCmd("Convert to makam notation")
    try {
        var cur = env.score.newCursor()
        for (var st in byStaff) {
            var list = byStaff[st].sort(function (a, b) { return a.tick - b.tick || a.seq - b.seq })
            var keys = keysOfStaff(env, Number(st)).filter(function (k) { return !k.custom })
            // A standard key signature stays only if every note it alters is the makam's perde for that sign.
            if (!col.sel) {
                keys.forEach(function (k, i) {
                    if (!k.key) return
                    var end = i + 1 < keys.length ? keys[i + 1].tick : 1e12
                    var clash = list.some(function (it) {
                        if (!it.mk || it.tick < k.tick || it.tick >= end) return false
                        var kc = keyCommas(k.key, LETTERS[it.mk.letter])
                        var wAlt = Makam.tpcAlter(it.n.tpc1)
                        return kc !== 0 && wAlt === (kc > 0 ? 1 : -1) && it.mk.commas !== kc
                    })
                    if (!clash) return
                    var k2 = env.newElement(env.Element.KEYSIG)
                    k2.concertKey = 0
                    cur.track = Number(st) * 4
                    cur.rewindToTick(k.tick)
                    cur.add(k2)
                    s.keys.push({ d: "m", staff: Number(st), tick: k.tick, key: k.key })
                    out.keysRemoved++
                    k.key = 0
                })
            }
            // A sign once a bar: a note gets one when its letter and octave in that bar last had another.
            var shown = {}
            list.forEach(function (it) {
                var kAt = keyAt(keys, it.tick)
                if (!it.mk) {
                    // A note left as it is still counts for the signs after it.
                    var info = Makam.accidentalInfo(accidentalName(env, it.n.accidentalType))
                    if (info && !it.tieBack)
                        shown[barOf(col, it.tick) + ":" + Makam.tpcLetter(it.n.tpc1) + ":" + Makam.writtenOctave(it.n.pitch, it.n.tpc1)] = info.c
                    return
                }
                var mk = it.mk, n = it.n
                var bk = barOf(col, it.tick) + ":" + mk.letter + ":" + mk.oct
                var before = shown[bk] !== undefined ? shown[bk] : keyCommas(kAt.key, LETTERS[mk.letter])
                var acc = it.tieBack || before === mk.commas ? "NONE" : mk.sign
                if (!it.tieBack) shown[bk] = mk.commas
                var e = { d: "m", a: accidentalName(env, n.accidentalType), p: n.pitch, t1: n.tpc1, t2: n.tpc2,
                          tu: Math.round((Number(n.tuning) || 0) * 10) / 10, np: mk.pitch, nt: mk.tpc, na: acc }
                var tuning = it.r.tuning + 100 * (n.pitch - mk.pitch) + Makam.musescoreOffset(e.a, mscore)
                             - Makam.musescoreOffset(acc, mscore)
                n.accidentalType = env.Accidental[acc]
                n.pitch = mk.pitch
                n.tpc1 = mk.tpc
                n.tpc2 = mk.tpc + (e.t2 - e.t1)
                n.tuning = Math.round(tuning * 10) / 10
                s.notes[it.key] = e
                out.notes++
            })
        }
    } finally {
        env.score.endCmd()
    }
    s.makam = result.makam.id
    writeState(env, s)
    return out
}

// Brings the Western notation back (the selection's notes only when there is one), with no tuning: the notes' old
// signs, and with no selection the key signatures that were taken out. Returns { notes, edited, keys }.
function restoreWesternNotation(env, col) {
    var out = { notes: 0, edited: 0, keys: 0 }
    var s = readState(env)
    env.score.startCmd("Back to Western notation")
    try {
        if (!col.sel) {
            var cur = env.score.newCursor(), keep = []
            s.keys.forEach(function (k) {
                if (k.d !== "m") { keep.push(k); return }
                var k2 = env.newElement(env.Element.KEYSIG)
                k2.concertKey = k.key
                cur.track = k.staff * 4
                cur.rewindToTick(k.tick)
                cur.add(k2)
                out.keys++
            })
            s.keys = keep
        }
        forEachNote(col, function (ti, ci, ni, key, n, inSel) {
            if (!inSel) return
            var e = s.notes[key]
            if (!e || e.d !== "m") return
            var st = entryState(env, e, n)
            if (st === "edited") { out.edited++; return }
            if (st !== "makamConv" && st !== "same") return
            n.accidentalType = env.Accidental[e.a]
            n.pitch = e.p
            n.tpc1 = e.t1
            n.tpc2 = e.t2
            // With no tuning, as the Western notation plays.
            n.tuning = 0
            e.tu = 0
            out.notes++
        })
    } finally {
        env.score.endCmd()
    }
    writeState(env, s)
    return out
}
