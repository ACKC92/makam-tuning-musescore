#!/usr/bin/env python3
"""makam-api.qml must do exactly what the window does: same tunings note by note, same çeşni texts, same undo steps.
Run: python3 tests/bridge/api_test.py"""
import json, os, sys
os.environ.setdefault("QT_QPA_PLATFORM", "offscreen")
from PySide6.QtCore import QUrl, QTimer, QEventLoop, QMetaObject, Q_ARG, Q_RETURN_ARG
from PySide6.QtGui import QGuiApplication
from PySide6.QtQuick import QQuickView

HERE = os.path.dirname(os.path.abspath(__file__))
TESTS = os.path.dirname(HERE)
REPO = os.path.dirname(TESTS)
sys.path.insert(0, os.path.join(TESTS, "qml-harness"))
from try_plugin import Harness, ACC, theme_object  # the window's own harness pieces

failures = 0
def check(name, ok, detail=""):
    global failures
    if not ok:
        failures += 1
        print("FAIL", name, detail)

def settle(ms=30):
    loop = QEventLoop(); QTimer.singleShot(ms, loop.quit); loop.exec()

app = QGuiApplication(sys.argv)
KEEP = []  # Qt only borrows these: Python must keep them alive for the whole run

def session(score_file, settings=None, select=None):
    view = QQuickView()
    eng = view.engine()
    eng.addImportPath(os.path.join(TESTS, "qml-harness", "stubs"))
    h = Harness(dict({"makamTuning/language": "en"}, **(settings or {})))
    ctx = eng.rootContext()
    KEEP.extend([view, h])
    ctx.setContextProperty("harness", h)
    ctx.setContextProperty("ui", theme_object(eng, False))
    ctx.setContextProperty("Accidental", {n: i for i, n in enumerate(ACC)})
    ctx.setContextProperty("Element", {"CHORD": 93, "REST": 94, "NOTE": 20, "KEYSIG": 31, "STAFF_TEXT": 48})
    ctx.setContextProperty("Segment", {"KeySig": 4, "ChordRest": 2048})
    ctx.setContextProperty("Cursor", {"SCORE_START": 0, "SELECTION_START": 1})
    view.setSource(QUrl.fromLocalFile(os.path.join(HERE, "ApiHarness.qml")))
    for e in view.errors():
        print("QML:", e.toString())
    root = view.rootObject()
    data = json.load(open(os.path.join(HERE, score_file), encoding="utf-8"))
    if select:
        ms = data["measures"]
        data["selection"] = {"tick0": ms[select[0] - 1], "tick1": ms[select[1]] if select[1] < len(ms) else None,
                             "staff0": 0, "staff1": len(data["staves"])}
    def call(fn, *args):
        r = QMetaObject.invokeMethod(root, fn, Q_RETURN_ARG("QVariant"), *[Q_ARG("QVariant", a) for a in args])
        settle()
        return r
    r = call("load", QUrl.fromLocalFile(os.path.join(REPO, "makam-tuning", "makam-api.qml")).toString(),
             QUrl.fromLocalFile(os.path.join(REPO, "makam-tuning", "makam-tuning.qml")).toString(), json.dumps(data))
    assert r == "ok", r
    return view, call

for score_file in ("rast.json", "ussak.json"):
    for settings, opts, select in (({}, {}, None),
                                    ({"makamTuning/periodTuning": "true"}, {"periodTuning": True}, None),
                                    ({}, {}, (2, 3))):
        name = f"{score_file} {opts or ''} {select or ''}"
        view, call = session(score_file, settings, select)
        # The window tunes as it opens (unless unsure); the API tunes when asked.
        call("runWindow")
        res = json.loads(call("run", "tune", json.dumps(opts)))
        logs = json.loads(call("logs"))
        check(name + ": tuned", res.get("ok") and res.get("tuned", 0) > 0, res.get("error"))
        check(name + ": same tunings, note by note", logs["api"]["tunings"] == logs["window"]["tunings"],
              (logs["api"]["tunings"][:8], logs["window"]["tunings"][:8]))
        check(name + ": same undo step", logs["api"]["cmds"] == logs["window"]["cmds"], (logs["api"]["cmds"], logs["window"]["cmds"]))
        check(name + ": no notes in the summary", "notes" not in res)
        check(name + ": bars on marks", all("bar" in m for m in res["marks"]))
        if select:
            check(name + ": selection reported", res["score"]["selection"] == {"firstBar": 2, "lastBar": 3, "firstStaff": 1, "lastStaff": 2},
                  res["score"]["selection"])
        # Çeşni texts, in both languages, then removed.
        for lang in ("en", "tr"):
            call("setWindow", "lang", lang)
            call("clickWindow", "writeMarks")
            w = json.loads(call("run", "writeMarks", json.dumps(dict(opts, language=lang))))
            logs = json.loads(call("logs"))
            check(name + f": same çeşni texts ({lang})", logs["api"]["added"] == logs["window"]["added"],
                  (logs["api"]["added"][-3:], logs["window"]["added"][-3:]))
            check(name + f": written count ({lang})", w.get("written") == len(w["marks"]), w.get("written"))
        call("clickWindow", "removeMarks")
        rm = json.loads(call("run", "removeMarks", "{}"))
        call("clickWindow", "removeTuning")
        rt = json.loads(call("run", "removeTuning", "{}"))
        logs = json.loads(call("logs"))
        check(name + ": same removals", logs["api"]["removed"] == logs["window"]["removed"] and rm["removed"] > 0)
        check(name + ": tunings back to 0 alike", logs["api"]["tunings"] == logs["window"]["tunings"]
              and all(t == 0 for t in logs["api"]["tunings"] if select is None))
        check(name + ": same undo steps throughout", logs["api"]["cmds"] == logs["window"]["cmds"], (logs["api"]["cmds"], logs["window"]["cmds"]))
        # Convert to Western notation and back.
        before = json.loads(call("logs"))["api"]["spelling"]
        call("clickWindow", "toWestern")
        wr = json.loads(call("run", "toWestern", json.dumps(opts)))
        logs = json.loads(call("logs"))
        check(name + ": converted", wr.get("ok") and wr["western"]["notes"] > 0, wr)
        check(name + ": same Western notes", logs["api"]["spelling"] == logs["window"]["spelling"]
              and logs["api"]["tunings"] == logs["window"]["tunings"], (logs["api"]["spelling"][:6], logs["window"]["spelling"][:6]))
        check(name + ": tuning refused in Western notation", select is not None or json.loads(call("run", "tune", json.dumps(opts))).get("error") == "westernNotation")
        st = json.loads(call("run", "notation", "{}"))
        check(name + ": reads as Western", st["notation"]["westernInScope"] > 0, st)
        call("clickWindow", "toMakam")
        back = json.loads(call("run", "toMakam", "{}"))
        logs = json.loads(call("logs"))
        check(name + ": back", back["ok"] and back["back"]["notes"] == wr["western"]["notes"], back)
        check(name + ": makam notation back as it was", logs["api"]["spelling"] == before and logs["window"]["spelling"] == before)
        check(name + ": same undo steps with the conversion", logs["api"]["cmds"] == logs["window"]["cmds"], (logs["api"]["cmds"][-4:], logs["window"]["cmds"][-4:]))
        an = json.loads(call("run", "analyse", json.dumps(opts)))
        check(name + ": analyse changes nothing", json.loads(call("logs"))["api"]["cmds"] == logs["api"]["cmds"])
        check(name + ": makam found", an["ok"] and an["makam"]["id"] in ("rast", "ussak"), an.get("makam"))
        view.deleteLater()

# Convert to makam notation (a score in Western notation) and back, whole score and selection.
for select in (None, (2, 3)):
    name = f"rast_western.json {select or ''}"
    view, call = session("rast_western.json", {"makamTuning/applyOnOpen": "false"}, select)
    call("runWindow")
    before = json.loads(call("logs"))["api"]["spelling"]
    call("clickWindow", "toMakamConv")
    mr = json.loads(call("run", "toMakamNotation", "{}"))
    logs = json.loads(call("logs"))
    check(name + ": converted to makam notation", mr.get("ok") and mr["makamNotation"]["notes"] > 0, mr)
    check(name + ": same makam notes and tunings", logs["api"]["spelling"] == logs["window"]["spelling"]
          and logs["api"]["tunings"] == logs["window"]["tunings"], (logs["api"]["tunings"][:8], logs["window"]["tunings"][:8]))
    check(name + ": tuned as it converts", any(abs(t) > 1 for t in logs["api"]["tunings"]))
    check(name + ": refused twice", json.loads(call("run", "toMakamNotation", "{}")).get("error") == "alreadyConverted")
    st = json.loads(call("run", "notation", "{}"))
    check(name + ": reads as converted", st["notation"]["makamConvInScope"] > 0, st)
    call("clickWindow", "toWesternBack")
    back = json.loads(call("run", "toWesternBack", "{}"))
    logs = json.loads(call("logs"))
    check(name + ": back", back["ok"] and back["back"]["notes"] == mr["makamNotation"]["notes"], back)
    check(name + ": Western notation back as it was", logs["api"]["spelling"] == before and logs["window"]["spelling"] == before)
    check(name + ": no tuning after going back", all(t == 0 for t in logs["api"]["tunings"]))
    check(name + ": same undo steps", logs["api"]["cmds"] == logs["window"]["cmds"], (logs["api"]["cmds"], logs["window"]["cmds"]))
    view.deleteLater()

# Choices, and refusals.
view, call = session("rast.json")
ch = json.loads(call("run", "choices", "{}"))
check("choices lists makams", ch["ok"] and len(ch["makams"]) >= 100 and ch["apiVersion"] == 2, len(ch.get("makams", [])))
check("choices lists periods and tunings", {p["id"] for p in ch["tunings"]} == {"practice", "ottoman", "edvar", "aeu", "tet53"})
check("unknown operation refused", json.loads(call("run", "explode", "{}"))["error"] == "unknownOperation")
named = json.loads(call("run", "analyse", json.dumps({"makam": "hicaz"})))
check("a chosen makam is used", named["makam"]["id"] == "hicaz", named["makam"])
print(f"{'PASS' if not failures else 'FAILED'}: makam-api.qml matches the window ({failures} failures)")
sys.exit(1 if failures else 0)
