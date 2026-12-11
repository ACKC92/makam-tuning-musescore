// Stand-in for MuseScore's StyledTextLabel (src/framework/uicomponents/qml/Muse/UiComponents).
import QtQuick
Text {
    color: ui.theme.fontPrimaryColor
    font: ui.theme.bodyFont
    horizontalAlignment: Text.AlignHCenter
    verticalAlignment: Text.AlignVCenter
    elide: Text.ElideRight
    textFormat: Text.PlainText
    property string harnessKind: "label"
}
