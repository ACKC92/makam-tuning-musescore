.pragma library
// Makam Tuning for MuseScore Studio: the theory data the analysis uses.
//
// Units. Pitches are counted in commas (koma), 53 to the octave, from çârgâh (C) = 0, the way the Arel-Ezgi-Uzdilek
// (AEU) theory and its notation count them. A pitch in a score is "53 x octave + comma", the octave as written
// (rast = G4, çârgâh = C5, gerdâniye = G5). Cents are always relative to çârgâh (C) of the same octave.
//
// Where each number comes from is said beside it, and docs/research.md explains the choices. Nothing here is
// copied from a database without a licence: the theory (AEU intervals, çeşnis, makam scales) is common knowledge of
// the tradition, the measured values are numbers published in papers (cited), and SymbTr was used only to check them.

// ---- Perdes: the 24 pitches of an octave in AEU, by comma (C = 0). Names in the lower (written octave 4) and the
// upper (written octave 5) octave. ----
var PERDE_NAMES = {
    0: ["kaba çârgâh", "çârgâh"],
    4: ["kaba nîm hicâz", "nîm hicâz"],
    5: ["kaba hicâz", "hicâz"],
    8: ["kaba dik hicâz", "dik hicâz"],
    9: ["yegâh", "nevâ"],
    13: ["kaba nîm hisâr", "nîm hisâr"],
    14: ["kaba hisâr", "hisâr"],
    17: ["kaba dik hisâr", "dik hisâr"],
    18: ["hüseynî aşîrân", "hüseynî"],
    22: ["acem aşîrân", "acem"],
    23: ["dik acem aşîrân", "dik acem"],
    26: ["ırak", "eviç"],
    27: ["geveşt", "mâhur"],
    30: ["dik geveşt", "dik mâhur"],
    31: ["rast", "gerdâniye"],
    35: ["nîm zirgüle", "nîm şehnaz"],
    36: ["zirgüle", "şehnaz"],
    39: ["dik zirgüle", "dik şehnaz"],
    40: ["dügâh", "muhayyer"],
    44: ["kürdî", "sünbüle"],
    45: ["dik kürdî", "dik sünbüle"],
    48: ["segâh", "tiz segâh"],
    49: ["bûselik", "tiz bûselik"],
    52: ["dik bûselik", "tiz dik bûselik"]
}
var PERDE_PCS = [0, 4, 5, 8, 9, 13, 14, 17, 18, 22, 23, 26, 27, 30, 31, 35, 36, 39, 40, 44, 45, 48, 49, 52]

// The seven natural letters in AEU (Pythagorean) positions: C D E F G A B.
var NATURAL_COMMAS = [0, 9, 18, 22, 31, 40, 49]
var NATURAL_PYTHAGOREAN_CENTS = [0, 203.910, 407.820, 498.045, 701.955, 905.865, 1109.775]
var LETTERS = ["C", "D", "E", "F", "G", "A", "B"]

// AEU accidentals: commas and their Pythagorean size in cents.
// koma 1 = 23.460, bakiye 4 = 90.225, küçük mücenneb 5 = 113.685, büyük mücenneb 8 = 180.450, tanîni 9 = 203.910.
var AEU_ACCIDENTAL_CENTS = { 0: 0, 1: 23.460, 4: 90.225, 5: 113.685, 8: 180.450, 9: 203.910 }

// ---- How MuseScore's accidentals are read. ----
// c: commas in AEU reading. w: how far (in commas) the plugin may move the note to the nearest perde of the makam
// when the sign can stand for more than one perde (0 = the sign is exact). The Turkish signs as MuseScore draws them
// (checked in MuseScore's source, src/engraving/dom/accidental.cpp, and its MusicXML import): koma flat is the
// "quarter-tone flat" sign (MIRRORED_FLAT), koma sharp the "quarter-tone sharp" (SHARP_SLASH), bakiye sharp the
// ordinary sharp, küçük mücenneb flat the ordinary flat; bakiye flat, büyük mücenneb flat, küçük mücenneb sharp and
// büyük mücenneb sharp have signs of their own (FLAT_SLASH, FLAT_SLASH2, SHARP_SLASH3, SHARP_SLASH2).
var ACCIDENTALS = {
    NATURAL: { c: 0, w: 1, aeu: false },
    FLAT: { c: -5, w: 1, aeu: false },
    SHARP: { c: 4, w: 1, aeu: false },
    FLAT2: { c: -9, w: 1, aeu: false },
    SHARP2: { c: 9, w: 1, aeu: false },
    NATURAL_FLAT: { c: -5, w: 1, aeu: false },
    NATURAL_SHARP: { c: 4, w: 1, aeu: false },
    MIRRORED_FLAT: { c: -1, w: 1, aeu: true },      // koma flat (also the Stein quarter-tone flat)
    SHARP_SLASH: { c: 1, w: 1, aeu: true },         // koma sharp (also the Stein quarter-tone sharp)
    FLAT_SLASH: { c: -4, w: 0, aeu: true },         // bakiye flat
    FLAT_SLASH2: { c: -8, w: 0, aeu: true },        // büyük mücenneb flat
    SHARP_SLASH3: { c: 5, w: 0, aeu: true },        // küçük mücenneb sharp
    SHARP_SLASH2: { c: 8, w: 0, aeu: true },        // büyük mücenneb sharp
    MIRRORED_FLAT2: { c: -7, w: 1, aeu: true },     // three-quarter-tone flat (Zimmermann)
    SHARP_SLASH4: { c: 7, w: 1, aeu: true },        // three-quarter-tone sharp (Stein)
    ONE_COMMA_FLAT: { c: -1, w: 0, aeu: true },     // MuseScore's "Turkish folk music" signs, one comma each
    ONE_COMMA_SHARP: { c: 1, w: 0, aeu: true },
    TWO_COMMA_FLAT: { c: -2, w: 0, aeu: true },
    TWO_COMMA_SHARP: { c: 2, w: 0, aeu: true },
    THREE_COMMA_FLAT: { c: -3, w: 0, aeu: true },
    THREE_COMMA_SHARP: { c: 3, w: 0, aeu: true },
    FOUR_COMMA_FLAT: { c: -4, w: 0, aeu: true },
    FIVE_COMMA_SHARP: { c: 5, w: 0, aeu: true },
    FLAT_ARROW_UP: { c: -2, w: 2, aeu: true },      // Gould quarter-tone arrows: about 2 commas
    FLAT_ARROW_DOWN: { c: -7, w: 1, aeu: true },
    NATURAL_ARROW_UP: { c: 2, w: 2, aeu: true },
    NATURAL_ARROW_DOWN: { c: -2, w: 2, aeu: true },
    SHARP_ARROW_UP: { c: 7, w: 1, aeu: true },
    SHARP_ARROW_DOWN: { c: 2, w: 2, aeu: true },
    ARROW_UP: { c: 2, w: 2, aeu: true },
    ARROW_DOWN: { c: -2, w: 2, aeu: true },
    SORI: { c: 1, w: 1, aeu: true },                // Persian sori, about +33 cents
    KORON: { c: -3, w: 1, aeu: true }               // Persian koron, about -67 cents
}

// What MuseScore itself adds to a note for its accidental when it plays it (cents), from
// src/engraving/dom/accidental.cpp. The plugin subtracts it, so its own tuning is what sounds. The four AEU signs had
// no offset up to 4.5 and the values below from 4.6 on.
var MUSESCORE_CENT_OFFSETS = {
    MIRRORED_FLAT: -50, MIRRORED_FLAT2: -150, SHARP_SLASH: 50, SHARP_SLASH4: 150,
    FLAT_ARROW_UP: -50, FLAT_ARROW_DOWN: -150, NATURAL_ARROW_UP: 50, NATURAL_ARROW_DOWN: -50,
    SHARP_ARROW_UP: 150, SHARP_ARROW_DOWN: 50, ARROW_UP: 50, ARROW_DOWN: -50,
    ONE_COMMA_FLAT: -22.2, ONE_COMMA_SHARP: 22.2, TWO_COMMA_FLAT: -44.4, TWO_COMMA_SHARP: 44.4,
    THREE_COMMA_FLAT: -66.7, THREE_COMMA_SHARP: 66.7, FOUR_COMMA_FLAT: -88.9, FIVE_COMMA_SHARP: 111.1,
    SORI: 33, KORON: -67
}
var MUSESCORE_AEU_OFFSETS_FROM_4_6 = { FLAT_SLASH2: -89, FLAT_SLASH: -44, SHARP_SLASH3: 56, SHARP_SLASH2: 89 }

// ---- Çeşnis (tetrachords, pentachords and the like), AEU intervals in commas. ----
// measured: cents of each degree above the first, from recordings of 20th-century masters
// (Bozkurt, Yarman, Karaosmanoğlu & Akkoç 2009, Journal of New Music Research 38/1; the values as tabled in Yarman &
// Karaosmanoğlu 2014, "Yarman-36 makam tone-system", TWMS J. App. Eng. Math. 4/2, Table 4).
// anchor: the degree whose pitch is taken from the steady frame (the others are placed from it by the measured sizes).
var CESNIS = {
    cargah4: { name: "Çârgâh", steps: [9, 9, 4] },
    cargah5: { name: "Çârgâh", steps: [9, 9, 4, 9] },
    buselik4: { name: "Bûselik", steps: [9, 4, 9], measured: [0, 212.4, 292.1, 498.045], anchor: 0 },
    buselik5: { name: "Bûselik", steps: [9, 4, 9, 9], measured: [0, 212.4, 292.1, 498.045, 701.955], anchor: 0 },
    kurdi4: { name: "Kürdî", steps: [4, 9, 9], measured: [0, 119.1, 287.8, 498.045], anchor: 0 },
    kurdi5: { name: "Kürdî", steps: [4, 9, 9, 9], measured: [0, 119.1, 287.8, 498.045, 701.955], anchor: 0 },
    rast4: { name: "Rast", steps: [9, 8, 5], measured: [0, 207.6, 376.7, 498.045], anchor: 0 },
    rast5: { name: "Rast", steps: [9, 8, 5, 9], measured: [0, 207.6, 376.7, 498.045, 701.955], anchor: 0 },
    ussak4: { name: "Uşşak", steps: [8, 5, 9], measured: [0, 143.1, 282.6, 498.045], anchor: 0 },
    huseyni5: { name: "Hüseynî", steps: [8, 5, 9, 9], measured: [0, 143.1, 282.6, 498.045, 701.955], anchor: 0 },
    hicaz4: { name: "Hicâz", steps: [5, 12, 5], measured: [0, 105.3, 380.6, 498.045], anchor: 0 },
    hicaz5: { name: "Hicâz", steps: [5, 12, 5, 9], measured: [0, 105.3, 380.6, 498.045, 701.955], anchor: 0 },
    // Segâh: segâh, çârgâh, nevâ, dik hisâr (written E with a koma flat), eviç. Measured from segâh; nevâ is the steady
    // degree, so segâh and çârgâh are placed below it.
    segah4: { name: "Segâh", steps: [5, 9, 8], measured: [0, 106, 318.8, 523.3], anchor: 2 },
    segah5: { name: "Segâh", steps: [5, 9, 8, 9], measured: [0, 106, 318.8, 523.3, 694.9], anchor: 2 },
    // Hüzzam: segâh, çârgâh, nevâ, hisâr, eviç (a hicâz on nevâ inside it).
    huzzam5: { name: "Hüzzam", steps: [5, 9, 5, 12], measured: [0, 113, 320.8, 463, 701.2], anchor: 2 },
    // Sabâ: dügâh, segâh, çârgâh, hicâz (sabâ perdesi), hüseynî.
    saba: { name: "Sabâ", steps: [8, 5, 5, 13], measured: [0, 172.3, 289.6, 423.4, 701.955], anchor: 0 },
    // Nikriz: rast, dügâh, dik kürdî, nîm hicâz, nevâ (a hicâz on dügâh inside it; measured as that hicâz).
    nikriz5: { name: "Nikriz", steps: [9, 5, 12, 5], measured: [0, 207.6, 312.9, 588.2, 701.955], anchor: 0 },
    // Hicâz with a 13-comma second (çârgâh, hicâz, hüseynî, acem), as in sabâ's upper part.
    // Its second degree is the sabâ perde, at the same measured height as in the sabâ çeşni (423.4 above dügâh).
    hicaz4wide: { name: "Hicâz", steps: [5, 13, 4], measured: [0, 129.3, 407.82, 498.045], anchor: 0 },
    // The same wide hicâz as a pentachord, as on ırak in Evcârâ (ırak, rast, kürdî's place, segâh, nîm hicâz).
    hicaz5wide: { name: "Hicâz", steps: [5, 13, 4, 9] },
    // Hicâz starting with a bakiye, as on bûselik in Sûzidil (bûselik, çârgâh, nîm hisâr, hüseynî).
    hicaz4b: { name: "Hicâz", steps: [4, 13, 5], measured: [0, 105.3, 380.6, 498.045], bakiyeFirst: true },
    // Hicâz written with acem on hüseynî, as in Hisarbûselik (hüseynî, acem, nîm şehnaz, muhayyer, tiz bûselik):
    // SymbTr's Hisarbûselik pieces write acem there 20 times as often as dik acem. Verdict 2A: played at the same
    // measured height as dik acem, so its second degree is not held to the plain frame (bakiyeFirst).
    hicaz5b: { name: "Hicâz", steps: [4, 13, 5, 9], measured: [0, 105.3, 380.6, 498.045, 701.955], bakiyeFirst: true },
    // Ferahnâk: segâh, çârgâh, nevâ, hüseynî, eviç (as on ırak: ırak, rast, dügâh, bûselik, nîm hicâz).
    ferahnak5: { name: "Ferahnâk", steps: [5, 9, 9, 8] },
    // Nişâbur 4 (bûselik, nîm hicâz, nevâ, hüseynî): the uşşak shape on bûselik, under its own name (Özkan pp. 294-296).
    nisabur4: { name: "Nişâbur", steps: [8, 5, 9] },
    // Pençgâh 5 (rast, dügâh, bûselik, nîm hicâz, nevâ), Özkan p. 444.
    pencgah5: { name: "Pençgâh", steps: [9, 9, 8, 5] },
    // Müstear 5 (segâh, nîm hicâz, nevâ, dik hisâr, eviç) and the eksik müstear 5 (… acem): T S K S in Özkan's text,
    // p. 47 (his figure on p. 308 prints T S K B, but dik hisâr to acem is 5 komas). The window names it "eksik".
    mustear5: { name: "Müstear", steps: [9, 5, 8, 9] },
    mustear5e: { name: "Müstear", steps: [9, 5, 8, 5], eksik: true }
}

// ---- Makams. ----
// karar and the çeşnis' places are in commas from çârgâh (C = 0); "rel" = commas above the karar.
// dizi: the scale's çeşnis [type, rel]; desc: çeşnis used on the way down instead; low: below the karar;
// also: other çeşnis that belong to the makam itself (Nihâvend's Hicâz on nevâ); gecki: other çeşnis the makam
// commonly visits (for recognising passages, weighted lower);
// donanim: the AEU key signature, letter -> commas; guclu: rel of the güçlü; start: rel of where the seyir usually begins;
// seyir: "up", "down" or "both" (çıkıcı, inici, inici-çıkıcı).
// family: which of the seven families the plugin knows in depth; "other" = recognised and tuned by its çeşnis only.
var MAKAMS = [
    // Rast family
    { id: "rast", name: "Rast", family: "rast", karar: 31, guclu: 31, start: 0, seyir: "up",
      dizi: [["rast5", 0], ["rast4", 31]], desc: [["buselik4", 31]], low: [["rast4", -22]],
      gecki: [["nikriz5", 0], ["segah4", 17], ["ussak4", 9], ["hicaz4", 31], ["buselik5", 0]],
      donanim: { B: -1, F: 4 } },
    { id: "mahur", name: "Mâhur", family: "rast", karar: 31, guclu: 53, start: 53, seyir: "down",
      dizi: [["cargah5", 0], ["cargah4", 31]], desc: [], low: [["cargah4", -22]],
      gecki: [["rast5", 0], ["buselik4", 31], ["hicaz4", 31]],
      donanim: { F: 5 } },
    { id: "suzinak", name: "Sûzinâk", family: "rast", karar: 31, guclu: 31, start: 31, seyir: "both",
      dizi: [["rast5", 0], ["hicaz4", 31]], desc: [], low: [["rast4", -22]],
      gecki: [["nikriz5", 0], ["huzzam5", 17], ["segah4", 17]],
      donanim: { B: -1, E: -4, F: 4 } },
    // Uşşak family
    { id: "ussak", name: "Uşşak", family: "ussak", karar: 40, guclu: 22, start: 0, seyir: "up",
      dizi: [["ussak4", 0], ["buselik5", 22]], desc: [], low: [["rast5", -31]],
      gecki: [["segah4", 8], ["rast5", 22], ["hicaz4", 22], ["rast5", -9]],
      donanim: { B: -1 } },
    { id: "bayati", name: "Beyâtî", family: "ussak", karar: 40, guclu: 22, start: 22, seyir: "both",
      dizi: [["ussak4", 0], ["buselik5", 22]], desc: [], low: [["rast5", -31]],
      gecki: [["hicaz4", 22], ["rast5", 22], ["segah4", 8], ["cargah5", 13]],
      donanim: { B: -1 } },
    { id: "karcigar", name: "Karcığar", family: "ussak", karar: 40, guclu: 22, start: 22, seyir: "both",
      dizi: [["ussak4", 0], ["hicaz5", 22]], desc: [], low: [["rast5", -31]],
      gecki: [["nikriz5", 13], ["buselik5", 22], ["ussak4", 31]],
      donanim: { B: -1, E: -4, F: 4 } },
    // Hüseynî family
    { id: "huseyni", name: "Hüseynî", family: "huseyni", karar: 40, guclu: 31, start: 31, seyir: "both",
      dizi: [["huseyni5", 0], ["ussak4", 31]], desc: [["kurdi4", 31]], low: [["rast5", -31]],
      gecki: [["cargah5", 13], ["segah4", 8], ["rast5", 22], ["buselik5", 22], ["rast5", -9]],
      donanim: { B: -1, F: 4 } },
    { id: "muhayyer", name: "Muhayyer", family: "huseyni", karar: 40, guclu: 53, start: 53, seyir: "down",
      dizi: [["huseyni5", 0], ["ussak4", 31]], desc: [["kurdi4", 31]], low: [["rast5", -31]],
      gecki: [["ussak4", 53], ["buselik5", 22], ["rast5", 22], ["segah4", 8]],
      donanim: { B: -1, F: 4 } },
    // Bûselik family
    { id: "buselik", name: "Bûselik", family: "buselik", karar: 40, guclu: 31, start: 31, seyir: "up",
      dizi: [["buselik5", 0], ["kurdi4", 31]], desc: [], low: [], extra: [-5, -9],
      gecki: [["hicaz4", 31], ["ussak4", 31], ["cargah5", -9], ["kurdi4", 0]],
      donanim: {} },
    { id: "nihavend", name: "Nihâvend", family: "buselik", karar: 31, guclu: 31, start: 0, seyir: "both",
      dizi: [["buselik5", 0], ["kurdi4", 31]], desc: [], low: [["kurdi4", -22]], extra: [-5], also: [["hicaz4", 31]],
      gecki: [["ussak4", 31], ["cargah5", -9], ["rast5", 0]],
      donanim: { B: -5, E: -5 } },
    // Segâh family
    { id: "segah", name: "Segâh", family: "segah", karar: 48, guclu: 14, start: 0, seyir: "up",
      dizi: [["segah5", 0], ["segah4", 31]], desc: [], low: [["rast5", -17]], extra: [-4],
      gecki: [["rast5", 14], ["buselik5", 14], ["ussak4", 14], ["huzzam5", 0]],
      donanim: { B: -1, E: -1, F: 4 } },
    { id: "huzzam", name: "Hüzzam", family: "segah", karar: 48, guclu: 14, start: 14, seyir: "both",
      dizi: [["huzzam5", 0], ["segah4", 31]], desc: [], low: [["rast5", -17]],
      gecki: [["segah5", 0], ["hicaz4", 14], ["buselik5", 36], ["rast5", -17]],
      donanim: { B: -1, E: -4, F: 4 } },
    // Özkan: inici, güçlü eviç (2nd dügâh), and the dizi is Irak's (ırak segâh 4 + yerinde uşşak dizi) with the ırak
    // segâh 4 copied onto eviç. Recognition keeps the older çeşni list below: with Özkan's list the held-out test took
    // two Evcârâ pieces for Eviç and gained nothing on Eviç itself (December 2026).
    { id: "evic", name: "Eviç", family: "segah", karar: 26, guclu: 53, start: 0, seyir: "down",
      dizi: [["segah5", 0], ["rast4", 36]], desc: [["buselik4", 36]], low: [],
      gecki: [["rast5", 5], ["ussak4", 14], ["segah4", 22], ["huzzam5", 0]],
      donanim: { B: -1, F: 4 } },
    // Hicâz family
    { id: "hicaz", name: "Hicâz", family: "hicaz", karar: 40, guclu: 22, start: 0, seyir: "both",
      dizi: [["hicaz4", 0], ["rast5", 22]], desc: [["buselik5", 22]], low: [["rast5", -31]],
      gecki: [["nikriz5", -9], ["ussak4", 31], ["hicaz4", 31], ["buselik5", 22]],
      donanim: { B: -4, C: 4, F: 4 } },
    { id: "humayun", name: "Hicâz Hümâyun", family: "hicaz", karar: 40, guclu: 22, start: 22, seyir: "both",
      dizi: [["hicaz4", 0], ["buselik5", 22]], desc: [], low: [["rast5", -31]],
      gecki: [["rast5", 22], ["nikriz5", -9], ["kurdi4", 31]],
      donanim: { B: -4, C: 4 } },
    { id: "uzzal", name: "Hicâz Uzzâl", family: "hicaz", karar: 40, guclu: 31, start: 31, seyir: "both",
      dizi: [["hicaz5", 0], ["ussak4", 31]], desc: [["kurdi4", 31]], low: [["rast5", -31]],
      gecki: [["nikriz5", -9], ["rast5", 22], ["buselik5", 22]],
      donanim: { B: -4, C: 4, F: 4 } },
    { id: "zirguleli_hicaz", name: "Zirgüleli Hicâz", family: "hicaz", karar: 40, guclu: 31, start: 31, seyir: "both",
      dizi: [["hicaz5", 0], ["hicaz4", 31]], desc: [], low: [["rast5", -31]],
      gecki: [["nikriz5", -9], ["kurdi4", 31], ["rast5", 22]],
      donanim: { B: -4, C: 4, F: 1, G: 4 } },
    { id: "hicazkar", name: "Hicazkâr", family: "hicaz", karar: 31, guclu: 53, start: 31, seyir: "down",
      dizi: [["hicaz5", 0], ["hicaz4", 31]], desc: [], low: [["hicaz4", -22]],
      gecki: [["kurdi4", 31], ["nikriz5", 0], ["buselik5", 31]],
      donanim: { A: -4, B: -1, E: -4, F: 4 } },
    // Nevâ family
    { id: "neva", name: "Nevâ", family: "neva", karar: 40, guclu: 22, start: 22, seyir: "both",
      dizi: [["ussak4", 0], ["rast5", 22]], desc: [["buselik5", 22]], low: [["rast5", -31]],
      gecki: [["segah4", 39], ["hicaz4", 22], ["ussak4", 31]],
      donanim: { B: -1, F: 4 } },
    { id: "tahir", name: "Tâhir", family: "neva", karar: 40, guclu: 53, start: 53, seyir: "down",
      dizi: [["ussak4", 0], ["rast5", 22]], desc: [["buselik5", 22]], low: [["rast5", -31]],
      gecki: [["ussak4", 53], ["hicaz4", 22], ["segah4", 8]],
      donanim: { B: -1, F: 4 } },
    // Outside the seven families: recognised so that they aren't taken for another makam, and tuned by their çeşnis.
    { id: "saba", name: "Sabâ", family: "other", karar: 40, guclu: 13, start: 13, seyir: "up",
      dizi: [["saba", 0], ["hicaz4wide", 13]], desc: [], low: [["rast5", -31]],
      gecki: [["hicaz4", 44]],
      donanim: { B: -1, D: -4 } },
    { id: "kurdi", name: "Kürdî", family: "other", karar: 40, guclu: 22, start: 22, seyir: "up",
      dizi: [["kurdi4", 0], ["buselik5", 22]], desc: [], low: [["rast5", -31]],
      gecki: [["rast5", -9], ["hicaz4", 22]],
      donanim: { B: -5 } },
    { id: "kurdilihicazkar", name: "Kürdîli Hicazkâr", family: "other", karar: 31, guclu: 53, start: 53, seyir: "down",
      dizi: [["kurdi4", 0], ["buselik5", 22]], desc: [], low: [["kurdi4", -22]],
      gecki: [["hicaz4", 31], ["rast5", 0], ["kurdi4", 31]],
      donanim: { A: -5, B: -5, E: -5 } },
    { id: "nikriz", name: "Nikriz", family: "other", karar: 31, guclu: 31, start: 31, seyir: "both",
      dizi: [["nikriz5", 0], ["buselik4", 31]], desc: [], low: [["rast4", -22]],
      gecki: [["rast4", 31], ["rast5", 0]],
      donanim: { B: -4, C: 4, F: 4 } },
    { id: "acemasiran", name: "Acemaşîrân", family: "other", karar: 22, guclu: 53, start: 31, seyir: "down",
      dizi: [["cargah5", 0], ["cargah4", 31]], desc: [], low: [],
      gecki: [["buselik5", 9], ["kurdi4", 18]],
      donanim: { B: -5 } },

    // ---- Added December 2026: the 25 makams most often met in SymbTr after the first 25. Their dizi, güçlü and seyir
    // follow İsmail Hakkı Özkan's articles in the TDV İslâm Ansiklopedisi and Türk Mûsikîsi Nazariyatı ve Usûlleri;
    // their seyir per period comes from MakamNetz (period-seyir-makamnetz.json). Families as above; the compound ones
    // take the family of the dizi they end on.
    // Rast on dügâh and the rast-based compounds
    { id: "nisaburek", name: "Nişâburek", family: "rast", karar: 40, guclu: 31, start: 31, seyir: "both",
      dizi: [["rast5", 0], ["buselik4", 31]], desc: [], low: [], also: [["rast4", 31]], extra: [-5],
      gecki: [["ussak4", 9], ["rast4", -22]],
      donanim: { C: 4, F: 5 } },
    { id: "suzinak_zirgule", name: "Zirgüleli Sûzinâk", family: "rast", karar: 31, guclu: 31, start: 31, seyir: "both",
      dizi: [["hicaz5", 0], ["hicaz4", 31]], desc: [], low: [],
      gecki: [["rast5", 0], ["nikriz5", 0], ["segah4", 17]],
      donanim: { A: -4, B: -1, E: -4, F: 4 } },
    { id: "zavil", name: "Zâvil", family: "rast", karar: 31, guclu: 53, start: 53, seyir: "down",
      dizi: [["cargah5", 0], ["cargah4", 31]], desc: [], low: [],
      gecki: [["nikriz5", 0], ["ussak4", 40], ["rast5", 0]],
      donanim: { F: 5 } },
    { id: "neveser", name: "Neveser", family: "other", karar: 31, guclu: 31, start: 31, seyir: "both",
      dizi: [["nikriz5", 0], ["hicaz4", 31]], desc: [], low: [["hicaz4", -22]],
      gecki: [["buselik5", 31], ["hicaz4", 9]],
      donanim: { B: -4, C: 4, E: -4, F: 4 } },
    { id: "yegah", name: "Yegâh", family: "neva", karar: 9, guclu: 53, start: 53, seyir: "down",
      dizi: [["rast5", 0], ["ussak4", 31], ["rast5", 53]], desc: [], low: [], also: [["buselik4", 31], ["buselik5", 53]],
      gecki: [["segah4", 39], ["rast5", 22]],
      donanim: { B: -1, F: 4 } },
    // Uşşak family
    { id: "isfahan", name: "Isfahan", family: "ussak", karar: 40, guclu: 22, start: 22, seyir: "both",
      dizi: [["ussak4", 0], ["buselik5", 22]], desc: [], low: [],
      gecki: [["ussak4", 9], ["rast4", 0], ["rast5", 22]],
      donanim: { B: -1 } },
    { id: "acem", name: "Acem", family: "ussak", karar: 40, guclu: 22, start: 35, seyir: "down",
      dizi: [["ussak4", 0], ["buselik5", 22]], desc: [], low: [], also: [["cargah5", 35]],
      gecki: [["cargah5", 13], ["rast5", 22]],
      donanim: { B: -1 } },
    { id: "beyati_araban", name: "Beyâtî Arabân", family: "ussak", karar: 40, guclu: 53, start: 53, seyir: "down",
      dizi: [["ussak4", 0], ["buselik5", 22]], desc: [], low: [], also: [["hicaz5", 22], ["kurdi4", 53]],
      gecki: [["rast5", 22], ["segah4", 8]],
      donanim: { B: -1, E: -4, F: 4 } },
    // Hüseynî family
    { id: "gerdaniye", name: "Gerdâniye", family: "huseyni", karar: 40, guclu: 44, start: 44, seyir: "down",
      dizi: [["huseyni5", 0], ["ussak4", 31]], desc: [], low: [["rast5", -9]], also: [["rast5", 44]],
      gecki: [["rast5", 22], ["buselik5", 22], ["cargah5", 13], ["segah4", 8]],
      donanim: { B: -1, F: 4 } },
    { id: "muhayyerkurdi", name: "Muhayyerkürdî", family: "huseyni", karar: 40, guclu: 53, start: 53, seyir: "down",
      dizi: [["huseyni5", 0], ["ussak4", 31]], desc: [["kurdi4", 0]], low: [],
      gecki: [["ussak4", 53], ["buselik5", 22], ["rast5", 22], ["segah4", 8], ["cargah5", 13]],
      donanim: { B: -1, F: 4 } },
    { id: "huseyni_asiran", name: "Hüseynî Aşîrân", family: "huseyni", karar: 18, guclu: 53, start: 53, seyir: "down",
      dizi: [["ussak4", 0], ["huseyni5", 22], ["ussak4", 53]], desc: [], low: [], extra: [-9],
      gecki: [["rast5", 13], ["segah4", 30], ["hicaz5", 22], ["nikriz5", 13]],
      donanim: { B: -1, F: 4 } },
    // Bûselik family
    { id: "sultaniyegah", name: "Sultânîyegâh", family: "buselik", karar: 9, guclu: 53, start: 53, seyir: "down",
      dizi: [["buselik5", 0], ["kurdi4", 31]], desc: [], low: [], also: [["hicaz4", 31]],
      gecki: [["nikriz5", 22], ["buselik5", 22]],
      donanim: { B: -4, C: 4 } },
    { id: "ferahfeza", name: "Ferahfezâ", family: "buselik", karar: 9, guclu: 66, start: 66, seyir: "down",
      dizi: [["buselik5", 0], ["kurdi4", 31]], desc: [], low: [], also: [["cargah5", 13], ["cargah4", 44], ["cargah5", 66]],
      gecki: [["ussak4", 31], ["buselik5", 53]],
      donanim: { B: -5 } },
    // Verdict 2A (Özkan pp. 51–52, 350): the hicâz on hüseynî is taught with dik acem (S A12 S); a plain F with
    // B A13 S is accepted, as most printed pieces write it. Both are tuned to the same measured height. The plain-F
    // form leads, and the dik acem form sits among the visits, so that unmarked F's are not renamed.
    { id: "hisarbuselik", name: "Hisarbûselik", family: "buselik", karar: 40, guclu: 31, start: 31, seyir: "both",
      dizi: [["huseyni5", 0], ["hicaz5b", 31]], desc: [["buselik5", 0]], low: [], extra: [-5],
      gecki: [["kurdi4", 31], ["ussak4", 31], ["hicaz5", 31]],
      donanim: { B: -1 } },
    // Segâh family and the makams on ırak
    { id: "irak", name: "Irak", family: "segah", karar: 26, guclu: 14, start: 0, seyir: "up",
      dizi: [["segah4", 0], ["ussak4", 14]], desc: [], low: [["hicaz4", -22]], also: [["buselik5", 36]],
      gecki: [["nikriz5", 5], ["rast5", 5]],
      donanim: { B: -1, F: 4 } },
    { id: "ferahnak", name: "Ferahnâk", family: "segah", karar: 26, guclu: 36, start: 36, seyir: "down",
      dizi: [["ferahnak5", 0], ["rast5", 36]], desc: [], low: [], also: [["rast5", 14]],
      gecki: [["buselik5", 45], ["hicaz4", 31], ["ussak4", 23], ["rast5", -17]],
      donanim: { C: 4, F: 4 } },
    { id: "bestenigar", name: "Bestenigâr", family: "segah", karar: 26, guclu: 27, start: 27, seyir: "both",
      dizi: [["segah4", 0], ["saba", 14], ["hicaz4wide", 27]], desc: [], low: [],
      gecki: [["ussak4", 14]],
      donanim: { B: -1, D: -4 } },
    // Hicâz family and its şeds
    { id: "sehnaz", name: "Şehnaz", family: "hicaz", karar: 40, guclu: 53, start: 53, seyir: "down",
      dizi: [["hicaz4", 0], ["buselik5", 22]], desc: [], low: [], also: [["hicaz4", 31], ["buselik5", 53], ["hicaz5", 0]],
      gecki: [["nikriz5", 13], ["rast5", 22], ["nikriz5", -9]],
      donanim: { B: -4, C: 4 } },
    { id: "sehnazbuselik", name: "Şehnaz Bûselik", family: "hicaz", karar: 40, guclu: 53, start: 53, seyir: "down",
      dizi: [["hicaz4", 0], ["buselik5", 22]], desc: [["buselik5", 0]], low: [], also: [["hicaz4", 31], ["buselik5", 53], ["hicaz5", 0]],
      gecki: [["nikriz5", 13], ["rast5", 22]],
      donanim: { B: -4, C: 4 } },
    { id: "sedaraban", name: "Şedarabân", family: "hicaz", karar: 9, guclu: 53, start: 53, seyir: "down",
      dizi: [["hicaz5", 0], ["hicaz4", 31]], desc: [], low: [], also: [["buselik5", 53]],
      gecki: [["nikriz5", 22], ["buselik5", 22], ["hicaz4", 31]],
      donanim: { B: -4, C: 4, E: -4, F: 4 } },
    { id: "suzidil", name: "Sûzidil", family: "hicaz", karar: 18, guclu: 53, start: 53, seyir: "down",
      dizi: [["hicaz5", 0], ["hicaz4b", 31]], desc: [], low: [], also: [["hicaz5b", 0]],
      gecki: [["buselik5", 22], ["hicaz4", 53]],
      donanim: { D: 4, F: 1, G: 4 } },
    { id: "evcara", name: "Evcârâ", family: "hicaz", karar: 26, guclu: 53, start: 53, seyir: "down",
      dizi: [["hicaz5wide", 0], ["hicaz4wide", 31]], desc: [], low: [], also: [["segah5", 53]],
      gecki: [["segah4", 0], ["hicaz4", 31]],
      donanim: { A: 4, B: -1, C: 4, E: 4, F: 4 } },
    // Kürdî group
    { id: "acemkurdi", name: "Acemkürdî", family: "other", karar: 40, guclu: 35, start: 35, seyir: "down",
      dizi: [["kurdi4", 0], ["buselik5", 22]], desc: [], low: [], also: [["cargah5", 35]],
      gecki: [["ussak4", 0], ["cargah5", 13], ["rast5", 22]],
      donanim: { B: -5 } },
    // Sabâ and the makams built on it
    { id: "dugah", name: "Dügâh", family: "other", karar: 40, guclu: 13, start: 13, seyir: "up",
      dizi: [["saba", 0], ["hicaz4wide", 13]], desc: [], low: [], also: [["hicaz5", 0], ["hicaz4b", 31]], extra: [-5],
      gecki: [["hicaz4", 44]],
      donanim: { B: -1, D: -4 } },
    { id: "sevkefza", name: "Şevkefzâ", family: "other", karar: 22, guclu: 62, start: 62, seyir: "down",
      dizi: [["nikriz5", 0], ["hicaz5", 31], ["hicaz4", 62]], desc: [], low: [], extra: [-4], also: [["cargah5", 0], ["cargah4", 31]],
      gecki: [["kurdi4", 18]],
      donanim: { B: -1, D: -4 } },

    // ---- Added December 2026 at Ahmet's request (verdict 5), from Özkan's Türk Mûsikîsi Nazariyatı ve Usûlleri.
    // Çârgâh in its classical form, "Çârgâh'ta Zirgüleli Hicâz" (p. 119): hicâz 5 on çârgâh + hicâz 4 on gerdâniye,
    // segâh as yeden. AEU's C-major Çârgâh is folk and march music's; both SymbTr Çârgâh pieces use this one.
    { id: "cargah", name: "Çârgâh", family: "hicaz", karar: 0, guclu: 31, start: 0, seyir: "up",
      // SymbTr's two classical Çârgâh pieces write the hicâz on çârgâh with hüseynî (E natural, as SymbTr writes
      // Sabâ's upper part) and go down to dügâh through segâh: both are taken in, as written.
      dizi: [["hicaz5", 0], ["hicaz4", 31]], desc: [], low: [["ussak4", -13]], extra: [-5], also: [["hicaz4wide", 0]],
      gecki: [["cargah5", 0], ["cargah4", 31]],
      donanim: { A: -4, B: -1, D: -4, E: -1 } },
    // Gülizâr (basit, pp. 189–190; Gâzî Giray Han): the inici form of Hüseynî with its 1st güçlü on hüseynî; the
    // mürekkep form lets a Karcığar dizi join (pp. 322–325).
    { id: "gulizar", auto: false, name: "Gülizâr", family: "huseyni", karar: 40, guclu: 31, start: 53, seyir: "down",
      dizi: [["huseyni5", 0], ["ussak4", 31]], desc: [["kurdi4", 31]], low: [["rast5", -31]],
      gecki: [["hicaz5", 22], ["nikriz5", 13], ["buselik5", 22], ["rast5", 22], ["segah4", 8]],
      donanim: { B: -1, F: 4 } },
    // Aşkefzâ (p. 257; Subhi Ezgi): Kürdî's şed on hüseynî aşîrân, güçlü dügâh, no key signature.
    { id: "askefza", name: "Aşkefzâ", family: "other", karar: 18, guclu: 22, start: 22, seyir: "both",
      dizi: [["kurdi4", 0], ["buselik5", 22]], desc: [], low: [],
      gecki: [["hicaz4", 22], ["rast5", 13]],
      donanim: {} },
    // Ferahnümâ (pp. 258–259; Sâdeddin Arel): Kürdî's şed on yegâh, güçlü rast; inici in Ezgi's account.
    { id: "ferahnuma", auto: false, name: "Ferahnümâ", family: "other", karar: 9, guclu: 22, start: 53, seyir: "down",
      dizi: [["kurdi4", 0], ["buselik5", 22]], desc: [], low: [], also: [["kurdi4", 53]],
      gecki: [["hicaz4", 22], ["rast5", -9]],
      donanim: { B: -5, E: -5 } },
    // Reng-i Dil (pp. 282–284; Mühendis Hâlis Bey): Nev'eser's şed on acem aşîrân, nikrîz 5 + hicâz 4 on çârgâh,
    // güçlü çârgâh, yeden kaba dik hisâr; inici.
    { id: "rengidil", auto: false, name: "Reng-i Dil", family: "other", karar: 22, guclu: 31, start: 31, seyir: "down",
      dizi: [["nikriz5", 0], ["hicaz4", 31]], desc: [], low: [], extra: [-5],
      gecki: [["buselik5", 31], ["hicaz4", 9]],
      donanim: { A: -4, B: -1, D: -4, E: -1 } },
    // ---- Added December 2026 from Özkan's book (the page numbers are his) and checked against MakamNetz's çeşni data
    // (Baysal, Gül and colleagues) and SymbTr's pieces. auto: false = chosen by hand or named in the title only (see
    // CHANGES); every other one is also found on its own.
    // Dügâh karar
    { id: "hisar", name: "Hisâr", family: "huseyni", karar: 40, guclu: 31, start: 31, seyir: "both",
      // pp. 349-352: the Zirgüleli Hicâz on hüseynî (dik acem; a plain F only as B A13 S) over the Hüseynî dizi,
      // acemli Hüseynî used more; nîm hisâr as the yeden of hüseynî, rast of dügâh.
      dizi: [["huseyni5", 0], ["hicaz5", 31]], desc: [["kurdi4", 31]], low: [], extra: [-9, 26],
      also: [["ussak4", 31], ["hicaz5b", 31], ["hicaz4b", 62]],
      gecki: [["rast5", 22], ["buselik5", 22], ["cargah5", 13], ["segah4", 8]],
      donanim: { B: -1 } },
    { id: "arazbar", name: "Arazbâr", family: "ussak", karar: 40, guclu: 44, start: 35, seyir: "down",
      // pp. 364-368: Beyâtî on nevâ (gerdâniye bûselik 5 + nevâ uşşak 4), rast 5 on çârgâh, then Beyâtî on dügâh.
      dizi: [["ussak4", 0], ["buselik5", 22]], desc: [], low: [], also: [["ussak4", 22], ["buselik5", 44], ["rast5", 13]],
      gecki: [["hicaz4", 44], ["nikriz5", 35]],
      donanim: { B: -1, E: -1 } },
    { id: "isfahanek", auto: false, name: "Isfahânek", family: "ussak", karar: 40, guclu: 22, start: 22, seyir: "both",
      // pp. 330-333: Beyâtî + a rast 4 on dügâh + the sabâ 4 on dügâh, the karar usually made with the sabâ 4.
      dizi: [["ussak4", 0], ["buselik5", 22]], desc: [], low: [], also: [["rast4", 0], ["saba", 0]],
      gecki: [["huseyni5", 0]],
      donanim: { B: -1 } },
    { id: "sultaniirak", auto: false, name: "Sultânî Irak", family: "ussak", karar: 40, guclu: 22, start: 22, seyir: "both",
      // pp. 404-407: Mürekkeb Isfahan (Beyâtî + dügâh rast 4) and Irak (+ the segâh 4 on ırak), karar with uşşak.
      dizi: [["ussak4", 0], ["buselik5", 22]], desc: [], low: [["segah4", -14]], also: [["rast4", 0]],
      gecki: [["rast5", 22]],
      donanim: { B: -1 } },
    { id: "dugahmaye", auto: false, name: "Dügâh Mâye", family: "ussak", karar: 40, guclu: 22, start: 0, seyir: "up",
      // pp. 401-403: Uşşak, Segâh, Uşşak; only the 4'lüs and 5'lis, not high.
      dizi: [["ussak4", 0], ["buselik5", 22]], desc: [], low: [], also: [["segah5", 8], ["segah4", 39]],
      gecki: [["rast5", -9]],
      donanim: { B: -1 } },
    { id: "huzi", auto: false, name: "Hûzî", family: "ussak", karar: 40, guclu: 22, start: 22, seyir: "up",
      // p. 596 (Uşşak Hûzî): an Uşşak that often stops on çârgâh with the çârgâh çeşni.
      dizi: [["ussak4", 0], ["buselik5", 22]], desc: [], low: [["rast5", -9]], also: [["cargah5", 13]],
      gecki: [["hicaz4", 0], ["rast5", 22]],
      donanim: { B: -1 } },
    { id: "kucek", auto: false, name: "Küçek", family: "other", karar: 40, guclu: 13, start: 13, seyir: "both",
      // pp. 381-384: the Sabâ dizi + part of the uşşak dizi on hüseynî; karar with Sabâ.
      dizi: [["saba", 0], ["hicaz4wide", 13]], desc: [], low: [["rast5", -31]], also: [["ussak4", 31]],
      gecki: [["hicaz4", 44]],
      donanim: { B: -1, D: -4 } },
    { id: "muhayyersunbule", auto: false, name: "Muhayyer Sünbüle", family: "other", karar: 40, guclu: 53, start: 53, seyir: "down",
      // pp. 396-400: part of the çârgâh dizi on acem (sünbüle) over the Sabâ dizi; kürdî yarım karar on muhayyer.
      dizi: [["saba", 0], ["hicaz4wide", 13]], desc: [], low: [], extra: [-9], also: [["cargah5", 35], ["kurdi4", 53]],
      gecki: [["hicaz4", 44]],
      donanim: { B: -1, D: -4 } },
    { id: "sipihr", auto: false, name: "Sipihr", family: "huseyni", karar: 40, guclu: 31, start: 53, seyir: "down",
      // pp. 385-389: Hisâr's dizis + Küçek's (Sabâ) dizis.
      dizi: [["huseyni5", 0], ["hicaz5", 31]], desc: [["kurdi4", 31]], low: [], extra: [-9, 26],
      also: [["ussak4", 31], ["saba", 0], ["hicaz4wide", 13], ["hicaz5b", 31]],
      gecki: [["rast5", 22], ["cargah5", 13], ["buselik5", 0]],
      donanim: { B: -1, D: -4 } },
    // Dügâh-karar makams that end with the bûselik or kürdî çeşni on dügâh (p. 412): the main makam, then karar
    // with yerinde bûselik or kürdî.
    { id: "tahirbuselik", name: "Tâhir Bûselik", family: "neva", karar: 40, guclu: 53, start: 53, seyir: "down",
      dizi: [["ussak4", 0], ["rast5", 22]], desc: [["buselik5", 22], ["buselik5", 0]], low: [["rast5", -31]],
      gecki: [["ussak4", 53], ["hicaz4", 22], ["segah4", 8]],
      donanim: { B: -1, F: 4 } },
    { id: "nevabuselik", auto: false, name: "Nevâ Bûselik", family: "neva", karar: 40, guclu: 22, start: 22, seyir: "both",
      dizi: [["ussak4", 0], ["rast5", 22]], desc: [["buselik5", 22], ["buselik5", 0]], low: [["rast5", -31]],
      gecki: [["segah4", 39], ["hicaz4", 22], ["ussak4", 31]],
      donanim: { B: -1, F: 4 } },
    { id: "nevakurdi", auto: false, name: "Nevâ Kürdî", family: "neva", karar: 40, guclu: 22, start: 22, seyir: "both",
      dizi: [["ussak4", 0], ["rast5", 22]], desc: [["buselik5", 22], ["kurdi4", 0]], low: [["rast5", -31]],
      gecki: [["segah4", 39], ["hicaz4", 22], ["ussak4", 31]],
      donanim: { B: -1, F: 4 } },
    { id: "beyatibuselik", auto: false, name: "Beyâtî Bûselik", family: "ussak", karar: 40, guclu: 22, start: 22, seyir: "both",
      dizi: [["ussak4", 0], ["buselik5", 22]], desc: [["buselik5", 0]], low: [["rast5", -31]],
      gecki: [["hicaz4", 22], ["rast5", 22], ["segah4", 8], ["cargah5", 13]],
      donanim: { B: -1 } },
    { id: "acembuselik", auto: false, name: "Acem Bûselik", family: "ussak", karar: 40, guclu: 22, start: 35, seyir: "down",
      dizi: [["ussak4", 0], ["buselik5", 22]], desc: [["buselik5", 0]], low: [], also: [["cargah5", 35]],
      gecki: [["cargah5", 13], ["rast5", 22], ["kurdi4", 31]],
      donanim: { B: -1 } },
    { id: "arazbarbuselik", auto: false, name: "Arazbâr Bûselik", family: "ussak", karar: 40, guclu: 44, start: 35, seyir: "down",
      dizi: [["ussak4", 0], ["buselik5", 22]], desc: [["buselik5", 0]], low: [],
      also: [["ussak4", 22], ["buselik5", 44], ["rast5", 13]],
      gecki: [["hicaz4", 44], ["nikriz5", 35]],
      donanim: { B: -1, E: -1 } },
    { id: "beyatiarabanbuselik", auto: false, name: "Beyâtî Arabân Bûselik", family: "ussak", karar: 40, guclu: 53, start: 53, seyir: "down",
      dizi: [["ussak4", 0], ["buselik5", 22]], desc: [["buselik5", 0]], low: [], also: [["hicaz5", 22], ["kurdi4", 53]],
      gecki: [["rast5", 22], ["segah4", 8]],
      donanim: { B: -1, E: -4, F: 4 } },
    { id: "muhayyerbuselik", auto: false, name: "Muhayyer Bûselik", family: "huseyni", karar: 40, guclu: 53, start: 53, seyir: "down",
      dizi: [["huseyni5", 0], ["ussak4", 31]], desc: [["kurdi4", 31], ["buselik5", 0]], low: [["rast5", -31]],
      gecki: [["ussak4", 53], ["buselik5", 22], ["rast5", 22], ["segah4", 8]],
      donanim: { B: -1, F: 4 } },
    { id: "gerdaniyebuselik", auto: false, name: "Gerdâniye Bûselik", family: "huseyni", karar: 40, guclu: 44, start: 44, seyir: "down",
      dizi: [["huseyni5", 0], ["ussak4", 31]], desc: [["buselik5", 0]], low: [["rast5", -9]], also: [["rast5", 44]],
      gecki: [["rast5", 22], ["buselik5", 22], ["cargah5", 13], ["segah4", 8]],
      donanim: { B: -1, F: 4 } },
    { id: "hicazbuselik", auto: false, name: "Hicâz Bûselik", family: "hicaz", karar: 40, guclu: 22, start: 22, seyir: "both",
      dizi: [["hicaz4", 0], ["rast5", 22]], desc: [["buselik5", 22], ["buselik5", 0]], low: [["rast5", -31]],
      gecki: [["nikriz5", -9], ["ussak4", 31], ["hicaz4", 31]],
      donanim: { B: -4, C: 4, F: 4 } },
    { id: "sababuselik", auto: false, name: "Sabâ Bûselik", family: "other", karar: 40, guclu: 13, start: 13, seyir: "up",
      dizi: [["saba", 0], ["hicaz4wide", 13]], desc: [["buselik5", 0]], low: [["rast5", -31]],
      gecki: [["hicaz4", 44]],
      donanim: { B: -1, D: -4 } },
    { id: "sabazemzeme", name: "Sabâ Zemzeme", family: "other", karar: 40, guclu: 13, start: 13, seyir: "up",
      // p. 372: nearly all its pieces make the karar with a kürdî 3'lü after Sabâ.
      dizi: [["saba", 0], ["hicaz4wide", 13]], desc: [["kurdi4", 0]], low: [["rast5", -31]],
      gecki: [["hicaz4", 44]],
      donanim: { B: -1, D: -4 } },
    // Rast karar
    { id: "pencgah", auto: false, name: "Pençgâh", family: "rast", karar: 31, guclu: 31, start: 31, seyir: "both",
      // pp. 444-451, both forms: Beyâtî, Nevâ, Mürekkeb Isfahan and the pençgâh 5 over the Rast dizi.
      dizi: [["rast5", 0], ["rast4", 31]], desc: [["buselik4", 31]], low: [], extra: [-5],
      also: [["pencgah5", 0], ["ussak4", 9], ["rast4", 9], ["buselik5", 31]],
      gecki: [["segah4", 17], ["nisabur4", 18]],
      donanim: { B: -1, F: 4 } },
    { id: "rehavi", auto: false, name: "Rehâvî", family: "rast", karar: 31, guclu: 31, start: 31, seyir: "up",
      // pp. 466-469: Rast and Beyâtî dizis, ending with Rast, often falling to yegâh with the rast 4.
      dizi: [["rast5", 0], ["rast4", 31]], desc: [["buselik4", 31]], low: [["rast4", -22]],
      also: [["ussak4", 9], ["buselik5", 31]],
      gecki: [["segah4", 17], ["hicaz4", 31]],
      donanim: { B: -1, F: 4 } },
    { id: "pesendide", auto: false, name: "Pesendîde", family: "rast", karar: 31, guclu: 31, start: 31, seyir: "both",
      // pp. 421-428: nişâbur on bûselik and the nevâ bûselik dizi over the Rast dizi.
      dizi: [["rast5", 0], ["rast4", 31]], desc: [["buselik4", 31]], low: [["rast5", -22]], extra: [-5],
      also: [["nisabur4", 18], ["buselik5", 31], ["kurdi4", 62]],
      gecki: [["hicaz4", 9], ["nikriz5", 0], ["segah4", 17]],
      donanim: { B: -1, F: 4 } },
    { id: "sazkar", auto: false, name: "Sâzkâr", family: "rast", karar: 31, guclu: 31, start: 31, seyir: "both",
      // pp. 461-465: Segâh, Dügâh Mâye (Uşşak) and Rast mixed.
      dizi: [["rast5", 0], ["rast4", 31]], desc: [["buselik4", 31]], low: [["rast4", -22]],
      also: [["segah5", 17], ["segah4", 48], ["ussak4", 9]],
      gecki: [["buselik5", 31]],
      donanim: { B: -1, F: 4 } },
    { id: "sevkidil", name: "Şevk-i Dil", family: "rast", karar: 31, guclu: 53, start: 53, seyir: "down",
      // pp. 471-472: an inici Rast that shows a basit Sûzinâk toward the end.
      dizi: [["rast5", 0], ["rast4", 31]], desc: [["buselik4", 31]], low: [["rast4", -22]],
      also: [["hicaz4", 31], ["rast5", 53]],
      gecki: [["segah4", 17]],
      donanim: { B: -1, F: 4 } },
    { id: "selmek", auto: false, name: "Selmek", family: "rast", karar: 31, guclu: 31, start: 31, seyir: "both",
      // p. 596: a Rast that often moves into Hüseynî.
      dizi: [["rast5", 0], ["rast4", 31]], desc: [["buselik4", 31]], low: [], also: [["huseyni5", 9], ["ussak4", 40]],
      gecki: [["segah4", 17]],
      donanim: { B: -1, F: 4 } },
    { id: "suzidilara", name: "Sûz-i Dilârâ", family: "rast", karar: 31, guclu: 22, start: 0, seyir: "both",
      // pp. 452-456 (also called Nigâr): the çârgâh dizi on çârgâh and on rast; yeden geveşt.
      dizi: [["cargah5", 0], ["cargah4", 31]], desc: [], low: [], extra: [-4], also: [["cargah5", 22], ["cargah4", 53]],
      gecki: [["rast5", 0], ["hicaz4", 9]],
      donanim: {} },
    { id: "nihavendikebir", auto: false, name: "Nihâvend-i Kebîr", family: "buselik", karar: 31, guclu: 31, start: 31, seyir: "both",
      // pp. 438-441: the bûselik dizi on nevâ over Nihâvend; nîm hicâz as the yeden of nevâ.
      dizi: [["buselik5", 0], ["kurdi4", 31], ["buselik5", 31]], desc: [], low: [], extra: [-5, 26],
      also: [["hicaz4", 31], ["hicaz4", 62], ["kurdi4", 62]],
      gecki: [["ussak4", 31], ["rast5", 0]],
      donanim: { B: -5, E: -5 } },
    { id: "buzurk", auto: false, name: "Büzürk", family: "other", karar: 31, guclu: 40, start: 40, seyir: "both",
      // pp. 457-460: hüseynî 5 on hüseynî, bûselik on dügâh, çârgâh 5 on rast; yeden geveşt.
      dizi: [["cargah5", 0], ["buselik5", 9], ["huseyni5", 40]], desc: [], low: [], extra: [-4], also: [["kurdi4", 40]],
      gecki: [["ussak4", 40]],
      donanim: {} },
    { id: "guldeste", auto: false, name: "Güldeste", family: "other", karar: 31, guclu: 40, start: 40, seyir: "down",
      // pp. 429-432: Zirgüleli Hicâz on bûselik (B A13 S), the bûselik dizi on hüseynî, the çârgâh dizi on rast.
      dizi: [["cargah5", 0], ["hicaz5b", 18], ["buselik5", 40]], desc: [], low: [], extra: [-4],
      also: [["cargah4", 31], ["hicaz4b", 49], ["hicaz4b", 71]],
      gecki: [["buselik5", 9]],
      donanim: { F: 5 } },
    { id: "tarzinevin", auto: false, name: "Tarz-ı Nevîn", family: "other", karar: 31, guclu: 53, start: 53, seyir: "down",
      // pp. 433-437: Zirgüleli Hicâz on çârgâh, the Acemaşîrân dizi, and a kürdî on rast.
      dizi: [["kurdi5", 0], ["hicaz5", 22], ["hicaz4", 53]], desc: [], low: [], extra: [-9],
      also: [["cargah5", -9], ["cargah4", 22]],
      gecki: [["hicaz4", 22]],
      donanim: { B: -5, D: -4 } },
    // Segâh karar
    { id: "mustear", name: "Müstear", family: "segah", karar: 48, guclu: 14, start: 0, seyir: "up",
      // pp. 308-310: Segâh with the müstear 5 (nîm hicâz, dik hisâr, eviç) on segâh; yarım karar on nevâ.
      dizi: [["segah5", 0], ["mustear5", 0]], desc: [], low: [["rast5", -17]], extra: [-4],
      also: [["segah4", 31], ["mustear5e", 0]],
      gecki: [["rast5", 14], ["buselik5", 14], ["ussak4", 14]],
      donanim: { B: -1, E: -1, F: 4 } },
    { id: "segahmaye", auto: false, name: "Segâh Mâye", family: "segah", karar: 48, guclu: 14, start: 14, seyir: "up",
      // pp. 305-307: the segâh 5 and the uşşak 4 trading places; not taken high.
      dizi: [["segah5", 0], ["segah4", 31]], desc: [], low: [["rast5", -17]], extra: [-4],
      also: [["ussak4", -8], ["buselik5", 14]],
      gecki: [["rast5", 14], ["huzzam5", 0]],
      donanim: { B: -1, E: -1, F: 4 } },
    { id: "vechiarazbar", auto: false, name: "Vech-i Arazbâr", family: "segah", karar: 48, guclu: 36, start: 36, seyir: "down",
      // pp. 319-321: Arazbâr, then karar on segâh with the segâh çeşni.
      dizi: [["segah4", 0], ["rast5", 5], ["ussak4", 14], ["buselik5", 36]], desc: [], low: [], extra: [-4],
      also: [["ferahnak5", 0], ["ussak4", -8]],
      gecki: [["segah5", 0]],
      donanim: { B: -1, E: -1 } },
    // Irak karar
    { id: "dilkeshaveran", name: "Dilkeşhâverân", family: "other", karar: 26, guclu: 45, start: 45, seyir: "down",
      // pp. 501-504: the Hüseynî dizi, then the segâh 4 on ırak; yeden acem aşîrân.
      dizi: [["segah4", 0], ["huseyni5", 14], ["ussak4", 45]], desc: [["kurdi4", 45]], low: [], extra: [-4],
      gecki: [["rast5", 14], ["buselik5", 36], ["rast5", 36], ["cargah5", 27], ["segah4", 22]],
      donanim: { B: -1, F: 4 } },
    { id: "besteisfahan", auto: false, name: "Beste-Isfahan", family: "other", karar: 26, guclu: 36, start: 36, seyir: "both",
      // pp. 493-496: Mürekkeb Isfahan (Beyâtî + dügâh rast 4), then the segâh 4 on ırak.
      dizi: [["segah4", 0], ["ussak4", 14], ["buselik5", 36]], desc: [], low: [], extra: [-4], also: [["rast4", 14]],
      gecki: [["hicaz4", 36], ["cargah5", 27]],
      donanim: { B: -1 } },
    { id: "rahatulervah", auto: false, name: "Râhatü'l-Ervâh", family: "hicaz", karar: 26, guclu: 36, start: 36, seyir: "down",
      // pp. 497-500: Hümâyun, Hicâz or Uzzâl, then the segâh 4 on ırak.
      dizi: [["segah4", 0], ["hicaz4", 14], ["rast5", 36]], desc: [], low: [], extra: [-4],
      also: [["buselik5", 36], ["hicaz5", 14], ["ussak4", 45]],
      gecki: [["nikriz5", 5]],
      donanim: { B: -4, C: 4, F: 4 } },
    { id: "ruyiirak", auto: false, name: "Rûy-i Irak", family: "segah", karar: 26, guclu: 36, start: 36, seyir: "down",
      // p. 505: Segâh, ending on ırak with the hicâz (B A13 S) and segâh 4'lüs.
      dizi: [["segah4", 0], ["segah5", 22], ["segah4", 53]], desc: [], low: [], extra: [-4], also: [["hicaz4wide", 0]],
      gecki: [["rast5", 36], ["buselik5", 36], ["ussak4", 36]],
      donanim: { B: -1, E: -1, F: 4 } },
    { id: "revnaknuma", auto: false, name: "Revnaknümâ", family: "segah", karar: 26, guclu: 36, start: 36, seyir: "down",
      // pp. 506-509: Müstear, ending on ırak with the hicâz and segâh 4'lüs.
      dizi: [["segah4", 0], ["segah5", 22], ["mustear5", 22]], desc: [], low: [], extra: [-4],
      also: [["hicaz4wide", 0], ["segah4", 53]],
      gecki: [["buselik5", 36]],
      donanim: { B: -1, E: -1, F: 4 } },
    { id: "huzzamicedid", auto: false, name: "Hüzzâm-ı Cedîd", family: "segah", karar: 26, guclu: 36, start: 36, seyir: "both",
      // p. 510: Hüzzam, ending on ırak with the segâh 4.
      dizi: [["segah4", 0], ["huzzam5", 22], ["segah4", 53]], desc: [], low: [], extra: [-4],
      also: [["hicaz4", 36], ["buselik5", 58]],
      gecki: [["segah5", 22]],
      donanim: { B: -1, E: -4, F: 4 } },
    // Acem aşîrân karar
    { id: "sevkutarab", name: "Şevk-u Tarab", family: "other", karar: 22, guclu: 31, start: 31, seyir: "both",
      // pp. 517-518: the Sabâ dizi on dügâh + the Acemaşîrân dizi; yeden hüseynî aşîrân.
      dizi: [["cargah5", 0], ["saba", 18], ["hicaz4wide", 31]], desc: [], low: [], extra: [-4], also: [["cargah4", 31]],
      gecki: [["kurdi4", 18]],
      donanim: { B: -1, D: -4 } },
    { id: "sevkaver", auto: false, name: "Şevk-âver", family: "other", karar: 22, guclu: 31, start: 31, seyir: "down",
      // pp. 527-528: rast dizi on çârgâh, Nihâvend on rast, the Acemaşîrân dizi.
      dizi: [["cargah5", 0], ["buselik5", 9], ["rast5", 31]], desc: [], low: [], extra: [-4],
      also: [["hicaz4", 40], ["rast4", 62], ["cargah4", 31]],
      gecki: [["kurdi4", 18]],
      donanim: { B: -1, E: -1 } },
    { id: "tarzicedid", auto: false, name: "Tarz-ı Cedîd", family: "other", karar: 22, guclu: 40, start: 40, seyir: "both",
      // pp. 529-531: the bûselik and rast dizis on nevâ, Nihâvend or Nev'eser on rast, the Acemaşîrân dizi.
      dizi: [["cargah5", 0], ["buselik5", 9], ["buselik5", 40]], desc: [], low: [], extra: [-4],
      also: [["rast5", 40], ["hicaz4", 40], ["hicaz4", 71], ["nikriz5", 9], ["cargah4", 31], ["rast4", 71]],
      gecki: [["kurdi4", 18]],
      donanim: { B: -5 } },
    // Hüseynî aşîrân karar
    { id: "nuhuft", name: "Nühüft", family: "other", karar: 18, guclu: 44, start: 44, seyir: "down",
      // pp. 540-541: Yegâh (Nevâ + the rast dizi on yegâh) + the uşşak 4 on hüseynî aşîrân.
      dizi: [["ussak4", 0], ["ussak4", 22], ["rast5", 44]], desc: [["buselik5", 44]], low: [], extra: [-9],
      also: [["rast5", -9], ["rast4", 22], ["buselik4", 22]],
      gecki: [["segah4", 30]],
      donanim: { B: -1, F: 4 } },
    { id: "hicazasiran", name: "Hicâz Aşîrân", family: "hicaz", karar: 18, guclu: 44, start: 44, seyir: "down",
      // pp. 552-554 (also Râhat-fezâ, Hicâz-ı Muhâlif): Hümâyun, Hicâz, Uzzâl + the hüseynî 5 on hüseynî aşîrân.
      dizi: [["huseyni5", 0], ["hicaz4", 22], ["rast5", 44]], desc: [], low: [], extra: [-9],
      also: [["buselik5", 44], ["hicaz5", 22], ["ussak4", 53]],
      gecki: [["nikriz5", 13], ["segah4", 30]],
      donanim: { B: -4, C: 4, F: 4 } },
    { id: "buselikasiran", auto: false, name: "Bûselik Aşîrân", family: "buselik", karar: 18, guclu: 53, start: 53, seyir: "down",
      // pp. 535-538: hüseynî 5 on hüseynî (or the kürdî), bûselik on dügâh, the hüseynî 5 on hüseynî aşîrân.
      dizi: [["huseyni5", 0], ["buselik5", 22], ["huseyni5", 53]], desc: [["kurdi4", 53]], low: [], extra: [-9],
      gecki: [["hicaz4", 53], ["rast5", 44]],
      donanim: { F: 4 } },
    { id: "asiranzemzeme", auto: false, name: "Aşîrân Zemzeme", family: "buselik", karar: 18, guclu: 53, start: 53, seyir: "down",
      // p. 539: Bûselik Aşîrân, the karar made with a kürdî 4 on hüseynî aşîrân.
      dizi: [["huseyni5", 0], ["buselik5", 22], ["huseyni5", 53]], desc: [["kurdi4", 53], ["kurdi4", 0]], low: [],
      extra: [-9],
      gecki: [["hicaz4", 53], ["rast5", 44]],
      donanim: { F: 4 } },
    { id: "ruhnevaz", name: "Ruhnevâz", family: "buselik", karar: 18, guclu: 31, start: 0, seyir: "both",
      // p. 239: Bûselik on hüseynî aşîrân (with a kürdî or a B A13 S hicâz on bûselik).
      dizi: [["buselik5", 0], ["kurdi4", 31]], desc: [], low: [], extra: [-5], also: [["hicaz4b", 31]],
      gecki: [["ussak4", 31]],
      donanim: { F: 5 } },
    { id: "canfeza", auto: false, name: "Cân-fezâ", family: "other", karar: 18, guclu: 35, start: 35, seyir: "both",
      // pp. 544-547: Şevk-u Tarab ending with a kürdî 4 on hüseynî aşîrân.
      dizi: [["kurdi4", 0], ["cargah5", 4], ["saba", 22], ["hicaz4wide", 35]], desc: [], low: [], also: [["cargah4", 35]],
      gecki: [["hicaz4", 35]],
      donanim: { B: -1, D: -4 } },
    { id: "sabaasiran", auto: false, name: "Sabâ Aşîrân", family: "other", karar: 18, guclu: 35, start: 35, seyir: "both",
      // pp. 548-549: the Sabâ dizi + the hüseynî aşîrân dizi.
      dizi: [["ussak4", 0], ["saba", 22], ["hicaz4wide", 35]], desc: [], low: [], extra: [-9], also: [["huseyni5", 22]],
      gecki: [["hicaz4", 66]],
      donanim: { B: -1, D: -4 } },
    { id: "zirefkend", auto: false, name: "Zirefkend", family: "other", karar: 18, guclu: 75, start: 75, seyir: "down",
      // pp. 555-557: bûselik on muhayyer, the çârgâh dizi on gerdâniye and on çârgâh, bûselik on hüseynî, Sabâ on
      // hüseynî aşîrân.
      dizi: [["saba", 0], ["cargah5", 35], ["buselik5", 53]], desc: [], low: [], extra: [-9],
      also: [["cargah5", 66], ["buselik5", 75], ["nikriz5", 35]],
      gecki: [["cargah4", 66]],
      donanim: {} },
    // Yegâh karar
    { id: "dilkeside", auto: false, name: "Dilkeşîde", family: "other", karar: 9, guclu: 62, start: 62, seyir: "down",
      // pp. 566-569: Hüseynî, then part of Ferahfezâ (Sultânîyegâh); yeden kaba nîm hicâz.
      dizi: [["buselik5", 0], ["huseyni5", 31], ["ussak4", 62]], desc: [], low: [], extra: [-5],
      also: [["kurdi4", 31], ["hicaz4", 31], ["cargah5", 13]],
      gecki: [["rast5", 53]],
      donanim: { B: -1, F: 4 } },
    { id: "sultanisegah", auto: false, name: "Sultânî Segâh", family: "other", karar: 9, guclu: 53, start: 53, seyir: "down",
      // pp. 572-573: Segâh and Müstear, then Şedarabân on yegâh.
      dizi: [["hicaz5", 0], ["hicaz4", 31], ["segah5", 39]], desc: [], low: [], extra: [-5],
      also: [["mustear5", 39], ["segah4", 70]],
      gecki: [["buselik5", 53]],
      donanim: { B: -1, E: -1 } },
    { id: "sivenuma", auto: false, name: "Şive-nümâ", family: "other", karar: 9, guclu: 44, start: 44, seyir: "down",
      // pp. 582-584: the Sabâ dizi + the Ferahfezâ dizis (acem aşîrân çârgâh, Sultânîyegâh).
      dizi: [["buselik5", 0], ["cargah5", 13], ["saba", 31], ["hicaz5", 44]], desc: [], low: [], extra: [-5],
      also: [["hicaz4", 75], ["kurdi4", 31]],
      gecki: [["hicaz4", 31]],
      donanim: { B: -1, D: -4 } },
    { id: "serefnuma", auto: false, name: "Şeref-nümâ", family: "other", karar: 9, guclu: 53, start: 53, seyir: "down",
      // pp. 574-577: the hicâz-family dizis, Beyâtî on hüseynî aşîrân, the rast dizi on yegâh.
      dizi: [["rast5", 0], ["ussak4", 9], ["hicaz4", 31], ["rast5", 53]], desc: [], low: [], extra: [-5],
      also: [["buselik5", 31], ["buselik5", 53], ["hicaz5", 31], ["ussak4", 62]],
      gecki: [["nikriz5", 22]],
      donanim: { B: -4, C: 4, F: 4 } },
    // Çârgâh karar
    { id: "yenicargah", name: "Yeni Çârgâh", family: "other", karar: 0, guclu: 31, start: 0, seyir: "up",
      // p. 118: the C-major Çârgâh of AEU and folk music (the classical Çârgâh is "cargah" above).
      dizi: [["cargah5", 0], ["cargah4", 31]], desc: [], low: [["cargah4", -22]], extra: [-4],
      gecki: [["hicaz4", 0], ["buselik5", 9]],
      donanim: {} },
    // Bûselik karar
    { id: "nisabur", name: "Nişâbur", family: "other", karar: 49, guclu: 13, start: 13, seyir: "up",
      // pp. 294-296: nişâbur 4 on bûselik, kürdî 4 on hüseynî, çârgâh 4 on acem, the bûselik dizi on nevâ.
      dizi: [["nisabur4", 0], ["kurdi4", 22]], desc: [], low: [], extra: [-9],
      also: [["cargah4", 26], ["buselik5", 13], ["kurdi4", 44]],
      gecki: [["rast5", -9]],
      donanim: { C: 4 } }
]

var FAMILIES = {
    rast: "Rast", ussak: "Uşşak", huseyni: "Hüseynî", buselik: "Bûselik", segah: "Segâh", hicaz: "Hicâz", neva: "Nevâ",
    other: ""
}

// Words in titles and texts that name a makam (lower case, without Turkish marks, longest first when matching).
var MAKAM_NAME_WORDS = {
    rast: ["rast"], mahur: ["mahur", "mâhur"], suzinak: ["suzinak", "sûzinâk"],
    ussak: ["ussak", "uşşak"], bayati: ["beyati", "bayati", "beyâtî"], karcigar: ["karcigar", "karcığar"],
    huseyni: ["huseyni", "hüseyni", "hüseynî"], muhayyer: ["muhayyer"],
    buselik: ["buselik", "bûselik"], nihavend: ["nihavend", "nihavent", "nihâvend"],
    segah: ["segah", "segâh"], huzzam: ["huzzam", "hüzzam"], evic: ["evic", "eviç"],
    hicaz: ["hicaz", "hicâz"], humayun: ["hicaz humayun", "hümayun", "humayun", "hicaz-humayun", "hicaz hümayun"],
    uzzal: ["hicaz uzzal", "uzzal", "uzzâl"], zirguleli_hicaz: ["zirguleli hicaz", "zirgüleli hicaz", "hicaz zirgule"],
    hicazkar: ["hicazkar", "hicazkâr"],
    neva: ["neva", "nevâ"], tahir: ["tahir", "tâhir"],
    saba: ["saba", "sabâ"], kurdi: ["kurdi", "kürdi", "kürdî"],
    kurdilihicazkar: ["kurdilihicazkar", "kürdilihicazkar", "kurdili hicazkar", "kürdili hicazkâr", "kurdi hicazkar"],
    nikriz: ["nikriz"], acemasiran: ["acemasiran", "acemaşiran", "acemaşîrân", "acem asiran"],
    // the makams added in December 2026
    nisaburek: ["nisaburek", "nişâburek", "nişaburek"],
    suzinak_zirgule: ["suzinak zirgule", "zirguleli suzinak", "zirgüleli sûzinâk", "zirgüleli suzinak", "sûzinâk zirgüle"],
    zavil: ["zavil", "zâvil"],
    neveser: ["neveser", "nevesâr"],
    yegah: ["yegah", "yegâh"],
    isfahan: ["isfahan", "ısfahan"],
    acem: ["acem"],
    beyati_araban: ["beyati araban", "beyâtî arabân", "bayati araban", "beyatiaraban"],
    gerdaniye: ["gerdaniye", "gerdâniye"],
    muhayyerkurdi: ["muhayyerkurdi", "muhayyer kurdi", "muhayyerkürdî", "muhayyer kürdî"],
    huseyni_asiran: ["huseyni asiran", "hüseynî aşîrân", "huseyniasiran", "hüseyni aşiran"],
    sultaniyegah: ["sultaniyegah", "sultani yegah", "sultânîyegâh", "sultan-i yegah"],
    ferahfeza: ["ferahfeza", "ferahfezâ"],
    hisarbuselik: ["hisarbuselik", "hisar buselik", "hisarbûselik"],
    irak: ["irak", "ırak"],
    ferahnak: ["ferahnak", "ferahnâk"],
    bestenigar: ["bestenigar", "bestenigâr"],
    sehnaz: ["sehnaz", "şehnaz"],
    sehnazbuselik: ["sehnaz buselik", "şehnaz bûselik", "sehnazbuselik", "şehnazbuselik"],
    sedaraban: ["sedaraban", "şedaraban", "şedarabân", "sedd i araban", "seddiaraban", "sedd araban"],
    suzidil: ["suzidil", "sûzidil"],
    evcara: ["evcara", "evcârâ", "evc ara"],
    acemkurdi: ["acemkurdi", "acem kurdi", "acemkürdî", "acem kürdî"],
    dugah: ["dugah", "dügâh"],
    sevkefza: ["sevkefza", "şevkefzâ"],
    // added from Özkan and MakamNetz (written plain: titles are compared without accents or punctuation)
    cargah: ["cargah"],
    gulizar: ["gulizar", "huseyni gulizar"],
    askefza: ["askefza", "asekfza"],
    ferahnuma: ["ferahnuma"],
    rengidil: ["reng i dil", "rengidil", "rengi dil"],
    hisar: ["hisar"],
    arazbar: ["arazbar"],
    isfahanek: ["isfahanek"],
    sultaniirak: ["sultani irak", "sultaniirak", "sultan i irak"],
    dugahmaye: ["dugah maye", "dugahmaye"],
    huzi: ["huzi", "ussak huzi"],
    kucek: ["kucek"],
    muhayyersunbule: ["muhayyer sunbule", "muhayyersunbule"],
    sipihr: ["sipihr", "eski sipihr", "yeni sipihr"],
    tahirbuselik: ["tahir buselik", "tahirbuselik"],
    nevabuselik: ["neva buselik", "nevabuselik"],
    nevakurdi: ["neva kurdi", "nevakurdi"],
    beyatibuselik: ["beyati buselik", "bayati buselik", "beyatibuselik"],
    acembuselik: ["acem buselik", "acembuselik"],
    arazbarbuselik: ["arazbar buselik", "arazbarbuselik"],
    beyatiarabanbuselik: ["beyati araban buselik", "bayati araban buselik"],
    muhayyerbuselik: ["muhayyer buselik", "muhayyerbuselik"],
    gerdaniyebuselik: ["gerdaniye buselik", "gerdaniyebuselik"],
    hicazbuselik: ["hicaz buselik", "hicazbuselik"],
    sababuselik: ["saba buselik", "sababuselik"],
    sabazemzeme: ["saba zemzeme", "sabazemzeme", "saba kurdi"],
    pencgah: ["pencgah", "pencgah i asil", "pencgahi asil", "pencgah i zaid", "pencgahi zaid"],
    rehavi: ["rehavi"],
    pesendide: ["pesendide"],
    sazkar: ["sazkar"],
    sevkidil: ["sevk i dil", "sevkidil", "sevki dil"],
    selmek: ["selmek"],
    suzidilara: ["suzidilara", "suz i dilara", "suzi dilara", "nigar"],
    nihavendikebir: ["nihavend i kebir", "nihavendi kebir", "nihavendikebir"],
    buzurk: ["buzurk", "buzurg"],
    guldeste: ["guldeste"],
    tarzinevin: ["tarz i nevin", "tarzi nevin", "tarzinevin"],
    mustear: ["mustear"],
    segahmaye: ["segah maye", "segahmaye"],
    vechiarazbar: ["vech i arazbar", "vechi arazbar", "vechiarazbar"],
    dilkeshaveran: ["dilkeshaveran", "dilkes haveran"],
    besteisfahan: ["beste isfahan", "besteisfahan", "beste i isfahan"],
    rahatulervah: ["rahatulervah", "rahat ul ervah", "rahatu l ervah"],
    ruyiirak: ["ruy i irak", "ruyi irak", "ruyiirak"],
    revnaknuma: ["revnaknuma", "revnak numa"],
    huzzamicedid: ["huzzam i cedid", "huzzami cedid", "huzzamicedid"],
    sevkutarab: ["sevkutarab", "sevk u tarab"],
    sevkaver: ["sevkaver", "sevk aver"],
    tarzicedid: ["tarz i cedid", "tarzi cedid", "tarzicedid"],
    nuhuft: ["nuhuft"],
    hicazasiran: ["hicaz asiran", "hicazasiran", "hicaz i muhalif"],
    buselikasiran: ["buselik asiran", "buselikasiran"],
    asiranzemzeme: ["asiran zemzeme", "asiranzemzeme"],
    ruhnevaz: ["ruhnevaz", "ruhnuvaz"],
    canfeza: ["canfeza", "can feza"],
    sabaasiran: ["saba asiran", "sabaasiran"],
    zirefkend: ["zirefkend"],
    dilkeside: ["dilkeside"],
    sultanisegah: ["sultani segah", "sultanisegah"],
    sivenuma: ["sivenuma", "sive numa"],
    serefnuma: ["serefnuma", "seref numa"],
    yenicargah: ["yeni cargah", "yenicargah"],
    nisabur: ["nisabur"]
}

// Makams the plugin doesn't know, so that a title naming one isn't taken for a known makam it contains ("Acem Kürdî"
// is not Kürdî). Such a score is tuned by its çeşnis only. [shown name, other spellings]
// A name that people use for more than one makam: a title with the first one also lets the notes choose the others.
// Most who learnt Arel-Ezgi-Uzdilek theory call the C-major makam simply Çârgâh (Ahmet, 11 December 2026).
var NAMED_TWINS = { cargah: ["yenicargah"] }

var OTHER_MAKAMS = [
    ["Karcığar Bûselik", ["karcigar buselik"]], ["Mâhurbeste", ["mahurbeste"]],
    ["Mâhur Bûselik", ["mahur buselik", "mahurbuselik"]], ["Eviç Bûselik", ["evic buselik", "evicbuselik"]],
    ["Gülzâr", ["gulzar"]], ["Ferahnâk Aşîrân", ["ferahnak asiran"]]
]
// Words that, after a makam's name, show the name is the makam of the piece and not a word of its lyrics:
// forms ("Rast Şarkı"), "makamı", and the like.
var FORM_WORDS = ["sarki", "sarkisi", "pesrev", "pesrevi", "saz semaisi", "semai", "semaisi", "agir semai", "yuruk semai",
    "beste", "bestesi", "kar", "kari", "karce", "karcesi", "ilahi", "ilahisi", "turku", "turkusu", "longa", "longasi", "sirto",
    "sirtosu", "kocekce", "kocekcesi", "mars", "marsi", "taksim", "taksimi", "gazel", "durak", "naat", "ayin", "ayini",
    "nefes", "tevsih", "sugul", "fasli", "fasil", "oyun havasi", "zeybek", "zeybegi", "makam", "makami", "makaminda",
    "makamindan", "medhal", "sema", "kupe", "aksak", "curcuna", "duyek", "usul"]
// A composer field with one of these words names a region or says the piece is anonymous: a folk piece, no period.
var FOLK_WORDS = ["anonim", "anonymous", "halk", "turku", "yore", "yoresi", "urfa", "rumeli", "trakya", "kerkuk", "bursa",
    "izmir", "istanbul", "kastamonu", "erzurum", "diyarbakir", "harput", "elazig", "sivas", "malatya", "trabzon",
    "karadeniz", "ege", "konya", "ankara", "adana", "antep", "gaziantep", "kars", "yozgat", "bolu", "manisa", "balkan"]

// ---- Periods. ----
// from/to: the years a composer's working life is dated to (the middle of the years from age 25 to death). The
// boundaries are a convention. The sources are the theory writings of each time; docs/research.md lists them.
var PERIODS = [
    { id: "edvar", from: -9999, to: 1650, profile: "edvar",
      name: { en: "Edvâr tradition (before 1650)", tr: "Edvâr geleneği (1650 öncesi)" },
      sources: "Safiyyüddîn Urmevî's 17-perde system and the Anatolian edvâr books" },
    { id: "kantemir", from: 1650, to: 1760, profile: "ottoman",
      name: { en: "Kantemiroğlu's time (1650–1760)", tr: "Kantemiroğlu dönemi (1650–1760)" },
      sources: "Alî Ufkî (c. 1650), Kantemiroğlu (c. 1700), Kevserî" },
    { id: "nasir_dede", from: 1760, to: 1840, profile: "ottoman",
      name: { en: "Nâsır Dede and Hamparsum's time (1760–1840)", tr: "Nâsır Dede ve Hamparsum dönemi (1760–1840)" },
      sources: "Kemânî Hızır Ağa (c. 1760), Abdülbâki Nâsır Dede's Tedkîk u Tahkîk (1794)" },
    { id: "hasim_bey", from: 1840, to: 1900, profile: "ottoman",
      name: { en: "Hâşim Bey's time (1840–1900)", tr: "Hâşim Bey dönemi (1840–1900)" },
      sources: "Hâşim Bey's Mûsikî Mecmuası (1853, 1864)" },
    { id: "yekta", from: 1900, to: 1935, profile: "practice",
      name: { en: "Rauf Yekta and the first recordings (1900–1935)", tr: "Rauf Yekta ve ilk kayıtlar (1900–1935)" },
      sources: "Rauf Yekta (1922), recordings of Tanburî Cemil Bey and his contemporaries" },
    { id: "aeu", from: 1935, to: 9999, profile: "practice",
      name: { en: "Arel-Ezgi-Uzdilek and after (1935–today)", tr: "Arel-Ezgi-Uzdilek ve sonrası (1935–günümüz)" },
      sources: "Arel, Ezgi, Uzdilek; İsmail Hakkı Özkan (1984); Yılmaz Öztuna; Yakup Fikret Kutluğ (2000)" }
]

// ---- Tunings ("profiles"). ----
var PROFILES = [
    { id: "practice",
      name: { en: "As masters play it (measured)", tr: "Ustaların icrası (ölçülmüş)" } },
    { id: "ottoman",
      name: { en: "18th–19th century (hypothesis)", tr: "18.–19. yüzyıl (varsayım)" } },
    { id: "edvar",
      name: { en: "Edvâr: Urmevî's 17 perdes (13th c.)", tr: "Edvâr: Urmevî'nin 17 perdesi (13. yy.)" } },
    { id: "aeu",
      name: { en: "Arel-Ezgi-Uzdilek theory", tr: "Arel-Ezgi-Uzdilek nazariyatı" } },
    { id: "tet53",
      name: { en: "53 equal commas", tr: "53 eşit koma" } }
]

// Urmevî's 17 perdes per octave (Pythagorean; limma 4 commas, comma 1): the pitches the Edvâr profile keeps.
var EDVAR_PCS = [0, 4, 8, 9, 13, 17, 18, 22, 26, 30, 31, 35, 39, 40, 44, 48, 49]

// A HYPOTHESIS, not a measurement. 18th- and 19th-century sources (Kantemiroğlu and later; see docs/research.md)
// count segâh and eviç (with ırak) among the "tam perdes", the main perdes of the scale, and name the nîm perdes by
// the direction they move in. They give no pitches, and "tam" names a perde's place, not a fixed height. The
// 18th-19th century tuning explores one reading: segâh and eviç held at one height in every makam (the height
// measured in Rast), every other perde as in the 20th-century measurements. In cents above çârgâh (C) of the same
// written octave: segâh = rast + 376.7 and eviç = nevâ + 376.7.
var OTTOMAN_FIXED = { 48: 701.955 + 376.7, 26: 203.910 + 376.7 }
// The sabâ perde (written D with a küçük mücenneb flat) is described as moving towards nevâ by the 20th century
// (Kanık & Doğrusöz Dişiaçık 2023, Yegah Müzikoloji Dergisi 6/3). The sources give no height for it: the hypothesis
// puts it at an assumed midpoint, 102 cents above çârgâh (the measured 20th-century value is 129.3).
var OTTOMAN_SABA_CENTS = 102

// ---- Composers: dates, so that a score's composer gives its period. ----
// [names (any of them can match), shown name, born, died, approximate?]
var COMPOSERS = [
    [["gazi giray", "gazi giray han"], "Gazi Giray Han", 1554, 1607, false],
    [["hafiz post", "hafız post"], "Hâfız Post", 1630, 1694, true],
    [["itri", "buhurizade mustafa itri", "buhurizâde mustafa itrî", "itrî"], "Buhûrîzâde Mustafa Itrî", 1640, 1712, true],
    [["ali ufki", "ali ufkî", "bobowski"], "Alî Ufkî", 1610, 1675, true],
    [["kantemiroglu", "kantemir", "dimitrie cantemir", "kantemiroğlu"], "Kantemiroğlu", 1673, 1723, false],
    [["nayi osman dede", "nâyî osman dede", "osman dede"], "Nâyî Osman Dede", 1652, 1730, false],
    [["zaharya"], "Zaharya", 1680, 1740, true],
    [["tanburi mustafa cavus", "tanbûrî mustafa çavuş", "mustafa cavus"], "Tanbûrî Mustafa Çavuş", 1700, 1770, true],
    [["tabi mustafa efendi", "tâbî mustafa efendi", "tabi mustafa"], "Tâbî Mustafa Efendi", 1705, 1765, true],
    [["sadullah aga", "sadullah ağa"], "Sadullah Ağa", 1730, 1801, true],
    [["kemani hizir aga", "hizir aga", "hızır ağa"], "Kemânî Hızır Ağa", 1720, 1795, true],
    [["hamparsum", "hamparsum limonciyan", "hampartsum"], "Hamparsum Limonciyan", 1768, 1839, false],
    [["tanburi isak", "tanbûrî isak", "tamburi isak"], "Tanbûrî İsak", 1745, 1814, true],
    [["iii selim", "selim iii", "sultan selim", "iii. selim", "sultan iii. selim"], "III. Selim", 1761, 1808, false],
    [["abdulbaki nasir dede", "nasir dede", "nâsır dede", "abdülbâki nâsır dede"], "Abdülbâki Nâsır Dede", 1765, 1821, false],
    [["numan aga", "kemani numan aga", "numan ağa"], "Kemânî Nu'mân Ağa", 1750, 1834, true],
    [["dede efendi", "ismail dede", "hamamizade", "hammamizade", "hamamîzâde ismâil dede", "ismail dede efendi", "hamamizade ismail dede"], "Hamâmîzâde İsmâil Dede Efendi", 1778, 1846, false],
    [["zeki mehmet aga", "zeki mehmed aga", "zeki mehmed ağa"], "Zeki Mehmed Ağa", 1776, 1846, false],
    [["sakir aga", "şakir ağa"], "Şâkir Ağa", 1779, 1840, false],
    [["dellalzade", "dellalzade ismail efendi", "dellâlzâde"], "Dellâlzâde İsmâil Efendi", 1797, 1869, false],
    [["kazasker mustafa izzet efendi", "mustafa izzet efendi", "kazasker mustafa izzet"], "Kazasker Mustafa İzzet Efendi", 1801, 1876, false],
    [["tanburi buyuk osman bey", "büyük osman bey", "tanbûrî büyük osman bey"], "Tanbûrî Büyük Osman Bey", 1816, 1885, false],
    [["dede salih efendi", "salih dede"], "Dede Sâlih Efendi", 1818, 1888, false],
    [["rifat bey", "rif'at bey"], "Rif'at Bey", 1820, 1888, false],
    [["zekai dede", "zekâi dede", "zekâî dede"], "Zekâî Dede", 1825, 1897, false],
    [["haci arif bey", "hacı arif bey", "arif bey"], "Hacı Ârif Bey", 1831, 1885, false],
    [["haci faik bey", "hacı fâik bey"], "Hacı Fâik Bey", 1831, 1891, false],
    [["bolahenk nuri bey", "nuri bey"], "Bolahenk Nuri Bey", 1834, 1910, false],
    [["tanburi ali efendi", "tanbûrî ali efendi"], "Tanbûrî Ali Efendi", 1836, 1890, false],
    [["nikogos aga", "nikoğos ağa"], "Nikoğos Ağa", 1836, 1885, false],
    [["mahmud celaleddin pasa", "mahmud celâleddin paşa"], "Mahmud Celâleddin Paşa", 1839, 1899, false],
    [["huseyin fahreddin dede", "hüseyin fahreddin dede"], "Hüseyin Fahreddin Dede", 1854, 1911, false],
    [["santuri ethem efendi", "santûrî ethem efendi"], "Santûrî Ethem Efendi", 1855, 1926, false],
    [["tatyos efendi", "kemani tatyos"], "Tatyos Efendi", 1858, 1913, false],
    [["sevki bey", "şevki bey"], "Şevki Bey", 1860, 1891, false],
    [["rahmi bey"], "Rahmi Bey", 1865, 1924, false],
    [["muallim ismail hakki bey", "ismail hakki bey", "muallim ismâil hakkı bey"], "Muallim İsmâil Hakkı Bey", 1866, 1927, false],
    [["sekerci cemil bey", "şekerci cemil bey"], "Şekerci Cemil Bey", 1867, 1915, false],
    [["ahmet avni konuk", "ahmed avni konuk"], "Ahmed Avni Konuk", 1868, 1938, false],
    [["lemi atli", "lem'i atlı", "lemi atlı"], "Lem'i Atlı", 1869, 1945, false],
    [["rakim elkutlu", "rakım elkutlu"], "Rakım Elkutlu", 1869, 1948, false],
    [["suphi ezgi", "suphi zühdü ezgi"], "Suphi Ezgi", 1869, 1962, false],
    [["ali rifat cagatay", "ali rifat çağatay"], "Ali Rifat Çağatay", 1869, 1935, false],
    [["rauf yekta", "rauf yekta bey"], "Rauf Yekta", 1871, 1935, false],
    [["tanburi cemil bey", "tanbûrî cemil bey", "cemil bey"], "Tanbûrî Cemil Bey", 1873, 1916, false],
    [["bimen sen", "bimen şen"], "Bimen Şen", 1873, 1943, false],
    [["misirli udi ibrahim efendi", "mısırlı ibrahim efendi", "udi ibrahim efendi"], "Mısırlı Udi İbrahim Efendi", 1872, 1933, true],
    [["udi arsak comlekciyan", "arşak çömlekçiyan", "udi arsak"], "Udi Arşak Çömlekçiyan", 1880, 1939, true],
    [["huseyin sadettin arel", "sadettin arel", "hüseyin sadettin arel"], "Hüseyin Sadettin Arel", 1880, 1955, false],
    [["kaptanzade ali riza bey", "kaptanzâde ali rıza bey"], "Kaptanzâde Ali Rıza Bey", 1881, 1934, false],
    [["musa sureyya bey", "musa süreyya bey"], "Musa Süreyya Bey", 1884, 1932, false],
    [["fehmi tokay"], "Fehmi Tokay", 1889, 1967, false],
    [["refik fersan"], "Refik Fersan", 1893, 1965, false],
    [["sadettin kaynak", "sadeddin kaynak"], "Sadettin Kaynak", 1895, 1961, false],
    [["serif icli", "şerif içli"], "Şerif İçli", 1899, 1956, false],
    [["munir nurettin selcuk", "münir nurettin selçuk"], "Münir Nurettin Selçuk", 1900, 1981, false],
    [["yesari asim arsoy", "yesârî âsım arsoy"], "Yesârî Âsım Arsoy", 1900, 1992, false],
    [["cevdet cagla", "cevdet çağla"], "Cevdet Çağla", 1900, 1988, false],
    [["selahattin pinar", "selahaddin pinar", "selahattin pınar"], "Selahattin Pınar", 1902, 1960, false],
    [["neveser kokdes", "nevser kökdeş", "neveser kökdeş"], "Neveser Kökdeş", 1904, 1962, false],
    [["emin ongan"], "Emin Ongan", 1906, 1985, false],
    [["yusuf nalkesen"], "Yusuf Nalkesen", 1923, 1993, false],
    [["alaeddin yavasca", "alâeddin yavaşça"], "Alâeddin Yavaşça", 1926, 2021, false],
    [["arif sami toker"], "Ârif Sâmi Toker", 1926, 1997, false],
    [["avni anil", "avni anıl"], "Avni Anıl", 1928, 2008, false],
    [["zeki muren", "zeki müren"], "Zeki Müren", 1931, 1996, false],
    [["erol sayan"], "Erol Sayan", 1936, 2026, false],
    [["ruhi ayangil"], "Ruhi Ayangil", 1953, null, false]
]

// ---- How each makam's pieces use their perdes. ----
// For each makam: pcs = the share of time on each perde, ends = the share of phrase endings on each perde (both in
// commas above the karar, perdes under 0.4% left out), averaged over the pieces of SymbTr's development split (SymbTr
// v2.4.3, M. K. Karaosmanoğlu, https://github.com/MTG/SymbTr, CC BY-NC-SA 4.0: these are statistics computed from it,
// not its scores; tests/build-templates.mjs makes them, n = pieces used). The other 30% of composers are kept apart
// to test the makam recognition (tests/evaluate-symbtr.mjs). A makam with fewer than 12 pieces in all of SymbTr
// (all: 1) is averaged over all of them instead, and tested piece by piece with that piece left out
// (tests/evaluate-new-makams.mjs).
// How many SymbTr development pieces each makam has in each period, by the composer's dates (tests/build-period-prior.mjs;
// folk and unknown composers left out). The engine uses it as a prior when the composer is known.
var MAKAM_PERIODS = {hasim_bey:{acem:1,acemasiran:6,acemkurdi:2,bestenigar:2,bayati:5,buselik:2,dugah:1,evic:3,gulizar:1,hicaz:11,humayun:2,uzzal:3,hicazkar:6,hisarbuselik:1,huseyni:6,huzzam:5,isfahan:2,karcigar:2,kurdilihicazkar:4,mahur:1,muhayyer:2,muhayyerkurdi:1,nihavend:4,nisabur:1,nisaburek:1,rast:13,saba:4,sabazemzeme:2,segah:2,sultaniyegah:2,suzidil:5,suzinak:1,suzinak_zirgule:2,ussak:12,yegah:7},yekta:{acemasiran:3,acemkurdi:3,askefza:1,bestenigar:1,bayati:4,beyati_araban:1,buselik:1,evic:2,ferahfeza:4,ferahnak:1,ferahnuma:1,hicaz:13,humayun:2,uzzal:1,hicazkar:14,hisarbuselik:2,huseyni:6,huzzam:2,huzzamicedid:1,isfahan:3,karcigar:3,kurdi:1,kurdilihicazkar:12,mahur:8,muhayyer:6,mustear:1,neva:1,nihavend:16,nikriz:4,nisaburek:2,rast:5,rehavi:1,ruhnevaz:1,saba:1,sedaraban:3,segah:5,sehnaz:3,sehnazbuselik:1,serefnuma:1,sultaniyegah:1,suzidilara:1,suzinak:2,suzinak_zirgule:3,ussak:5,yegah:1,zavil:1},edvar:{acemasiran:2,hicazkar:2,huzzam:2,mahur:2,zirefkend:1},aeu:{acemasiran:5,acemkurdi:4,arazbarbuselik:1,bestenigar:1,bayati:8,buselik:5,gulizar:1,hicaz:16,hicazkar:5,huseyni:7,huzzam:9,karcigar:4,kurdi:2,kurdilihicazkar:9,mahur:7,muhayyer:4,muhayyerkurdi:5,neva:1,neveser:1,nihavend:14,nikriz:1,nisaburek:3,rast:15,saba:13,segah:10,sultaniyegah:2,suzinak_zirgule:5,tahir:1,ussak:11,yegah:1},nasir_dede:{acemasiran:5,buselik:5,ferahfeza:2,ferahnak:2,humayun:1,hicazkar:5,hisarbuselik:1,huseyni:1,huzzam:3,isfahan:1,mahur:3,muhayyer:1,mustear:1,neva:1,nihavend:1,pesendide:1,rast:2,rehavi:1,saba:3,sedaraban:1,segah:2,sehnaz:1,sevkefza:2,suzidil:1,suzidilara:2,ussak:2,zavil:1},kantemir:{acemasiran:1,bayati:3,buselik:1,humayun:1,uzzal:1,huseyni:6,gulizar:1,isfahan:1,mahur:1,muhayyer:2,neva:3,rast:2,rehavi:1,saba:4,segah:5,ussak:4}}
var MAKAM_PROFILES = {rast:{n:65,pcs:{ 0:0.207,9:0.119,13:0.005,17:0.155,22:0.126,26:0.007,31:0.213,36:0.01,40:0.083,44:0.02,48:0.047},ends:{ 0:0.243,9:0.093,13:0.005,17:0.16,22:0.113,26:0.005,31:0.245,36:0.008,40:0.067,44:0.015,48:0.038}},mahur:{n:49,pcs:{ 0:0.252,9:0.131,13:0.005,14:0.006,17:0.01,18:0.099,22:0.096,26:0.013,31:0.159,40:0.108,44:0.017,48:0.007,49:0.088},ends:{ 0:0.312,9:0.117,17:0.008,18:0.1,22:0.096,26:0.01,31:0.166,40:0.094,44:0.014,48:0.007,49:0.065}},suzinak:{n:9,pcs:{ 0:0.194,5:0.029,9:0.063,13:0.01,17:0.11,22:0.137,26:0.006,31:0.232,36:0.107,40:0.016,44:0.013,48:0.081},ends:{ 0:0.193,5:0.02,9:0.044,13:0.013,17:0.125,22:0.151,26:0.005,31:0.263,36:0.092,40:0.006,44:0.017,48:0.071}},ussak:{n:56,pcs:{ 0:0.215,5:0.004,8:0.132,13:0.166,22:0.222,27:0.004,31:0.113,35:0.039,39:0.017,44:0.084},ends:{ 0:0.247,5:0.004,8:0.112,13:0.154,22:0.236,31:0.107,35:0.03,39:0.015,44:0.09}},bayati:{n:33,pcs:{ 0:0.168,4:0.005,8:0.102,9:0.004,13:0.139,17:0.004,22:0.244,27:0.007,30:0.005,31:0.125,35:0.074,39:0.026,44:0.092},ends:{ 0:0.202,4:0.005,8:0.063,13:0.13,17:0.004,22:0.283,30:0.004,31:0.124,35:0.074,39:0.02,44:0.082}},karcigar:{n:19,pcs:{ 0:0.2,4:0.02,5:0.006,8:0.085,13:0.154,22:0.207,27:0.093,30:0.011,31:0.011,35:0.01,39:0.083,44:0.118},ends:{ 0:0.241,4:0.022,5:0.006,8:0.051,13:0.175,22:0.238,27:0.073,30:0.012,31:0.008,35:0.012,39:0.054,44:0.107}},huseyni:{n:45,pcs:{ 0:0.175,8:0.077,9:0.006,13:0.122,17:0.005,22:0.171,31:0.224,35:0.03,39:0.061,40:0.004,44:0.11},ends:{ 0:0.188,8:0.066,9:0.006,13:0.117,17:0.005,22:0.169,31:0.268,35:0.014,39:0.044,40:0.005,44:0.108}},muhayyer:{n:32,pcs:{ 0:0.275,8:0.109,13:0.14,22:0.138,27:0.004,31:0.124,35:0.022,39:0.052,44:0.124},ends:{ 0:0.33,8:0.082,13:0.132,22:0.14,31:0.141,35:0.015,39:0.033,44:0.118}},buselik:{n:32,pcs:{ 0:0.184,4:0.005,8:0.006,9:0.124,13:0.179,22:0.131,26:0.004,27:0.008,30:0.007,31:0.144,35:0.069,39:0.01,40:0.009,44:0.083,48:0.031},ends:{ 0:0.212,4:0.004,8:0.006,9:0.083,13:0.191,18:0.004,22:0.116,26:0.005,30:0.008,31:0.17,35:0.06,39:0.007,40:0.009,44:0.095,48:0.024}},nihavend:{n:85,pcs:{ 0:0.201,9:0.12,13:0.128,17:0.004,22:0.113,26:0.006,31:0.229,35:0.089,39:0.004,44:0.056,48:0.04},ends:{ 0:0.235,9:0.101,13:0.121,22:0.104,26:0.005,31:0.25,35:0.083,44:0.056,48:0.033}},segah:{n:54,pcs:{ 0:0.226,5:0.122,14:0.231,19:0.004,22:0.102,27:0.026,31:0.085,36:0.124,45:0.042,49:0.031},ends:{ 0:0.275,5:0.081,14:0.261,22:0.087,27:0.022,31:0.08,36:0.124,45:0.041,49:0.02}},huzzam:{n:58,pcs:{ 0:0.136,5:0.105,14:0.222,19:0.112,22:0.024,23:0.005,27:0.009,31:0.146,36:0.152,45:0.053,49:0.022},ends:{ 0:0.147,5:0.089,14:0.244,19:0.095,22:0.026,23:0.004,27:0.009,31:0.147,36:0.167,45:0.042,49:0.017}},evic:{n:19,pcs:{ 0:0.248,5:0.117,14:0.182,22:0.086,23:0.007,27:0.065,31:0.036,36:0.15,45:0.062,49:0.043},ends:{ 0:0.278,5:0.079,9:0.004,14:0.216,22:0.072,27:0.06,31:0.032,36:0.178,45:0.053,49:0.024}},hicaz:{n:89,pcs:{ 0:0.226,5:0.099,8:0.004,9:0.008,13:0.007,17:0.119,22:0.18,31:0.15,35:0.05,39:0.052,44:0.097,48:0.004},ends:{ 0:0.278,5:0.088,8:0.004,9:0.007,13:0.007,17:0.1,22:0.187,31:0.145,35:0.039,39:0.046,44:0.09,48:0.005}},humayun:{n:19,pcs:{ 0:0.197,5:0.108,8:0.006,9:0.006,13:0.009,17:0.131,22:0.219,31:0.133,35:0.068,36:0.005,39:0.027,44:0.083,48:0.006},ends:{ 0:0.224,5:0.085,8:0.006,9:0.004,13:0.009,17:0.114,22:0.249,31:0.115,35:0.061,39:0.021,44:0.102,48:0.005}},uzzal:{n:7,pcs:{ 0:0.186,5:0.056,9:0.016,13:0.004,17:0.084,22:0.19,31:0.212,35:0.051,39:0.088,44:0.108},ends:{ 0:0.227,5:0.04,9:0.011,17:0.069,22:0.191,31:0.212,35:0.04,39:0.09,44:0.115}},zirguleli_hicaz:{n:7,pcs:{ 0:0.273,4:0.017,5:0.12,9:0.009,13:0.004,17:0.154,22:0.149,31:0.122,35:0.028,36:0.034,39:0.004,44:0.023,48:0.067},ends:{ 0:0.292,4:0.015,5:0.101,9:0.007,17:0.148,22:0.161,31:0.126,35:0.027,36:0.026,39:0.005,44:0.021,48:0.067},all:1},hicazkar:{n:52,pcs:{ 0:0.247,5:0.068,9:0.034,13:0.014,14:0.005,17:0.084,22:0.119,26:0.006,27:0.008,31:0.149,36:0.101,39:0.02,44:0.041,48:0.087},ends:{ 0:0.298,5:0.045,9:0.028,13:0.01,14:0.006,17:0.07,22:0.125,26:0.007,27:0.009,31:0.153,36:0.092,39:0.02,44:0.041,48:0.081}},neva:{n:11,pcs:{ 0:0.154,4:0.004,5:0.004,8:0.07,9:0.017,13:0.108,17:0.038,22:0.232,31:0.13,35:0.031,39:0.092,44:0.108,48:0.005},ends:{ 0:0.202,8:0.049,9:0.012,13:0.103,17:0.038,22:0.267,31:0.106,35:0.022,39:0.09,44:0.102}},tahir:{n:16,pcs:{ 0:0.311,8:0.121,13:0.156,22:0.175,31:0.071,35:0.02,39:0.039,44:0.101},ends:{ 0:0.425,8:0.079,13:0.131,22:0.176,31:0.074,35:0.012,39:0.01,44:0.092}},saba:{n:39,pcs:{ 0:0.167,8:0.15,9:0.004,13:0.246,18:0.13,22:0.018,27:0.007,31:0.091,35:0.051,36:0.004,39:0.007,44:0.086,45:0.004,49:0.019},ends:{ 0:0.204,8:0.135,9:0.004,13:0.265,18:0.118,22:0.019,27:0.008,31:0.07,35:0.042,39:0.007,44:0.09,45:0.004,49:0.017}},kurdi:{n:9,pcs:{ 0:0.264,4:0.093,5:0.005,8:0.01,9:0.019,13:0.151,22:0.168,31:0.149,35:0.063,39:0.004,44:0.071},ends:{ 0:0.339,4:0.086,8:0.016,9:0.009,13:0.122,22:0.168,31:0.157,35:0.029,44:0.072}},kurdilihicazkar:{n:45,pcs:{ 0:0.274,4:0.071,5:0.007,8:0.006,9:0.019,13:0.091,17:0.008,18:0.012,22:0.115,31:0.145,35:0.075,36:0.012,39:0.029,40:0.006,44:0.119,48:0.007},ends:{ 0:0.343,4:0.052,5:0.005,8:0.005,9:0.015,13:0.089,17:0.009,18:0.011,22:0.114,31:0.146,35:0.062,36:0.01,39:0.018,40:0.004,44:0.107,48:0.007}},nikriz:{n:16,pcs:{ 0:0.233,9:0.085,13:0.007,14:0.094,17:0.03,18:0.011,22:0.049,26:0.091,31:0.215,40:0.09,44:0.042,48:0.043},ends:{ 0:0.302,9:0.064,13:0.009,14:0.095,17:0.029,18:0.008,22:0.058,26:0.063,31:0.249,40:0.055,44:0.017,48:0.045}},acemasiran:{n:38,pcs:{ 0:0.238,4:0.004,9:0.137,14:0.007,18:0.139,22:0.076,26:0.014,31:0.15,36:0.006,40:0.111,44:0.011,49:0.097},ends:{ 0:0.279,9:0.12,14:0.005,18:0.146,22:0.065,26:0.009,31:0.176,36:0.005,40:0.109,44:0.006,49:0.071}},nisaburek:{n:17,pcs:{ 0:0.194,9:0.124,13:0.009,17:0.159,22:0.136,26:0.007,31:0.229,35:0.006,36:0.004,40:0.071,44:0.024,48:0.03},ends:{ 0:0.249,9:0.104,13:0.011,17:0.16,22:0.102,26:0.007,31:0.269,35:0.006,36:0.004,40:0.041,44:0.017,48:0.022}},suzinak_zirgule:{n:17,pcs:{ 0:0.199,5:0.048,9:0.019,13:0.005,17:0.113,22:0.144,31:0.24,36:0.139,39:0.008,44:0.016,48:0.065},ends:{ 0:0.231,5:0.036,9:0.021,17:0.097,22:0.138,31:0.275,36:0.121,39:0.011,44:0.009,48:0.055}},zavil:{n:9,pcs:{ 0:0.284,9:0.139,13:0.013,14:0.039,17:0.019,18:0.037,22:0.072,26:0.022,31:0.143,36:0.01,40:0.094,44:0.018,48:0.015,49:0.094},ends:{ 0:0.366,9:0.111,13:0.011,14:0.033,17:0.019,18:0.032,22:0.063,31:0.197,36:0.007,40:0.062,44:0.01,48:0.017,49:0.07},all:1},neveser:{n:8,pcs:{ 0:0.231,9:0.124,13:0.008,14:0.108,17:0.005,18:0.005,22:0.02,26:0.1,31:0.219,36:0.086,48:0.089},ends:{ 0:0.248,9:0.109,13:0.006,14:0.089,17:0.005,22:0.022,26:0.082,31:0.3,36:0.071,48:0.064},all:1},yegah:{n:12,pcs:{ 0:0.261,9:0.132,13:0.022,17:0.131,22:0.106,31:0.148,39:0.052,40:0.034,44:0.074,48:0.036},ends:{ 0:0.347,9:0.108,13:0.019,17:0.135,22:0.069,31:0.149,39:0.04,40:0.028,44:0.079,48:0.024}},isfahan:{n:12,pcs:{ 0:0.134,8:0.098,9:0.01,13:0.129,17:0.024,22:0.268,31:0.133,35:0.064,36:0.005,39:0.045,44:0.086},ends:{ 0:0.163,8:0.087,9:0.012,13:0.132,17:0.022,22:0.329,31:0.092,35:0.028,39:0.058,44:0.073}},acem:{n:7,pcs:{ 0:0.152,4:0.006,8:0.054,9:0.02,13:0.118,18:0.019,22:0.161,26:0.009,27:0.009,31:0.183,35:0.151,39:0.007,40:0.017,44:0.07,49:0.019},ends:{ 0:0.196,8:0.016,9:0.019,13:0.2,18:0.023,22:0.162,31:0.155,35:0.142,40:0.016,44:0.046,49:0.015},all:1},beyati_araban:{n:7,pcs:{ 0:0.235,4:0.039,5:0.009,8:0.062,13:0.108,17:0.007,22:0.161,27:0.053,31:0.05,35:0.074,39:0.061,44:0.141},ends:{ 0:0.255,4:0.027,5:0.014,8:0.035,13:0.111,17:0.006,22:0.218,27:0.035,31:0.042,35:0.094,39:0.027,44:0.136},all:1},gerdaniye:{n:17,pcs:{ 0:0.183,8:0.121,13:0.155,22:0.189,27:0.005,31:0.132,35:0.01,39:0.061,44:0.136},ends:{ 0:0.212,5:0.004,8:0.068,13:0.135,22:0.203,27:0.006,31:0.173,35:0.005,39:0.029,44:0.164}},muhayyerkurdi:{n:18,pcs:{ 0:0.259,4:0.112,8:0.005,13:0.136,22:0.132,26:0.009,27:0.004,31:0.124,35:0.093,39:0.011,44:0.104},ends:{ 0:0.311,4:0.128,13:0.117,22:0.13,26:0.013,27:0.004,31:0.107,35:0.075,39:0.008,44:0.089}},huseyni_asiran:{n:5,pcs:{ 0:0.285,4:0.01,8:0.119,13:0.166,22:0.137,27:0.007,30:0.052,31:0.012,35:0.061,39:0.005,44:0.146},ends:{ 0:0.332,4:0.005,8:0.055,13:0.154,22:0.177,27:0.009,30:0.037,31:0.012,35:0.057,44:0.164},all:1},sultaniyegah:{n:7,pcs:{ 0:0.233,5:0.006,9:0.132,13:0.126,17:0.004,22:0.103,26:0.008,31:0.17,35:0.087,36:0.01,44:0.052,48:0.062},ends:{ 0:0.293,5:0.011,9:0.129,13:0.108,22:0.085,26:0.006,31:0.199,35:0.072,36:0.01,44:0.046,48:0.04}},ferahfeza:{n:9,pcs:{ 0:0.205,9:0.131,13:0.172,22:0.122,31:0.155,35:0.078,39:0.008,44:0.084,48:0.032},ends:{ 0:0.252,9:0.087,13:0.173,22:0.116,31:0.198,35:0.053,39:0.005,44:0.087,48:0.025}},hisarbuselik:{n:10,pcs:{ 0:0.18,9:0.101,13:0.134,22:0.12,26:0.027,31:0.228,35:0.088,39:0.009,44:0.039,48:0.066},ends:{ 0:0.217,9:0.081,13:0.12,22:0.113,26:0.019,31:0.282,35:0.067,39:0.007,44:0.042,48:0.047}},irak:{n:6,pcs:{ 0:0.2,5:0.108,14:0.238,22:0.129,27:0.101,31:0.018,36:0.124,45:0.06,49:0.022},ends:{ 0:0.22,5:0.078,14:0.312,22:0.091,27:0.082,31:0.012,36:0.134,45:0.069},all:1},ferahnak:{n:8,pcs:{ 0:0.205,5:0.12,9:0.006,14:0.205,22:0.004,23:0.089,27:0.026,31:0.054,36:0.17,45:0.103,49:0.012},ends:{ 0:0.223,5:0.086,9:0.006,14:0.263,23:0.072,27:0.019,31:0.038,36:0.178,45:0.109}},bestenigar:{n:8,pcs:{ 0:0.105,5:0.113,10:0.026,14:0.134,22:0.134,23:0.006,27:0.189,31:0.006,32:0.1,36:0.032,45:0.076,49:0.079},ends:{ 0:0.114,5:0.086,10:0.032,14:0.143,22:0.121,23:0.004,27:0.222,31:0.008,32:0.097,36:0.043,45:0.069,49:0.062}},sehnaz:{n:12,pcs:{ 0:0.274,5:0.061,9:0.053,10:0.004,13:0.024,17:0.059,22:0.129,27:0.01,31:0.131,35:0.026,36:0.054,39:0.038,40:0.007,44:0.087,48:0.037,49:0.005},ends:{ 0:0.335,5:0.044,9:0.045,10:0.007,13:0.019,17:0.051,22:0.143,27:0.016,31:0.146,35:0.017,36:0.042,39:0.028,44:0.07,48:0.033}},sehnazbuselik:{n:8,pcs:{ 0:0.244,9:0.126,13:0.128,17:0.004,22:0.092,31:0.188,35:0.068,36:0.015,39:0.008,44:0.024,48:0.1},ends:{ 0:0.267,9:0.107,13:0.135,17:0.005,22:0.075,31:0.207,35:0.057,36:0.009,39:0.007,44:0.029,48:0.098},all:1},sedaraban:{n:8,pcs:{ 0:0.281,4:0.006,5:0.1,9:0.006,13:0.009,17:0.102,22:0.165,31:0.135,35:0.013,36:0.062,39:0.005,40:0.004,44:0.062,48:0.05},ends:{ 0:0.3,5:0.075,9:0.005,13:0.007,17:0.087,22:0.206,31:0.128,35:0.01,36:0.053,39:0.005,44:0.084,48:0.033}},suzidil:{n:13,pcs:{ 0:0.264,4:0.058,5:0.053,8:0.004,13:0.026,17:0.105,22:0.148,31:0.126,35:0.089,39:0.008,44:0.065,48:0.051},ends:{ 0:0.312,4:0.028,5:0.047,8:0.004,13:0.022,17:0.093,22:0.163,31:0.12,35:0.083,39:0.006,44:0.073,48:0.049}},evcara:{n:9,pcs:{ 0:0.262,5:0.1,9:0.027,14:0.076,18:0.068,22:0.113,27:0.007,31:0.12,36:0.11,45:0.016,49:0.097},ends:{ 0:0.299,5:0.089,9:0.028,14:0.094,18:0.059,22:0.121,27:0.015,31:0.116,36:0.107,45:0.013,49:0.059},all:1},acemkurdi:{n:21,pcs:{ 0:0.206,4:0.108,5:0.004,8:0.007,13:0.155,17:0.005,22:0.144,26:0.017,31:0.122,35:0.142,44:0.081},ends:{ 0:0.23,4:0.097,8:0.009,13:0.144,17:0.005,22:0.153,26:0.015,31:0.096,35:0.171,44:0.073}},dugah:{n:7,pcs:{ 0:0.288,5:0.098,8:0.079,13:0.203,17:0.022,18:0.078,21:0.005,22:0.032,31:0.038,35:0.05,44:0.027,48:0.07},ends:{ 0:0.344,5:0.119,8:0.065,13:0.221,17:0.008,18:0.061,22:0.033,31:0.02,35:0.069,44:0.013,48:0.033,49:0.006},all:1},sevkefza:{n:11,pcs:{ 0:0.229,9:0.187,13:0.006,14:0.083,18:0.041,22:0.067,26:0.035,31:0.144,36:0.06,40:0.022,49:0.119},ends:{ 0:0.254,9:0.183,13:0.005,14:0.072,18:0.041,22:0.071,26:0.031,31:0.173,36:0.046,40:0.019,44:0.006,49:0.097},all:1},cargah:{n:2,pcs:{ 0:0.329,5:0.154,8:0.01,9:0.067,18:0.143,22:0.026,26:0.01,31:0.045,36:0.005,39:0.005,40:0.078,48:0.094,49:0.033},ends:{ 0:0.537,5:0.037,9:0.037,18:0.278,22:0.056,40:0.056},all:1},gulizar:{n:8,pcs:{ 0:0.173,4:0.004,8:0.054,13:0.121,22:0.174,27:0.031,30:0.006,31:0.176,35:0.048,39:0.066,44:0.136,49:0.005},ends:{ 0:0.228,8:0.036,13:0.125,22:0.167,27:0.022,30:0.007,31:0.187,35:0.042,39:0.046,44:0.132,49:0.005},all:1},askefza:{n:3,pcs:{ 0:0.251,4:0.108,8:0.007,13:0.084,17:0.02,18:0.007,22:0.186,31:0.147,35:0.1,44:0.081,48:0.007},ends:{ 0:0.357,4:0.064,8:0.005,13:0.062,17:0.012,18:0.005,22:0.23,31:0.121,35:0.067,44:0.064,48:0.012},all:1},ferahnuma:{n:4,pcs:{ 0:0.174,4:0.066,9:0.041,13:0.098,17:0.008,22:0.26,26:0.031,31:0.119,35:0.077,39:0.031,40:0.004,44:0.08,48:0.011},ends:{ 0:0.195,4:0.052,9:0.043,13:0.088,17:0.01,22:0.295,26:0.012,31:0.122,35:0.081,39:0.016,44:0.077,48:0.006},all:1},rengidil:{n:1,pcs:{ 0:0.247,9:0.143,14:0.11,26:0.117,31:0.224,36:0.065,40:0.023,44:0.026,49:0.045},ends:{ 0:0.277,9:0.128,14:0.043,26:0.128,31:0.319,36:0.043,40:0.021,44:0.043},all:1},hisar:{n:5,pcs:{ 0:0.146,8:0.082,9:0.023,13:0.132,22:0.077,26:0.068,31:0.263,35:0.064,36:0.027,39:0.023,44:0.045,48:0.05},ends:{ 0:0.155,8:0.043,9:0.011,13:0.124,22:0.062,26:0.087,31:0.365,35:0.042,36:0.014,39:0.012,44:0.043,48:0.04},all:1},arazbar:{n:4,pcs:{ 0:0.154,4:0.032,8:0.064,13:0.119,22:0.139,27:0.008,30:0.081,31:0.023,35:0.131,39:0.012,44:0.23,49:0.004},ends:{ 0:0.15,4:0.028,8:0.065,9:0.008,13:0.156,22:0.13,30:0.045,35:0.127,39:0.008,44:0.283},all:1},isfahanek:{n:1,pcs:{ 0:0.135,8:0.074,9:0.035,13:0.117,17:0.065,21:0.048,22:0.139,31:0.1,35:0.061,36:0.013,39:0.113,44:0.1},ends:{ 0:0.16,8:0.08,9:0.04,13:0.08,17:0.04,21:0.04,22:0.24,31:0.04,35:0.04,39:0.16,44:0.08},all:1},sultaniirak:{n:1,pcs:{ 0:0.196,8:0.093,9:0.033,13:0.084,17:0.061,22:0.21,31:0.107,35:0.075,39:0.056,44:0.084},ends:{ 0:0.2,8:0.1,9:0.033,13:0.1,17:0.067,22:0.3,31:0.033,35:0.033,39:0.067,44:0.067},all:1},dugahmaye:{n:1,pcs:{ 0:0.237,4:0.005,8:0.242,13:0.177,22:0.181,31:0.047,35:0.037,39:0.009,44:0.065},ends:{ 0:0.333,8:0.143,13:0.143,22:0.19,31:0.048,35:0.048,44:0.095},all:1},huzi:{n:2,pcs:{ 0:0.193,5:0.032,8:0.032,13:0.077,17:0.038,22:0.268,31:0.258,35:0.056,44:0.043},ends:{ 0:0.229,13:0.086,22:0.217,31:0.388,35:0.068,44:0.011},all:1},kucek:{n:1,pcs:{ 0:0.161,8:0.135,13:0.188,18:0.085,22:0.09,31:0.108,35:0.054,44:0.135,49:0.045},ends:{ 0:0.192,8:0.115,13:0.269,18:0.077,22:0.115,31:0.038,44:0.154,49:0.038},all:1},muhayyersunbule:{n:2,pcs:{ 0:0.371,4:0.05,5:0.052,8:0.089,13:0.138,17:0.01,18:0.051,22:0.027,27:0.005,30:0.017,31:0.01,35:0.033,36:0.005,44:0.113,48:0.023},ends:{ 0:0.423,4:0.076,5:0.054,8:0.061,13:0.163,17:0.018,18:0.014,21:0.005,22:0.036,30:0.014,35:0.029,44:0.108},all:1},sipihr:{n:2,pcs:{ 0:0.247,8:0.066,9:0.047,13:0.119,18:0.049,22:0.051,26:0.028,31:0.145,35:0.05,36:0.014,39:0.047,44:0.045,48:0.091},ends:{ 0:0.301,8:0.046,9:0.032,13:0.125,18:0.014,22:0.069,26:0.019,31:0.162,35:0.042,36:0.019,39:0.037,44:0.056,48:0.079},all:1},tahirbuselik:{n:3,pcs:{ 0:0.235,8:0.052,9:0.049,13:0.107,22:0.139,31:0.116,35:0.044,39:0.088,44:0.158,48:0.008},ends:{ 0:0.246,8:0.048,9:0.033,13:0.122,22:0.152,31:0.09,35:0.029,39:0.084,44:0.189,48:0.005},all:1},nevabuselik:{n:2,pcs:{ 0:0.196,4:0.014,8:0.079,9:0.025,13:0.181,22:0.242,31:0.106,35:0.029,36:0.013,39:0.052,44:0.056,48:0.006},ends:{ 0:0.181,4:0.019,8:0.046,13:0.204,22:0.236,31:0.102,35:0.019,36:0.019,39:0.074,44:0.093,48:0.009},all:1},nevakurdi:{n:1,pcs:{ 0:0.183,4:0.031,8:0.009,13:0.105,22:0.279,31:0.148,35:0.026,36:0.017,39:0.122,44:0.079},ends:{ 0:0.227,8:0.045,13:0.136,22:0.318,31:0.091,39:0.136,44:0.045},all:1},beyatibuselik:{n:1,pcs:{ 0:0.189,8:0.031,9:0.028,13:0.189,22:0.165,30:0.008,31:0.134,35:0.169,39:0.004,44:0.075,48:0.008},ends:{ 0:0.296,13:0.259,22:0.148,31:0.074,35:0.111,44:0.111},all:1},acembuselik:{n:2,pcs:{ 0:0.154,4:0.018,8:0.009,9:0.036,13:0.137,22:0.132,27:0.021,31:0.123,35:0.201,39:0.016,44:0.136,48:0.007,49:0.009},ends:{ 0:0.17,4:0.016,9:0.007,13:0.163,22:0.133,31:0.101,35:0.217,39:0.022,44:0.163,49:0.007},all:1},arazbarbuselik:{n:2,pcs:{ 0:0.135,4:0.016,8:0.008,9:0.046,13:0.158,22:0.125,26:0.012,27:0.008,30:0.046,31:0.09,35:0.122,39:0.01,44:0.213,48:0.009},ends:{ 0:0.125,4:0.012,9:0.031,13:0.183,22:0.128,26:0.01,30:0.021,31:0.095,35:0.098,44:0.289,48:0.004},all:1},beyatiarabanbuselik:{n:1,pcs:{ 0:0.223,4:0.069,8:0.015,9:0.042,13:0.196,22:0.142,27:0.042,30:0.015,31:0.008,39:0.062,44:0.177,48:0.008},ends:{ 0:0.19,13:0.333,22:0.143,39:0.095,44:0.238},all:1},muhayyerbuselik:{n:1,pcs:{ 0:0.315,8:0.092,9:0.046,13:0.177,22:0.108,27:0.031,31:0.054,35:0.023,36:0.004,39:0.015,44:0.127,48:0.008},ends:{ 0:0.435,8:0.043,13:0.13,22:0.043,31:0.043,35:0.043,44:0.261},all:1},gerdaniyebuselik:{n:1,pcs:{ 0:0.137,8:0.043,9:0.039,13:0.161,22:0.165,27:0.031,30:0.008,31:0.063,35:0.008,39:0.043,44:0.294,48:0.008},ends:{ 0:0.074,13:0.222,22:0.185,31:0.111,44:0.407},all:1},hicazbuselik:{n:1,pcs:{ 0:0.14,5:0.055,9:0.044,13:0.074,17:0.114,22:0.221,31:0.228,35:0.037,36:0.007,39:0.029,44:0.044,48:0.007},ends:{ 0:0.208,13:0.083,17:0.125,22:0.167,31:0.208,39:0.083,44:0.125},all:1},sababuselik:{n:1,pcs:{ 0:0.185,8:0.15,9:0.024,13:0.283,18:0.154,22:0.031,31:0.071,35:0.055,44:0.024,48:0.008,49:0.016},ends:{ 0:0.286,8:0.179,13:0.393,18:0.107,22:0.036},all:1},sabazemzeme:{n:3,pcs:{ 0:0.156,4:0.096,8:0.072,13:0.234,18:0.112,22:0.017,26:0.004,31:0.087,35:0.108,44:0.085,49:0.025},ends:{ 0:0.201,4:0.105,8:0.055,13:0.264,18:0.103,22:0.013,31:0.071,35:0.099,44:0.049,49:0.039},all:1},pencgah:{n:6,pcs:{ 0:0.108,5:0.032,9:0.067,14:0.035,17:0.076,18:0.021,22:0.115,23:0.013,26:0.038,27:0.031,31:0.22,36:0.091,40:0.078,44:0.021,45:0.043,48:0.005,49:0.005},ends:{ 0:0.155,5:0.039,9:0.031,14:0.023,17:0.07,18:0.018,22:0.085,23:0.016,26:0.035,27:0.029,31:0.28,36:0.114,40:0.065,44:0.007,45:0.028,49:0.006},all:1},rehavi:{n:6,pcs:{ 0:0.217,9:0.145,13:0.006,17:0.127,18:0.018,22:0.113,31:0.209,39:0.013,40:0.079,44:0.012,48:0.055},ends:{ 0:0.285,9:0.142,13:0.008,17:0.131,18:0.019,22:0.07,31:0.251,39:0.006,40:0.04,48:0.041},all:1},pesendide:{n:4,pcs:{ 0:0.211,9:0.138,13:0.007,17:0.067,18:0.073,22:0.03,26:0.053,31:0.204,40:0.105,44:0.036,48:0.072},ends:{ 0:0.239,9:0.139,17:0.079,18:0.124,22:0.038,26:0.004,31:0.262,40:0.051,44:0.011,48:0.055},all:1},sazkar:{n:3,pcs:{ 0:0.166,9:0.128,13:0.017,14:0.004,17:0.223,22:0.143,26:0.007,31:0.173,40:0.079,44:0.02,48:0.036},ends:{ 0:0.262,9:0.118,13:0.009,17:0.232,18:0.004,22:0.066,26:0.004,31:0.205,40:0.047,44:0.013,48:0.039},all:1},sevkidil:{n:2,pcs:{ 0:0.252,9:0.122,14:0.005,17:0.055,22:0.067,26:0.011,31:0.174,36:0.046,40:0.106,44:0.018,48:0.142},ends:{ 0:0.329,9:0.119,17:0.04,22:0.054,31:0.17,36:0.065,40:0.074,48:0.15},all:1},selmek:{n:1,pcs:{ 0:0.155,9:0.117,17:0.202,22:0.182,26:0.009,31:0.174,40:0.111,44:0.017,48:0.033},ends:{ 0:0.225,9:0.088,17:0.225,22:0.137,26:0.013,31:0.213,40:0.063,48:0.038},all:1},suzidilara:{n:8,pcs:{ 0:0.2,9:0.15,13:0.005,14:0.023,17:0.004,18:0.109,22:0.157,26:0.017,31:0.128,40:0.118,44:0.04,48:0.012,49:0.034},ends:{ 0:0.239,9:0.133,14:0.021,18:0.052,22:0.183,26:0.009,31:0.135,40:0.145,44:0.032,48:0.01,49:0.033},all:1},nihavendikebir:{n:2,pcs:{ 0:0.169,9:0.107,13:0.083,14:0.005,22:0.118,26:0.018,31:0.284,35:0.053,40:0.051,44:0.042,48:0.07},ends:{ 0:0.201,9:0.034,13:0.095,22:0.13,26:0.017,31:0.392,35:0.017,40:0.044,48:0.07},all:1},buzurk:{n:2,pcs:{ 0:0.161,4:0.008,9:0.155,14:0.005,17:0.022,18:0.045,22:0.146,31:0.155,40:0.203,44:0.045,48:0.04,49:0.012},ends:{ 0:0.117,9:0.2,18:0.036,22:0.165,31:0.163,40:0.302,44:0.018},all:1},guldeste:{n:1,pcs:{ 0:0.169,9:0.095,13:0.015,18:0.149,22:0.083,31:0.032,35:0.115,40:0.211,49:0.13},ends:{ 0:0.185,9:0.065,13:0.008,18:0.218,22:0.048,31:0.04,35:0.153,40:0.234,49:0.048},all:1},tarzinevin:{n:2,pcs:{ 0:0.239,4:0.071,5:0.042,9:0.007,13:0.084,14:0.005,17:0.016,22:0.135,27:0.062,31:0.033,35:0.004,39:0.038,40:0.05,44:0.215},ends:{ 0:0.182,5:0.023,13:0.023,22:0.25,27:0.023,31:0.045,39:0.045,44:0.409},all:1},mustear:{n:6,pcs:{ 0:0.207,5:0.061,9:0.095,14:0.283,22:0.093,23:0.015,27:0.066,31:0.053,36:0.07,45:0.016,49:0.035},ends:{ 0:0.286,5:0.062,9:0.065,14:0.289,22:0.072,23:0.007,27:0.066,31:0.065,36:0.066,45:0.012,49:0.004},all:1},segahmaye:{n:4,pcs:{ 0:0.233,5:0.188,14:0.274,22:0.062,23:0.012,27:0.027,31:0.023,36:0.085,45:0.084,49:0.011},ends:{ 0:0.242,5:0.151,14:0.336,22:0.014,23:0.016,27:0.021,36:0.109,45:0.097,49:0.014},all:1},vechiarazbar:{n:1,pcs:{ 0:0.071,5:0.135,14:0.212,19:0.006,22:0.171,27:0.135,31:0.029,36:0.141,45:0.071,49:0.029},ends:{ 0:0.026,5:0.154,14:0.205,22:0.205,27:0.154,31:0.051,36:0.128,45:0.051,49:0.026},all:1},dilkeshaveran:{n:4,pcs:{ 0:0.143,5:0.111,14:0.144,19:0.004,22:0.072,27:0.108,31:0.013,32:0.004,36:0.163,45:0.203,49:0.029},ends:{ 0:0.153,5:0.104,14:0.171,22:0.05,27:0.106,31:0.012,32:0.006,36:0.144,45:0.244,49:0.006},all:1},besteisfahan:{n:3,pcs:{ 0:0.115,5:0.075,14:0.088,18:0.011,22:0.121,23:0.023,27:0.126,31:0.039,36:0.271,45:0.083,49:0.042,50:0.006},ends:{ 0:0.127,5:0.061,14:0.094,18:0.008,22:0.137,23:0.032,27:0.126,31:0.033,36:0.321,45:0.03,49:0.017,50:0.013},all:1},rahatulervah:{n:2,pcs:{ 0:0.174,5:0.115,14:0.156,19:0.087,22:0.012,27:0.012,31:0.116,36:0.159,45:0.106,49:0.062},ends:{ 0:0.194,5:0.114,14:0.191,19:0.06,27:0.019,31:0.099,36:0.173,45:0.076,49:0.076},all:1},ruyiirak:{n:2,pcs:{ 0:0.098,5:0.073,14:0.09,18:0.02,22:0.192,27:0.079,31:0.052,36:0.268,44:0.036,45:0.05,49:0.03,50:0.01},ends:{ 0:0.086,5:0.071,14:0.056,18:0.009,22:0.26,27:0.104,31:0.037,36:0.278,44:0.033,45:0.019,49:0.028,50:0.019},all:1},revnaknuma:{n:1,pcs:{ 0:0.066,5:0.026,18:0.074,22:0.24,27:0.079,31:0.048,36:0.345,44:0.083,49:0.022,50:0.017},ends:{ 0:0.071,18:0.071,22:0.321,27:0.071,31:0.036,36:0.393,49:0.036},all:1},huzzamicedid:{n:1,pcs:{ 0:0.149,5:0.212,14:0.066,18:0.013,19:0.016,22:0.158,23:0.019,27:0.111,36:0.158,41:0.085,45:0.006},ends:{ 0:0.152,5:0.242,14:0.03,18:0.03,19:0.03,22:0.152,23:0.03,27:0.121,36:0.152,41:0.061},all:1},sevkutarab:{n:3,pcs:{ 0:0.131,9:0.096,14:0.018,18:0.126,22:0.054,26:0.095,27:0.005,31:0.259,36:0.103,40:0.026,49:0.085},ends:{ 0:0.135,9:0.105,14:0.022,18:0.153,22:0.062,26:0.083,27:0.008,31:0.284,36:0.067,40:0.038,49:0.044},all:1},sevkaver:{n:2,pcs:{ 0:0.194,9:0.152,18:0.16,22:0.045,26:0.059,31:0.132,40:0.1,44:0.007,48:0.052,49:0.094},ends:{ 0:0.213,9:0.112,18:0.177,22:0.05,26:0.032,31:0.183,40:0.054,48:0.045,49:0.134},all:1},tarzicedid:{n:1,pcs:{ 0:0.164,9:0.137,18:0.116,22:0.13,31:0.075,35:0.051,40:0.236,44:0.021,49:0.068},ends:{ 0:0.182,18:0.091,22:0.182,31:0.091,40:0.455},all:1},nuhuft:{n:3,pcs:{ 0:0.178,4:0.025,8:0.107,13:0.101,22:0.129,30:0.057,31:0.01,35:0.096,39:0.005,44:0.291},ends:{ 0:0.198,4:0.013,8:0.074,13:0.075,22:0.167,30:0.033,35:0.094,44:0.344},all:1},hicazasiran:{n:3,pcs:{ 0:0.176,4:0.045,8:0.079,13:0.11,22:0.126,27:0.068,30:0.005,31:0.03,35:0.03,39:0.1,44:0.23},ends:{ 0:0.183,4:0.045,8:0.09,13:0.124,22:0.129,27:0.043,30:0.009,31:0.033,35:0.029,39:0.059,44:0.256},all:1},buselikasiran:{n:2,pcs:{ 0:0.158,4:0.013,8:0.078,13:0.135,17:0.009,22:0.209,26:0.008,31:0.091,35:0.151,44:0.132,49:0.013},ends:{ 0:0.185,4:0.016,8:0.048,13:0.159,22:0.335,26:0.016,31:0.032,35:0.159,44:0.048},all:1},asiranzemzeme:{n:1,pcs:{ 0:0.224,4:0.047,8:0.081,13:0.152,17:0.004,22:0.15,31:0.098,35:0.122,44:0.122},ends:{ 0:0.292,4:0.042,8:0.083,13:0.125,22:0.167,31:0.063,35:0.125,44:0.104},all:1},ruhnevaz:{n:2,pcs:{ 0:0.199,9:0.142,13:0.18,22:0.087,26:0.006,31:0.172,35:0.097,44:0.041,48:0.075},ends:{ 0:0.213,9:0.097,13:0.194,22:0.113,26:0.016,31:0.128,35:0.113,44:0.016,48:0.113},all:1},canfeza:{n:2,pcs:{ 0:0.141,4:0.063,8:0.046,13:0.131,18:0.013,22:0.137,26:0.011,30:0.099,31:0.011,35:0.207,40:0.076,44:0.066},ends:{ 0:0.123,4:0.06,8:0.042,13:0.144,18:0.02,22:0.123,30:0.102,35:0.224,40:0.061,44:0.103},all:1},sabaasiran:{n:1,pcs:{ 0:0.153,4:0.083,8:0.083,13:0.111,18:0.021,22:0.104,30:0.087,31:0.017,35:0.201,40:0.083,44:0.056},ends:{ 0:0.133,4:0.1,8:0.1,13:0.1,18:0.033,22:0.067,30:0.067,35:0.233,40:0.067,44:0.1},all:1},zirefkend:{n:2,pcs:{ 0:0.141,8:0.063,9:0.051,13:0.194,22:0.202,30:0.078,31:0.056,35:0.107,44:0.089,49:0.01},ends:{ 0:0.246,8:0.056,9:0.047,13:0.201,22:0.156,30:0.122,31:0.063,35:0.058,44:0.047,49:0.005},all:1},dilkeside:{n:1,pcs:{ 0:0.267,9:0.186,13:0.056,17:0.031,22:0.087,31:0.124,35:0.056,39:0.062,44:0.118,48:0.012},ends:{ 0:0.167,9:0.417,17:0.083,31:0.167,35:0.083,44:0.083},all:1},sultanisegah:{n:1,pcs:{ 0:0.311,5:0.038,8:0.069,13:0.028,17:0.082,22:0.083,31:0.079,35:0.026,36:0.015,39:0.112,44:0.073,48:0.082},ends:{ 0:0.317,5:0.033,8:0.075,13:0.05,17:0.1,22:0.067,31:0.1,35:0.008,36:0.008,39:0.125,44:0.067,48:0.05},all:1},sivenuma:{n:1,pcs:{ 0:0.112,9:0.068,13:0.119,22:0.124,27:0.017,31:0.187,35:0.08,39:0.022,44:0.204,49:0.066},ends:{ 0:0.182,13:0.114,22:0.045,27:0.023,31:0.205,35:0.023,44:0.295,49:0.114},all:1},serefnuma:{n:1,pcs:{ 0:0.179,9:0.133,13:0.007,17:0.171,22:0.116,26:0.008,31:0.191,36:0.014,40:0.1,44:0.043,48:0.037},ends:{ 0:0.185,9:0.178,17:0.191,22:0.057,31:0.21,36:0.006,40:0.102,44:0.051,48:0.019},all:1},yenicargah:{n:7,pcs:{ 0:0.284,9:0.184,18:0.137,22:0.086,31:0.124,40:0.064,44:0.039,49:0.071},ends:{ 0:0.41,9:0.117,18:0.139,22:0.044,31:0.164,40:0.054,44:0.032,49:0.04},all:1},nisabur:{n:4,pcs:{ 0:0.105,4:0.01,8:0.117,13:0.348,22:0.161,26:0.093,30:0.02,35:0.096,44:0.038,48:0.008},ends:{ 0:0.152,4:0.016,8:0.116,13:0.389,22:0.12,26:0.048,30:0.015,35:0.09,44:0.045,48:0.005},all:1}}
