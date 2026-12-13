"""Small made-up scores for the stand-in score (FakeScore.js): a Rast piece with a Hicâz passage, and an Uşşak one."""
import json, sys
TPC = {"C": 14, "D": 16, "E": 18, "F": 13, "G": 15, "A": 17, "B": 19}
SEMI = {"C": 0, "D": 2, "E": 4, "F": 5, "G": 7, "A": 9, "B": 11}

def n(name, octv, acc="NONE", alter=0):
    return {"tpc": TPC[name] + 7 * alter, "pitch": 12 * (octv + 1) + SEMI[name] + alter, "acc": acc, "tieBack": False}

def score(melody, meta, staves=2):
    tick, chords = 0, []
    for x in melody:
        chords.append({"tick": tick, "dur": 480, "notes": [x] if x else []})
        tick += 480
    measures = list(range(0, tick, 1920))
    st = []
    for i in range(staves):
        st.append({"keySig": {"key": 0, "custom": False}, "voices": [{"chords": [
            {"tick": c["tick"], "dur": c["dur"], "notes": [dict(m, pitch=m["pitch"] - (12 if i % 2 else 0)) for m in c["notes"]]}
            for c in chords]}]})
    return {"meta": meta, "measures": measures, "staves": st, "texts": []}

segah = lambda o=4: n("B", o, "MIRRORED_FLAT")
rast = [n("G", 4), n("A", 4), segah(), n("C", 5), n("D", 5), n("E", 5), n("F", 5, "MIRRORED_FLAT", 1), n("G", 5),
        n("F", 5, "MIRRORED_FLAT", 1), n("E", 5), n("D", 5), None,
        # Hicâz on nevâ: D, E-flat (bakiye), F-sharp (küçük mücenneb), G
        n("D", 5), n("E", 5, "FLAT_SLASH", -1), n("F", 5, "SHARP_SLASH3", 1), n("G", 5),
        n("F", 5, "SHARP_SLASH3", 1), n("E", 5, "FLAT_SLASH", -1), n("D", 5), None,
        n("D", 5), n("C", 5), segah(), n("A", 4), n("G", 4), n("A", 4), segah(), n("A", 4), n("G", 4), None, None, None]
ussak = [n("A", 4), segah(), n("C", 5), n("D", 5), n("C", 5), segah(), n("A", 4), n("G", 4),
         n("A", 4), segah(), n("C", 5), n("D", 5), n("E", 5), n("D", 5), n("C", 5), segah(), n("A", 4), None, None, None]
json.dump(score(rast, {"title": "Deneme", "subtitle": "Rast Şarkı", "composer": "Avni Anıl", "fileName": "deneme"}),
          open("rast.json", "w"), ensure_ascii=False)
json.dump(score(ussak, {"title": "Gönül", "subtitle": "Uşşak Şarkı", "composer": "Dede Efendi", "fileName": "gonul"}),
          open("ussak.json", "w"), ensure_ascii=False)
print("ok")
