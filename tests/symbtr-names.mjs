// SymbTr's makam names for the plugin's makams (id: SymbTr name), and other SymbTr names that are the same makam.
export const NAMES = { rast: 'rast', mahur: 'mahur', suzinak: 'suzinak', ussak: 'ussak', bayati: 'beyati', karcigar: 'karcigar',
    huseyni: 'huseyni', muhayyer: 'muhayyer', buselik: 'buselik', nihavend: 'nihavent', segah: 'segah', huzzam: 'huzzam',
    evic: 'evic', hicaz: 'hicaz', humayun: 'hicaz_humayun', uzzal: 'hicaz_uzzal', zirguleli_hicaz: 'hicaz_zirgule',
    hicazkar: 'hicazkar', neva: 'neva', tahir: 'tahir', saba: 'saba', kurdi: 'kurdi', kurdilihicazkar: 'kurdilihicazkar',
    nikriz: 'nikriz', acemasiran: 'acemasiran',
    nisaburek: 'nisaburek', suzinak_zirgule: 'suzinak_zirgule', zavil: 'zavil', neveser: 'neveser', yegah: 'yegah',
    isfahan: 'isfahan', acem: 'acem', beyati_araban: 'beyati_araban', gerdaniye: 'gerdaniye', muhayyerkurdi: 'muhayyerkurdi',
    huseyni_asiran: 'huseyniasiran', sultaniyegah: 'sultaniyegah', ferahfeza: 'ferahfeza', hisarbuselik: 'hisarbuselik',
    irak: 'irak', ferahnak: 'ferahnak', bestenigar: 'bestenigar', sehnaz: 'sehnaz', sehnazbuselik: 'sehnazbuselik',
    sedaraban: 'sedaraban', suzidil: 'suzidil', evcara: 'evcara', acemkurdi: 'acemkurdi', dugah: 'dugah', sevkefza: 'sevkefza',
    cargah: 'cargah', gulizar: 'gulizar', askefza: 'askefza', ferahnuma: 'ferahnuma', rengidil: 'rengidil',
    // added from Özkan and MakamNetz, December 2026
    hisar: 'hisar', arazbar: 'arazbar', isfahanek: 'isfahanek', sultaniirak: 'sultaniirak', dugahmaye: 'dugah_maye',
    huzi: 'huzi', kucek: 'kucek', muhayyersunbule: 'muhayyersunbule', sipihr: 'sipihr', tahirbuselik: 'tahirbuselik',
    nevabuselik: 'nevabuselik', nevakurdi: 'neva_kurdi', beyatibuselik: 'beyatibuselik', acembuselik: 'acembuselik',
    arazbarbuselik: 'arazbarbuselik', beyatiarabanbuselik: 'beyati_arabanbuselik', muhayyerbuselik: 'muhayyerbuselik',
    gerdaniyebuselik: 'gerdaniyebuselik', hicazbuselik: 'hicazbuselik', sababuselik: 'sababuselik',
    sabazemzeme: 'sabazemzeme', pencgah: 'pencgah', rehavi: 'rehavi', pesendide: 'pesendide', sazkar: 'sazkar',
    sevkidil: 'sevkidil', selmek: 'selmek', suzidilara: 'suzidilara', nihavendikebir: 'nihavendikebir', buzurk: 'buzurk',
    guldeste: 'guldeste', tarzinevin: 'tarzinevin', mustear: 'mustear', segahmaye: 'segah_maye',
    vechiarazbar: 'vechiarazbar', dilkeshaveran: 'dilkeshaveran', besteisfahan: 'besteisfahan',
    rahatulervah: 'rahatulervah', ruyiirak: 'ruyiirak', revnaknuma: 'revnaknuma', huzzamicedid: 'huzzam_icedid',
    sevkutarab: 'sevkutarab', sevkaver: 'sevkaver', tarzicedid: 'tarzicedid', nuhuft: 'nuhuft',
    hicazasiran: 'hicazasiran', buselikasiran: 'buselikasiran', asiranzemzeme: 'asiranzemzeme', ruhnevaz: 'ruhnuvaz',
    canfeza: 'canfeza', sabaasiran: 'sabaasiran', zirefkend: 'zirefkend', dilkeside: 'dilkeside',
    sultanisegah: 'sultanisegah', sivenuma: 'sivenuma', serefnuma: 'serefnuma', yenicargah: 'yeni_cargah',
    nisabur: 'nisabur' }
export const ALIASES = { eski_sipihr: 'sipihr', pencgahizaid: 'pencgah', pencgahiasl: 'pencgah', nigar: 'suzidilara',
    huseyni_gulizar: 'gulizar', murekkep_isfahan: 'isfahan' }
// The makam id for a SymbTr file name, or undefined.
const BY_NAME = {}
for (const [id, s] of Object.entries(NAMES)) BY_NAME[s] = id
for (const [s, id] of Object.entries(ALIASES)) BY_NAME[s] = id
export function idOfFile(f) { return BY_NAME[f.split('--')[0]] }
