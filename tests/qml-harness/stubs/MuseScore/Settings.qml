import QtQuick
QtObject {
    function value(key, def) { var v = harness.setting(key); return v === "" ? def : v }
    function setValue(key, v) { harness.setSetting(key, String(v)) }
}
