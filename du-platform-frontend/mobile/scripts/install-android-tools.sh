#!/usr/bin/env bash
# Install the Android packages and Gradle plugins that the build needs. Gradle would fetch both by
# itself, but it stops for good when the large NDK download arrives damaged or its plugin site is
# briefly out of reach. This tries again.
set -euo pipefail
cd "$(dirname "$0")/.."

try_again() {
  local name=$1 attempt
  shift
  for attempt in 1 2 3; do
    if "$@"; then
      return 0
    fi
    echo "$name: attempt $attempt did not finish." >&2
    sleep "${RETRY_WAIT:-10}"
  done
  return 1
}

ndk=$(sed -n 's/^ndkVersion = "\(.*\)"$/\1/p' node_modules/react-native/gradle/libs.versions.toml)
try_again "Android packages" "$ANDROID_HOME/cmdline-tools/latest/bin/sdkmanager" \
  "platforms;android-36" "build-tools;36.0.0" "ndk;${ndk:?NDK version not found}"
# "help" builds nothing, but Gradle has to fetch its plugins to run it.
try_again "Gradle plugins" bash android/gradlew -p android --no-daemon --quiet help
