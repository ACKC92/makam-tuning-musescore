// The installer's words in English and Turkish. It speaks the language MuseScore itself is set to, so the menu names
// it gives are the ones on the person's screen: MuseScore's [General] language setting, or Windows' own language
// when MuseScore follows the system (its default) or hasn't been opened yet.
package main

import (
	"bytes"
	"os"
	"strings"
)

type Words struct {
	Title                      string
	InstallHead, UpdateHead    string
	InstallVerb, UpdateVerb    string
	InstalledHead, UpdatedHead string
	IntoFolder                 string // %s: the folder
	NotOpenedYet               string
	OpenHead, OpenBody         string
	TryAgain, Cancel, Close    string
	NoFolderHead, NoFolderBody string
	FailHead                   string
	OnBody, EnableBody         string
	CantReadSettings           string
	CantCreate, CantSave       string
	ChooseOther                string
	NoKnownFolder              string
	FromSettings, FromDefault  string
}

var English = Words{
	Title:            "Makam Tuning for MuseScore",
	InstallHead:      "Install the Makam Tuning plug-in for MuseScore?",
	UpdateHead:       "Update the Makam Tuning plug-in for MuseScore?",
	InstallVerb:      "Install",
	UpdateVerb:       "Update",
	InstalledHead:    "The Makam Tuning plug-in has been installed",
	UpdatedHead:      "The Makam Tuning plug-in has been updated",
	IntoFolder:       "It will be installed in this folder:\n%s",
	NotOpenedYet:     "MuseScore Studio 4 hasn't been opened on this computer yet. The plug-in will be there when you first open it.",
	OpenHead:         "MuseScore is open",
	OpenBody:         "Save your work and close MuseScore, then click Try again.",
	TryAgain:         "Try again",
	Cancel:           "Cancel",
	Close:            "Close",
	NoFolderHead:     "MuseScore has no plug-ins folder set",
	NoFolderBody:     "Choose one in MuseScore, under Edit > Preferences > Folders > Plugins. Then close MuseScore and run this installer again.",
	FailHead:         "The plug-in couldn't be installed",
	OnBody:           "Open a score in MuseScore and choose Plugins > Playback > Makam Tuning.",
	EnableBody:       "Open MuseScore, go to Plugins > Manage plugins…, find Makam Tuning and click Enable. Then open a score and choose Plugins > Playback > Makam Tuning.",
	CantReadSettings: "MuseScore's settings couldn't be read:",
	CantCreate:       "This folder couldn't be created:",
	CantSave:         "The plug-in's files couldn't be saved in this folder:",
	ChooseOther:      "You can choose another plug-ins folder in MuseScore, under Edit > Preferences > Folders.",
	NoKnownFolder:    "Your Documents or AppData folder couldn't be found.",
	FromSettings:     "MuseScore's own setting points here (Edit > Preferences > Folders > Plugins).",
	FromDefault:      "This is MuseScore's default plug-ins folder.",
}

var Turkish = Words{
	Title:            "MuseScore için Makam Tuning",
	InstallHead:      "Makam Tuning plug-in'i MuseScore'a yüklensin mi?",
	UpdateHead:       "Makam Tuning plug-in'i güncellensin mi?",
	InstallVerb:      "Yükle",
	UpdateVerb:       "Güncelle",
	InstalledHead:    "Makam Tuning plug-in'i yüklendi",
	UpdatedHead:      "Makam Tuning plug-in'i güncellendi",
	IntoFolder:       "Plug-in şu klasöre yüklenecektir:\n%s",
	NotOpenedYet:     "MuseScore Studio 4 bu bilgisayarda henüz hiç açılmamış. MuseScore'u ilk açtığınızda plug-in hazır olacaktır.",
	OpenHead:         "MuseScore açık",
	OpenBody:         "Çalışmanızı kaydedip MuseScore'u kapatın, ardından Tekrar dene'ye tıklayın.",
	TryAgain:         "Tekrar dene",
	Cancel:           "İptal",
	Close:            "Kapat",
	NoFolderHead:     "MuseScore'da plug-in klasörü ayarlanmamış",
	NoFolderBody:     "MuseScore'da Düzen > Tercihler > Klasörler altında Eklentiler için bir klasör seçin. Ardından MuseScore'u kapatıp bu kurulum dosyasını tekrar çalıştırın.",
	FailHead:         "Plug-in yüklenemedi",
	OnBody:           "MuseScore'da bir nota açın ve Eklentiler > Çalma > Makam Tuning'i seçin.",
	EnableBody:       "MuseScore'u açın, Eklentiler > Eklentileri yönet… menüsünde Makam Tuning'i bulun ve Etkinleştir'e tıklayın. Ardından bir nota açıp Eklentiler > Çalma > Makam Tuning'i seçin.",
	CantReadSettings: "MuseScore'un ayarları okunamadı:",
	CantCreate:       "Bu klasör oluşturulamadı:",
	CantSave:         "Plug-in dosyaları bu klasöre kaydedilemedi:",
	ChooseOther:      "MuseScore'da Düzen > Tercihler > Klasörler altında başka bir plug-in klasörü seçebilirsiniz.",
	NoKnownFolder:    "Belgeler ya da AppData klasörünüz bulunamadı.",
	FromSettings:     "Bu klasör MuseScore'un kendi ayarında seçili (Düzen > Tercihler > Klasörler > Eklentiler).",
	FromDefault:      "Bu, MuseScore'un varsayılan plug-in klasörüdür.",
}

// The first window asks for the language in both.
const (
	LanguageHead = "English or Türkçe?"
	LanguageBody = "Choose the installer's language.\nKurulumun dilini seçin."
)

// The words in use: English until the language is known.
var W = English

// MuseScore's language setting ([General] language), "" if it isn't there.
func museScoreLanguage(settings string) string {
	data, err := os.ReadFile(settings)
	if err != nil {
		return ""
	}
	data = bytes.TrimPrefix(data, []byte("\xEF\xBB\xBF"))
	section := "General"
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
		if ok && strings.EqualFold(section, "General") && strings.TrimSpace(k) == "language" {
			return strings.ToLower(qtIniValue(v))
		}
	}
	return ""
}

// Turkish when MuseScore is set to Turkish, or follows a Turkish Windows.
func ChooseWords(e Env, windowsTurkish bool) Words {
	switch lang := museScoreLanguage(e.settingsFile()); {
	case lang == "" || lang == "system":
		if windowsTurkish {
			return Turkish
		}
	case lang == "tr" || strings.HasPrefix(lang, "tr_") || strings.HasPrefix(lang, "tr-"):
		return Turkish
	}
	return English
}
