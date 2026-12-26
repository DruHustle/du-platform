#!/usr/bin/env bash
# Install the Android packages that the build needs. Gradle would fetch the NDK by itself,
# but it stops for good when that large download arrives damaged. This tries again.
set -euo pipefail
cd "$(dirname "$0")/.."

ndk=$(sed -n 's/^ndkVersion = "\(.*\)"$/\1/p' node_modules/react-native/gradle/libs.versions.toml)
for attempt in 1 2 3; do
  if "$ANDROID_HOME/cmdline-tools/latest/bin/sdkmanager" "platforms;android-36" "build-tools;36.0.0" "ndk;${ndk:?NDK version not found}"; then
    exit 0
  fi
  echo "Android packages: attempt $attempt did not finish." >&2
  sleep "${RETRY_WAIT:-10}"
done
exit 1
