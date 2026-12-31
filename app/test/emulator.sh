#!/usr/bin/env bash
# Starts an Android emulator without a window, runs the test of the app on it, and stops it.
# Usage: app/test/emulator.sh 36 path/to/app-debug.apk
set -euo pipefail
api=$1; apk=$2; sdk="${ANDROID_HOME:?}"; tools="$sdk/cmdline-tools/latest/bin"; image="system-images;android-$api;google_apis;x86_64"
export ANDROID_AVD_HOME="${RUNNER_TEMP:-$HOME/.android}/avd"; mkdir -p "$ANDROID_AVD_HOME"
(yes 2> /dev/null || true) | "$tools/sdkmanager" --licenses > /dev/null
"$tools/sdkmanager" --install "platform-tools" "emulator" "$image" | tail -1
export PATH="$sdk/platform-tools:$PATH"
echo no | "$tools/avdmanager" create avd --force --name ads --package "$image" --device pixel_6
"$sdk/emulator/emulator" -avd ads -no-window -gpu swiftshader_indirect -no-audio -no-boot-anim -no-snapshot -camera-back none -memory 4096 > emulator.log 2>&1 &
trap 'adb emu kill > /dev/null 2>&1 || true; tail -5 emulator.log' EXIT
sleep 5; kill -0 $! || { echo 'The emulator did not start.'; exit 1; }
timeout 240 adb wait-for-device
node app/test/android.mjs "$apk"
