// Stand-in for MuseScore's StyledDropdown: model [{text, value}], currentIndex, activated(index, value). A click opens
// the list below it, as MuseScore's does.
import QtQuick
Item {
    id: root
    property var model: []
    property int currentIndex: -1
    property string textRole: "text"
    property string valueRole: "value"
    property string currentText: (model && currentIndex >= 0 && currentIndex < model.length) ? model[currentIndex][textRole] : "--"
    property var currentValue: (model && currentIndex >= 0 && currentIndex < model.length) ? model[currentIndex][valueRole] : undefined
    property bool isOpened: false
    signal activated(int index, var value)
    implicitHeight: 30
    implicitWidth: 126
    height: 30
    z: isOpened ? 100 : 0
    Rectangle {
        anchors.fill: parent
        radius: 3
        color: ui.theme.buttonColor
        Text {
            anchors.left: parent.left; anchors.leftMargin: 12; anchors.right: arrow.left; anchors.rightMargin: 6
            anchors.verticalCenter: parent.verticalCenter
            text: root.currentText; elide: Text.ElideRight; font: ui.theme.bodyFont; color: ui.theme.fontPrimaryColor
        }
        Text { id: arrow; anchors.right: parent.right; anchors.rightMargin: 10; anchors.verticalCenter: parent.verticalCenter
               text: "▾"; color: ui.theme.fontPrimaryColor }
        MouseArea { anchors.fill: parent; onClicked: root.isOpened = !root.isOpened }
    }
    Rectangle {
        visible: root.isOpened
        y: 32; width: root.width
        height: list.implicitHeight + 8
        color: ui.theme.popupBackgroundColor
        border.color: ui.theme.strokeColor
        radius: 3
        Column {
            id: list
            x: 4; y: 4; width: parent.width - 8
            Repeater {
                model: root.model
                Rectangle {
                    width: list.width; height: 30
                    color: index === root.currentIndex ? Qt.rgba(0.13, 0.58, 1, 0.25) : "transparent"
                    Text { anchors.left: parent.left; anchors.leftMargin: 8; anchors.verticalCenter: parent.verticalCenter
                           text: modelData[root.textRole]; font: ui.theme.bodyFont; color: ui.theme.fontPrimaryColor }
                    MouseArea { anchors.fill: parent; onClicked: { root.isOpened = false; root.activated(index, modelData[root.valueRole]) } }
                }
            }
        }
    }
    property string harnessKind: "dropdown"
}
