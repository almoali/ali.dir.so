set -ux
until [ "$(adb shell getprop sys.boot_completed)" = 1 ]; do sleep 2; done; sleep 5
adb shell dumpsys webviewupdate | head -30; adb root; sleep 3; adb wait-for-device; adb shell setenforce 0
P=$(adb shell pm path com.android.webview | head -1 | sed 's/^package://' | tr -d '\r'); echo "now at $P"
adb push "$NEWVIEW" /data/local/tmp/new.apk > /dev/null; adb shell "ls -la /data/local/tmp/new.apk; mount -o bind /data/local/tmp/new.apk $P && ls -la $P"
adb shell "touch /data/local/tmp/new.apk; stop; sleep 3; rm -rf /data/system/package_cache/*; start"; sleep 10
until [ "$(adb shell getprop sys.boot_completed)" = 1 ] && adb shell pm path android | grep -q package; do sleep 2; done; sleep 10
adb shell dumpsys webviewupdate | head -30; adb shell dumpsys package com.android.webview | grep -m2 versionName; adb shell dumpsys package com.android.webview | grep -m3 -i 'codePath\|nativeLib\|primaryCpuAbi'; true
