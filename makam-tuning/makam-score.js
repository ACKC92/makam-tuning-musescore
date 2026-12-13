.pragma library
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
        ns.push({ tpc: n.tpc1, tpcShown: n.tpc, pitch: n.pitch, acc: accidentalName(env, n.accidentalType), tieBack: !!n.tieBack })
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
    var tracks = [], refs = []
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
            if (name && name.indexOf("/") < 0) customKey = true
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
