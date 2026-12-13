<h3 align="center"># Makam Tuning for MuseScore Studio</h3>

<h3 align="center"><a href="https://ackc92.github.io/makam-tuning-musescore/">https://ackc92.github.io/makam-tuning-musescore/</a></h3>

MuseScore doesn't play Turkish makam music in tune. It plays a koma flat as a quarter tone, the ordinary sharp and flat
as semitones, the büyük mücenneb at about half its size, and the signs of a custom key signature (donanım) not at all.

This plug-in fixes that by setting each note's tuning. It finds the makam of the open score, its composer's period and
the çeşni of each passage, then gives every note the pitch of its perde. Muse Sounds and MuseScore Basic both play it.

It knows 113 makams, each defined from İsmail Hakkı Özkan's book and checked against MakamNetz's çeşni data and the
pieces in SymbTr. It finds 66 of them from the notes alone. The other 47 are too close to another makam to be told apart
by their notes (Pesendîde and Rehâvî from Rast, Segâh Mâye from Segâh, the "… Bûselik" makams from the makam they
end), so it uses them when the score's title names them or when you choose them. If a piece is in a makam it doesn't
know (Karcığar Bûselik, Mâhurbeste…), it says so and tunes the notes as written, by the çeşnis its passages show.

## Install

It needs MuseScore Studio 4.4 or later. Both files are on the
[latest release](https://github.com/ACKC92/makam-tuning-musescore/releases/latest).

**With the installer (Windows 10 and 11)**

1. Download `Makam-Tuning-MuseScore-Setup.exe` and open it. If Windows says "Windows protected your PC", click
   More info, then Run anyway. The installer isn't signed with a paid certificate, so Windows doesn't recognise it.
2. Click Install. The installer finds MuseScore's plug-ins folder (the one set in Edit > Preferences > Folders, or
   `Documents\MuseScore4\Plugins`), asks you to close MuseScore if it's open, copies the plug-in there and switches it
   on. It speaks English or Turkish, whichever MuseScore is set to.
3. Open a score and choose Plugins > Playback > Makam Tuning.

To update, run the newer installer the same way.

**By hand (Windows, macOS, Linux)**

1. Download `makam-tuning.zip` and unzip it.
2. Copy the `makam-tuning` folder into MuseScore's plug-ins folder: `Documents/MuseScore4/Plugins`. The folder is set in
   MuseScore under Edit > Preferences > Folders.
3. In MuseScore, open Plugins > Manage plugins…, find Makam Tuning and press Enable.

## Use

Open a score and choose Plugins > Playback > Makam Tuning. The window tunes the score as soon as it opens, and says
what it did. Edit > Undo takes it back in one step. A score whose notes already have tunings (set by hand, or tuned
before) is left as it is until you press Apply. Untick "Tune as soon as this window opens" to always wait for Apply.

The window shows:

- **Makam**: found where the score names it with its form ("Rast Şarkı", "Hicaz Peşrevi", "Makam: Segâh"), otherwise
  from the notes. A makam's name alone in a title doesn't count, because titles are usually the opening words of the
  lyrics. When the notes can't decide,
  or the piece doesn't end on the makam's karar, the window says so. Pick the right makam and press Apply. "Another
  makam" tunes the notes as written, by their çeşnis. A title that says "Çârgâh" lets the notes choose between the
  classical Çârgâh and Yeni Çârgâh, the C-major Çârgâh that Arel-Ezgi-Uzdilek theory calls simply Çârgâh. When the
  composer is known, the makams of their period weigh a little more: a 20th-century şarkı is far likelier Mâhur than
  Sûz-i Dilârâ. When a score jumps back and ends at Fine (D.C. or D.S. al Fine), the plug-in takes Fine as the
  ending, not the last written note.
- **Period**: found from the composer's dates, by the middle of their working life (Dede Efendi, 1778–1846: Nâsır Dede
  and Hamparsum's time). Pick another if the piece is older or newer. It is the composer's period: the score you have
  may be a later version.
- **Tuning**: the pitches of the perdes. By default they follow today's measured practice. Tick "Use the period's own
  tuning" to follow the period instead (Dede Efendi: the 18th–19th century hypothesis).
  - **As masters play it (measured):** the moving perdes (segâh, eviç, nîm hicâz, dik kürdî...) at the pitches
    measured in recordings of 20th-century masters, çeşni by çeşni. Segâh is lower in Uşşak than in Rast.
  - **18th–19th century (hypothesis):** segâh and eviç held at one height in every makam, the other moving perdes as
    above. The sources of the time count segâh and eviç among the main (tam) perdes but give no heights, so this is a
    hypothesis: it takes away the low segâh of Uşşak, Hüseynî and Sabâ.
  - **Edvâr: Urmevî's 17 perdes (13th c.):** Safiyyüddîn Urmevî's 17 perdes in pure tuning, as the edvâr books teach.
  - **Arel-Ezgi-Uzdilek theory:** the 24 perdes in pure (Pythagorean) tuning, the same in every makam.
  - **53 equal commas:** each comma exactly 1/53 of an octave (the Holder koma), as notation programs count.
- **Seyir in this period**: how the makam's seyir was described at the time. The descriptions by Kantemiroğlu, Nâsır
  Dede, Hâşim Bey, Rauf Yekta, Özkan and Kutluğ come from MakamNetz.
- **Show the makam and its çeşnis**: the makam's dizi with the perdes of its çeşnis ("Uşşak tetrachord on dügâh and
  Bûselik pentachord on nevâ"), its seyir (çıkıcı, inici), and how each çeşni found in the piece is built
  ("Hicâz tetrachord: 5 + 12 + 5 commas (S A S), in 12 phrases").
- **Geçkis**: where the piece visits çeşnis outside the makam ("Nikriz on rast · bars 17–18"), marked when the
  period's seyir names them.
- Notes not on the makam's perdes, and written notes that play as another perde ("Written B♭ plays as segâh"), are
  listed with their bars.
- **Write çeşnis into the score** puts each phrase's çeşni above its last note as staff text ("Nevâ'da Bûselik" in
  Turkish, "Bûselik on nevâ" in English), leaving out a repeat of the one before. The texts have a colour of their own
  (#7a4bb0), so **Remove çeşni texts** removes exactly those. It adds only those texts, and Edit > Undo takes them
  back.
- **Convert to Western notation** rewrites the score (or the selection) with ordinary sharps and flats and no tuning,
  as an equal-tempered piano would play it: each perde goes to its nearest key. A custom key signature becomes the
  standard one with the same sharps and flats, or is hidden when there is none. **Back to makam notation** brings the
  signs, the donanım and the tuning back, even after the file is closed and opened again. On a score written with
  sharps and flats only, the same button reads **Convert to makam notation**: each note gets the AEU sign of the perde
  the plug-in reads, once a bar, and is tuned. **Back to Western notation** undoes it. Edit > Undo takes either back
  too.
- **More settings**:
  - how to read the signs (Turkish signs, or sharps and flats only);
  - the key signature (as written, or the makam's donanım, for scores with a custom key signature);
  - whether notes without a sign take the makam's descending perde on the way down (off unless you turn it on);
  - whether Turkish signs last to the end of the bar.

**Remove tuning** sets every note's tuning back to 0, so the score plays as MuseScore plays it.

## How the notation is read

| MuseScore sign | Read as |
|---|---|
| quarter-tone flat (reversed flat) | koma flat, 1 comma |
| quarter-tone sharp | koma sharp, 1 comma |
| flat with a slash | bakiye flat, 4 commas |
| ♭ | küçük mücenneb flat, 5 commas |
| flat with two slashes | büyük mücenneb flat, 8 commas |
| ♯ | bakiye sharp, 4 commas |
| sharp with a slash | küçük mücenneb sharp, 5 commas |
| sharp with two slashes | büyük mücenneb sharp, 8 commas |

- A score with Turkish signs, or with a custom key signature, is read exactly: no note is moved.
- A note without a sign under a custom key signature takes the makam's donanım (MuseScore plays none of a custom key
  signature's signs). A score without a custom key signature is read as written.
- A Turkish sign lasts to the end of its bar, as engravers write it. In scores imported from MusicXML that mark every
  altered note, an unmarked note is taken as written. The plug-in decides this staff by staff, and you can set it
  yourself under More settings.
- In a score written with sharps and flats only, each note goes to the nearest perde of the makam on the same note
  name (a B♭ in Uşşak is segâh).
- A transposing instrument's signs are read on its written notes.
- The karar keeps its written pitch (A = 440 Hz), and the other perdes are tuned from it.

## Without the window

`makam-tuning/makam-api.qml` lets another plug-in do what the window does, without opening it: find the makam, tune
the notes, write or remove the çeşni texts, and convert the notation to Western or makam notation and back. `makam-score.js` holds the work on the score that both share, so they
always give the same result. `run(operation, options, env)` in `makam-api.qml` describes the operations and options.

## The page

`docs/index.html` is the plug-in's page, for GitHub Pages (Settings > Pages > Deploy from a branch > `main`, `/docs`).
It says what the plug-in does and how to install it either way. Its download buttons point to the repository's latest
release: the installer first on Windows, the zip first elsewhere.

## Where the numbers come from

[docs/research.md](docs/research.md) explains every choice, with its sources:
- what MuseScore's source code does with Turkish signs;
- Arel-Ezgi-Uzdilek theory, with the corrections İsmail Hakkı Özkan draws from the masters' practice;
- the pitch measurements of Bozkurt, Yarman, Karaosmanoğlu and Akkoç (2009);
- the 18th-century sources on tam and nîm perdes;
- the period seyir from MakamNetz;
- how well the analysis works on the SymbTr collection.

## Tests

The analysis (`makam-tuning/makam-analysis.js`) is plain JavaScript and is tested with Node.

- `tests/evaluate-symbtr.mjs <SymbTr/txt> [style]` measures makam and perde recognition on SymbTr. Clone
  https://github.com/MTG/SymbTr first; it isn't included here.
- `tests/evaluate-new-makams.mjs <SymbTr/txt> [shipped|all-auto|none]` tests the makams with fewer than 12 SymbTr
  pieces one piece at a time, that piece left out of the makam's profile, and shows whether they take pieces from
  other makams. It is how the 47 makams found only by name were chosen.
- `tests/makam-usage.mjs <SymbTr/txt> <name>…` lists the perdes a SymbTr makam's pieces use.
- `tests/build-period-prior.mjs <SymbTr/txt>` counts each makam's development pieces by the composer's period
  (`MAKAM_PERIODS` in `makam-theory-data.js`).
- `tests/qml-harness/try_plugin.py` opens the plug-in's window outside MuseScore, with stand-ins for MuseScore's
  components, to try and picture it.
- `tests/bridge/api_test.py` checks that `makam-api.qml` does exactly what the window does: the same tuning note by
  note, the same çeşni texts, the same undo steps. `tests/bridge/scenarios.sh` runs the window itself through six
  scores and settings; `tests/bridge/make_scores.py` makes their stand-in scores.

The installer has its own tests (`go test ./...` in `installer/`), run by `installer/build.sh`.

## Making a release

1. Raise `version:` in `makam-tuning/makam-tuning.qml`.
2. Run `installer/build.sh` (Go 1.22+, Python 3 with Pillow, zip). It tests the installer and writes
   `installer/dist/Makam-Tuning-MuseScore-Setup.exe` and `installer/dist/makam-tuning.zip`.
3. Make a GitHub release and attach those two files under exactly those names: the page's download buttons point to
   `releases/latest/download/` with them.

The installer is written in Go with the standard library only and uses Windows' own dialogs. Its source is in
`installer/`.

## Credits

This plug-in's knowledge and inspiration come from the work below. Thank you all.

- This plug-in was designed with inspiration from **MakamNetz** (İTÜ Türk Musikisi Devlet Konservatuvarı, TÜBİTAK
  project 122K923), and each makam's seyir in each period comes from MakamNetz. Many thanks to Prof. Dr.
  Ozan Baysal, Asst. Prof. Dr. Recep Gül, Prof. Dr. Gözde Çolakoğlu Sarı, Yusuf Can Şeftali, Gümrah Sindar and Zülfü
  Yalçın for their work. Please cite: Baysal, O., Gül, R., Şeftali, Y. C., Sindar, G., Yalçın, Z., Çolakoğlu Sarı, G.
  (2024). Introducing MakamNetz: A Virtual Guide to Turkish Makam Universe. *Proceedings of the Sound and Music
  Computing Conference (SMC 2024)*, 361–366. Website: https://makamnetz-v1.vercel.app, code:
  https://github.com/ProjectMakamNetz/makamnetz-v1, data: https://github.com/recepgul82/makamNetzData.
- The measured pitches are from Bozkurt, B., Yarman, O., Karaosmanoğlu, M. K., Akkoç, C. (2009), *Journal of New Music
  Research* 38(1), 45–70, https://doi.org/10.1080/09298210903147673, as tabled by Yarman and Karaosmanoğlu (2014).
- The makam profiles are statistics computed from **SymbTr** (Assoc. Prof. Dr. Mustafa Kemal Karaosmanoğlu, CC BY-NC-SA
  4.0; https://compmusic.upf.edu/node/140, https://github.com/MTG/SymbTr). The plug-in includes none of the scores.
- Every makam was checked against MakamNetz's çeşni data (the `makamNetzData` repository of Asst. Prof. Dr. Recep Gül).
- The theory is Arel-Ezgi-Uzdilek's, with the corrections İsmail Hakkı Özkan draws from the masters' practice in
  *Türk Mûsikîsi Nazariyatı ve Usûlleri: Kudüm Velveleleri* (Ötüken Neşriyat).
- The periods draw on studies of the historical sources: M. A. Budak (2024) on the nîm perdes in 18th-century makam
  descriptions, N. Kanık and N. Doğrusöz Dişiaçık (2023) on the sabâ perde, H. O. Özçelik and S. İrden (2025) on Segâh
  in Kantemiroğlu, and O. Wright's work on Kantemiroğlu's collection.
- How MuseScore plays Turkish signs was read from MuseScore Studio's own source code.

## License

MIT, see [LICENSE](LICENSE). MuseScore is a trademark of Muse Group. This plug-in is not made by Muse Group.
