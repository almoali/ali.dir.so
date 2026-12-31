#!/usr/bin/env bash
# Starts an Android emulator without a window, runs the test of the app on it, and stops it.
# Usage: app/test/emulator.sh 36 path/to/app-debug.apk
set -euo pipefail
api=$1; apk=$2; sdk="${ANDROID_HOME:?}"; tools="$sdk/cmdline-tools/latest/bin"; image="${IMAGE:-system-images;android-$api;google_apis;x86_64}"
export ANDROID_AVD_HOME="${RUNNER_TEMP:-$HOME/.android}/avd"; mkdir -p "$ANDROID_AVD_HOME"
(yes 2> /dev/null || true) | "$tools/sdkmanager" --licenses > /dev/null
"$tools/sdkmanager" --install "platform-tools" "emulator" "$image" > /dev/null
export PATH="$sdk/platform-tools:$PATH"; pid=
trap '[ -z "$pid" ] || kill "$pid" 2> /dev/null || true' EXIT
# Without a graphics card the emulator draws by software, and on some machines one way of doing that crashes the emulator
# itself. Only then is the next way tried. A test that fails is never repeated.
for draw in ${DRAW:+"$DRAW"} "lavapipe" "swiftshader_indirect -feature -Vulkan" "guest"; do
  echo no | "$tools/avdmanager" create avd --force --name ads --package "$image" --device pixel_6 > /dev/null
  sed -i -E '/^(hw.lcd.width|hw.lcd.height|hw.lcd.density|skin.name|skin.path|showDeviceFrame)/d' "$ANDROID_AVD_HOME/ads.avd/config.ini"
  printf 'hw.lcd.width=720\nhw.lcd.height=1560\nhw.lcd.density=280\n' >> "$ANDROID_AVD_HOME/ads.avd/config.ini"
  echo "Emulator with -gpu $draw"
  # shellcheck disable=SC2086
  "$sdk/emulator/emulator" -avd ads -no-window -gpu $draw -no-audio -no-boot-anim -no-snapshot -no-metrics -camera-back none -memory 4096 > emulator.log 2>&1 &
  pid=$!; result=1; timeout 120 adb wait-for-device && { [ -z "${NEWVIEW:-}" ] || bash app/test/newview.sh; } && { node app/test/android.mjs "$apk" && result=0 || result=$?; }
  if kill -0 "$pid" 2> /dev/null; then exit "$result"; fi
  echo "The emulator stopped by itself:"; tail -5 emulator.log; pid=; adb kill-server || true
done
exit 1
