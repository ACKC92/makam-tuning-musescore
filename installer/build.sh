#!/bin/sh
# Builds the two files for a GitHub release, into dist/:
#   Makam-Tuning-MuseScore-Setup.exe  the Windows installer, with the plug-in from ../makam-tuning packed inside
#   makam-tuning.zip                  the plug-in's folder, for installing by hand (Windows, macOS, Linux)
# The page's download buttons point to these two names under releases/latest/download/, so keep them.
# Needs Go 1.22+, Python 3 with Pillow, and zip.
set -eu
cd "$(dirname "$0")"
# The version is the plug-in's own (version: "…" in makam-tuning.qml).
VERSION=$(sed -n 's/^ *version: *"\([0-9.]*\)".*/\1/p' ../makam-tuning/makam-tuning.qml | head -1)
[ -n "$VERSION" ] || { echo "no version in makam-tuning.qml" >&2; exit 1; }

rm -rf payload && mkdir payload
cp ../makam-tuning/* payload/
python3 winres/make_syso.py winres/icon-512.png rsrc_windows_amd64.syso "$VERSION"

go vet ./...
GOOS=windows GOARCH=amd64 go vet ./...
go test ./...

mkdir -p dist
GOOS=windows GOARCH=amd64 CGO_ENABLED=0 go build -trimpath -ldflags "-H windowsgui -s -w -buildid=" \
	-o dist/Makam-Tuning-MuseScore-Setup.exe .
rm -f dist/makam-tuning.zip
(cd .. && zip -qrX installer/dist/makam-tuning.zip makam-tuning -x '*/.*')
echo "dist/Makam-Tuning-MuseScore-Setup.exe and dist/makam-tuning.zip, version $VERSION"
