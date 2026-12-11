/*
 * Makam Tuning: a plugin for MuseScore Studio 4.4 and later (Plugins > Playback > Makam Tuning).
 *
 * It finds the makam of the open score, the period of its composer and the çeşni of each passage, then tunes every note
 * to its perde, so the score plays (and plays back in Muse Sounds and MuseScore Basic alike) with the makam's own
 * pitches. The notation is not changed: only each note's tuning (Properties > Note > Tuning, in cents).
 *
 * Files: makam-analysis.js (the analysis, tested on its own), makam-theory-data.js (perdes, çeşnis, makams, periods,
 * composers, measured pitches), period-seyir-makamnetz.json (optional: each makam's seyir as described in each period,
 * from MakamNetz, which inspired this plugin). docs/research.md explains every choice and its sources.
 *
 * (The title and description below are plain text on purpose: MuseScore reads them from this file without running it.)
 */
import QtQuick
import QtQuick.Layouts

import MuseScore 3.0
import Muse.Ui
import Muse.UiComponents
import FileIO 3.0

import "makam-analysis.js" as Makam
import "makam-theory-data.js" as TheoryData

MuseScore {
    id: plugin

    version: "1.0.0"
    title: "Makam Tuning"
    description: "Finds the makam, the period and each passage's çeşni, then tunes every note to its perde for playback."
    pluginType: "dialog"
    requiresScore: true
    categoryCode: "playback"
    thumbnailName: "makam-tuning.png"

    width: 640
    height: 780

    property string lang: "en"
    property var result: null          // the latest analysis
    property var noteRefs: []          // the score's notes, in the same order as the analysis input
    property var input: null
    property var seyirData: null
    property string status: ""
    property string statusKind: ""     // "done", "removed", "pending", "error"
    property bool applied: false
    property bool showMore: false
    property bool autoApply: true
    property string optMakam: "auto"
    property string optPeriod: "auto"
    property string optProfile: "auto"
    property string optNotation: "auto"
    property string optKey: "auto"
    property string optDescending: "off"
    property string optCarry: "auto"
    property int alreadyTuned: 0       // notes that had a tuning before the window opened
    property int notesWithTuning: 0    // notes that have a tuning now, as far as the window knows
    property bool tuningCurrent: false // the score has the tuning the window shows now
    property bool periodTuning: false  // an automatic tuning follows the period's own norms
    property bool showInfo: true
    property int marksInScore: 0       // çeşni texts the plugin wrote, found in the score
    // A range selection when the window opened: only its notes are tuned (the makam is found from the whole score).
    property var sel: null
    // The plugin's çeşni texts have a colour of their own, so that they (and only they) can be removed again.
    readonly property color markColor: "#7a4bb0"
    property string scoreTitle: ""
    property int tunedCount: 0

    Settings { id: store }
    FileIO { id: seyirFile }

    // ---- Words, in English and Turkish. ----
    readonly property var words: ({
        en: {
            language: "Türkçe",
            makam: "Makam",
            period: "Period",
            tuning: "Tuning",
            seyir: "Seyir in this period",
            passages: "Geçkis: passages in other çeşnis",
            noPassages: "None: the piece stays in %1's own çeşnis.",
            morePassages: "… and %1 more.",
            inSeyir: "named in this period's seyir",
            more: "More settings",
            less: "Fewer settings",
            notation: "Signs in the score",
            keySignature: "Key signature",
            descending: "Unmarked notes on the way down",
            carry: "Turkish signs last to the end of the bar",
            applyOnOpen: "Tune as soon as this window opens",
            periodTuning: "Use the period's own tuning",
            writeMarks: "Write çeşnis into the score",
            removeMarks: "Remove çeşni texts",
            marksDone: "Added %1 çeşni texts above the notes. Edit > Undo takes them back.",
            marksRemoved: "Removed %1 çeşni texts.",
            cesniMark: "%1 on %2",
            infoShow: "Show the makam and its çeşnis",
            infoHide: "Hide the makam and its çeşnis",
            diziHead: "Scale (dizi)",
            descHead: "On the way down",
            alsoHead: "Also its own",
            cesniRow: "%1 %2 on %3: %4 (%5 commas, %6).",
            seyirKind_up: "Seyir: ascending (çıkıcı).",
            seyirKind_down: "Seyir: descending (inici).",
            seyirKind_both: "Seyir: descending and ascending (inici-çıkıcı).",
            size_3: "trichord", size_4: "tetrachord", size_5: "pentachord", size_saba: "çeşni",
            eksikStart: "Incomplete (eksik) ", eksikMid: "incomplete (eksik) ",
            usedHead: "Çeşnis in this piece",
            usedRow: "%1 %2: %3 commas (%4), in %5 phrases",
            usedRowOne: "%1 %2: %3 commas (%4), in one phrase",
            remove: "Remove tuning",
            close: "Close",
            apply: "Apply",
            automatic: "Automatic: %1",
            otherMakam: "Another makam (tuned by its çeşnis)",
            otherNamed: "%1 (tuned by its çeşnis)",
            makamNamed_subtitle: "Found in the score's subtitle (“%1”).",
            makamNamed_title: "Found in the score's title (“%1”).",
            makamNamed_workTitle: "Found in the work title (“%1”).",
            makamNamed_fileName: "Found in the file name (“%1”).",
            makamNamed_text: "Found in a text on the score (“%1”).",
            namedTwin: "The notes fit %1, which Arel-Ezgi-Uzdilek theory calls %2.",
            makamNotes: "Found from the notes. Next most likely: %1.",
            makamUnsureOne: "Not certain: the notes fit %1 almost as well. Choose the makam if it isn't %2.",
            makamUnsureTwo: "Not certain: the notes fit %1 almost as well. Choose the makam if it isn't %2.",
            makamChosen: "Chosen by you.",
            makamUnknown: "“%1” isn't one of the plug-in's makams, so the notes are tuned as written, by the çeşnis they show.",
            makamOther: "The notes are tuned as written, by the çeşnis they show.",
            and: " and ",
            kararGuclu: "Karar %1, güçlü %2.",
            endsOn: "The piece ends on %1.",
            periodComposer: "From the composer: %1 (%2–%3).",
            periodComposerApprox: "From the composer: %1 (about %2–%3).",
            periodComposerBorn: "From the composer: %1 (born %2).",
            periodNoComposer: "The score names no composer, so today's practice is used. Choose a period if the piece is older.",
            periodUnknownComposer: "“%1” isn't in the plug-in's list of composers, so today's practice is used. Choose the period if the piece is older.",
            periodFolk: "“%1” reads as a region or an anonymous piece, so today's practice is used.",
            periodChosen: "Chosen by you.",
            profileFromPeriod: "Chosen to match the period.",
            profile_practice: "The moving perdes (segâh, eviç, nîm hicâz, dik kürdî…) at the heights measured in recordings of 20th-century masters, çeşni by çeşni. Rast, dügâh, çârgâh, nevâ and the other unaltered perdes in pure (Pythagorean) tuning.",
            profile_ottoman: "A hypothesis, not a measurement. The 18th- and 19th-century sources count segâh and eviç among the main (tam) perdes but give no heights. Here those two are held at one height in every makam (where Rast has them), every other perde as in the 20th-century measurements, so the low segâh of Uşşak, Hüseynî and Sabâ isn't heard. No recording or measurement exists from before about 1900.",
            profile_edvar: "Urmevî's 17 perdes to the octave (13th century), in pure (Pythagorean) tuning, as later edvâr books repeat them. Perdes outside them go to the nearest of the 17.",
            profile_aeu: "Arel-Ezgi-Uzdilek theory exactly: 24 perdes in pure (Pythagorean) tuning, the same in every makam.",
            profile_tet53: "Each comma exactly 1/53 of an octave (the Holder koma), as notation programs and many textbooks count it.",
            seyirItem: "%1 on %2",
            seyirBegin: "begins with %1",
            seyirBeginMany: "begins with %1",
            seyirBeginPerde: "begins on %1",
            seyirBeginBoth: "begins on %1 and shows %2",
            seyirBeginBothMany: "begins on %1 and shows %2",
            seyirMiddle: "moves through %1",
            seyirMiddleMany: "moves through %1",
            seyirEnd: "ends with %1",
            seyirEndMany: "ends with %1",
            seyirEndPerde: "ends on %1",
            seyirLine: "%1: %2.",
            seyirNearest: "MakamNetz has no description of %1 from this period. Nearest: %2.",
            barList: "bars %1",
            barOne: "bar %1",
            barRange: "%1–%2",
            barNumber: "%1",
            notation_turkish: "Turkish signs (Arel-Ezgi-Uzdilek)",
            notation_western: "Sharps and flats only",
            notationExplain_turkish: "Each sign is read exactly: koma, bakiye, küçük and büyük mücenneb. A score with a custom key signature is read this way too. MuseScore already plays a pitch of its own for these signs, so the Tuning value in Properties is a correction on top of it: a lowered note can show a positive number.",
            notationExplain_western: "A sharp or a flat only says up or down: each note goes to the makam's nearest perde on the same note name, up to a half step away.",
            key_written: "As written",
            key_donanim: "The makam's key signature (donanım)",
            keyExplain_written: "A note without a sign follows the key signature written in the score.",
            keyExplain_donanim: "A note without a sign follows the makam's key signature (%1), since MuseScore doesn't play the signs of a custom key signature.",
            keyNone: "none",
            customKeyFound: "The score has a custom key signature.",
            desc_on: "On",
            desc_off: "Off",
            descExplain: "When on, a note written without a sign takes the makam's descending perde on the way down (acem instead of eviç in Rast). Off unless you turn it on: a score usually writes what it means.",
            carry_yes: "Yes",
            carry_no: "No",
            carry_mixed: "On some staves",
            carryExplain: "Yes: a sign also counts for the later unmarked notes on the same line or space of its bar, as engravers write by hand. No: a sign counts only for its own note, as in scores imported from MusicXML (SymbTr's, for one).",
            statusDone: "Tuned %1 notes for %2. Edit > Undo takes it back.",
            statusDoneOther: "Tuned %1 notes by their çeşnis. Edit > Undo takes it back.",
            statusDoneSel: "Tuned %1 notes in the selection for %2. Edit > Undo takes it back.",
            statusRemovedSel: "Tuning removed from %1 notes in the selection. Edit > Undo brings it back.",
            statusPending: "Settings changed. Press Apply to tune the score again.",
            statusRemoved: "Tuning removed from %1 notes: they play at MuseScore's own pitch again. Edit > Undo brings it back.",
            statusNotYet: "Not tuned yet. Press Apply.",
            statusUnsure: "The makam isn't certain, so nothing was tuned yet. Check the makam, then press Apply.",
            statusAlreadyTuned: "%1 notes already have a tuning, so nothing was changed. Press Apply to replace it (Edit > Undo brings it back).",
            statusNoNotes: "This score has no pitched notes to tune.",
            statusPartTab: "Open the main score, not a part's tab: tuning a part's tab would leave the main score out.",
            unfitLine: "%1 notes aren't on the makam's perdes: they keep their written perde at its AEU (Pythagorean) pitch (%2).",
            unfitLineOne: "1 note isn't on the makam's perdes: it keeps its written perde at its AEU (Pythagorean) pitch (%2).",
            movedLine: "Written %1 plays as %2 (%3 notes, %4).",
            movedLineOne: "Written %1 plays as %2 (1 note, %4).",
            warnText: "The score says %1 (“%2”), but the notes fit %3 better. %3 is used. Choose the makam if this is wrong.",
            warnFit: "Only %1% of the notes belong to %2. Some passages may be in another makam: check the geçkis below.",
            warnKarar: "The piece ends on %1, but %2's karar is %3. Check the makam.",
            warnCustomKeyOther: "The score's custom key signature can't be read for a makam the plug-in doesn't know: unmarked notes play as written.",
            direction: "%1 notes take the descending perde (%2).",
            directionOne: "1 note takes the descending perde (%2).",
            sources: "Sources and thanks",
            sourcesText: "This plug-in was designed with MakamNetz (İTÜ Türk Musikisi Devlet Konservatuvarı) as its inspiration, and each makam's seyir in each period comes from MakamNetz. Many thanks to Prof. Dr. Ozan Baysal, Dr. Recep Gül and the MakamNetz team for their work. Measured pitches: Bozkurt, Yarman, Karaosmanoğlu & Akkoç (2009). Makam profiles: statistics from SymbTr (M. Kemal Karaosmanoğlu). Theory: Arel-Ezgi-Uzdilek as taught in İsmail Hakkı Özkan's Türk Mûsikîsi Nazariyatı ve Usûlleri. Periods: Kantemiroğlu, Abdülbâki Nâsır Dede, Hâşim Bey, Rauf Yekta and studies of them, listed in the plug-in's docs/research.md."
        },
        tr: {
            language: "English",
            makam: "Makam",
            period: "Dönem",
            tuning: "Akort",
            seyir: "Bu dönemde seyir",
            passages: "Geçkiler",
            noPassages: "Geçki yok, eser %1 makamının kendi çeşnilerinde kalıyor.",
            morePassages: "… ve %1 geçki daha.",
            inSeyir: "bu dönemin seyrinde geçiyor",
            more: "Diğer ayarlar",
            less: "Ayarları gizle",
            notation: "Notadaki işaretler",
            keySignature: "Donanım",
            descending: "İnişte işaretsiz notalar",
            carry: "Türk müziği işaretleri ölçü sonuna kadar geçerli",
            applyOnOpen: "Pencere açılır açılmaz akort et",
            periodTuning: "Dönemin kendi akordunu kullan",
            writeMarks: "Çeşnileri notaya yaz",
            removeMarks: "Çeşni yazılarını sil",
            marksDone: "Notaların üstüne %1 çeşni yazısı eklendi. Düzen > Geri al ile geri alabilirsiniz.",
            marksRemoved: "%1 çeşni yazısı silindi.",
            cesniMark: "%2 %1",
            infoShow: "Makamı ve çeşnilerini göster",
            infoHide: "Makamı ve çeşnilerini gizle",
            diziHead: "Dizi",
            descHead: "İnerken",
            alsoHead: "Kendi çeşnilerinden",
            cesniRow: "%3 perdesinde %1 %2: %4 (%5 koma, %6).",
            seyirKind_up: "Seyir: çıkıcı.",
            seyirKind_down: "Seyir: inici.",
            seyirKind_both: "Seyir: inici-çıkıcı.",
            size_3: "üçlüsü", size_4: "dörtlüsü", size_5: "beşlisi", size_saba: "çeşnisi",
            eksikStart: "Eksik ", eksikMid: "eksik ",
            usedHead: "Bu eserdeki çeşniler",
            usedRow: "%1 %2: %3 koma (%4), %5 kısımda",
            usedRowOne: "%1 %2: %3 koma (%4), bir kısımda",
            remove: "Akordu kaldır",
            close: "Kapat",
            apply: "Uygula",
            automatic: "Otomatik: %1",
            otherMakam: "Başka bir makam (çeşnilere göre)",
            otherNamed: "%1 (çeşnilere göre)",
            makamNamed_subtitle: "Notanın alt başlığında bulundu (“%1”).",
            makamNamed_title: "Notanın başlığında bulundu (“%1”).",
            makamNamed_workTitle: "Eserin adında bulundu (“%1”).",
            makamNamed_fileName: "Dosya adında bulundu (“%1”).",
            makamNamed_text: "Notadaki bir yazıda bulundu (“%1”).",
            namedTwin: "Notalar %1 makamına uyuyor. Arel-Ezgi-Uzdilek nazariyatı bu makama %2 der.",
            makamNotes: "Notalardan bulundu. Diğer olasılıklar: %1.",
            makamUnsureOne: "Kesin değil. Notalar %1 makamına da neredeyse aynı ölçüde uyuyor. Makam %2 değilse doğrusunu seçin.",
            makamUnsureTwo: "Kesin değil. Notalar %1 makamlarına da neredeyse aynı ölçüde uyuyor. Makam %2 değilse doğrusunu seçin.",
            makamChosen: "Elle seçildi.",
            makamUnknown: "“%1” plug-in'in tanıdığı makamlar arasında yok. Notalar yazıldıkları gibi, gösterdikleri çeşnilere göre akort edilir.",
            makamOther: "Notalar yazıldıkları gibi, gösterdikleri çeşnilere göre akort edilir.",
            and: " ve ",
            kararGuclu: "Karar %1, güçlü %2.",
            endsOn: "Eser %1 perdesinde bitiyor.",
            periodComposer: "Besteciye göre: %1 (%2–%3).",
            periodComposerApprox: "Besteciye göre: %1 (yaklaşık %2–%3).",
            periodComposerBorn: "Besteciye göre: %1 (%2 doğumlu).",
            periodNoComposer: "Notada besteci adı yok, bu yüzden günümüz icrası kullanıldı. Eser daha eskiyse dönemini seçin.",
            periodUnknownComposer: "“%1” plug-in'in besteci listesinde yok, bu yüzden günümüz icrası kullanıldı. Eser daha eskiyse dönemini seçin.",
            periodFolk: "“%1” bir yöre ya da anonim eser olarak okundu, bu yüzden günümüz icrası kullanıldı.",
            periodChosen: "Elle seçildi.",
            profileFromPeriod: "Döneme göre seçildi.",
            profile_practice: "Hareketli perdeler (segâh, eviç, nîm hicâz, dik kürdî…) 20. yüzyıl ustalarının kayıtlarında ölçülen yerlerinde, her çeşnide ayrı ayrı. Rast, dügâh, çârgâh, nevâ gibi işaretsiz perdeler Pisagor akordunda.",
            profile_ottoman: "Bir varsayım, ölçüm değil. 18. ve 19. yüzyıl kaynakları segâh ile evici tam perdeler arasında sayar, ama yüksekliklerini vermez. Burada bu iki perde her makamda aynı yerde (Rast'taki yerinde) tutulur, diğer perdeler 20. yüzyıl ölçümlerine göre ayarlanır. Bu yüzden Uşşak, Hüseynî ve Sabâ'nın pest segâhı bu akortta duyulmaz. 1900'lerden önceye ait kayıt ya da ölçüm yoktur.",
            profile_edvar: "Urmevî'nin bir sekizlideki 17 perdesi (13. yüzyıl), sonraki edvâr kitaplarının tekrarladığı gibi Pisagor akordunda. Bunların dışındaki perdeler en yakın perdeye çekilir.",
            profile_aeu: "Tam olarak Arel-Ezgi-Uzdilek nazariyatı: 24 perde, Pisagor akordunda, her makamda aynı.",
            profile_tet53: "Her koma tam olarak sekizlinin 53'te biri (Holder koması), nota programlarının ve birçok ders kitabının hesapladığı gibi.",
            seyirItem: "%2 perdesinde %1",
            seyirBegin: "%1 çeşnisiyle başlar",
            seyirBeginMany: "%1 çeşnileriyle başlar",
            seyirBeginPerde: "%1 perdesinden başlar",
            seyirBeginBoth: "%1 perdesinden başlar, %2 çeşnisini gösterir",
            seyirBeginBothMany: "%1 perdesinden başlar, %2 çeşnilerini gösterir",
            seyirMiddle: "%1 çeşnisiyle gezinir",
            seyirMiddleMany: "%1 çeşnileriyle gezinir",
            seyirEnd: "%1 çeşnisiyle karar verir",
            seyirEndMany: "%1 çeşnileriyle karar verir",
            seyirEndPerde: "%1 perdesinde karar verir",
            seyirLine: "%1: %2.",
            seyirNearest: "MakamNetz'te bu döneme ait bir %1 tarifi yok. En yakın dönemden: %2.",
            barList: "%1 ölçüler",
            barOne: "%1 ölçü",
            barRange: "%1.–%2.",
            barNumber: "%1.",
            notation_turkish: "Türk müziği işaretleri (Arel-Ezgi-Uzdilek)",
            notation_western: "Yalnızca diyez ve bemoller",
            notationExplain_turkish: "Her işaret tam olarak okunur: koma, bakiye, küçük ve büyük mücenneb. Özel donanımlı notalar da böyle okunur. MuseScore bu işaretler için zaten kendi perdesini çaldığından, Özellikler'deki Akort değeri bunun üzerine eklenen bir düzeltmedir. Bu yüzden pesleşen bir notada artı bir sayı görülebilir.",
            notationExplain_western: "Diyez ya da bemol yalnızca yönü gösterir. Her nota, aynı nota adındaki en yakın makam perdesine taşınır (en fazla yarım ses).",
            key_written: "Yazıldığı gibi",
            key_donanim: "Makamın donanımı",
            keyExplain_written: "İşaretsiz bir nota notada yazılı donanıma uyar.",
            keyExplain_donanim: "İşaretsiz bir nota makamın donanımına (%1) uyar, çünkü MuseScore özel donanımdaki işaretleri çalmaz.",
            keyNone: "yok",
            customKeyFound: "Notada özel bir donanım var.",
            desc_on: "Açık",
            desc_off: "Kapalı",
            descExplain: "Açıkken, işaretsiz yazılmış bir nota inişte makamın inici perdesini alır (Rast'ta eviç yerine acem gibi). Notalar genelde kastedileni yazdığı için siz açmadıkça kapalıdır.",
            carry_yes: "Evet",
            carry_no: "Hayır",
            carry_mixed: "Bazı portelerde",
            carryExplain: "Evet: Bir işaret, ölçü sonuna kadar portede aynı yerde duran işaretsiz notalara da geçer. Elle yazılan notalarda genelde böyledir. Hayır: İşaret yalnızca yazıldığı notayı etkiler. MusicXML'den aktarılan notalarda (SymbTr gibi) böyledir.",
            statusDone: "%1 nota %2 makamına göre akort edildi. Düzen > Geri al ile geri alabilirsiniz.",
            statusDoneOther: "%1 nota çeşnilerine göre akort edildi. Düzen > Geri al ile geri alabilirsiniz.",
            statusDoneSel: "Seçili kısımdaki %1 nota %2 makamına göre akort edildi. Düzen > Geri al ile geri alabilirsiniz.",
            statusRemovedSel: "Seçili kısımdaki %1 notanın akordu kaldırıldı. Düzen > Geri al ile geri alabilirsiniz.",
            statusPending: "Ayarlar değişti. Notayı yeniden akort etmek için Uygula'ya basın.",
            statusRemoved: "%1 notanın akordu kaldırıldı. Notalar yine MuseScore'un kendi akordunda çalıyor. Düzen > Geri al ile geri alabilirsiniz.",
            statusNotYet: "Henüz akort edilmedi. Uygula'ya basın.",
            statusUnsure: "Makam kesin olmadığı için henüz akort edilmedi. Makamı kontrol edip Uygula'ya basın.",
            statusAlreadyTuned: "%1 notanın akordu zaten ayarlı olduğu için hiçbir şey değiştirilmedi. Bu akordu uygulamak için Uygula'ya basın (Düzen > Geri al ile geri alınabilir).",
            statusNoNotes: "Bu notada akort edilecek perdeli nota yok.",
            statusPartTab: "Bir partinin sekmesini değil, ana notayı açın. Partinin sekmesinde akort ana notayı dışarıda bırakır.",
            unfitLine: "%1 nota makamın perdelerinde yok. Bu notalar yazıldıkları perdede, AEU (Pisagor) değeriyle çalınır (%2).",
            unfitLineOne: "1 nota makamın perdelerinde yok. Bu nota yazıldığı perdede, AEU (Pisagor) değeriyle çalınır (%2).",
            movedLine: "Yazılı %1, %2 olarak çalınır (%3 nota, %4).",
            movedLineOne: "Yazılı %1, %2 olarak çalınır (1 nota, %4).",
            warnText: "Notada %1 yazıyor (“%2”), ancak notalar %3 makamına daha iyi uyuyor. %3 kullanıldı. Yanlışsa makamı seçin.",
            warnFit: "Notaların yalnızca %%1 kadarı %2 makamına ait. Bazı kısımlar başka bir makamda olabilir, aşağıdaki geçkilere bakın.",
            warnKarar: "Eser %1 perdesinde bitiyor, ama %2 makamının kararı %3. Makamı kontrol edin.",
            warnCustomKeyOther: "Plug-in bu makamı tanımadığı için notadaki özel donanım okunamıyor. İşaretsiz notalar yazıldıkları gibi çalınır.",
            direction: "%1 nota inişte inici perdeyi alıyor (%2).",
            directionOne: "1 nota inişte inici perdeyi alıyor (%2).",
            sources: "Kaynaklar ve teşekkürler",
            sourcesText: "Bu plug-in MakamNetz'ten (İTÜ Türk Musikisi Devlet Konservatuvarı) ilham alınarak tasarlandı. Makamların her dönemdeki seyri de MakamNetz'ten alınmıştır. Plug-in'in çalışması için kaynak olarak kullandığım MakamNetz projesi için öncelikli olarak Prof. Dr. Ozan Baysal ve Dr. Recep Gül hocalarıma ve projede emeği geçen herkese teşekkürlerimi sunarım. Makam profilleri: SymbTr'den (M. Kemal Karaosmanoğlu) çıkarılan istatistikler. Nazariyat: İsmail Hakkı Özkan'ın Türk Mûsikîsi Nazariyatı ve Usûlleri'nde anlatıldığı haliyle Arel-Ezgi-Uzdilek. Dönemler: Kantemiroğlu, Abdülbâki Nâsır Dede, Hâşim Bey, Rauf Yekta ve onlar üzerine yapılan çalışmalar, plug-in'in docs/research.md dosyasında listelenmiştir."
        }
    })

    // Note names and signs, for the key signature and for notes read differently from their sign.
    readonly property var noteNames: ({ en: ["C", "D", "E", "F", "G", "A", "B"], tr: ["do", "re", "mi", "fa", "sol", "la", "si"] })
    readonly property var signNames: ({
        en: { "-1": "koma flat", "1": "koma sharp", "-4": "bakiye flat", "4": "bakiye sharp", "-5": "küçük mücenneb flat",
              "5": "küçük mücenneb sharp", "-8": "büyük mücenneb flat", "8": "büyük mücenneb sharp",
              flat: "♭", sharp: "♯", natural: "" },
        tr: { "-1": "koma bemol", "1": "koma diyez", "-4": "bakiye bemol", "4": "bakiye diyez", "-5": "küçük mücenneb bemol",
              "5": "küçük mücenneb diyez", "-8": "büyük mücenneb bemol", "8": "büyük mücenneb diyez",
              flat: "bemol", sharp: "diyez", natural: "" }
    })

    function t(key) {
        var s = (words[lang] && words[lang][key] !== undefined) ? words[lang][key] : words.en[key]
        if (s === undefined) return key
        for (var i = 1; i < arguments.length; ++i)
            s = s.split("%" + i).join(String(arguments[i]))
        return s
    }
    function nameOf(obj) {
        if (typeof obj === "string") return obj
        return obj ? (obj[lang] || obj.en || "") : ""
    }
    // "A", "A and B", "A, B and C"
    function joinList(list) {
        if (!list.length) return ""
        if (list.length === 1) return list[0]
        return list.slice(0, -1).join(", ") + t("and") + list[list.length - 1]
    }
    // Bar ranges [[21, 23], [27, 27]] as "bars 21–23 and 27" / "21.–23. ve 27. ölçüler".
    function fmtBars(ranges) {
        if (!ranges || !ranges.length) return ""
        var shown = ranges.slice(0, 6).map(function (r) { return r[0] === r[1] ? t("barNumber", r[0]) : t("barRange", r[0], r[1]) })
        if (ranges.length > 6) shown.push("…")
        if (ranges.length === 1 && ranges[0][0] === ranges[0][1]) return t("barOne", shown[0])
        return t("barList", ranges.length > 6 ? shown.join(", ") : joinList(shown))
    }

    onRun: {
        lang = String(store.value("makamTuning/language", "")) || (Qt.locale().name.indexOf("tr") === 0 ? "tr" : "en")
        autoApply = String(store.value("makamTuning/applyOnOpen", "true")) !== "false"
        periodTuning = String(store.value("makamTuning/periodTuning", "false")) === "true"
        showInfo = String(store.value("makamTuning/showInfo", "true")) === "true"
        loadSeyir()
        start()
    }

    function loadSeyir() {
        try {
            var url = Qt.resolvedUrl("period-seyir-makamnetz.json").toString()
            var path = decodeURIComponent(url.replace(/^file:\/\/\/([A-Za-z]:)/, "$1").replace(/^file:\/\//, ""))
            seyirFile.source = path
            seyirData = seyirFile.exists() ? JSON.parse(seyirFile.read()) : null
        } catch (e) {
            console.log("Makam Tuning: no period seyir data: " + e)
            seyirData = null
        }
    }

    function isPartTab() {
        try {
            var ex = curScore.excerpts
            for (var i = 0; i < ex.length; ++i)
                if (ex[i].partScore && ex[i].partScore.is(curScore)) return true
        } catch (e) {}
        return false
    }

    function start() {
        if (isPartTab()) { setStatus("error", t("statusPartTab")); return }
        try {
            collect()
        } catch (e) {
            console.log("Makam Tuning: reading the score: " + e)
            setStatus("error", String(e))
            return
        }
        if (!noteRefs.length) { setStatus("error", t("statusNoNotes")); return }
        notesWithTuning = alreadyTuned
        analyse()
        // A score whose notes already have tunings (by hand, or tuned before) is left as it is until Apply.
        if (alreadyTuned > 0) setStatus("pending", t("statusAlreadyTuned", alreadyTuned))
        // An uncertain makam (close to another, or not ending on its karar) waits for the musician's Apply.
        else if (autoApply && result && result.ok && result.makam.confidence === "low") setStatus("pending", t("statusUnsure"))
        else if (autoApply) applyTuning()
        else setStatus("pending", t("statusNotYet"))
    }

    function setStatus(kind, text) {
        statusKind = kind
        status = text
    }

    // ---- Reading the score. ----
    property var accNames: []
    function accidentalName(v) {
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
                var v2 = Accidental[n]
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

    function isMark(e) {
        try { return e.type === Element.STAFF_TEXT && Qt.colorEqual(e.color, markColor) } catch (x) { return false }
    }
    function inSelection(staff, tick) {
        return !sel || (staff >= sel.staff0 && staff < sel.staff1 && tick >= sel.tick0 && tick < sel.tick1)
    }
    function collect() {
        alreadyTuned = 0
        marksInScore = 0
        sel = null
        try {
            var cs = curScore.selection
            if (cs && cs.isRange && cs.startSegment)
                sel = { tick0: cs.startSegment.tick, tick1: cs.endSegment ? cs.endSegment.tick : 1e12,
                        staff0: cs.startStaff, staff1: cs.endStaff }
        } catch (e) { sel = null }
        var measures = []
        // A jump that plays until a marker (D.C. al Fine, D.S. al Fine): the piece ends at the end of the bar that holds
        // that marker, not at the last written bar, which then ends the meyan.
        var untilLabel = "", markerEnd = {}
        for (var m = curScore.firstMeasure; m; m = m.nextMeasure) {
            measures.push(m.firstSegment.tick)
            try {
                var mels = m.elements
                for (var j = 0; mels && j < mels.length; ++j) {
                    var me = mels[j]
                    if (me.type === Element.JUMP) {
                        var until = String(me.playUntil || "").toLowerCase()
                        if (until && until !== "end") untilLabel = until
                    } else if (me.type === Element.MARKER && me.label) {
                        markerEnd[String(me.label).toLowerCase()] = m.nextMeasure ? m.nextMeasure.firstSegment.tick : null
                    }
                }
            } catch (e) {}
        }
        var endTick = untilLabel && markerEnd[untilLabel] ? markerEnd[untilLabel] : null
        var texts = []
        // Texts in the frames above the first bar (title, subtitle, composer as printed; MuseScore 4.6 and later).
        try {
            for (var mb = curScore.firstMeasure.prev; mb; mb = mb.prev) {
                var els = mb.elements
                for (var k = 0; els && k < els.length; ++k) texts.push(textOf(els[k]))
            }
        } catch (e) {}
        var anyKey = false, customKey = false
        var tracks = [], refs = []
        var c = curScore.newCursor()
        for (var st = 0; st < curScore.nstaves; ++st) {
            var staff = curScore.staves[st]
            try { if (staff.part && staff.part.hasDrumStaff && !staff.part.hasPitchedStaff) continue } catch (e) {}
            for (var v = 0; v < 4; ++v) {
                c.track = st * 4 + v
                c.rewind(Cursor.SCORE_START)
                var chords = [], trefs = []
                while (c.segment) {
                    var e = c.element
                    if (e && e.type === Element.CHORD) {
                        var graces = e.graceNotes
                        for (var g = 0; graces && g < graces.length; ++g)
                            addChord(chords, trefs, graces[g], c.tick, 0)
                        addChord(chords, trefs, e, c.tick, durationOf(e))
                    } else if (e && e.type === Element.REST) {
                        chords.push({ tick: c.tick, dur: durationOf(e), notes: [] })
                        trefs.push([])
                    }
                    // Texts written over the notes (staff, system and tempo texts): the makam's name is often there.
                    if (v === 0 && texts.length < 300) {
                        var ann = c.segment.annotations
                        for (var a = 0; ann && a < ann.length; ++a) {
                            if (isMark(ann[a])) { marksInScore++; continue }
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
            for (var s = curScore.firstSegment(Segment.KeySig); s; s = s.next) {
                if (s.segmentType !== Segment.KeySig) continue
                var ks = s.elementAt(st * 4)
                if (!ks || ks.type !== Element.KEYSIG) continue
                var name = ""
                try { name = String(ks.subtypeName()) } catch (e) {}
                if (name && name.indexOf("/") < 0) customKey = true
                else if (ks.concertKey !== undefined && ks.concertKey !== 0) anyKey = true
            }
        }
        scoreTitle = String(curScore.title || "") || texts[0] || String(curScore.scoreName || "")
        input = {
            meta: {
                title: String(curScore.title || ""),
                subtitle: String(curScore.metaTag("subtitle") || ""),
                composer: String(curScore.composer || curScore.metaTag("composer") || ""),
                workTitle: String(curScore.metaTag("workTitle") || ""),
                fileName: String(curScore.scoreName || ""),
                texts: texts
            },
            mscore: { major: mscoreMajorVersion, minor: mscoreMinorVersion },
            measures: measures.length ? measures : [0],
            endTick: endTick,
            anyKeySignature: anyKey,
            customKeySignature: customKey,
            tracks: tracks
        }
        noteRefs = refs
    }
    function durationOf(e) {
        try { return e.actualDuration.ticks } catch (x) {}
        try { return e.duration.ticks } catch (x) {}
        return 480
    }
    function addChord(chords, trefs, ch, tick, dur) {
        var ns = [], rs = []
        var notes = ch.notes
        for (var i = 0; notes && i < notes.length; ++i) {
            var n = notes[i]
            // tpc1 is the concert spelling; tpc the one shown now (a transposing instrument's written note, unless
            // Concert pitch is on), which the note's sign belongs to.
            ns.push({ tpc: n.tpc1, tpcShown: n.tpc, pitch: n.pitch, acc: accidentalName(n.accidentalType), tieBack: !!n.tieBack })
            if (Math.abs(Number(n.tuning) || 0) > 0.05) alreadyTuned++
            rs.push(n)
        }
        chords.push({ tick: tick, dur: dur, notes: ns })
        trefs.push(rs)
    }

    // ---- Analysis and tuning. ----
    function analyse() {
        result = Makam.analyse(input, {
            makam: optMakam, period: optPeriod, profile: optProfile, notation: optNotation,
            keySignature: optKey, descendingRule: optDescending, carrySigns: optCarry, periodTuning: periodTuning,
            seyirData: seyirData
        })
    }

    function applyTuning() {
        if (!result || !result.ok) return
        var n = 0
        curScore.startCmd("Makam tuning")
        try {
            for (var ti = 0; ti < noteRefs.length; ++ti)
                for (var ci = 0; ci < noteRefs[ti].length; ++ci)
                    for (var ni = 0; ni < noteRefs[ti][ci].length; ++ni) {
                        var r = result.notes[ti][ci][ni]
                        if (!r || !inSelection(input.tracks[ti].staff, input.tracks[ti].chords[ci].tick)) continue
                        noteRefs[ti][ci][ni].tuning = r.tuning
                        ++n
                    }
        } finally {
            curScore.endCmd()
        }
        tunedCount = n
        applied = true
        tuningCurrent = true
        alreadyTuned = 0
        notesWithTuning = n
        setStatus("done", sel ? t("statusDoneSel", n, makamLabel(result.makam))
                        : result.makam.id === "other" ? t("statusDoneOther", n) : t("statusDone", n, result.makam.name))
    }

    function removeTuning() {
        var n = 0
        curScore.startCmd("Remove makam tuning")
        try {
            for (var ti = 0; ti < noteRefs.length; ++ti)
                for (var ci = 0; ci < noteRefs[ti].length; ++ci)
                    for (var ni = 0; ni < noteRefs[ti][ci].length; ++ni) {
                        if (!inSelection(input.tracks[ti].staff, input.tracks[ti].chords[ci].tick)) continue
                        noteRefs[ti][ci][ni].tuning = 0
                        ++n
                    }
        } finally {
            curScore.endCmd()
        }
        applied = false
        tuningCurrent = false
        notesWithTuning = 0
        setStatus("removed", t(sel ? "statusRemovedSel" : "statusRemoved", n))
    }

    function changed(which, value) {
        if (which === "makam") optMakam = value
        else if (which === "period") optPeriod = value
        else if (which === "profile") optProfile = value
        else if (which === "notation") optNotation = value
        else if (which === "key") optKey = value
        else if (which === "descending") optDescending = value
        else if (which === "carry") optCarry = value
        tuningCurrent = false
        analyse()
        setStatus("pending", t("statusPending"))
    }

    // ---- What the window shows. ----
    function makamLabel(mk) {
        if (mk.id !== "other") return mk.name
        return mk.name ? t("otherNamed", mk.name) : t("otherMakam")
    }
    function makamModel() {
        var autoName = result && result.ok ? (optMakam === "auto" ? makamLabel(result.makam) : autoMakamName()) : "—"
        var list = [{ text: t("automatic", autoName), value: "auto" }]
        // Grouped by family, in the order the families first appear; within a family, in the data's order.
        var famOrder = []
        TheoryData.MAKAMS.forEach(function (m) { if (famOrder.indexOf(m.family) < 0) famOrder.push(m.family) })
        famOrder.forEach(function (f) {
            var members = TheoryData.MAKAMS.filter(function (m) { return m.family === f })
            // The makams outside the seven families are many: in Turkish alphabetical order, so a name is easy to find.
            if (f === "other") members.sort(function (a, b) { return trKey(a.name) < trKey(b.name) ? -1 : 1 })
            members.forEach(function (m) {
                var fam = TheoryData.FAMILIES[m.family]
                list.push({ text: m.name + (fam && fam !== m.name ? " (" + fam + ")" : ""), value: m.id })
            })
        })
        list.push({ text: t("otherMakam"), value: "other" })
        return list
    }
    // A sort key in Turkish alphabetical order (ç after c, ğ after g, ı before i, ö after o, ş after s, ü after u;
    // â, î and û as a, i and u; hyphens and apostrophes left out).
    function trKey(name) {
        var order = "abcçdefgğhıijklmnoöprsştuüvyz", out = ""
        var lower = String(name).replace(/I/g, "ı").replace(/İ/g, "i").toLowerCase()
            .replace(/â/g, "a").replace(/î/g, "i").replace(/û/g, "u").replace(/[-'’]/g, "")
        for (var i = 0; i < lower.length; ++i) {
            var k = order.indexOf(lower[i])
            out += k < 0 ? "~" : String.fromCharCode(65 + k)
        }
        return out
    }
    function autoMakamName() {
        var r = Makam.analyse(input, { period: optPeriod, profile: optProfile, notation: optNotation,
                                       keySignature: optKey, descendingRule: optDescending, carrySigns: optCarry })
        return r && r.ok ? makamLabel(r.makam) : "—"
    }
    function periodModel() {
        var autoP = result && result.ok ? (optPeriod === "auto" ? nameOf(result.period.name) : nameOf(autoPeriod())) : "—"
        var list = [{ text: t("automatic", autoP), value: "auto" }]
        TheoryData.PERIODS.forEach(function (p) { list.push({ text: nameOf(p.name), value: p.id }) })
        return list
    }
    function autoPeriod() {
        var r = Makam.analyse(input, { makam: optMakam, notation: optNotation, keySignature: optKey })
        return r && r.ok ? r.period.name : null
    }
    function profileModel() {
        var autoId = result && result.ok ? (optProfile === "auto" ? result.profile : periodProfile()) : ""
        var list = [{ text: t("automatic", profileName(autoId)), value: "auto" }]
        TheoryData.PROFILES.forEach(function (p) { list.push({ text: nameOf(p.name), value: p.id }) })
        return list
    }
    function periodProfile() {
        if (!periodTuning) return "practice"
        var pid = result.period.id
        for (var i = 0; i < TheoryData.PERIODS.length; ++i) if (TheoryData.PERIODS[i].id === pid) return TheoryData.PERIODS[i].profile
        return "practice"
    }
    function profileName(id) {
        for (var i = 0; i < TheoryData.PROFILES.length; ++i) if (TheoryData.PROFILES[i].id === id) return nameOf(TheoryData.PROFILES[i].name)
        return "—"
    }
    function notationModel() {
        var a = result && result.ok ? result.notationAuto : "turkish"
        return [{ text: t("automatic", t("notation_" + a)), value: "auto" },
                { text: t("notation_turkish"), value: "turkish" },
                { text: t("notation_western"), value: "western" }]
    }
    function keyModel() {
        var a = result && result.ok ? result.keySignature : "written"
        return [{ text: t("automatic", t("key_" + (optKey === "auto" ? a : "written"))), value: "auto" },
                { text: t("key_donanim"), value: "donanim" },
                { text: t("key_written"), value: "written" }]
    }
    function descModel() {
        return [{ text: t("desc_off"), value: "off" }, { text: t("desc_on"), value: "on" }]
    }
    function carryModel() {
        var a = result && result.ok ? result.carryAuto : "yes"
        return [{ text: t("automatic", t("carry_" + a)), value: "auto" },
                { text: t("carry_yes"), value: "yes" },
                { text: t("carry_no"), value: "no" }]
    }
    function indexOf(model, value) {
        for (var i = 0; i < model.length; ++i) if (model[i].value === value) return i
        return 0
    }

    function makamExplain() {
        if (!result || !result.ok) return ""
        var m = result.makam
        var others = result.candidates.filter(function (c) { return c.id !== m.id }).slice(0, 2).map(function (c) { return c.name })
        var first
        if (m.id === "other") first = m.confidence === "unknown" && m.unknownName ? t("makamUnknown", m.unknownName) : t("makamOther")
        else if (m.confidence === "chosen") first = t("makamChosen")
        else if (m.confidence === "named") first = t("makamNamed_" + (m.hintWhere || "text"), m.hint)
                                                  + (m.namedAs ? " " + t("namedTwin", m.name, m.namedAs) : "")
        else if (m.confidence === "low") first = t(others.length > 1 ? "makamUnsureTwo" : "makamUnsureOne", joinList(others), m.name)
        else first = t("makamNotes", joinList(others))
        var second = m.id === "other" ? (m.ends ? t("endsOn", m.ends) : "") : t("kararGuclu", m.karar, m.guclu)
        return first + (second ? " " + second : "")
    }
    function periodExplain() {
        if (!result || !result.ok) return ""
        var w = result.period.why
        if (w.code === "chosen") return t("periodChosen")
        if (w.code === "composer") {
            if (!w.died) return t("periodComposerBorn", w.composer, w.born)
            return t(w.approx ? "periodComposerApprox" : "periodComposer", w.composer, w.born, w.died)
        }
        if (w.code === "folk") return t("periodFolk", w.composer)
        if (w.code === "composerUnknown") return t("periodUnknownComposer", w.composer)
        return t("periodNoComposer")
    }
    function profileExplain() {
        if (!result || !result.ok) return ""
        return (optProfile === "auto" && periodTuning ? t("profileFromPeriod") + " " : "") + t("profile_" + result.profile)
    }
    // The period's seyir as one sentence: where it begins, the çeşnis it moves through, where it ends.
    function seyirText() {
        if (!result || !result.ok || !result.seyir) return ""
        var s = result.seyir
        function lower(x) { return String(x).toLocaleLowerCase(lang === "tr" ? "tr-TR" : "en") }
        function split(list) {
            var p = [], c = []
            list.forEach(function (x) {
                var q = String(x).split("/")
                if (q[1] === "Perde") p.push(lower(q[0]))
                else c.push(t("seyirItem", q[1], lower(q[0])))
            })
            return { p: p, c: c }
        }
        var parts = []
        var b = split(s.begin)
        if (b.p.length && b.c.length) parts.push(t(b.c.length > 1 ? "seyirBeginBothMany" : "seyirBeginBoth", joinList(b.p), joinList(b.c)))
        else if (b.c.length) parts.push(t(b.c.length > 1 ? "seyirBeginMany" : "seyirBegin", joinList(b.c)))
        else if (b.p.length) parts.push(t("seyirBeginPerde", joinList(b.p)))
        var mid = split(s.middle)
        if (mid.c.length) parts.push(t(mid.c.length > 1 ? "seyirMiddleMany" : "seyirMiddle", joinList(mid.c)))
        var e = split(s.end)
        if (e.c.length) parts.push(t(e.c.length > 1 ? "seyirEndMany" : "seyirEnd", joinList(e.c)))
        else if (e.p.length) parts.push(t("seyirEndPerde", joinList(e.p)))
        var line = t("seyirLine", nameOf(s.source), parts.join(", "))
        return s.samePeriod ? line : t("seyirNearest", result.makam.name, line.replace(/\.$/, ""))
    }
    function passageRows() {
        if (!result || !result.ok) return []
        var rows = result.passages.map(function (p) {
            var row = t("seyirItem", p.cesni, p.perde) + " · " + fmtBars(p.bars) + (p.inSeyir ? " (" + t("inSeyir") + ")" : "")
            return row.charAt(0).toLocaleUpperCase(lang === "tr" ? "tr-TR" : "en") + row.slice(1)
        })
        if (rows.length > 12) {
            var more = rows.length - 12
            rows = rows.slice(0, 12)
            rows.push(t("morePassages", more))
        }
        return rows
    }
    function signName(c) { return signNames[lang][String(c)] || "" }
    function donanimText() {
        if (!result || !result.ok) return ""
        var m = null
        TheoryData.MAKAMS.forEach(function (x) { if (x.id === result.makam.id) m = x })
        var parts = []
        for (var L in (m ? m.donanim : {}))
            parts.push(noteNames[lang]["CDEFGAB".indexOf(L)] + " " + signName(m.donanim[L]))
        return parts.length ? parts.join(", ") : t("keyNone")
    }
    // A written note as a musician names it: "si koma bemol", "B♭", "fa".
    function writtenName(mv) {
        var name = noteNames[lang][mv.letter]
        var info = mv.sign ? TheoryData.ACCIDENTALS[mv.sign] : null
        var sign = info && info.aeu ? signName(info.c)
                 : mv.alter < 0 ? signNames[lang].flat : mv.alter > 0 ? signNames[lang].sharp : ""
        if (!sign) return name
        return (sign === "♭" || sign === "♯") ? name + sign : name + " " + sign
    }
    function warningRows() {
        if (!result || !result.ok) return []
        var out = []
        result.warnings.forEach(function (w) {
            if (w.code === "textDisagrees") out.push(t("warnText", w.makam, w.text, result.makam.name))
            else if (w.code === "poorFit") out.push(t("warnFit", Math.round(100 * w.fit), result.makam.name))
            else if (w.code === "kararMismatch") out.push(t("warnKarar", w.ends, w.makam, w.karar))
            else if (w.code === "customKeyOther") out.push(t("warnCustomKeyOther"))
        })
        if (result.stats.changedByDirection)
            out.push(t(result.stats.changedByDirection === 1 ? "directionOne" : "direction", result.stats.changedByDirection, fmtBars(result.stats.directionBars)))
        return out
    }
    // Notes not on the makam's perdes, and notes that play as another perde than their sign reads.
    function infoRows() {
        if (!result || !result.ok) return []
        var out = []
        if (result.stats.unfit) out.push(t(result.stats.unfit === 1 ? "unfitLineOne" : "unfitLine", result.stats.unfit, fmtBars(result.stats.unfitBars)))
        result.stats.moved.slice(0, 4).forEach(function (mv) {
            out.push(t(mv.count === 1 ? "movedLineOne" : "movedLine", writtenName(mv), mv.to, mv.count, fmtBars(mv.bars)))
        })
        return out
    }

    // ---- Çeşni texts in the score. ----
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
    function markText(mk) {
        return lang === "tr" ? t("cesniMark", mk.cesni, locative(mk.perde)) : t("cesniMark", mk.cesni, mk.perde)
    }
    function removeMarksIn() {
        var n = 0, c = curScore.newCursor()
        for (var st = 0; st < curScore.nstaves; ++st) {
            c.track = st * 4
            c.rewind(Cursor.SCORE_START)
            while (c.segment) {
                var ann = c.segment.annotations
                for (var i = ann ? ann.length - 1 : -1; i >= 0; --i)
                    if (isMark(ann[i])) { removeElement(ann[i]); n++ }
                c.next()
            }
        }
        return n
    }
    function writeMarks() {
        if (!result || !result.ok || !result.marks.length) return
        var tr = input.tracks[result.markTrack]
        var n = 0
        curScore.startCmd("Makam tuning: çeşni texts")
        try {
            removeMarksIn()
            var c = curScore.newCursor()
            c.track = tr.staff * 4 + tr.voice
            result.marks.forEach(function (mk) {
                c.rewindToTick(mk.tick)
                var e = newElement(Element.STAFF_TEXT)
                e.text = markText(mk)
                e.color = markColor
                c.add(e)
                ++n
            })
        } finally {
            curScore.endCmd()
        }
        marksInScore = n
        setStatus(tuningCurrent ? "done" : "pending", t("marksDone", n))
    }
    function removeMarks() {
        var n = 0
        curScore.startCmd("Makam tuning: remove çeşni texts")
        try { n = removeMarksIn() } finally { curScore.endCmd() }
        marksInScore = 0
        setStatus(tuningCurrent ? "done" : "pending", t("marksRemoved", n))
    }

    // ---- The makam and its çeşnis. ----
    function sizeWord(c) { return c.type === "saba" ? t("size_saba") : t("size_" + c.size) }
    // A çeşni's name, with "eksik" before it for an incomplete one (the eksik Müstear beşlisi), written as it falls at the
    // start of the line or inside it.
    function cesniName(c, atStart) { return (c.eksik ? t(atStart ? "eksikStart" : "eksikMid") : "") + c.name }
    function stepLetters(steps) {
        var L = { 4: "B", 5: "S", 8: "K", 9: "T", 12: "A12", 13: "A13" }
        return steps.map(function (x) { return L[x] || String(x) }).join(" ")
    }
    // The makam laid out: karar and güçlü, each çeşni of its dizi with its perdes and intervals, the way down, the seyir.
    function makamInfoRows() {
        if (!result || !result.ok || result.makam.id === "other") return []
        var i = result.makamInfo, m = result.makam, out = []
        function rows(head, list) {
            if (!list.length) return
            out.push({ text: t(head), bold: true })
            list.forEach(function (c) {
                out.push({ text: t("cesniRow", cesniName(c, lang === "en"), sizeWord(c), c.perdes[0], joinList(c.perdes), c.steps.join(" + "), stepLetters(c.steps)), indent: true })
            })
        }
        // (the karar and güçlü are said once, under the Makam list: round 2 verdict)
        rows("diziHead", i.dizi)
        rows("descHead", i.desc)
        rows("alsoHead", i.also)
        if (i.seyir) out.push({ text: t("seyirKind_" + i.seyir) })
        return out
    }
    function usedRows() {
        if (!result || !result.ok) return []
        return result.makamInfo.used.map(function (u) {
            return t(u.phrases === 1 ? "usedRowOne" : "usedRow", cesniName(u, true), sizeWord(u), u.steps.join(" + "), stepLetters(u.steps), u.phrases)
        })
    }

    // ---- The window. ----
    Rectangle {
        anchors.fill: parent
        color: ui.theme.backgroundPrimaryColor

        ColumnLayout {
            anchors.fill: parent
            anchors.margins: 16
            spacing: 10

            RowLayout {
                Layout.fillWidth: true
                StyledTextLabel {
                    Layout.fillWidth: true
                    horizontalAlignment: Text.AlignLeft
                    elide: Text.ElideRight
                    font: ui.theme.largeBodyBoldFont
                    text: plugin.scoreTitle || plugin.title
                }
                FlatButton {
                    text: plugin.t("language")
                    onClicked: {
                        plugin.lang = plugin.lang === "tr" ? "en" : "tr"
                        store.setValue("makamTuning/language", plugin.lang)
                    }
                }
            }

            // The status: what was done, in one line, always at the top.
            Rectangle {
                Layout.fillWidth: true
                Layout.preferredHeight: statusText.implicitHeight + 16
                radius: 4
                color: plugin.statusKind === "done" ? Qt.rgba(0.2, 0.6, 0.3, 0.18)
                     : plugin.statusKind === "error" ? Qt.rgba(0.8, 0.2, 0.2, 0.18)
                     : Qt.rgba(0.9, 0.65, 0.1, 0.18)
                visible: plugin.status !== ""
                StyledTextLabel {
                    id: statusText
                    anchors.fill: parent
                    anchors.margins: 8
                    horizontalAlignment: Text.AlignLeft
                    verticalAlignment: Text.AlignVCenter
                    wrapMode: Text.WordWrap
                    text: plugin.status
                }
            }

            StyledFlickable {
                Layout.fillWidth: true
                Layout.fillHeight: true
                contentHeight: body.implicitHeight
                clip: true

                ColumnLayout {
                    id: body
                    width: parent.width
                    spacing: 6
                    visible: plugin.result !== null && plugin.result.ok

                    // Makam
                    StyledTextLabel { text: plugin.t("makam"); font: ui.theme.bodyBoldFont }
                    StyledDropdown {
                        id: makamBox
                        Layout.fillWidth: true
                        model: plugin.result ? plugin.makamModel() : []
                        currentIndex: plugin.indexOf(model, plugin.optMakam)
                        onActivated: function (index, value) { plugin.changed("makam", value) }
                    }
                    StyledTextLabel {
                        Layout.fillWidth: true
                        horizontalAlignment: Text.AlignLeft
                        wrapMode: Text.WordWrap
                        text: plugin.makamExplain()
                    }

                    // Period
                    StyledTextLabel { text: plugin.t("period"); font: ui.theme.bodyBoldFont; Layout.topMargin: 6 }
                    StyledDropdown {
                        Layout.fillWidth: true
                        model: plugin.result ? plugin.periodModel() : []
                        currentIndex: plugin.indexOf(model, plugin.optPeriod)
                        onActivated: function (index, value) { plugin.changed("period", value) }
                    }
                    StyledTextLabel {
                        Layout.fillWidth: true
                        horizontalAlignment: Text.AlignLeft
                        wrapMode: Text.WordWrap
                        text: plugin.periodExplain()
                    }

                    // Tuning
                    StyledTextLabel { text: plugin.t("tuning"); font: ui.theme.bodyBoldFont; Layout.topMargin: 6 }
                    StyledDropdown {
                        Layout.fillWidth: true
                        model: plugin.result ? plugin.profileModel() : []
                        currentIndex: plugin.indexOf(model, plugin.optProfile)
                        onActivated: function (index, value) { plugin.changed("profile", value) }
                    }
                    StyledTextLabel {
                        Layout.fillWidth: true
                        horizontalAlignment: Text.AlignLeft
                        wrapMode: Text.WordWrap
                        text: plugin.profileExplain()
                    }
                    CheckBox {
                        text: plugin.t("periodTuning")
                        checked: plugin.periodTuning
                        onClicked: {
                            plugin.periodTuning = !plugin.periodTuning
                            store.setValue("makamTuning/periodTuning", plugin.periodTuning ? "true" : "false")
                            plugin.changed("periodTuning", plugin.periodTuning)
                        }
                    }

                    // Seyir in the period
                    StyledTextLabel {
                        text: plugin.t("seyir"); font: ui.theme.bodyBoldFont; Layout.topMargin: 6
                        visible: plugin.seyirText() !== ""
                    }
                    StyledTextLabel {
                        Layout.fillWidth: true
                        horizontalAlignment: Text.AlignLeft
                        wrapMode: Text.WordWrap
                        visible: text !== ""
                        text: plugin.seyirText()
                    }

                    // The makam's dizi and the çeşnis of the piece, on request
                    FlatButton {
                        Layout.topMargin: 4
                        visible: plugin.result !== null && plugin.result.ok
                        text: plugin.showInfo ? plugin.t("infoHide") : plugin.t("infoShow")
                        onClicked: {
                            plugin.showInfo = !plugin.showInfo
                            store.setValue("makamTuning/showInfo", plugin.showInfo ? "true" : "false")
                        }
                    }
                    ColumnLayout {
                        Layout.fillWidth: true
                        visible: plugin.showInfo
                        spacing: 4
                        Repeater {
                            model: plugin.showInfo ? plugin.makamInfoRows() : []
                            StyledTextLabel {
                                Layout.fillWidth: true
                                Layout.leftMargin: modelData.indent ? 12 : 0
                                horizontalAlignment: Text.AlignLeft
                                wrapMode: Text.WordWrap
                                font: modelData.bold ? ui.theme.bodyBoldFont : ui.theme.bodyFont
                                text: modelData.text
                            }
                        }
                        StyledTextLabel {
                            text: plugin.t("usedHead"); font: ui.theme.bodyBoldFont; Layout.topMargin: 4
                            visible: plugin.showInfo && plugin.usedRows().length > 0
                        }
                        Repeater {
                            model: plugin.showInfo ? plugin.usedRows() : []
                            StyledTextLabel {
                                Layout.fillWidth: true
                                horizontalAlignment: Text.AlignLeft
                                wrapMode: Text.WordWrap
                                text: modelData
                            }
                        }
                    }

                    // Warnings and what the reading did (hidden once the tuning is removed)
                    Repeater {
                        model: plugin.statusKind === "removed" ? [] : plugin.warningRows()
                        StyledTextLabel {
                            Layout.fillWidth: true
                            Layout.topMargin: 4
                            horizontalAlignment: Text.AlignLeft
                            wrapMode: Text.WordWrap
                            text: "⚠ " + modelData
                        }
                    }

                    Repeater {
                        model: plugin.statusKind === "removed" ? [] : plugin.infoRows()
                        StyledTextLabel {
                            Layout.fillWidth: true
                            Layout.topMargin: 4
                            horizontalAlignment: Text.AlignLeft
                            wrapMode: Text.WordWrap
                            opacity: 0.8
                            text: modelData
                        }
                    }

                    // Geçkis
                    StyledTextLabel {
                        text: plugin.t("passages"); font: ui.theme.bodyBoldFont; Layout.topMargin: 6
                        visible: plugin.result !== null && plugin.result.ok && plugin.result.makam.id !== "other"
                    }
                    StyledTextLabel {
                        Layout.fillWidth: true
                        horizontalAlignment: Text.AlignLeft
                        wrapMode: Text.WordWrap
                        opacity: 0.8
                        visible: plugin.result !== null && plugin.result.ok && plugin.result.makam.id !== "other"
                                 && plugin.result.passages.length === 0
                        text: plugin.result && plugin.result.ok ? plugin.t("noPassages", plugin.result.makam.name) : ""
                    }
                    Repeater {
                        model: plugin.result && plugin.result.ok && plugin.result.makam.id !== "other" ? plugin.passageRows() : []
                        StyledTextLabel {
                            Layout.fillWidth: true
                            horizontalAlignment: Text.AlignLeft
                            wrapMode: Text.WordWrap
                            text: modelData
                        }
                    }

                    // Çeşni texts above the notes, at the end of each phrase
                    RowLayout {
                        Layout.topMargin: 6
                        spacing: 8
                        visible: plugin.result !== null && plugin.result.ok
                        FlatButton {
                            text: plugin.t("writeMarks")
                            enabled: plugin.result !== null && plugin.result.ok && plugin.result.marks.length > 0
                            onClicked: plugin.writeMarks()
                        }
                        FlatButton {
                            text: plugin.t("removeMarks")
                            enabled: plugin.marksInScore > 0
                            onClicked: plugin.removeMarks()
                        }
                    }

                    // More settings
                    FlatButton {
                        Layout.topMargin: 8
                        text: plugin.showMore ? plugin.t("less") : plugin.t("more")
                        onClicked: plugin.showMore = !plugin.showMore
                    }
                    ColumnLayout {
                        Layout.fillWidth: true
                        visible: plugin.showMore
                        spacing: 6

                        StyledTextLabel { text: plugin.t("notation"); font: ui.theme.bodyBoldFont }
                        StyledDropdown {
                            Layout.fillWidth: true
                            model: plugin.result ? plugin.notationModel() : []
                            currentIndex: plugin.indexOf(model, plugin.optNotation)
                            onActivated: function (index, value) { plugin.changed("notation", value) }
                        }
                        StyledTextLabel {
                            Layout.fillWidth: true
                            horizontalAlignment: Text.AlignLeft
                            wrapMode: Text.WordWrap
                            text: plugin.result && plugin.result.ok ? plugin.t("notationExplain_" + plugin.result.notation) : ""
                        }

                        StyledTextLabel { text: plugin.t("keySignature"); font: ui.theme.bodyBoldFont; Layout.topMargin: 6 }
                        StyledDropdown {
                            Layout.fillWidth: true
                            model: plugin.result ? plugin.keyModel() : []
                            currentIndex: plugin.indexOf(model, plugin.optKey)
                            onActivated: function (index, value) { plugin.changed("key", value) }
                        }
                        StyledTextLabel {
                            Layout.fillWidth: true
                            horizontalAlignment: Text.AlignLeft
                            wrapMode: Text.WordWrap
                            text: plugin.result && plugin.result.ok
                                  ? ((plugin.input && plugin.input.customKeySignature ? plugin.t("customKeyFound") + " " : "")
                                     + (plugin.result.keySignature === "donanim" ? plugin.t("keyExplain_donanim", plugin.donanimText()) : plugin.t("keyExplain_written")))
                                  : ""
                        }

                        StyledTextLabel { text: plugin.t("descending"); font: ui.theme.bodyBoldFont; Layout.topMargin: 6 }
                        StyledDropdown {
                            Layout.fillWidth: true
                            model: plugin.result ? plugin.descModel() : []
                            currentIndex: plugin.indexOf(model, plugin.optDescending)
                            onActivated: function (index, value) { plugin.changed("descending", value) }
                        }
                        StyledTextLabel {
                            Layout.fillWidth: true
                            horizontalAlignment: Text.AlignLeft
                            wrapMode: Text.WordWrap
                            text: plugin.t("descExplain")
                        }

                        StyledTextLabel {
                            text: plugin.t("carry"); font: ui.theme.bodyBoldFont; Layout.topMargin: 6
                            visible: plugin.result !== null && plugin.result.ok && plugin.result.turkishSigns
                        }
                        StyledDropdown {
                            Layout.fillWidth: true
                            visible: plugin.result !== null && plugin.result.ok && plugin.result.turkishSigns
                            model: plugin.result ? plugin.carryModel() : []
                            currentIndex: plugin.indexOf(model, plugin.optCarry)
                            onActivated: function (index, value) { plugin.changed("carry", value) }
                        }
                        StyledTextLabel {
                            Layout.fillWidth: true
                            horizontalAlignment: Text.AlignLeft
                            wrapMode: Text.WordWrap
                            visible: plugin.result !== null && plugin.result.ok && plugin.result.turkishSigns
                            text: plugin.t("carryExplain")
                        }

                        StyledTextLabel { text: plugin.t("sources"); font: ui.theme.bodyBoldFont; Layout.topMargin: 10 }
                        StyledTextLabel {
                            Layout.fillWidth: true
                            horizontalAlignment: Text.AlignLeft
                            wrapMode: Text.WordWrap
                            opacity: 0.8
                            text: plugin.t("sourcesText")
                        }
                    }
                }
            }

            CheckBox {
                text: plugin.t("applyOnOpen")
                checked: plugin.autoApply
                onClicked: {
                    plugin.autoApply = !plugin.autoApply
                    store.setValue("makamTuning/applyOnOpen", plugin.autoApply ? "true" : "false")
                }
            }

            RowLayout {
                Layout.fillWidth: true
                spacing: 8
                FlatButton {
                    text: plugin.t("remove")
                    enabled: plugin.notesWithTuning > 0
                    onClicked: plugin.removeTuning()
                }
                Item { Layout.fillWidth: true }
                FlatButton {
                    text: plugin.t("close")
                    onClicked: plugin.quit()
                }
                FlatButton {
                    text: plugin.t("apply")
                    accentButton: true
                    // Nothing to apply again until a setting changes (or the tuning was removed).
                    enabled: plugin.result !== null && plugin.result.ok && !plugin.tuningCurrent
                    onClicked: plugin.applyTuning()
                }
            }
        }
    }
}
