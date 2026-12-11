#!/usr/bin/env python3
"""Opens the Makam Tuning plugin's window outside MuseScore, with a stand-in score, and lets you use it.

  python3 try_plugin.py --symbtr <SymbTr .txt> [--style aeu|donanim|western|westernflat] [--staves 1-4]
                        [--title T] [--subtitle S] [--composer C] [--lang en|tr] [--theme light|dark]
                        [--setting key=value] [--out DIR] --do ACTION [--do ACTION ...]

Actions, in order:
  shot:NAME        picture of the window as it is (DIR/NAME.png)
  fullshot:NAME    picture with the window stretched so nothing needs scrolling
  dump             every text, button, dropdown (with its options) and tick box shown, top to bottom
  click:TEXT       press the button or tick box labelled TEXT
  choose:TEXT      pick the dropdown option labelled TEXT (exactly as dump shows it)
  open:N           open the N-th dropdown (1 = first) so a picture shows its list; close:all closes them
  texts            the texts the plugin added to (and removed from) the score
  tunings          the tunings the plugin set on the score's notes, grouped
"""
import argparse, json, os, sys
os.environ.setdefault("QT_QPA_PLATFORM", "offscreen")
from PySide6.QtCore import QObject, Slot, QUrl, QCoreApplication, QTimer, QEventLoop
from PySide6.QtGui import QGuiApplication, QFont, QColor
from PySide6.QtQuick import QQuickView
from PySide6.QtQml import QQmlEngine

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(os.path.dirname(HERE))
PLUGIN = os.path.join(REPO, "makam-tuning", "makam-tuning.qml")
sys.path.insert(0, HERE)
from score_from_symbtr import build_score

ACC = ["NONE", "FLAT", "NATURAL", "SHARP", "SHARP2", "FLAT2", "SHARP3", "FLAT3", "NATURAL_FLAT", "NATURAL_SHARP",
       "SHARP_SHARP", "FLAT_ARROW_UP", "FLAT_ARROW_DOWN", "NATURAL_ARROW_UP", "NATURAL_ARROW_DOWN", "SHARP_ARROW_UP",
       "SHARP_ARROW_DOWN", "SHARP2_ARROW_UP", "SHARP2_ARROW_DOWN", "FLAT2_ARROW_UP", "FLAT2_ARROW_DOWN", "ARROW_DOWN",
       "ARROW_UP", "MIRRORED_FLAT", "MIRRORED_FLAT2", "SHARP_SLASH", "SHARP_SLASH4", "FLAT_SLASH2", "FLAT_SLASH",
       "SHARP_SLASH3", "SHARP_SLASH2"]


class Harness(QObject):
    def __init__(self, settings):
        super().__init__()
        self.settings = settings
        self.closed = False

    @Slot(str, result=str)
    def setting(self, key):
        return self.settings.get(key, "")

    @Slot(str, str)
    def setSetting(self, key, value):
        self.settings[key] = value

    @Slot(str, result=bool)
    def fileExists(self, path):
        return os.path.isfile(path)

    @Slot(str, result=str)
    def readFile(self, path):
        with open(path, encoding="utf-8") as f:
            return f.read()

    @Slot()
    def quit(self):
        self.closed = True


KEEP = []


def theme_object(engine, dark):
    from PySide6.QtQml import QQmlComponent
    c = {
        "backgroundPrimaryColor": "#2D2F31" if dark else "#F6F8F9",
        "popupBackgroundColor": "#3A3D40" if dark else "#FFFFFF",
        "buttonColor": "#595959" if dark else "#CFD5DD",
        "accentColor": "#2093FE",
        "strokeColor": "#4A4D50" if dark else "#CED1D4",
        "fontPrimaryColor": "#EBEBEB" if dark else "#111132",
        "textFieldColor": "#242427" if dark else "#FFFFFF",
    }
    props = "\n".join(f'property color {k}: "{v}"' for k, v in c.items())
    qml = f"""import QtQuick
QtObject {{
    property QtObject theme: QtObject {{
        {props}
        property font bodyFont: Qt.font({{ family: "Inter", pixelSize: 12 }})
        property font bodyBoldFont: Qt.font({{ family: "Inter", pixelSize: 12, weight: Font.DemiBold }})
        property font largeBodyFont: Qt.font({{ family: "Inter", pixelSize: 14 }})
        property font largeBodyBoldFont: Qt.font({{ family: "Inter", pixelSize: 14, weight: Font.DemiBold }})
    }}
}}"""
    comp = QQmlComponent(engine)
    comp.setData(qml.encode(), QUrl())
    obj = comp.create()
    if obj is None:
        raise SystemExit("theme: " + comp.errorString())
    from PySide6.QtQml import QJSEngine
    QJSEngine.setObjectOwnership(obj, QJSEngine.ObjectOwnership.CppOwnership)
    KEEP.extend([comp, obj])
    return obj


def settle(ms=60):
    loop = QEventLoop()
    QTimer.singleShot(ms, loop.quit)
    loop.exec()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--symbtr")
    ap.add_argument("--json")
    ap.add_argument("--style", default="aeu")
    ap.add_argument("--staves", type=int, default=1, help="1-4 staves with the same melody (every second an octave lower)")
    ap.add_argument("--title")
    ap.add_argument("--subtitle")
    ap.add_argument("--composer")
    ap.add_argument("--lang", default="en")
    ap.add_argument("--theme", default="light")
    ap.add_argument("--setting", action="append", default=[])
    ap.add_argument("--select", help="a range selection: bars A-B, optionally staves C-D (1-based), e.g. 5-12 or 5-12:1-2")
    ap.add_argument("--out", default="shots")
    ap.add_argument("--do", action="append", default=[])
    a = ap.parse_args()
    os.makedirs(a.out, exist_ok=True)
    if a.symbtr:
        data = build_score(a.symbtr, a.style, a.staves)
    else:
        data = json.load(open(a.json, encoding="utf-8"))
    for k in ("title", "subtitle", "composer"):
        v = getattr(a, k)
        if v is not None:
            data["meta"][k] = v
    if a.select:
        bars, _, staves = a.select.partition(":")
        b0, b1 = [int(x) for x in bars.split("-")]
        ms = data["measures"]
        s0, s1 = ([int(x) for x in staves.split("-")] if staves else [1, len(data["staves"])])
        data["selection"] = {"tick0": ms[b0 - 1], "tick1": ms[b1] if b1 < len(ms) else None, "staff0": s0 - 1, "staff1": s1}
    settings = {"makamTuning/language": a.lang}
    for s in a.setting:
        k, v = s.split("=", 1)
        settings[k] = v
    app = QGuiApplication(sys.argv)
    app.setFont(QFont("Inter", 9))
    view = QQuickView()
    eng = view.engine()
    eng.addImportPath(os.path.join(HERE, "stubs"))
    harness = Harness(settings)
    ctx = eng.rootContext()
    ctx.setContextProperty("harness", harness)
    ctx.setContextProperty("ui", theme_object(eng, a.theme == "dark"))
    ctx.setContextProperty("Accidental", {n: i for i, n in enumerate(ACC)})
    ctx.setContextProperty("Element", {"CHORD": 93, "REST": 94, "NOTE": 20, "KEYSIG": 31, "STAFF_TEXT": 48})
    ctx.setContextProperty("Segment", {"KeySig": 4, "ChordRest": 2048})
    ctx.setContextProperty("Cursor", {"SCORE_START": 0, "SELECTION_START": 1})
    view.setResizeMode(QQuickView.SizeRootObjectToView)
    view.setSource(QUrl.fromLocalFile(os.path.join(HERE, "Harness.qml")))
    for e in view.errors():
        print("QML:", e.toString())
    view.resize(640, 780)
    view.show()
    root = view.rootObject()
    from PySide6.QtCore import QMetaObject, Q_ARG, Q_RETURN_ARG

    def call(fn, *args):
        qargs = [Q_ARG("QVariant", x) for x in args]
        r = QMetaObject.invokeMethod(root, fn, Q_RETURN_ARG("QVariant"), *qargs)
        settle()
        return r

    print(call("load", QUrl.fromLocalFile(PLUGIN).toString(), json.dumps(data)))
    settle(200)
    for act in a.do:
        kind, _, arg = act.partition(":")
        if kind == "shot":
            settle(120)
            view.grabWindow().save(os.path.join(a.out, arg + ".png"))
            print("picture:", os.path.join(a.out, arg + ".png"))
        elif kind == "fullshot":
            h = int(call("contentHeight"))
            view.resize(640, max(780, h))
            settle(200)
            view.grabWindow().save(os.path.join(a.out, arg + ".png"))
            view.resize(640, 780)
            settle(120)
            print("picture:", os.path.join(a.out, arg + ".png"))
        elif kind == "dump":
            print(call("dump"))
        elif kind == "click":
            print(call("clickText", arg))
        elif kind == "choose":
            print(call("choose", arg))
        elif kind == "open":
            print(call("openDropdown", int(arg) - 1))
        elif kind == "close":
            call("closeDropdowns")
        elif kind == "tunings":
            print(call("tunings"))
        elif kind == "texts":
            print(call("texts"))
        else:
            print("unknown action:", act)
        if harness.closed:
            print("(the window was closed)")
            break


if __name__ == "__main__":
    main()
