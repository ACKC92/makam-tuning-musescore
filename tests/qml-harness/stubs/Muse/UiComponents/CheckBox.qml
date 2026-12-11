import QtQuick
Row {
    id: root
    property bool checked: false
    property string text: ""
    signal clicked()
    spacing: 8
    opacity: enabled ? 1 : 0.4
    Rectangle {
        width: 20; height: 20; radius: 2
        color: ui.theme.textFieldColor
        border.color: ui.theme.strokeColor
        Text { anchors.centerIn: parent; text: root.checked ? "✓" : ""; color: ui.theme.accentColor; font.bold: true }
        MouseArea { anchors.fill: parent; onClicked: root.clicked() }
    }
    Text { text: root.text; font: ui.theme.bodyFont; color: ui.theme.fontPrimaryColor; anchors.verticalCenter: parent.verticalCenter
           MouseArea { anchors.fill: parent; onClicked: root.clicked() } }
    property string harnessKind: "checkbox"
}
