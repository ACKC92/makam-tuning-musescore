// Holds the plugin as MuseScore would: creates it, gives it a score, runs it; and lets the driver press its buttons,
// choose in its dropdowns and read what it shows.
import QtQuick
import "FakeScore.js" as Fake

Rectangle {
    id: top
    width: 640
    height: 780
    color: "#808080"
    property var plugin: null
    property var score: null

    function load(pluginUrl, scoreJson) {
        var comp = Qt.createComponent(pluginUrl)
        if (comp.status !== Component.Ready) return "LOAD ERROR: " + comp.errorString()
        score = Fake.make(JSON.parse(scoreJson), { Accidental: Accidental, Element: Element, Segment: Segment })
        plugin = comp.createObject(top, { curScore: score })
        if (!plugin) return "CREATE ERROR: " + comp.errorString()
        plugin.anchors.fill = top
        plugin.run()
        return "ok"
    }
    function walk(item, out) {
        if (!item) return
        if (item.harnessKind !== undefined && item.visible) out.push(item)
        var ch = item.children
        for (var i = 0; ch && i < ch.length; ++i) walk(ch[i], out)
    }
    function controls() {
        var out = []
        walk(plugin, out)
        out = out.filter(function (it) { return isShown(it) })
        var pos = out.map(function (it) { var p = it.mapToItem(top, 0, 0); return { it: it, x: p.x, y: p.y } })
        pos.sort(function (a, b) { return Math.abs(a.y - b.y) > 4 ? a.y - b.y : a.x - b.x })
        return pos.map(function (p) { return p.it })
    }
    function isShown(it) {
        for (var p = it; p; p = p.parent) if (!p.visible) return false
        return true
    }
    function clickText(t) {
        var cs = controls()
        for (var i = 0; i < cs.length; ++i) {
            var c = cs[i]
            if ((c.harnessKind === "button" || c.harnessKind === "checkbox") && c.text === t) {
                if (!c.enabled) return "DISABLED: " + t
                if (c.harnessKind === "button") c.clicked(null); else c.clicked()
                return "clicked: " + t
            }
        }
        return "NOT FOUND: " + t
    }
    function choose(optText) {
        var cs = controls()
        for (var i = 0; i < cs.length; ++i) {
            var c = cs[i]
            if (c.harnessKind !== "dropdown" || !c.model) continue
            for (var k = 0; k < c.model.length; ++k)
                if (String(c.model[k].text) === optText) {
                    c.activated(k, c.model[k].value)
                    return "chose: " + optText
                }
        }
        return "NOT FOUND: " + optText
    }
    function openDropdown(n) {
        var cs = controls().filter(function (c) { return c.harnessKind === "dropdown" })
        cs.forEach(function (c, i) { c.isOpened = (i === n) })
        return cs[n] ? "opened dropdown " + (n + 1) : "NOT FOUND: dropdown " + (n + 1)
    }
    function closeDropdowns() { controls().forEach(function (c) { if (c.harnessKind === "dropdown") c.isOpened = false }) }
    function dump() {
        var lines = []
        controls().forEach(function (c) {
            if (c.harnessKind === "label") { if (String(c.text).length) lines.push("[text] " + c.text) }
            else if (c.harnessKind === "button") lines.push("[button" + (c.accentButton ? ", main" : "") + (c.enabled ? "" : ", disabled") + "] " + c.text)
            else if (c.harnessKind === "checkbox") lines.push("[checkbox " + (c.checked ? "ticked" : "not ticked") + "] " + c.text)
            else if (c.harnessKind === "dropdown") {
                lines.push("[dropdown] " + c.currentText)
                lines.push("    options: " + c.model.map(function (o) { return o.text }).join(" | "))
            }
        })
        return lines.join("\n")
    }
    function tunings() {
        var log = score._log, by = {}
        log.notes.forEach(function (n) {
            var nm = n._acc
            if (n.accidentalType !== Accidental[n._acc]) for (var a in Accidental) if (Accidental[a] === n.accidentalType) nm = a
            var k = nm + " pitch " + n.pitch + " -> " + n.tuning
            by[k] = (by[k] || 0) + 1
        })
        var keys = Object.keys(by).sort()
        return "commands: " + log.cmds.join(", ") + "\nnotes: " + log.notes.length + "\n" +
               keys.slice(0, 60).map(function (k) { return "  " + k + "  (x" + by[k] + ")" }).join("\n")
    }
    function texts() {
        var log = score._log
        return "commands: " + log.cmds.join(", ") + "\nadded: " + log.added.length + "\n" +
               log.added.slice(0, 40).map(function (a) { return "  tick " + a.tick + " track " + a.track + " " + a.color + "  " + a.text }).join("\n") +
               "\nremoved: " + log.removed.length
    }
    function contentHeight() {
        var f = null
        var all = []
        walk(plugin, all)
        all.forEach(function (c) { if (c.harnessKind === "flickable") f = c })
        return f ? (top.height - f.height + f.contentHeight + 8) : top.height
    }
}
