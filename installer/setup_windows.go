//go:build windows && amd64

// The Windows side: the folders and language Windows gives, whether MuseScore is open, and the dialogs.
package main

import (
	"encoding/binary"
	"errors"
	"fmt"
	"runtime"
	"strings"
	"syscall"
	"unsafe"
)

var (
	kernel32 = syscall.NewLazyDLL("kernel32.dll")
	shell32  = syscall.NewLazyDLL("shell32.dll")
	ole32    = syscall.NewLazyDLL("ole32.dll")
	comctl32 = syscall.NewLazyDLL("comctl32.dll")
	user32   = syscall.NewLazyDLL("user32.dll")

	setDefaultDllDirectories = kernel32.NewProc("SetDefaultDllDirectories")
	getModuleHandle          = kernel32.NewProc("GetModuleHandleW")
	shGetKnownFolderPath     = shell32.NewProc("SHGetKnownFolderPath")
	coTaskMemFree            = ole32.NewProc("CoTaskMemFree")
	taskDialogIndirect       = comctl32.NewProc("TaskDialogIndirect")
	messageBox               = user32.NewProc("MessageBoxW")
	getUserDefaultUILanguage = kernel32.NewProc("GetUserDefaultUILanguage")
)

var (
	folderRoamingAppData = syscall.GUID{Data1: 0x3EB685DB, Data2: 0x65F9, Data3: 0x4CF6, Data4: [8]byte{0xA0, 0x3A, 0xE3, 0xEF, 0x65, 0x72, 0x9F, 0x3D}}
	folderLocalAppData   = syscall.GUID{Data1: 0xF1B32785, Data2: 0x6FBA, Data3: 0x4FCF, Data4: [8]byte{0x9D, 0x55, 0x7B, 0x8E, 0x7F, 0x15, 0x70, 0x91}}
	folderDocuments      = syscall.GUID{Data1: 0xFDD39AD0, Data2: 0x238F, Data3: 0x46AF, Data4: [8]byte{0xAD, 0xB4, 0x6C, 0x85, 0x48, 0x03, 0x69, 0xC7}}
)

const (
	idPrimary = 100
	idEnglish = 101
	idTurkish = 102
	idCancel  = 2 // IDCANCEL: also what Esc and the window's × give

	iconApp     = 1      // the exe's own icon (resource 1): the plug-in's 53-comma circle
	iconWarning = 0xFFFF // TD_WARNING_ICON
	iconError   = 0xFFFE // TD_ERROR_ICON
)

func main() {
	// DLLs only from System32, never from the folder the installer was downloaded to.
	setDefaultDllDirectories.Call(0x00000800) // LOAD_LIBRARY_SEARCH_SYSTEM32

	trWindows := windowsTurkish()
	if trWindows {
		W = Turkish
	}
	env, err := windowsEnv()
	if err != nil {
		fail(err)
		return
	}
	W = ChooseWords(env, trWindows)
	// The language, chosen by the person; the one MuseScore (or Windows) uses is already selected.
	def := int32(idEnglish)
	if W.Title == Turkish.Title {
		def = idTurkish
	}
	switch dialogWith(iconApp, LanguageHead, LanguageBody, []button{{idEnglish, "English"}, {idTurkish, "Türkçe"}}, def) {
	case idEnglish:
		W = English
	case idTurkish:
		W = Turkish
	default:
		return
	}
	t, err := FindTarget(env)
	if errors.Is(err, ErrNoPluginsFolder) {
		dialog(iconWarning, W.NoFolderHead, W.NoFolderBody, []button{{idCancel, W.Close}})
		return
	}
	if err != nil {
		fail(err)
		return
	}

	heading, verb, done := W.InstallHead, W.InstallVerb, W.InstalledHead
	if t.Update {
		heading, verb, done = W.UpdateHead, W.UpdateVerb, W.UpdatedHead
	}
	body := fmt.Sprintf(W.IntoFolder, t.Dir)
	if t.Custom {
		body += "\n" + W.FromSettings
	} else {
		body += "\n" + W.FromDefault
	}
	if !t.Seen {
		body += "\n\n" + W.NotOpenedYet
	}
	if dialog(iconApp, heading, body, []button{{idPrimary, verb}, {idCancel, W.Cancel}}) != idPrimary {
		return
	}
	// (MuseScore reads its plugins, and which are on, when it starts; and writes that list back while it runs.)
	for museScoreOpen() {
		if dialog(iconWarning, W.OpenHead, W.OpenBody, []button{{idPrimary, W.TryAgain}, {idCancel, W.Cancel}}) != idPrimary {
			return
		}
	}
	if err := Install(t); err != nil {
		fail(err)
		return
	}
	if on, _ := Enable(env, t); on {
		body = W.OnBody
	} else {
		body = W.EnableBody
	}
	dialog(iconApp, done, body, []button{{idCancel, W.Close}})
}

func fail(err error) {
	dialog(iconError, W.FailHead, err.Error(), []button{{idCancel, W.Close}})
}

// Windows' own display language is Turkish (LANG_TURKISH, 0x1F, in the language id's low ten bits).
func windowsTurkish() bool {
	id, _, _ := getUserDefaultUILanguage.Call()
	return id&0x3FF == 0x1F
}

func windowsEnv() (Env, error) {
	var e Env
	var err error
	if e.RoamingAppData, err = knownFolder(&folderRoamingAppData); err != nil {
		return e, err
	}
	if e.LocalAppData, err = knownFolder(&folderLocalAppData); err != nil {
		return e, err
	}
	if e.Documents, err = knownFolder(&folderDocuments); err != nil {
		return e, err
	}
	return e, nil
}

func knownFolder(id *syscall.GUID) (string, error) {
	var p *uint16
	// KF_FLAG_DONT_VERIFY, as Qt (and so MuseScore) asks: the path even if Documents is on a drive that's away.
	hr, _, _ := shGetKnownFolderPath.Call(uintptr(unsafe.Pointer(id)), 0x00004000, 0, uintptr(unsafe.Pointer(&p)))
	if p != nil {
		defer coTaskMemFree.Call(uintptr(unsafe.Pointer(p)))
	}
	if uint32(hr) != 0 || p == nil {
		return "", errors.New(W.NoKnownFolder)
	}
	n := 0
	for *(*uint16)(unsafe.Add(unsafe.Pointer(p), 2*n)) != 0 {
		n++
	}
	return syscall.UTF16ToString(unsafe.Slice(p, n)), nil
}

func museScoreOpen() bool {
	snap, err := syscall.CreateToolhelp32Snapshot(syscall.TH32CS_SNAPPROCESS, 0)
	if err != nil {
		return false
	}
	defer syscall.CloseHandle(snap)
	var pe syscall.ProcessEntry32
	pe.Size = uint32(unsafe.Sizeof(pe))
	for err = syscall.Process32First(snap, &pe); err == nil; err = syscall.Process32Next(snap, &pe) {
		if strings.EqualFold(syscall.UTF16ToString(pe.ExeFile[:]), museExe) {
			return true
		}
	}
	return false
}

type button struct {
	id   int32
	text string
}

// A Windows task dialog: a heading, the text under it, and buttons named for what they do. The first button is
// selected at first. Returns the button pressed (idCancel for Esc or ×). Falls back to a plain message box if the task
// dialog isn't there.
func dialog(icon uintptr, heading, body string, buttons []button) int32 {
	return dialogWith(icon, heading, body, buttons, buttons[0].id)
}

// The same, with the button that is selected at first.
func dialogWith(icon uintptr, heading, body string, buttons []button, def int32) int32 {
	var keep [][]uint16
	str := func(s string) uintptr {
		u, _ := syscall.UTF16FromString(s)
		keep = append(keep, u)
		return uintptr(unsafe.Pointer(&u[0]))
	}
	put32 := func(b []byte, v uint32) { binary.LittleEndian.PutUint32(b, v) }
	put64 := func(b []byte, v uintptr) { binary.LittleEndian.PutUint64(b, uint64(v)) }

	// TASKDIALOG_BUTTON and TASKDIALOGCONFIG as comctl32 has them on 64-bit Windows: packed to 1 byte.
	btns := make([]byte, 12*len(buttons))
	for i, b := range buttons {
		put32(btns[12*i:], uint32(b.id))
		put64(btns[12*i+4:], str(b.text))
	}
	inst, _, _ := getModuleHandle.Call(0)
	cfg := make([]byte, 160)
	put32(cfg[0:], 160)                                // cbSize
	put64(cfg[12:], inst)                              // hInstance
	put32(cfg[20:], 0x0008|0x01000000)                 // TDF_ALLOW_DIALOG_CANCELLATION | TDF_SIZE_TO_CONTENT
	put64(cfg[28:], str(W.Title))                      // pszWindowTitle
	put64(cfg[36:], icon)                              // pszMainIcon
	put64(cfg[44:], str(heading))                      // pszMainInstruction
	put64(cfg[52:], str(body))                         // pszContent
	put32(cfg[60:], uint32(len(buttons)))              // cButtons
	put64(cfg[64:], uintptr(unsafe.Pointer(&btns[0]))) // pButtons
	put32(cfg[72:], uint32(def))                       // nDefaultButton
	// A folder's path has no spaces to wrap at: the dialog is made wide enough for the longest line (about four
	// dialog units a letter, plus the icon and margins), up to a limit.
	longest := 0
	for _, line := range strings.Split(body, "\n") {
		longest = max(longest, len([]rune(line)))
	}
	if longest > 50 {
		put32(cfg[156:], uint32(min(4*longest+60, 460))) // cxWidth
	}

	var pressed int32
	hr := uintptr(1)
	if taskDialogIndirect.Find() == nil {
		hr, _, _ = taskDialogIndirect.Call(uintptr(unsafe.Pointer(&cfg[0])), uintptr(unsafe.Pointer(&pressed)), 0, 0)
	}
	runtime.KeepAlive(keep)
	runtime.KeepAlive(btns)
	runtime.KeepAlive(cfg)
	if uint32(hr) == 0 {
		return pressed
	}

	// The plain message box: OK stands for the first button, Cancel for the second.
	flags := uintptr(0x40) // MB_ICONINFORMATION
	switch icon {
	case iconWarning:
		flags = 0x30
	case iconError:
		flags = 0x10
	}
	if len(buttons) > 1 {
		flags |= 0x1 // MB_OKCANCEL
	}
	text := heading + "\n\n" + body
	r, _, _ := messageBox.Call(0, str(text), str(W.Title), flags)
	runtime.KeepAlive(keep)
	if r == 1 && len(buttons) > 1 { // IDOK
		return buttons[0].id
	}
	if r == 2 && len(buttons) > 1 && buttons[1].id != idCancel { // IDCANCEL, standing for a second choice
		return buttons[1].id
	}
	return idCancel
}
