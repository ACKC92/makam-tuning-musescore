// Makam Tuning without its window: the same analysis, tuning and çeşni texts as the window (makam-score.js and
// makam-analysis.js do the work for both), for a program that drives the score, such as the Claude bridge. That
// program creates this with Qt.createComponent and calls run(); it is not a plugin of its own and never shows a window.
//
// run(operation, options, env)
//   operation: "analyse" | "tune" | "removeTuning" | "writeMarks" | "removeMarks" | "choices" | "notation" (is the
//              score in a notation the plugin wrote) | "toWestern" | "toMakam" (Convert to Western notation and back) |
//              "toMakamNotation" | "toWesternBack" (Convert to makam notation, which also tunes, and back)
//   options:   the window's settings: { makam, period, profile, notation, keySignature, descendingRule, carrySigns,
//              periodTuning, language } (all optional; "auto" where the window says Automatic)
//   env:       what makam-score.js needs from the plugin API (see there)
// Every change to the score is one undo step, named as the window names it.
import QtQuick
import FileIO 3.0

import "makam-analysis.js" as Makam
import "makam-theory-data.js" as TheoryData
import "makam-score.js" as MakamScore

QtObject {
    id: api

    // Raised when run()'s operations or results change in a way a caller must know about. (The plug-in's own version
    // is the one in makam-tuning.qml.)
    readonly property int apiVersion: 2

    property var seyirData: null
    property bool seyirLoaded: false
    property FileIO seyirFile: FileIO {}

    function loadSeyir() {
        seyirLoaded = true
        try {
            var url = Qt.resolvedUrl("period-seyir-makamnetz.json").toString()
            var path = decodeURIComponent(url.replace(/^file:\/\/\/([A-Za-z]:)/, "$1").replace(/^file:\/\//, ""))
            seyirFile.source = path
            seyirData = seyirFile.exists() ? JSON.parse(seyirFile.read()) : null
        } catch (e) {
            seyirData = null
        }
    }

    function word(v, fallback) { return typeof v === "string" && v !== "" ? v : fallback }

    function options(o) {
        return {
            makam: word(o.makam, "auto"), period: word(o.period, "auto"), profile: word(o.profile, "auto"),
            notation: word(o.notation, "auto"), keySignature: word(o.keySignature, "auto"),
            descendingRule: o.descendingRule === "on" ? "on" : "off", carrySigns: word(o.carrySigns, "auto"),
            periodTuning: o.periodTuning === true, seyirData: seyirData
        }
    }

    function barOf(col, tick) { return Makam.barOfTick(col.input.measures, tick) }

    function scoreInfo(col) {
        var s = col.sel
        return {
            title: col.scoreTitle,
            notesAlreadyTuned: col.alreadyTuned,
            cesniTextsInScore: col.marksInScore,
            // A range selection limits tuning to its notes (the makam is still found from the whole score).
            selection: s ? { firstBar: barOf(col, s.tick0), lastBar: barOf(col, Math.max(s.tick0, s.tick1 - 1)),
                             firstStaff: s.staff0 + 1, lastStaff: s.staff1 } : null
        }
    }

    // The analysis without its note-by-note list, with bar numbers where it has ticks.
    function summary(result, col) {
        var out = {}
        for (var k in result) if (k !== "notes") out[k] = result[k]
        out.marks = (result.marks || []).map(function (mk) {
            return { bar: barOf(col, mk.tick), cesni: mk.cesni, perde: mk.perde }
        })
        out.score = scoreInfo(col)
        return out
    }

    function choices() {
        return {
            ok: true,
            apiVersion: apiVersion,
            makams: TheoryData.MAKAMS.map(function (m) {
                return { id: m.id, name: m.name, family: m.family, foundFromNotes: m.auto !== false }
            }),
            periods: TheoryData.PERIODS.map(function (p) { return { id: p.id, name: p.name, tuning: p.profile } }),
            tunings: TheoryData.PROFILES.map(function (p) { return { id: p.id, name: p.name } }),
            notation: ["auto", "turkish", "western"],
            keySignature: ["auto", "donanim", "written"],
            carrySigns: ["auto", "yes", "no"],
            descendingRule: ["off", "on"]
        }
    }

    function run(operation, opts, env) {
        opts = opts || {}
        if (!seyirLoaded) loadSeyir()
        if (operation === "choices") return choices()
        if (!env || !env.score) return { ok: false, error: "noScore" }
        if (MakamScore.isPartTab(env)) return { ok: false, error: "partTab" }
        if (operation === "removeMarks") return { ok: true, removed: MakamScore.removeMarks(env) }
        var col = MakamScore.collect(env)
        if (!col.refs.length) return { ok: false, error: "noNotes", score: scoreInfo(col) }
        if (operation === "notation")
            return { ok: true, notation: MakamScore.notationState(env, col), score: scoreInfo(col) }
        if (operation === "toMakam")
            return { ok: true, back: MakamScore.restoreNotation(env, col), score: scoreInfo(col) }
        if (operation === "toWesternBack")
            return { ok: true, back: MakamScore.restoreWesternNotation(env, col), score: scoreInfo(col) }
        if (operation === "removeTuning")
            return { ok: true, removed: MakamScore.removeTunings(env, col), score: scoreInfo(col) }
        var result = Makam.analyse(col.input, options(opts))
        if (!result || !result.ok) return { ok: false, error: result ? result.error : "noResult", score: scoreInfo(col) }
        var out = summary(result, col)
        if (operation === "analyse") return out
        if (operation === "toWestern") {
            var ws = MakamScore.notationState(env, col)
            if (ws.westernInScope > 0 || ws.makamConvInScope > 0) return { ok: false, error: "alreadyWestern", score: scoreInfo(col) }
            out.western = MakamScore.toWestern(env, col, result)
            return out
        }
        if (operation === "toMakamNotation") {
            var ns = MakamScore.notationState(env, col)
            if (ns.westernInScope > 0 || ns.makamConvInScope > 0) return { ok: false, error: "alreadyConverted", score: scoreInfo(col) }
            if (result.notation !== "western") return { ok: false, error: "notWestern", score: scoreInfo(col) }
            out.makamNotation = MakamScore.toMakamNotation(env, col, result)
            return out
        }
        if (operation === "tune") {
            if (MakamScore.notationState(env, col).western > 0) return { ok: false, error: "westernNotation", score: scoreInfo(col) }
            out.tuned = MakamScore.applyTunings(env, col, result)
            return out
        }
        if (operation === "writeMarks") {
            out.written = MakamScore.writeMarks(env, col, result, opts.language === "tr" ? "tr" : "en")
            return out
        }
        return { ok: false, error: "unknownOperation" }
    }
}
