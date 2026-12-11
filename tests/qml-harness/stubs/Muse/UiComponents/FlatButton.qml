// Stand-in for MuseScore's FlatButton: height 30, padding 12, radius 3, accent colour for the main button.
import QtQuick
Rectangle {
    id: root
    property string text: ""
    property bool accentButton: false
    signal clicked(var mouse)
    implicitHeight: 30
    implicitWidth: Math.max(32, label.implicitWidth + 24)
    radius: 3
    opacity: enabled ? 1 : 0.4
    color: accentButton ? ui.theme.accentColor : ui.theme.buttonColor
    Text {
        id: label
        anchors.centerIn: parent
        text: root.text
        font: ui.theme.bodyFont
        color: root.accentButton ? "#ffffff" : ui.theme.fontPrimaryColor
    }
    MouseArea { anchors.fill: parent; enabled: root.enabled; onClicked: function (m) { root.clicked(m) } }
    property string harnessKind: "button"
}
