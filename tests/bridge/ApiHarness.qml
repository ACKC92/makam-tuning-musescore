// Runs makam-api.qml and the window side by side on two copies of the same stand-in score, so their results can be
// compared note by note.
import QtQuick
import "../qml-harness/FakeScore.js" as Fake

Item {
    id: top
    width: 640
    height: 780
    property var apiScore: null
    property var winScore: null
    property var api: null
    property var plugin: null

    function enums() { return { Accidental: Accidental, Element: Element, Segment: Segment } }
    function load(apiUrl, pluginUrl, scoreJson) {
        var comp = Qt.createComponent(apiUrl)
        if (comp.status !== Component.Ready) return "API LOAD ERROR: " + comp.errorString()
        api = comp.createObject(top)
        apiScore = Fake.make(JSON.parse(scoreJson), enums())
        var pc = Qt.createComponent(pluginUrl)
        if (pc.status !== Component.Ready) return "PLUGIN LOAD ERROR: " + pc.errorString()
        winScore = Fake.make(JSON.parse(scoreJson), enums())
        plugin = pc.createObject(top, { curScore: winScore })
        return "ok"
    }
    function env() {
        return { score: apiScore, Element: Element, Accidental: Accidental, SCORE_START: Cursor.SCORE_START,
                 KEYSIG: Segment.KeySig, newElement: function (t) { return { type: t, text: "", color: "black" } },
                 removeElement: function (e) { apiScore._remove(e) }, colorEqual: Qt.colorEqual,
                 mscore: { major: 4, minor: 7 } }
    }
    function run(op, optsJson) { return JSON.stringify(api.run(op, JSON.parse(optsJson), env())) }
    function runWindow() { plugin.run(); return "ok" }
    function clickWindow(fn) { plugin[fn](); return "ok" }
    function setWindow(prop, value) { plugin[prop] = value; return "ok" }
    function logOf(s) {
        var l = s._log
        return { cmds: l.cmds, tunings: l.notes.map(function (n) { return Math.round(n.tuning * 1000) / 1000 }),
                 spelling: l.notes.map(function (n) { return [n.pitch, n.tpc1, n.tpc2, n.accidentalType] }),
                 added: l.added.map(function (a) { return [a.tick, a.track, a.text, a.color] }),
                 removed: l.removed.map(function (r) { return [r.tick, r.text] }) }
    }
    function logs() { return JSON.stringify({ api: logOf(apiScore), window: logOf(winScore) }) }
}
