# Makam Tuning: research notes

These notes explain what the plug-in is built on: what MuseScore does with Turkish notation, the theory it follows,
the measured pitches it uses, the periods, and how well it recognises makams. Every choice comes with its source and
its limits.

## 1. What MuseScore does with Turkish notation

All of this was checked in MuseScore Studio's source code at tag `v4.7.8` (the latest release, December 2026), and
compared with `v4.4.4`, `v4.5.2` and `v4.6.5`.

- **Playback pitch.** A note sounds at the pitch of its spelling (tpc and octave) plus `tuning + centOffset`
  (`Note::playingTuning()`, `src/engraving/dom/note.cpp`). `tuning` is the value in Properties > Note > Tuning, and
  plug-ins can set it (`Note.tuning`). `centOffset` comes from the note's own microtonal accidental. Muse Sounds
  (`MuseSamplerSequencer::pitchAndTuning`) and MuseScore Basic (FluidSynth, `FluidSequencer::noteTuning`) both receive
  it, so a plug-in that sets `tuning` changes what you hear in both. Pitch is passed in steps of 2 cents
  (`PITCH_LEVEL_STEP = 50` per semitone), so every tuning lands within 2 cents of its target.
- **The Turkish signs.** MuseScore has four signs of its own for AEU: büyük mücenneb flat (`FLAT_SLASH2`), bakiye
  flat (`FLAT_SLASH`), küçük mücenneb sharp (`SHARP_SLASH3`) and büyük mücenneb sharp (`SHARP_SLASH2`). The other four
  look the same as signs it already has: koma flat is the quarter-tone flat (`MIRRORED_FLAT`), koma sharp the
  quarter-tone sharp (`SHARP_SLASH`), bakiye sharp the ordinary sharp, and küçük mücenneb flat the ordinary flat.
  MuseScore's MusicXML import maps `quarter-flat`, `slash-flat`, `slash-quarter-sharp`, `slash-sharp` and
  `double-slash-flat` to these.
- **MuseScore doesn't play these signs at their AEU sizes.**
  - Up to 4.5, the four AEU signs played as naturals.
  - From 4.6 they play at −89, −44, +56 and +89 cents. In AEU they mean −8, −4, +5 and +8 commas: about −180, −90,
    +114 and +180 cents.
  - Koma flat and koma sharp play as quarter tones (±50 cents) instead of one comma (about 23 cents).
  - The ordinary sharp and flat play as semitones (100 cents). In AEU they mean a bakiye (4 commas, 90 cents) and a
    küçük mücenneb (5 commas, 114 cents).

  The plug-in knows these offsets for each version and takes them away, so what you hear is the plug-in's pitch.
- **Custom key signatures play nothing.** MuseScore turns the signs of a custom key signature into the nearest
  semitone, and Turkish signs into no change at all (`AccidentalState::init`, `src/engraving/dom/key.cpp`). A note
  under a Turkish donanım plays as a natural. A plug-in can't read the signs of a custom key signature. It can only
  tell that there is one, because `subtypeName()` gives "Custom" instead of "C major / A minor". So the plug-in reads
  those notes by the makam's donanım and treats the score as Turkish notation: a plain ♯ under a custom key signature
  is a bakiye sharp, not a Western semitone.
- **Transposing instruments.** A note's sign belongs to its spelling as shown (`Note.tpc`: the written note, or the
  concert note when Concert pitch is on). `Note.tpc1` is the concert spelling. The plug-in reads the sign on the
  shown spelling and moves the result to concert pitch by the instrument's interval, counted in fifths (31 commas
  each). For example, a G clarinet's written B with a küçük mücenneb flat is concert acem aşîrân (F4).
- **Signs within a bar.** MuseScore carries an ordinary sharp or flat to the end of the bar and writes the natural
  that cancels it. It applies a Turkish sign only to its own note. Hand-typed scores write a Turkish sign once a bar,
  as engravers do. MusicXML imports (SymbTr's, for one) mark every altered note and leave the natural after it
  unmarked. The plug-in works out which of the two a staff does: does it repeat a sign on the same note within a bar
  more often than it leaves that note bare? It then reads the staff that way. The setting "Turkish signs last to the
  end of the bar" overrides this for the whole score.
- **Menu names.** MuseScore's Turkish translation (`share/locale/musescore_tr.ts`) calls the menu "Düzen", the
  command "Geri al", the Tuning property "Akort (cents)", the Plugins menu "Eklentiler" and the key signature
  "Donanım". The window uses the same words.

## 2. Reading the notation

Pitches are counted in commas, 53 to the octave, from çârgâh (C) = 0, as AEU counts them. The naturals sit at their
Pythagorean places (C 0, D 9, E 18, F 22, G 31, A 40, B 49). Each sign adds its commas: koma 1, bakiye 4, küçük
mücenneb 5, büyük mücenneb 8.

How a note is read:
- **Turkish notation** (a Turkish sign anywhere, or a custom key signature): every sign is taken at its exact size,
  the plain ♯ and ♭ too (bakiye sharp, küçük mücenneb flat). Nothing is moved. Only loose signs, such as Gould's
  arrows or signs the plug-in doesn't know, may move a note by a comma or two onto the makam's own perdes.
- **Western notation** (ordinary sharps and flats only): a sign only says up or down. Each note goes to the nearest
  perde of the makam with the same note name: a flat 1 to 5 commas down, a sharp 1 to 5 up, a natural up to 2 either
  way. The makam's own perdes come first, then the perdes it usually visits. A B♭ written for segâh in Uşşak or Rast
  becomes segâh, but an A♯ in Uşşak keeps its letter and isn't taken for segâh. A note with no such perde keeps its
  AEU reading and counts as outside the makam. The window lists every written note that plays two commas or more away
  from its AEU reading ("Written B♭ plays as segâh").
- **A note without a sign** follows the score's key signature. It follows the makam's donanım only when the score
  has a custom key signature, or when you choose it. A score without a custom key signature writes what it means: in
  SymbTr's Segâh pieces, a written acem must stay acem.

## 3. Theory: perdes, çeşnis, makams

The 24 AEU perdes and the çeşni intervals are the standard ones. The interval list is Arel-Ezgi-Uzdilek's, as İsmail
Hakkı Özkan teaches it in *Türk Mûsikîsi Nazariyatı ve Usûlleri: Kudüm Velveleleri* (1984 and later editions):

| Çeşni | Commas | Perdes (from the first) |
|---|---|---|
| Çârgâh 4/5 | 9 9 4 (9) | |
| Bûselik 4/5 | 9 4 9 (9) | |
| Kürdî 4/5 | 4 9 9 (9) | |
| Rast 4/5 | 9 8 5 (9) | |
| Uşşak 4, Hüseynî 5 | 8 5 9 (9) | |
| Hicâz 4/5 | 5 12 5 (9) | dügâh, dik kürdî, nîm hicâz, nevâ |
| Segâh 4/5 | 5 9 8 (9) | segâh, çârgâh, nevâ, dik hisâr, eviç |
| Hüzzam 5 | 5 9 5 12 | segâh, çârgâh, nevâ, hisâr, eviç |
| Sabâ | 8 5 5 13 | dügâh, segâh, çârgâh, hicâz, hüseynî |
| Nikriz 5 | 9 5 12 5 | rast, dügâh, dik kürdî, nîm hicâz, nevâ |

The plug-in started with 25 makams. Twenty of them are in seven families:

| Family | Makams |
|---|---|
| Rast | Rast, Mâhur, Sûzinâk |
| Uşşak | Uşşak, Beyâtî, Karcığar |
| Hüseynî | Hüseynî, Muhayyer |
| Bûselik | Bûselik, Nihâvend |
| Segâh | Segâh, Hüzzam, Eviç |
| Hicâz | Hicâz, Hicâz Hümâyun, Hicâz Uzzâl, Zirgüleli Hicâz, Hicazkâr |
| Nevâ | Nevâ, Tâhir |

The other five are Sabâ, Kürdî, Kürdîli Hicazkâr, Nikriz and Acemaşîrân. Section 6 describes how the remaining 88
were added.

For each makam the data gives its karar and güçlü, the çeşnis of its scale, the çeşni it uses instead on the way down
(acem for eviç in Rast, Hüseynî, Hicâz and Nevâ), the çeşnis below the karar, the çeşnis it usually visits, its
donanım, and where its seyir begins.

The scales were checked against the SymbTr corpus (2,200 scores): how much of each makam's time falls on each perde,
and which perde it ends on. A few questions the data settled:
- Segâh's fourth degree is written dik hisâr (E with a koma flat), with acem and eviç above it.
- Kürdî below segâh is Segâh's lower note, which Nâsır Dede adds at its ending.
- Hicâz uses acem more often than eviç.

## 4. How the perdes are tuned (the "Tuning" choices)

- **Arel-Ezgi-Uzdilek theory.** Pure Pythagorean pitches, each perde at its place in the chain of fifths. A fifth is
  31 commas and an octave 53, so every comma count has a Pythagorean value (segâh is 1086.3 cents above çârgâh). It is
  the same in every makam.
- **53 equal commas.** Each comma is exactly 1200/53 cents (the "Holdrian" comma, as notation programs count it).
- **As masters play it (measured).**
  - The natural notes (çârgâh, nevâ, hüseynî, acem, rast, dügâh, bûselik) keep their Pythagorean pitch.
  - The moving perdes take the sizes measured in recordings of 20th-century masters, within the çeşni they belong
    to. Source: Bozkurt, Yarman, Karaosmanoğlu and Akkoç 2009, *Journal of New Music Research* 38/1, 45–70, as tabled
    in Yarman and Karaosmanoğlu 2014, *TWMS J. App. Eng. Math.* 4/2, Table 4. The values come from that table and
    haven't yet been checked against Bozkurt et al.'s own. In cents above the çeşni's first perde:

    | Çeşni | 2nd | 3rd | 4th | AEU 2nd / 3rd / 4th |
    |---|---|---|---|---|
    | Rast | 207.6 | 376.7 | 495.8 | 203.9 / 384.4 / 498 |
    | Uşşak | 143.1 | 282.6 | 494.5 | 180.4 / 294.1 / 498 |
    | Bûselik | 212.4 | 292.1 | 499.7 | 203.9 / 294.1 / 498 |
    | Kürdî | 119.1 | 287.8 | 495.9 | 90.2 / 294.1 / 498 |
    | Hicâz | 105.3 | 380.6 | 493.4 | 113.7 / 384.4 / 498 |
    | Segâh | 106 | 318.8 | 523.3 | 113.7 / 317.6 / 498 |
    | Sabâ | 172.3 | 289.6 | 423.4 | 180.4 / 294.1 / 407.8 |
    | Hüzzam | 113 | 320.8 | 463 (5th 701.2) | 113.7 / 317.6 / 431.3 |

    So segâh is 143 cents above dügâh in Uşşak but 169 in Rast. Inside a Kürdî çeşni, kürdî is 119 cents above dügâh,
    not 90. Everywhere else kürdî keeps its Pythagorean pitch. Hüzzam's hisâr is much higher than AEU's. Çeşnis built
    on segâh are placed from nevâ, the steady perde in them.
  - These values are peaks measured against each makam's karar. Using them for the same çeşni on another perde
    (Hicâz on nevâ, Rast on nevâ) is this plug-in's own assumption. Segâh and Hüzzam are used only on the segâh
    perde: their wide fourth (523.3) was measured there, and on eviç it would put tiz segâh at bûselik.
  - The karar sounds the same in every octave, whatever çeşni a passage is in, so in the Segâh family tiz segâh is
    exactly an octave above segâh.
- **18th–19th century (hypothesis).** This is a hypothesis, not a measurement. The 18th-century sources
  (Kantemiroğlu, Nâyî Osman Dede, Kemânî Hızır Ağa, Tanbûrî Küçük Artin, Abdülbâki Nâsır Dede) count segâh and eviç
  among the "tam perdeler", the main perdes of the scale, and name the nîm perdes by the direction they move in (Budak
  2024). They give no pitches, and "tam" names a perde's place in the scale, not a fixed height. So the idea that
  segâh and eviç kept one height rests on what the sources leave unsaid. The hypothesis holds segâh (rast + 376.7
  cents) and eviç (nevâ + 376.7) at one height in every makam, using the measured Rast values. Every other perde
  follows the 20th-century measurements. You can hear the difference: the low segâh of Uşşak, Hüseynî and Sabâ
  (143 cents above dügâh) becomes 173, and the window says so. By the 20th century the sabâ perde is described as
  moving towards nevâ (Kanık and Doğrusöz Dişiaçık 2023). The sources give no height for it, so the hypothesis puts it
  at an assumed midpoint, 102 cents above çârgâh (the measured value is 129.3), in every çeşni of Sabâ. No recording
  or measurement exists from before about 1900.
- **Edvâr: Urmevî's 17 perdes.** Safiyyüddîn Urmevî's 17-perde octave (13th century) in Pythagorean tuning (limma 4
  commas, comma 1 comma: 0, 4, 8, 9, 13, 17, 18, 22, 26, 30, 31, 35, 39, 40, 44, 48, 49), as the Anatolian edvâr
  books repeat it (Kırşehirli Yusuf 1411, Ladikli Mehmed Çelebi c. 1483, Seydî c. 1504). This is theory: nothing
  shows it was Ottoman practice in the 16th century. Perdes outside it go to its nearest perde.

**Anchor.** The karar keeps its written pitch when it is a natural note (rast, dügâh and so on). Otherwise rast keeps
it, as in Segâh or Eviç. So the piece stays where it is written, at A = 440 Hz.

**Going up and coming down.**
- The big difference is a different perde. Acem replaces eviç on the way down in Rast, Hüseynî, Hicâz and Nevâ, and a
  kürdî or bûselik çeşni replaces the uşşak or rast one.
  - Where the notation writes it, the notation decides.
  - Where it doesn't, the setting "Unmarked notes on the way down" gives the makam's descending perde to notes
    without a sign of their own. It is off unless you turn it on: a key signature is a written sign, and in testing a
    custom key signature's eviç turned into acem with the setting on.
- Between the makam's ascending and descending çeşni, a note's tuning follows the direction of the melody.
- In Sabâ, segâh sinks by up to a quarter tone on the way down to dügâh (Yarman and Karaosmanoğlu 2014). The plug-in
  lowers it by 25 cents there.
- The finer differences are small. SymbTr's practice spelling (its `Koma53` column, by M. K. Karaosmanoğlu) lowers
  segâh by one comma in the Uşşak family, and does so a few percent more often on the way down (Uşşak 85% going up,
  90% coming down; Nevâ 55% and 68%). That is an average difference of 1 to 3 cents, below the 2-cent steps MuseScore
  can play. The plug-in doesn't invent larger ones.

## 5. Periods

A composer's period is the middle of their working life, from age 25 to their death (age 35 for a living composer).
The boundaries are a convention. The period belongs to the composer, not to the score: most scores of Itrî's or
Kantemiroğlu's pieces in use today are 20th-century versions (Wright 1988). Each period has its theory sources, its
own tuning, and, where MakamNetz has it, each makam's seyir as it was described at the time:

| Period | Years | Sources | Period's own tuning |
|---|---|---|---|
| Edvâr tradition | before 1650 | Urmevî's system, the Anatolian edvâr books | Edvâr: 17 perdes |
| Kantemiroğlu's time | 1650–1760 | Alî Ufkî, Kantemiroğlu, Kevserî | 18th–19th century |
| Nâsır Dede and Hamparsum's time | 1760–1840 | Hızır Ağa, Abdülbâki Nâsır Dede (1794) | 18th–19th century |
| Hâşim Bey's time | 1840–1900 | Hâşim Bey (1853/1864) | 18th–19th century |
| Rauf Yekta and the first recordings | 1900–1935 | Yekta (1922), Tanbûrî Cemil Bey's recordings | As masters play it |
| Arel-Ezgi-Uzdilek and after | 1935– | AEU, Özkan (1984), Kutluğ (2000) | As masters play it |

The period's own tuning is used only when "Use the period's own tuning" is on. Otherwise every period is tuned as
masters play it.

Dede Efendi (1778–1846) falls in Nâsır Dede and Hamparsum's time. So for his *Yine bir gülnihal* (Rast şarkı, semâî)
the window shows Nâsır Dede's Rast: it begins with Rast on rast, goes to Bûselik on nevâ and Rast on yegâh, and ends
with Rast on rast. With the period's own tuning on, the piece is tuned with the 18th–19th century tuning.

The **period seyir** data (`period-seyir-makamnetz.json`) follows MakamNetz's journeys. MakamNetz is a TÜBİTAK project
(122K923) at İTÜ Türk Musikisi Devlet Konservatuvarı, led by Prof. Dr. Ozan Baysal, with data and code by Asst. Prof.
Dr. Recep Gül. This plug-in was designed with inspiration from MakamNetz. Many thanks to Prof. Dr. Ozan Baysal, Asst.
Prof. Dr. Recep Gül, Prof. Dr. Gözde Çolakoğlu Sarı, Yusuf Can Şeftali, Gümrah Sindar and Zülfü Yalçın for their work
(Baysal, Gül, Şeftali, Sindar, Yalçın and Çolakoğlu Sarı 2024, "Introducing MakamNetz", SMC 2024, 361–366).

The seyir also guides the analysis: when a passage is recognised, the çeşnis the seyir names are tried first.

SymbTr also shows a few changes in what composers used from one era to the next. The samples are small (5 to 40
pieces per makam and era), so the plug-in doesn't use these:
- Composers active before 1840 use nîm hicâz more in Rast (2.0% of the time, against 0.7% after 1900).
- They also use bûselik more in Hüseynî (3.1% against 0.7%) and nîm hicâz more in Segâh (3.9% against 0.3%).

## 6. Recognising the makam and the passages

- **The makam.** A makam named in the title, the subtitle, a text in the score or the file name comes first ("Hicâz
  Hümâyun" before "Hicâz"). Otherwise the plug-in compares four things for each makam:
  - how the piece spends its time on each perde, against the makam's profile (SymbTr statistics, development split);
  - how its phrases end;
  - whether it ends on the karar;
  - where it begins.

  Each makam also gets a small head start for how common it is in SymbTr's development split (the logarithm of its
  number of pieces, weighted 0.045). Rare makams that share a scale with a common one (Gerdâniye and Muhayyer, Zâvil
  and Mâhur) then win only when the notes clearly favour them. All of this is done twice, reading the key signature
  as written and as the makam's donanım.
- **The passages.** The piece is cut into phrases after a rest or a long note, and no phrase is longer than two
  bars. Each phrase gets the çeşni (or two) that best explains its notes. The makam's own çeşnis come first, then the ones
  it usually visits, then the period's seyir, then any çeşni on a steady perde. The window lists the passages that
  leave the makam's own çeşnis.

**Results** on SymbTr's held-out composers. Scores are split by composer, and 30% are never used for the profiles.
The held-out set is 892 pieces in 50 makams, recognised from the notes alone, with no title:

| Notation | Makam right (all 50) | The first 25 | The 25 added | Family right | Perde right |
|---|---|---|---|---|---|
| Turkish signs on every note | 72.0% | 73.8% | 65.3% | 86.2% | 99.8% |
| Custom key signature (donanım) | 60.2% | 59.9% | 61.1% | 75.2% | 100.0% |
| Western sharps and flats | 66.5% | 68.4% | 59.6% | 83.4% | 97.7% |
| Flats for koma flats | 63.0% | 64.2% | 58.5% | 81.4% | 96.5% |

With only the first 25 makams, the same pieces in those makams (699) scored 72.2%, 59.5%, 66.5% and 61.7%. Before
the changes after testing below, they scored 69.5%, 53.4%, 58.2% and 43.9%.

- Most mix-ups are between makams with the same scale: Hicâz, Hümâyun and Uzzâl, Muhayyer and Tâhir, Uşşak and
  Beyâtî, Hüseynî and Uşşak. Among the added makams: Hisarbûselik and Bûselik, Zâvil and Mâhur, Gerdâniye and
  Muhayyerkürdî with Muhayyer, Isfahan and Nevâ, Acem and Uşşak, Beyâtî Arabân and Karcığar. These pairs tune almost
  the same, because the perdes come from the notation. When koma flats are written as plain flats, Segâh is often
  taken for Hüzzam: the E♭ reads closer to hisâr than to dik hisâr.
- When the piece doesn't end on the chosen makam's karar (its last note, or one of its last three phrase endings),
  the window says so and asks you to check the makam.
- With a custom key signature, Segâh and Hüzzam differ only in the E that the key signature hides. So the window asks
  for the makam when the notes can't decide.
- A makam named with its form ("Hicaz Şarkı", "Rast Peşrevi", "Makam: Segâh"), or in a SymbTr file name, counts as
  named. A makam's name alone in a title doesn't, because titles are usually the opening words of the lyrics ("Bülbül-i
  hoş nevâ" is Ferahfezâ).
- "Perde right" is measured with the right makam.

For comparison, makam-descriptor (2026, 7 makams, SymbTr) reports 86% on the same kind of split.

**Changes after testing (December 2026).** Testing the window changed the reading rules above:
- Turkish signs are never moved.
- A custom key signature means Turkish notation.
- The donanım is never read into a score that has no custom key signature.
- Western signs keep their letter.
- The descending rule is off unless you choose it.
- A makam's name counts only with a form word ("Rast Şarkı") or "makamı", not as a word in the lyrics of a title.
- Makams the plug-in doesn't know (Sultânîyegâh, Ferahfezâ, Acemkürdî and about 40 others at the time) are named as
  such and tuned by their çeşnis.
- Geçkis leave out the makam's own çeşnis and any çeşni made only of the makam's own perdes, and are named in the
  right octave.

**Twenty-five more makams (December 2026).** The 25 makams that come up most often in SymbTr after the first 25 were
added: Nişâburek, Zirgüleli Sûzinâk, Zâvil, Neveser, Yegâh, Isfahan, Acem, Beyâtî Arabân, Gerdâniye, Muhayyerkürdî,
Hüseynî Aşîrân, Sultânîyegâh, Ferahfezâ, Hisarbûselik, Irak, Ferahnâk, Bestenigâr, Şehnaz, Şehnaz Bûselik, Şedarabân,
Sûzidil, Evcârâ, Acemkürdî, Dügâh and Şevkefzâ. Their dizi, güçlü and seyir follow İsmail Hakkı Özkan's articles in
TDV İslâm Ansiklopedisi, and their period seyirs follow MakamNetz. Together the 50 cover about 91% of SymbTr's pieces
(the first 25 alone: 73%). Without the head start for common makams described above, the added makams took 32
held-out pieces away from the first 25 (mostly to Gerdâniye, Isfahan and Zirgüleli Sûzinâk), and the first 25 fell to
67.7% in Turkish notation. The weight of 0.045 lies between the two best values on the development split (0.03 and
0.06). Hisarbûselik's hicâz on hüseynî is written with acem, as SymbTr's Hisarbûselik pieces write it (20 times as
often as dik acem).

**Sixty-three more makams (December 2026), 113 in all.** Five came first: Çârgâh in its classical form (Zirgüleli
Hicâz on çârgâh, Özkan p. 119), Gülizâr, Aşkefzâ, Ferahnümâ and Reng-i Dil. Then came every makam that has its own
section in İsmail Hakkı Özkan's *Türk Mûsikîsi Nazariyatı ve Usûlleri* and has pieces in SymbTr: Hisâr, Arazbâr,
Isfahânek, Sultânî Irak, Dügâh Mâye, Küçek, Muhayyer Sünbüle, Sipihr, Pençgâh, Rehâvî, Pesendîde, Sâzkâr, Şevk-i Dil,
Sûz-i Dilârâ, Nihâvend-i Kebîr, Büzürk, Güldeste, Tarz-ı Nevîn, Müstear, Segâh Mâye, Vech-i Arazbâr, Dilkeşhâverân,
Beste-Isfahan, Râhatü'l-Ervâh, Rûy-i Irak, Revnaknümâ, Hüzzâm-ı Cedîd, Şevk-u Tarab, Şevk-âver, Tarz-ı Cedîd, Nühüft,
Hicâz Aşîrân, Bûselik Aşîrân, Aşîrân Zemzeme, Ruhnevâz, Cân-fezâ, Sabâ Aşîrân, Zirefkend, Dilkeşîde, Sultânî Segâh,
Şive-nümâ, Şeref-nümâ, Nişâbur, and the C-major Çârgâh (as Yeni Çârgâh, SymbTr's name for it). Two more came from his
short list on p. 596, Hûzî and Selmek. His rule on p. 412 (a makam with its karar on dügâh that ends with yerinde
bûselik or kürdî) gave the last twelve: the Bûselik forms of Tâhir, Nevâ, Beyâtî, Acem, Arazbâr, Beyâtî Arabân,
Muhayyer, Gerdâniye, Hicâz and Sabâ, and Nevâ Kürdî and Sabâ Zemzeme.
- Each dizi follows Özkan's figures (the page numbers are in the data file). Each was compared with the çeşni nodes
  of MakamNetz (makamNetzData, makam_all_v8.json), and the two agree on every makam added. Each was also compared with
  the perdes its SymbTr pieces use: with the makam chosen, 97.5–100% of their notes land on its perdes.
- Left out: Gülzâr (SymbTr's two pieces end on yegâh, Özkan gives hüseynî aşîrân); Mâhur Bûselik and Eviç Bûselik
  (their main makam isn't on dügâh, so the rule on p. 412 doesn't build them); and SymbTr's rahatfeza and muhalif,
  which end on ırak and rast although Özkan gives them as other names for Hicâz Aşîrân. A title still names them.
- Period seyirs for 45 of them come from MakamNetz's journeys, as for the others.
- **Profiles of small makams.** A makam with fewer than 12 pieces in SymbTr gets its profile from all of them, since
  a profile from the development split alone would rest on one piece or none. Each of those makams is tested piece by
  piece, with the piece left out of the profile (`tests/evaluate-new-makams.mjs`), and they are left out of the table
  above.
- **Found from the notes, or by name.** Many of these makams share their perdes with a more common one and differ
  only in seyir: Pesendîde, Rehâvî, Sâzkâr and Pençgâh from Rast, Segâh Mâye from Segâh, and the "… Bûselik" makams
  from the makam they end in. A makam is found from the notes only if, tested as above, it got at least 2 of its own
  pieces right and took at most half as many pieces from other makams as it got right. 66 makams pass. The other 47
  (`auto: false`) are used when the title names them or when you choose them.

| Turkish signs | Before | After |
|---|---|---|
| The 39 makams with 12 or more pieces (held-out composers, 839 pieces) | 72.6% | 72.5% |
| The 74 makams with fewer than 12 pieces (each piece left out, 238 pieces) | 23.1% | 42.9% |

The one held-out piece lost was a Mâhur şarkı by Sadettin Kaynak, written with F natural throughout and ending on
gerdâniye, which then read as Sûz-i Dilârâ (the composer's period, below, brought it back). If all 113 makams were
found from the notes, the larger makams would fall to 70.7%. For the 39 larger makams in the other notations: custom
key signature 60.0%, Western sharps and flats 67.7%, flats for koma flats 64.2% (family 75.0%, 83.8%, 82.1%; perde
100.0%, 97.8%, 96.7%).

**Later changes (11 December 2026).**
- **The composer's period.** The Sadettin Kaynak piece above is a Mâhur şarkı ending on gerdâniye. Kaynak's bright
  pieces are Mâhur, Acemaşîrân or Gerdâniye, and Sûz-i Dilârâ is a makam of Selim III's time. So when the composer
  is known, a makam's head start now comes from how many of SymbTr's development pieces from that period are in it
  (`MAKAM_PERIODS`, 549 pieces whose composer the plug-in knows), drawn towards its overall share with the weight of
  60 pieces. A weight of 20 pieces, or a stronger head start (0.08 instead of 0.045), did worse. The 39 larger makams
  went from 72.5% to 72.9% right (Turkish signs). The small makams, each piece left out of its profile and of the
  period counts, went from 42.9% to 42.0%. The Kaynak piece is Mâhur again. In the other notations the larger makams
  moved less: custom key signature 60.0% → 60.2%, Western sharps and flats 67.7% → 67.1%, flats for koma flats
  64.2% → 63.6%.
- **Endings off the karar.** Only 42 of SymbTr's 2,163 pieces end on a perde other than their karar (16 of them on
  nevâ), and the plug-in gets 3 of the 15 held-out ones right. In a MuseScore score the usual cause is a jump back:
  the meyan is written last and the piece ends at Fine. The plug-in now reads MuseScore's jumps and markers
  (`Measure.elements`: a Jump's `playUntil` and the Marker with that `label`, in the plug-in API since MuseScore 3.3)
  and takes the last note before Fine as the ending.
- **Two Çârgâhs.** A title that names Çârgâh lets the notes choose between the classical Çârgâh and Yeni Çârgâh
  (`NAMED_TWINS`), since most people who learnt Arel-Ezgi-Uzdilek theory call the C-major one Çârgâh. All 9 of
  SymbTr's Çârgâh and Yeni Çârgâh pieces, titled "Çârgâh", get the right one. The classical Çârgâh also takes in the
  hüseynî (E natural) and the low dügâh and segâh that SymbTr's two pieces write.
- **The incomplete (eksik) Müstear pentachord.** T S K S, from dik hisâr to acem, with a last step of 5 commas, as
  Özkan's text gives it on p. 47. His figure on p. 308 prints T S K B. The window names it separately.

## 7. Limits

- The 18th–19th century tuning is a reconstruction from written sources. No pitch measurement exists from before the
  first recordings.
- The measured values are averages over performers and recordings. Performers differ by several cents.
- Passages are recognised phrase by phrase. A very short visit can be missed, or a passing note taken for one.
- The plug-in tunes. It doesn't re-spell. A note written as the wrong perde stays that perde, unless its sign is a
  Western approximation (section 2). Editorial spellings stay as written: in Dede Efendi's Rast şarkı, the source
  spells a Nikriz passage with kürdî (A bakiye sharp) where the Nikriz çeşni has dik kürdî.
- A score in quarter tones (Arabic or contemporary music) uses the same Stein signs that MuseScore gives AEU's koma
  flat and koma sharp, so it would be read as AEU.
- Hand-set tunings: a score whose notes already have tunings isn't changed when the window opens. Apply replaces
  them, and Remove tuning sets every note back to 0 (Edit > Undo brings them back).
- Ahenk: the score is tuned as written. A piece written in bolahenk but played in another ahenk sounds at the written
  pitch.
- MuseScore plays tunings in 2-cent steps.

## 8. Western notation and back

To Western notation, each note goes to the nearest key of an equal-tempered piano by its AEU (Pythagorean) pitch, on
its own letter: segâh becomes B, eviç F♯. A büyük mücenneb, a whole tone from its letter, moves to the next letter. A
donanım that matches a standard key signature becomes that key signature. One that doesn't is hidden, so it can come
back exactly. To makam notation, each note gets the AEU sign of the perde the plug-in reads, on its own letter, once a
bar. A standard key signature stays only where its sharps and flats are the makam's perdes too: Rast keeps G major's
F♯, Hicâz loses D minor's B♭. The notes as they were are kept in the score file, so both directions can be undone
after the file is saved. A plug-in can't write a custom key signature, so one that a standard key signature replaced
comes back as signs on the notes.

## Sources

- MuseScore Studio source code, https://github.com/musescore/MuseScore, tag v4.7.8.
- Arel, H. S. *Türk Mûsikîsi Nazariyatı Dersleri*; Ezgi, S. *Nazarî-Amelî Türk Mûsikîsi*; Özkan, İ. H. (1984) *Türk
  Mûsikîsi Nazariyatı ve Usûlleri: Kudüm Velveleleri*, Ötüken.
- Bozkurt, B., Yarman, O., Karaosmanoğlu, M. K., Akkoç, C. (2009). Weighing diverse theoretical models on Turkish maqam
  music against pitch measurements. *Journal of New Music Research* 38(1), 45–70. doi:10.1080/09298210903147673.
- Yarman, O., Karaosmanoğlu, M. K. (2014). "Yarman-36 makam tone-system" for Turkish art music. *TWMS J. App. Eng.
  Math.* 4(2), 175–198.
- Yarman, O. (2008). *79-tone tuning & theory for Turkish maqam music*. PhD thesis, İTÜ.
- Özkan, İ. H. Articles on the makams in *TDV İslâm Ansiklopedisi*, https://islamansiklopedisi.org.tr (dizi, güçlü
  and seyir of the makams added in December 2026).
- Karaosmanoğlu, M. K. (2012). A Turkish makam music symbolic database for music information retrieval: SymbTr.
  ISMIR 2012. Data: https://github.com/MTG/SymbTr (CC BY-NC-SA 4.0). The plug-in uses it only for statistics and
  tests, and includes none of the scores.
- Baysal, O., Gül, R., Şeftali, Y. C., Sindar, G., Yalçın, Z., Çolakoğlu Sarı, G. (2024). Introducing MakamNetz: a
  virtual guide to Turkish makam universe. SMC 2024, 361–366. Website: https://makamnetz-v1.vercel.app. Data:
  https://github.com/recepgul82/makamNetzData.
- Budak, M. A. (2024). 18. Yüzyıl Makam Tariflerinde Nim Perdeler (Half-pitches in 18th-century makam
  descriptions). *Eurasian Journal of Music and Dance* 24, 140–151. doi:10.31722/ejmd.1322899.
- Kanık, N., Doğrusöz Dişiaçık, N. (2023). Türk Musikisinde "Sabâ" Perdesinin Nazariye ve İcra Analizi: Tanburi
  Cemil Bey Örneği. *Yegah Müzikoloji Dergisi* 6(3), 481–510. doi:10.51576/ymd.1377063.
- Özçelik, H. O., İrden, S. (2025). Kantemiroğlu'nun Makam Anlayışı Bağlamında Segâh Makamının Tarihsel Süreci.
  *Konservatoryum–Conservatorium* 12(2), 873–891.
- Wright, O. (1988). Aspects of historical change in the Turkish classical repertoire. *Musica Asiatica* 5, 1–108.
- Wright, O. (1992, 2000). *Demetrius Cantemir: The Collection of Notations*, vols. 1–2. SOAS.
- Kantemiroğlu, *Kitâbu 'İlmi'l-Mûsikî 'alâ vechi'l-Hurûfât*, ed. Y. Tura (Yapı Kredi, 2001); Abdülbâki Nâsır Dede,
  *Tedkîk u Tahkîk*, ed. Y. Tura (Pan, 2006); Feldman, W. (1996). *Music of the Ottoman Court*, VWB.
- Signell, K. (1977). *Makam: Modal Practice in Turkish Art Music*. Asian Music Publications.
- Akkoç, C. (2002). Non-deterministic scales used in traditional Turkish music. *Journal of New Music Research* 31(4).
- makam-descriptor (2026), https://github.com/3cthulhu3/makam-descriptor (Apache-2.0), for comparison.
- W3C SMuFL, Arel-Ezgi-Uzdilek accidentals range (U+E440–U+E447).
