#!/bin/sh
# The Mirror's stand-in on a Mac (decision 1: the Android app may start on an Android 6 emulator
# before the Mirror is connected): Android 6.0 (API 23) on ARM64, which an Apple Mac runs natively,
# shaped as a Mirror reports itself: a 1920x1080 panel, landscape as built and mounted portrait,
# which the host rotates, at 240 dpi (DEV-26); 1 GB of RAM and a 128 MB app heap (DEV-25); and a
# front camera, emulated, but no back one.
#
# The emulator raises the AVD's vm.heapSize, the heap of apps that ask for a large one, to its own
# minimum (256 MB at this size), so the AVD sets none. The heap an ordinary app gets, as this one
# does, is dalvik.vm.heapgrowthlimit, which `start` sets at boot, before the process apps are forked
# from (zygote) starts: on 2026-12-09 the app's stack dump (kill -3) read "Max memory 128MB".
#
#   ANDROID_HOME=<the SDK> scripts/mirror-emulator.sh create   # once: the system image and the AVD
#   ANDROID_HOME=<the SDK> scripts/mirror-emulator.sh start    # boots it headless, as emulator-5560
set -eu
: "${ANDROID_HOME:?set ANDROID_HOME to the Android SDK}"
NAME=studio-mirror-api23
IMAGE='system-images;android-23;google_apis;arm64-v8a'
PORT=5560
CONFIG="$HOME/.android/avd/$NAME.avd/config.ini"

case "${1:-}" in
create)
  "$ANDROID_HOME/cmdline-tools/latest/bin/sdkmanager" --sdk_root="$ANDROID_HOME" "$IMAGE" 2>/dev/null ||
    sdkmanager --sdk_root="$ANDROID_HOME" "$IMAGE"
  echo no | avdmanager create avd --name "$NAME" --package "$IMAGE" --abi google_apis/arm64-v8a --force
  # The Mirror's shape: each key below replaces the one avdmanager wrote.
  {
    grep -v -E '^(hw\.lcd\.(width|height|density)|hw\.ramSize|vm\.heapSize|hw\.camera\.(front|back)|hw\.keyboard|hw\.gpu\.(enabled|mode)|hw\.initialOrientation|showDeviceFrame|disk\.dataPartition\.size)=' "$CONFIG"
    cat <<'KEYS'
hw.lcd.width=1920
hw.lcd.height=1080
hw.lcd.density=240
hw.ramSize=1024
hw.camera.front=emulated
hw.camera.back=none
hw.keyboard=yes
hw.gpu.enabled=yes
hw.gpu.mode=auto
hw.initialOrientation=landscape
showDeviceFrame=no
disk.dataPartition.size=4G
KEYS
  } >"$CONFIG.next"
  mv "$CONFIG.next" "$CONFIG"
  echo "created $NAME"
  ;;
start)
  "$ANDROID_HOME/emulator/emulator" -avd "$NAME" -no-window -no-audio -no-boot-anim \
    -gpu swiftshader_indirect -no-snapshot -port "$PORT" -prop dalvik.vm.heapgrowthlimit=128m \
    >/dev/null 2>&1 &
  export ANDROID_SERIAL="emulator-$PORT"
  adb wait-for-device
  until [ "$(adb shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')" = 1 ]; do sleep 2; done
  echo "$ANDROID_SERIAL booted: Android $(adb shell getprop ro.build.version.release | tr -d '\r')"
  ;;
*)
  echo "usage: ANDROID_HOME=<the SDK> $0 create|start" >&2
  exit 2
  ;;
esac
