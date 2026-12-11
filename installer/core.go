// Makam Tuning for MuseScore: puts the Makam Tuning plug-in where MuseScore Studio 4 looks for plug-ins, and switches it on.
//
// Where MuseScore 4 keeps things (from its 4.7 source):
//   - its settings: %APPDATA%\MuseScore\MuseScore4.ini (Qt's INI format). If the plug-ins folder was changed in
//     Preferences > Folders > Plugins, it is under [application] as paths\myPlugins.
//   - otherwise the plug-ins folder is Documents\MuseScore4\Plugins (Documents as Windows has it, OneDrive included).
//   - its language: [General] language, a code such as "tr" or "system" (Windows' own language).
//   - which plug-ins are switched on: %LOCALAPPDATA%\MuseScore\MuseScore4\extensions\config.json, an array of
//     {"uri": …, "actions": [{"code": "main", "exec_point": "manually" | "disabled"}]}. A plug-in with no entry is off.
//     A plug-in's uri is "musescore://extensions/v1" + its .qml path after the plug-ins folder, in lower case
//     (cut by the folder's length in bytes, so a folder with Turkish letters shifts it: see pluginURI).
//     Before 4.4 the same was kept in …\MuseScore4\plug-ins\plug-ins.json; MuseScore reads that only while config.json
//     doesn't exist, so config.json isn't made here when that older file is there (it would cut that reading short).
package main

import (
	"bytes"
	"embed"
	"encoding/json"
	"errors"
	"fmt"
	"io/fs"
	"os"
	"path/filepath"
	"strconv"
	"strings"
	"unicode/utf16"
	"unicode/utf8"
)

const (
	pluginFolder = "makam-tuning"
	pluginQML    = "makam-tuning.qml"
	museExe      = "MuseScore4.exe"
)

//go:embed payload
var payload embed.FS

// The folders the paths start from, as Windows gives them.
type Env struct {
	RoamingAppData string // %APPDATA%
	LocalAppData   string // %LOCALAPPDATA%
	Documents      string
}

func (e Env) settingsFile() string {
	return filepath.Join(e.RoamingAppData, "MuseScore", "MuseScore4.ini")
}
func (e Env) appData() string    { return filepath.Join(e.LocalAppData, "MuseScore", "MuseScore4") }
func (e Env) configFile() string { return filepath.Join(e.appData(), "extensions", "config.json") }
func (e Env) oldConfigFile() string {
	return filepath.Join(e.appData(), "plugins", "plugins.json")
}

// Where the plug-in goes.
type Target struct {
	Root   string // the plug-ins folder as MuseScore has it (its plug-in ids are made from it)
	Dir    string // the plug-in's own folder inside it
	Custom bool   // the plug-ins folder was changed in MuseScore's Preferences
	Seen   bool   // MuseScore 4 has been opened on this computer (its settings or its Documents folder exist)
	Update bool   // the plug-in is there already
}

// The plug-ins folder setting is there but empty (cleared in Preferences): MuseScore then loads none of the
// person's own plug-ins, wherever they are.
var ErrNoPluginsFolder = errors.New("MuseScore has no plug-ins folder set")

func FindTarget(e Env) (Target, error) {
	var t Target
	root, state, err := pluginsFolderSetting(e.settingsFile())
	if err != nil {
		return t, err
	}
	switch state {
	case folderSet:
		t.Root, t.Custom = root, true
	case folderEmpty:
		return t, ErrNoPluginsFolder
	default:
		// (As MuseScore builds it: Documents with forward slashes. Its plug-in ids are counted from its length.)
		t.Root = filepath.ToSlash(e.Documents) + "/MuseScore4/Plugins"
	}
	t.Dir = filepath.Join(filepath.FromSlash(t.Root), pluginFolder)
	t.Seen = exists(e.settingsFile()) || exists(filepath.Join(e.Documents, "MuseScore4"))
	t.Update = exists(filepath.Join(t.Dir, pluginQML))
	return t, nil
}

const (
	folderNotSet = iota // MuseScore uses Documents\MuseScore4\Plugins
	folderSet           // a folder chosen in Preferences > Folders
	folderEmpty         // the setting there, but empty
)

// The plug-ins folder setting in MuseScore's settings ([application] paths\myPlugins), exactly as MuseScore reads it.
func pluginsFolderSetting(settings string) (string, int, error) {
	data, err := os.ReadFile(settings)
	if errors.Is(err, fs.ErrNotExist) {
		return "", folderNotSet, nil
	}
	if err != nil {
		return "", 0, fmt.Errorf("%s\n%s\n\n%s", W.CantReadSettings, settings, reason(err))
	}
	data = bytes.TrimPrefix(data, []byte("\xEF\xBB\xBF"))
	section := ""
	for _, line := range strings.Split(strings.ReplaceAll(string(data), "\r\n", "\n"), "\n") {
		line = strings.TrimSpace(line)
		if line == "" || line[0] == ';' || line[0] == '#' {
			continue
		}
		if line[0] == '[' && strings.HasSuffix(line, "]") {
			section = line[1 : len(line)-1]
			continue
		}
		k, v, ok := strings.Cut(line, "=")
		if !ok || !strings.EqualFold(section, "application") {
			continue
		}
		k = strings.ReplaceAll(strings.TrimSpace(k), "/", `\`)
		if strings.EqualFold(k, `paths\myPlugins`) {
			if p := qtIniValue(v); p != "" {
				return p, folderSet, nil
			}
			return "", folderEmpty, nil
		}
	}
	return "", folderNotSet, nil
}

// One value as Qt writes it in an INI file: maybe in quotes, with backslash escapes (\\, \", \xHHHH, \ooo…);
// "@@…" for a text starting with @, and "@Invalid()" for nothing. Non-ASCII text comes as UTF-8 or as \x escapes.
func qtIniValue(raw string) string {
	s := strings.TrimSpace(raw)
	if s == "@Invalid()" {
		return ""
	}
	if strings.HasPrefix(s, "@String(") && strings.HasSuffix(s, ")") {
		s = s[len("@String(") : len(s)-1]
	}
	var b strings.Builder
	var high rune // (a \x escape is a UTF-16 unit: the first half of a pair waits for its second)
	put := func(r rune) {
		if high != 0 {
			if utf16.IsSurrogate(r) && r >= 0xDC00 {
				b.WriteRune(utf16.DecodeRune(high, r))
				high = 0
				return
			}
			b.WriteRune(utf8.RuneError)
			high = 0
		}
		if r >= 0xD800 && r < 0xDC00 {
			high = r
			return
		}
		b.WriteRune(r)
	}
	controls := map[byte]rune{'a': '\a', 'b': '\b', 'f': '\f', 'n': '\n', 'r': '\r', 't': '\t', 'v': '\v'}
	quoted := false
	for i := 0; i < len(s); {
		c := s[i]
		switch {
		case c == '"':
			quoted = !quoted
			i++
		case c == ',' && !quoted:
			// (A list: a folder is one text, so only its first item.)
			i = len(s)
		case c == '\\' && i+1 < len(s):
			n := s[i+1]
			switch {
			case n == 'x':
				j := i + 2
				for j < len(s) && isHex(s[j]) {
					j++
				}
				if v, err := strconv.ParseUint(s[i+2:j], 16, 32); err == nil && j > i+2 {
					put(rune(v))
				}
				i = j
			case n >= '0' && n <= '7':
				j := i + 1
				for j < len(s) && j < i+4 && s[j] >= '0' && s[j] <= '7' {
					j++
				}
				v, _ := strconv.ParseUint(s[i+1:j], 8, 32)
				put(rune(v))
				i = j
			case controls[n] != 0:
				put(controls[n])
				i += 2
			default:
				put(rune(n))
				i += 2
			}
		default:
			r, size := utf8.DecodeRuneInString(s[i:])
			put(r)
			i += size
		}
	}
	if high != 0 {
		b.WriteRune(utf8.RuneError)
	}
	out := b.String()
	if strings.HasPrefix(out, "@@") {
		out = out[1:]
	}
	return out
}

func isHex(c byte) bool {
	return (c >= '0' && c <= '9') || (c >= 'a' && c <= 'f') || (c >= 'A' && c <= 'F')
}

// The plug-in's files into its folder; each written next to itself first, then put in place.
func Install(t Target) error {
	problem := func(what string, err error) error {
		msg := what + "\n" + t.Dir + "\n\n" + reason(err)
		if t.Custom {
			msg += "\n\n" + W.ChooseOther
		}
		return errors.New(msg)
	}
	if err := os.MkdirAll(t.Dir, 0o755); err != nil {
		return problem(W.CantCreate, err)
	}
	entries, err := payload.ReadDir("payload")
	if err != nil {
		return err
	}
	for _, en := range entries {
		data, err := payload.ReadFile("payload/" + en.Name())
		if err != nil {
			return err
		}
		if err := writeFile(filepath.Join(t.Dir, en.Name()), data); err != nil {
			return problem(W.CantSave, err)
		}
	}
	return nil
}

// Windows' own sentence for what went wrong, without Go's "open …:" in front of it.
func reason(err error) string {
	var pe *fs.PathError
	var le *os.LinkError
	switch {
	case errors.As(err, &pe):
		err = pe.Err
	case errors.As(err, &le):
		err = le.Err
	}
	s := strings.TrimSpace(err.Error())
	if s == "" {
		return ""
	}
	s = strings.ToUpper(s[:1]) + s[1:]
	if !strings.HasSuffix(s, ".") {
		s += "."
	}
	return s
}

// The plug-in's id, made exactly as MuseScore makes it: "musescore://extensions/v1" + the .qml's path with the first
// n UTF-16 units cut off, where n is the plug-ins folder's length in UTF-8 bytes (MuseScore 4.7,
// ExtPluginsLoader::makeUri). A folder with non-ASCII letters in it gives an id with letters missing, and that is
// the id MuseScore looks for. false when the cut would go past the end.
func pluginURI(root string) (string, bool) {
	p := strings.ReplaceAll(root, `\`, "/")
	if !strings.HasSuffix(p, "/") {
		p += "/"
	}
	p += pluginFolder + "/" + pluginQML
	u := utf16.Encode([]rune(p))
	n := len(root)
	if n > len(u) {
		return "", false
	}
	return "musescore://extensions/v1" + strings.ToLower(string(utf16.Decode(u[n:]))), true
}

// Switches the plug-in on in MuseScore's list. false, with the reason, when it's better left to the person
// (Plugins > Manage plug-ins… > Enable).
func Enable(e Env, t Target) (bool, string) {
	uri, ok := pluginURI(t.Root)
	if !ok {
		return false, "the plug-in's id couldn't be worked out"
	}
	cfg := e.configFile()
	var list []any
	data, err := os.ReadFile(cfg)
	switch {
	case errors.Is(err, fs.ErrNotExist):
		if exists(e.oldConfigFile()) {
			return false, "MuseScore still has its older plug-in list"
		}
	case err != nil:
		return false, "MuseScore's plug-in list couldn't be read"
	default:
		dec := json.NewDecoder(bytes.NewReader(bytes.TrimPrefix(data, []byte("\xEF\xBB\xBF"))))
		dec.UseNumber()
		if len(bytes.TrimSpace(data)) > 0 {
			if err := dec.Decode(&list); err != nil {
				return false, "MuseScore's plug-in list couldn't be read"
			}
		}
	}
	on := []any{map[string]any{"code": "main", "exec_point": "manually"}}
	found := false
	for _, it := range list {
		if m, ok := it.(map[string]any); ok && m["uri"] == uri {
			m["actions"] = on
			found = true
		}
	}
	if !found {
		list = append(list, map[string]any{"uri": uri, "actions": on})
	}
	var buf bytes.Buffer
	enc := json.NewEncoder(&buf)
	enc.SetEscapeHTML(false)
	enc.SetIndent("", "    ")
	if err := enc.Encode(list); err != nil {
		return false, "MuseScore's plug-in list couldn't be written"
	}
	if err := os.MkdirAll(filepath.Dir(cfg), 0o755); err != nil {
		return false, "MuseScore's plug-in list couldn't be written"
	}
	if err := writeFile(cfg, buf.Bytes()); err != nil {
		return false, "MuseScore's plug-in list couldn't be written"
	}
	return true, ""
}

func writeFile(path string, data []byte) error {
	tmp := path + ".makam-tuning-new"
	err := os.WriteFile(tmp, data, 0o644)
	if err == nil {
		err = os.Rename(tmp, path)
	}
	if err != nil {
		os.Remove(tmp)
	}
	return err
}

func exists(p string) bool {
	_, err := os.Stat(p)
	return err == nil
}
