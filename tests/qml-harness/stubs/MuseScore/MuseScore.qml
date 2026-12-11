// Stand-in for MuseScore's plugin root (src/engraving/api/v1/qmlpluginapi.h): the properties the plugin sets and reads.
import QtQuick
Item {
    property string version: ""
    property string title: ""
    property string description: ""
    property string pluginType: ""
    property bool requiresScore: true
    property string categoryCode: ""
    property string thumbnailName: ""
    property var curScore: null
    property int mscoreMajorVersion: 4
    property int mscoreMinorVersion: 7
    signal run()
    // Elements the plugin creates and removes (here: staff texts).
    function newElement(type) { return { type: type, text: "", color: "black" } }
    function removeElement(el) { if (curScore && curScore._remove) curScore._remove(el) }
    function quit() { harness.quit() }
}
