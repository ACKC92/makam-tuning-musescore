import QtQuick
QtObject {
    property string source: ""
    function exists() { return harness.fileExists(source) }
    function read() { return harness.readFile(source) }
}
