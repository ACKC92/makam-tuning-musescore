package main

import (
	"encoding/json"
	"errors"
	"os"
	"path/filepath"
	"reflect"
	"strings"
	"testing"
)

func TestQtIniValue(t *testing.T) {
	cases := map[string]string{
		`D:/Music/MuseScore Plugins`:       `D:/Music/MuseScore Plugins`,
		`"D:/Music, Choir/Plugins"`:        `D:/Music, Choir/Plugins`,
		`C:\\Users\\Ayse\\Plugins`:         `C:\Users\Ayse\Plugins`,
		`C:/Users/Ahmet \x15f\x31/Plugins`: `C:/Users/Ahmet ş1/Plugins`, // (Qt escapes a hex digit straight after \x too)
		`C:/Users/Çağrı/Plugins`:           `C:/Users/Çağrı/Plugins`,
		`C:/M\xd83c\xdfb5/Plugins`:         "C:/M\U0001F3B5/Plugins",
		`@@Plugins`:                        `@Plugins`,
		`@Invalid()`:                       ``,
		`@String(D:/Plugins)`:              `D:/Plugins`,
		`  D:/Plugins  `:                   `D:/Plugins`,
		`D:/A, D:/B`:                       `D:/A`,
		`"C:/Users/x/\"q\"/Plugins"`:       `C:/Users/x/"q"/Plugins`,
		`C:/Users/x/\101Plugins`:           `C:/Users/x/APlugins`,
	}
	for in, want := range cases {
		if got := qtIniValue(in); got != want {
			t.Errorf("qtIniValue(%q) = %q, want %q", in, got, want)
		}
	}
}

func testEnv(t *testing.T) Env {
	base := t.TempDir()
	e := Env{
		RoamingAppData: filepath.Join(base, "Roaming"),
		LocalAppData:   filepath.Join(base, "Local"),
		Documents:      filepath.Join(base, "Documents"),
	}
	for _, d := range []string{e.RoamingAppData, e.LocalAppData, e.Documents} {
		must(t, os.MkdirAll(d, 0o755))
	}
	return e
}

func must(t *testing.T, err error) {
	t.Helper()
	if err != nil {
		t.Fatal(err)
	}
}

func writeSettings(t *testing.T, e Env, text string) {
	must(t, os.MkdirAll(filepath.Dir(e.settingsFile()), 0o755))
	must(t, os.WriteFile(e.settingsFile(), []byte(text), 0o644))
}

func TestFindTargetDefault(t *testing.T) {
	e := testEnv(t)
	tg, err := FindTarget(e)
	must(t, err)
	if tg.Custom || tg.Seen || tg.Update {
		t.Fatalf("fresh computer: %+v", tg)
	}
	if want := filepath.ToSlash(e.Documents) + "/MuseScore4/Plugins"; tg.Root != want {
		t.Fatalf("root %q, want %q", tg.Root, want)
	}
	if want := filepath.Join(e.Documents, "MuseScore4", "Plugins", "makam-tuning"); tg.Dir != want {
		t.Fatalf("dir %q, want %q", tg.Dir, want)
	}
	must(t, os.MkdirAll(filepath.Join(e.Documents, "MuseScore4"), 0o755))
	tg, _ = FindTarget(e)
	if !tg.Seen {
		t.Fatal("MuseScore's Documents folder exists: should count as seen")
	}
}

func TestFindTargetCustom(t *testing.T) {
	e := testEnv(t)
	custom := filepath.Join(t.TempDir(), "My Plugins")
	writeSettings(t, e, "\xEF\xBB\xBF[ui]\r\npaths\\myPlugins=/wrong\r\n\r\n[application]\r\nhasCompletedFirstLaunchSetup=true\r\npaths\\myPlugins="+
		filepath.ToSlash(custom)+"\r\npaths\\myScores=/scores\r\n")
	tg, err := FindTarget(e)
	must(t, err)
	if !tg.Custom || !tg.Seen || tg.Root != filepath.ToSlash(custom) || tg.Dir != filepath.Join(custom, "makam-tuning") {
		t.Fatalf("custom folder: %+v", tg)
	}
	// The setting there but empty (or "invalid"): MuseScore loads no plug-ins of the person's own, so say so.
	for _, v := range []string{"", "@Invalid()", `""`} {
		writeSettings(t, e, "[application]\npaths\\myPlugins="+v+"\n")
		if _, err := FindTarget(e); !errors.Is(err, ErrNoPluginsFolder) {
			t.Fatalf("empty setting %q: %v", v, err)
		}
	}
	// Only in another section: the default.
	writeSettings(t, e, "[ui]\npaths\\myPlugins=/elsewhere\n")
	tg, _ = FindTarget(e)
	if tg.Custom {
		t.Fatalf("other section's setting taken: %+v", tg)
	}
}

// A folder at a drive's root, or with a slash at its end, gives a proper folder inside it.
func TestFolderEndings(t *testing.T) {
	e := testEnv(t)
	dir := t.TempDir()
	writeSettings(t, e, "[application]\npaths\\myPlugins="+filepath.ToSlash(dir)+"/\n")
	tg, err := FindTarget(e)
	must(t, err)
	if tg.Dir != filepath.Join(dir, "makam-tuning") {
		t.Fatalf("dir %q", tg.Dir)
	}
}

// The ids MuseScore 4.7 makes: the .qml's path in UTF-16, cut by the folder's length in UTF-8 bytes.
func TestPluginURI(t *testing.T) {
	cases := map[string]string{
		"C:/Users/ayse/Documents/MuseScore4/Plugins":                      "musescore://extensions/v1/makam-tuning/makam-tuning.qml",
		"C:/Users/Çağrı/Documents/MuseScore4/Plugins":                     "musescore://extensions/v1kam-tuning/makam-tuning.qml",
		"C:/Users/ayse/OneDrive - Şirket Adı/Belgeler/MuseScore4/Plugins": "musescore://extensions/v1akam-tuning/makam-tuning.qml",
		"D:/Müzik/Eklentiler":                                             "musescore://extensions/v1makam-tuning/makam-tuning.qml",
		"D:/Plugins/":                                                     "musescore://extensions/v1makam-tuning/makam-tuning.qml",
		`D:\Plugins`:                                                      "musescore://extensions/v1/makam-tuning/makam-tuning.qml",
		"D:/":                                                             "musescore://extensions/v1makam-tuning/makam-tuning.qml",
		"D:/ŞŞ":                                                           "musescore://extensions/v1akam-tuning/makam-tuning.qml",
	}
	for root, want := range cases {
		if got, ok := pluginURI(root); !ok || got != want {
			t.Errorf("pluginURI(%q) = %q, %v; want %q", root, got, ok, want)
		}
	}
	// So many non-ASCII letters that MuseScore's cut goes past the end: not switched on by the installer.
	if _, ok := pluginURI("D:/" + strings.Repeat("ş", 40)); ok {
		t.Error("cut past the end should give no id")
	}
}

func TestInstallErrorsReadable(t *testing.T) {
	e := testEnv(t)
	blocker := filepath.Join(t.TempDir(), "file")
	must(t, os.WriteFile(blocker, []byte("x"), 0o644))
	writeSettings(t, e, "[application]\npaths\\myPlugins="+filepath.ToSlash(blocker)+"\n")
	tg, err := FindTarget(e)
	must(t, err)
	err = Install(tg)
	if err == nil {
		t.Fatal("installing under a file should fail")
	}
	msg := err.Error()
	if strings.Count(msg, tg.Dir) != 1 || strings.Contains(msg, "mkdir") || !strings.Contains(msg, "Preferences > Folders") {
		t.Fatalf("message: %q", msg)
	}
}

func TestInstallAndUpdate(t *testing.T) {
	e := testEnv(t)
	tg, _ := FindTarget(e)
	must(t, Install(tg))
	for _, f := range pluginFiles {
		want, _ := payload.ReadFile("payload/" + f)
		got, err := os.ReadFile(filepath.Join(tg.Dir, f))
		if err != nil || string(got) != string(want) || len(want) == 0 {
			t.Fatalf("%s not installed as it should be (%v)", f, err)
		}
	}
	// An older copy is replaced, and nothing is left beside it.
	must(t, os.WriteFile(filepath.Join(tg.Dir, "makam-tuning.qml"), []byte("old"), 0o644))
	tg, _ = FindTarget(e)
	if !tg.Update {
		t.Fatal("should be an update")
	}
	must(t, Install(tg))
	got, _ := os.ReadFile(filepath.Join(tg.Dir, "makam-tuning.qml"))
	if string(got) == "old" {
		t.Fatal("not updated")
	}
	names, _ := os.ReadDir(tg.Dir)
	if len(names) != len(pluginFiles) {
		t.Fatalf("%d files in the folder, want %d", len(names), len(pluginFiles))
	}
}

func readConfig(t *testing.T, e Env) []map[string]any {
	data, err := os.ReadFile(e.configFile())
	must(t, err)
	var list []map[string]any
	must(t, json.Unmarshal(data, &list))
	return list
}

const ourURI = "musescore://extensions/v1/makam-tuning/makam-tuning.qml"

func on() []any { return []any{map[string]any{"code": "main", "exec_point": "manually"}} }

func TestEnableNewList(t *testing.T) {
	e := testEnv(t)
	tg, _ := FindTarget(e)
	if ok, why := Enable(e, tg); !ok {
		t.Fatal(why)
	}
	list := readConfig(t, e)
	if len(list) != 1 || list[0]["uri"] != ourURI || !reflect.DeepEqual(list[0]["actions"], on()) {
		t.Fatalf("config: %v", list)
	}
	if _, err := os.Stat(e.configFile() + ".makam-tuning-new"); err == nil {
		t.Fatal("temporary file left behind")
	}
}

func TestEnableKeepsTheRest(t *testing.T) {
	e := testEnv(t)
	tg, _ := FindTarget(e)
	must(t, os.MkdirAll(filepath.Dir(e.configFile()), 0o755))
	before := `[
    {"actions": [{"code": "main", "exec_point": "manually"}], "uri": "musescore://extensions/colornotes"},
    {"actions": [{"code": "main", "exec_point": "disabled"}], "uri": "` + ourURI + `", "extra": 7},
    {"actions": [{"code": "main", "exec_point": "disabled"}], "uri": "musescore://extensions/v1/other/other.qml"}
]`
	must(t, os.WriteFile(e.configFile(), []byte(before), 0o644))
	if ok, why := Enable(e, tg); !ok {
		t.Fatal(why)
	}
	list := readConfig(t, e)
	if len(list) != 3 {
		t.Fatalf("config: %v", list)
	}
	if !reflect.DeepEqual(list[1]["actions"], on()) || list[1]["extra"] != 7.0 {
		t.Fatalf("ours: %v", list[1])
	}
	if list[0]["uri"] != "musescore://extensions/colornotes" || list[2]["actions"].([]any)[0].(map[string]any)["exec_point"] != "disabled" {
		t.Fatalf("others changed: %v", list)
	}
}

func TestEnableLeftToThePerson(t *testing.T) {
	// An unreadable list is left as it is.
	e := testEnv(t)
	tg, _ := FindTarget(e)
	must(t, os.MkdirAll(filepath.Dir(e.configFile()), 0o755))
	must(t, os.WriteFile(e.configFile(), []byte("{not json"), 0o644))
	if ok, _ := Enable(e, tg); ok {
		t.Fatal("broken list: should be left to the person")
	}
	if b, _ := os.ReadFile(e.configFile()); string(b) != "{not json" {
		t.Fatal("broken list was changed")
	}
	// MuseScore's older list there and no new one: no new one is made.
	e = testEnv(t)
	must(t, os.MkdirAll(filepath.Dir(e.oldConfigFile()), 0o755))
	must(t, os.WriteFile(e.oldConfigFile(), []byte("[]"), 0o644))
	if ok, _ := Enable(e, tg); ok {
		t.Fatal("older list there: should be left to the person")
	}
	if _, err := os.Stat(e.configFile()); err == nil {
		t.Fatal("config.json made while the older list is there")
	}
}

// A folder with Turkish letters in it: the id written is the one MuseScore will look for.
func TestEnableNonASCIIFolder(t *testing.T) {
	e := testEnv(t)
	dir := filepath.Join(t.TempDir(), "Müzik Çalışma")
	writeSettings(t, e, "[application]\npaths\\myPlugins="+filepath.ToSlash(dir)+"\n")
	tg, err := FindTarget(e)
	must(t, err)
	if ok, why := Enable(e, tg); !ok {
		t.Fatal(why)
	}
	want, _ := pluginURI(filepath.ToSlash(dir))
	list := readConfig(t, e)
	if len(list) != 1 || list[0]["uri"] != want || want == ourURI {
		t.Fatalf("config: %v (want %q)", list, want)
	}
}

// The plug-in's files, as build.sh packs them.
var pluginFiles = []string{"makam-tuning.qml", "makam-analysis.js", "makam-theory-data.js", "makam-score.js", "makam-api.qml",
	"period-seyir-makamnetz.json", "makam-tuning.png"}

// The plug-in in the installer is the one in the plug-in's folder, every file of it.
func TestPayloadMatchesPlugin(t *testing.T) {
	inFolder, err := os.ReadDir(filepath.Join("..", "makam-tuning"))
	if err != nil {
		t.Skip("plug-in folder not beside the installer")
	}
	inPayload, _ := payload.ReadDir("payload")
	if len(inFolder) != len(inPayload) || len(inPayload) != len(pluginFiles) {
		t.Fatalf("%d files in makam-tuning/, %d in the payload, %d expected: run build.sh", len(inFolder), len(inPayload), len(pluginFiles))
	}
	for _, f := range pluginFiles {
		want, err := os.ReadFile(filepath.Join("..", "makam-tuning", f))
		if err != nil {
			t.Fatalf("makam-tuning/%s: %v", f, err)
		}
		got, _ := payload.ReadFile("payload/" + f)
		if string(got) != string(want) {
			t.Fatalf("payload/%s differs from makam-tuning/%s: run build.sh", f, f)
		}
	}
}

// The language: MuseScore's own setting first, Windows' when MuseScore follows the system or has none.
func TestChooseWords(t *testing.T) {
	cases := []struct {
		ini    string
		winTR  bool
		wantTR bool
	}{
		{"", false, false},
		{"", true, true},
		{"[General]\nlanguage=system\n", true, true},
		{"[General]\nlanguage=system\n", false, false},
		{"[General]\r\nlanguage=tr\r\n[application]\r\npaths\\myPlugins=D:/P\r\n", false, true},
		{"language=tr_TR\n", false, true},
		{"[General]\nlanguage=en_GB\n", true, false},
		{"[ui]\nlanguage=tr\n", false, false},
		{"\xEF\xBB\xBF[General]\nlanguage=\"tr\"\n", false, true},
	}
	for _, c := range cases {
		e := testEnv(t)
		if c.ini != "" {
			writeSettings(t, e, c.ini)
		}
		got := ChooseWords(e, c.winTR)
		if (got.Title == Turkish.Title) != c.wantTR {
			t.Errorf("ini %q, Windows Turkish %v: got %q", c.ini, c.winTR, got.Title)
		}
	}
}

// Both languages have every word; the Turkish ones say "plug-in" (never "eklenti") outside MuseScore's own labels.
func TestWordsComplete(t *testing.T) {
	for _, w := range []Words{English, Turkish} {
		v := reflect.ValueOf(w)
		for i := 0; i < v.NumField(); i++ {
			if strings.TrimSpace(v.Field(i).String()) == "" {
				t.Errorf("%s: %s is empty", w.Title, v.Type().Field(i).Name)
			}
		}
	}
	if !strings.Contains(Turkish.IntoFolder, "%s") || !strings.Contains(English.IntoFolder, "%s") {
		t.Error("IntoFolder needs a place for the folder (a Printf verb)")
	}
	for _, s := range []string{Turkish.InstallHead, Turkish.FailHead, Turkish.CantSave, Turkish.ChooseOther} {
		if strings.Contains(strings.ToLower(s), "eklenti ") || !strings.Contains(s, "lug-in") {
			t.Errorf("Turkish word: %q", s)
		}
	}
}

// An error shown in Turkish names MuseScore's Turkish menus.
func TestInstallErrorTurkish(t *testing.T) {
	W = Turkish
	defer func() { W = English }()
	e := testEnv(t)
	blocker := filepath.Join(t.TempDir(), "file")
	must(t, os.WriteFile(blocker, []byte("x"), 0o644))
	writeSettings(t, e, "[application]\npaths\\myPlugins="+filepath.ToSlash(blocker)+"\n")
	tg, _ := FindTarget(e)
	err := Install(tg)
	if err == nil || !strings.Contains(err.Error(), "Düzen > Tercihler > Klasörler") || !strings.HasPrefix(err.Error(), Turkish.CantCreate) {
		t.Fatalf("message: %v", err)
	}
}
