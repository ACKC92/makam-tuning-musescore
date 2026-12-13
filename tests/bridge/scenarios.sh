#!/bin/bash
# Runs the window through fixed scenarios and prints what it did to the score (tunings, texts, undo steps).
# The output before and after a change to the plugin must be identical.
cd "$(dirname "$0")/../.."
run() { timeout 120 python3 tests/qml-harness/try_plugin.py --out /tmp/shots "$@" 2>&1 | grep -vE "^QML|qt\.|Warning|propert" ; }
echo "### rast en"; run --json tests/bridge/rast.json --do tunings --do "click:Write çeşnis into the score" --do texts --do "click:Remove çeşni texts" --do texts --do "click:Remove tuning" --do tunings
echo "### rast tr"; run --json tests/bridge/rast.json --lang tr --do "click:Çeşnileri notaya yaz" --do texts
echo "### rast selection"; run --json tests/bridge/rast.json --select 2-3 --do tunings
echo "### ussak"; run --json tests/bridge/ussak.json --do tunings --do "click:Write çeşnis into the score" --do texts
echo "### ussak period tuning"; run --json tests/bridge/ussak.json --setting makamTuning/periodTuning=true --do tunings
echo "### ussak no auto"; run --json tests/bridge/ussak.json --setting makamTuning/applyOnOpen=false --do tunings --do "click:Apply" --do tunings
echo "### rast western and back"; run --json tests/bridge/rast.json --do "click:Convert to Western notation" --do tunings --do "click:Back to makam notation" --do tunings
echo "### rast western score to makam and back"; run --json tests/bridge/rast_western.json --setting makamTuning/applyOnOpen=false --do "click:Convert to makam notation" --do tunings --do "click:Back to Western notation" --do tunings
