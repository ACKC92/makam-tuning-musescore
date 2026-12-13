.pragma library
// Builds a stand-in for MuseScore's curScore from plain data: the parts of the plugin API the plugin uses.
// data: { meta: {title, subtitle, composer, fileName}, measures: [tick...],
//         staves: [ { keySig: {key, custom}, voices: [ { chords: [ {tick, dur, notes: [{tpc, pitch, acc, tieBack}]} ] } ] } ],
//         texts: [{tick, text}] }
// enums: { Accidental, Element, Segment }
function make(data, E) {
    var log = { cmds: [], notes: [] }
    var measures = data.measures.map(function (t, i) { return { firstSegment: { tick: t }, ticks: { ticks: 0 }, index: i } })
    var frame = { elements: [data.meta.title, data.meta.subtitle, data.meta.composer].filter(function (x) { return x })
                              .map(function (s) { return { plainText: s, text: s } }), prev: null }
    measures.forEach(function (m, i) { m.nextMeasure = measures[i + 1] || null; m.prev = i === 0 ? frame : measures[i - 1] })
    var tracks = {}
    data.staves.forEach(function (st, si) {
        st.voices.forEach(function (v, vi) {
            tracks[si * 4 + vi] = v.chords.map(function (ch) {
                if (!ch.notes.length) return { tick: ch.tick, el: { type: E.Element.REST, actualDuration: { ticks: ch.dur } } }
                var notes = ch.notes.map(function (n) {
                    var note = { tpc1: n.tpc, tpc2: n.tpc, tpc: n.tpc, pitch: n.pitch, accidentalType: E.Accidental[n.acc || "NONE"],
                                 tieBack: n.tieBack ? {} : null, tuning: 0, _acc: n.acc || "NONE", _tick: ch.tick }
                    log.notes.push(note)
                    return note
                })
                return { tick: ch.tick, el: { type: E.Element.CHORD, notes: notes, graceNotes: [], actualDuration: { ticks: ch.dur } } }
            })
        })
    })
    var textsAt = {}
    ;(data.texts || []).forEach(function (t) { (textsAt[t.tick] = textsAt[t.tick] || []).push({ plainText: t.text, text: t.text }) })
    log.added = []
    log.removed = []
    function cursor() {
        var c = { _track: 0, _i: 0, _list: [] }
        Object.defineProperty(c, "track", { get: function () { return c._track }, set: function (v) { c._track = v; c._list = tracks[v] || [] } })
        Object.defineProperty(c, "segment", { get: function () {
            var it = c._list[c._i]
            return it ? { annotations: textsAt[it.tick] || [], tick: it.tick } : null } })
        Object.defineProperty(c, "element", { get: function () { var it = c._list[c._i]; return it ? it.el : null } })
        Object.defineProperty(c, "tick", { get: function () { var it = c._list[c._i]; return it ? it.tick : 0 } })
        c.rewind = function () { c._i = 0 }
        c.next = function () { c._i++; return c._i < c._list.length }
        c.rewindToTick = function (t) { c._i = 0; while (c._i < c._list.length && c._list[c._i].tick < t) c._i++ }
        // Adds a text at the cursor: the stand-in keeps it with the texts of that tick, as MuseScore's segment does.
        c.add = function (el) {
            // A key signature takes the place of the staff's own (the stand-in has one per staff, at the start).
            if (el.type === E.Element.KEYSIG) {
                keyEls[Math.floor(c._track / 4)] = keyEl({ key: el.concertKey, custom: false })
                log.cmds.push("keysig:" + el.concertKey)
                return
            }
            var it = c._list[c._i]
            if (!it) return
            el.track = c._track
            el.plainText = el.text
            ;(textsAt[it.tick] = textsAt[it.tick] || []).push(el)
            log.added.push({ tick: it.tick, track: c._track, text: el.text, color: String(el.color) })
        }
        return c
    }
    function keyEl(k) {
        return { type: E.Element.KEYSIG, concertKey: k.key || 0, visible: true,
                 subtypeName: function () { return k.custom ? "Custom" : "C major / A minor" } }
    }
    var keyEls = data.staves.map(function (st) { return st.keySig ? keyEl(st.keySig) : null })
    var tags = {}
    var score = {
        title: data.meta.title || "", composer: data.meta.composer || "", scoreName: data.meta.fileName || "",
        nstaves: data.staves.length,
        staves: data.staves.map(function () { return { part: { hasDrumStaff: false, hasPitchedStaff: true } } }),
        excerpts: [],
        // A range selection, when the stand-in was given one.
        selection: data.selection ? { isRange: true, startSegment: { tick: data.selection.tick0 },
                                      endSegment: data.selection.tick1 === null ? null : { tick: data.selection.tick1 },
                                      startStaff: data.selection.staff0, endStaff: data.selection.staff1 }
                                  : { isRange: false, startSegment: null, endSegment: null, startStaff: 0, endStaff: 0 },
        firstMeasure: measures[0],
        metaTag: function (k) { return tags[k] !== undefined ? tags[k] : k === "subtitle" ? (data.meta.subtitle || "") : k === "composer" ? (data.meta.composer || "") : "" },
        setMetaTag: function (k, v) { tags[k] = v },
        newCursor: cursor,
        firstSegment: function (type) {
            if (type !== E.Segment.KeySig) return null
            return { segmentType: E.Segment.KeySig, next: null, tick: 0,
                     elementAt: function (track) { return keyEls[Math.floor(track / 4)] || null } }
        },
        _remove: function (el) {
            for (var t in textsAt) {
                var i = textsAt[t].indexOf(el)
                if (i >= 0) { textsAt[t].splice(i, 1); log.removed.push({ tick: Number(t), text: el.text }); return }
            }
        },
        startCmd: function (name) { log.cmds.push("start:" + name) },
        endCmd: function () { log.cmds.push("end") },
        _log: log
    }
    return score
}
