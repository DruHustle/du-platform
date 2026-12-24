#!/usr/bin/env bash
set -euo pipefail

# Archive and export the App Store build with the owner's distribution
# certificate and profile. Run on a disposable Mac from the mobile directory,
# after `npm ci` and `pod install`.
if [[ $# != 1 || -e "$1" ]]; then
  echo "Usage: scripts/sign-ios-release.sh <new-output.ipa>" >&2
  exit 2
fi
: "${APPLE_DISTRIBUTION_P12_BASE64:?}" "${APPLE_DISTRIBUTION_P12_PASSWORD:?}"
: "${APPLE_PROVISIONING_PROFILE_BASE64:?}" "${APPLE_TEAM_ID:?}"
output=$1
package=com.diasporaunlocked.app

umask 077
work=$(mktemp -d)
keychain="$work/release.keychain-db"
installed=
previous=()
while IFS= read -r line; do
  line=${line#"${line%%[![:space:]]*}"}; line=${line#\"}; previous+=("${line%\"}")
done < <(security list-keychains -d user)
cleanup() {
  security list-keychains -d user -s ${previous[@]+"${previous[@]}"} || true
  security delete-keychain "$keychain" 2>/dev/null || true
  [[ -z "$installed" ]] || rm -f -- "$installed"
  rm -rf -- "$work"
}
trap cleanup EXIT

printf '%s' "$APPLE_DISTRIBUTION_P12_BASE64" | base64 --decode > "$work/identity.p12"
printf '%s' "$APPLE_PROVISIONING_PROFILE_BASE64" | base64 --decode > "$work/app.mobileprovision"
security cms -D -i "$work/app.mobileprovision" > "$work/profile.plist"
python3 scripts/check-ios-profile.py "$work/profile.plist" "$APPLE_TEAM_ID" "$package" > "$work/profile.env"
{ read -r uuid; read -r prefix; } < "$work/profile.env"

password=$(openssl rand -hex 24)
security create-keychain -p "$password" "$keychain"
security set-keychain-settings -lut 21600 "$keychain"
security unlock-keychain -p "$password" "$keychain"
security import "$work/identity.p12" -k "$keychain" -P "$APPLE_DISTRIBUTION_P12_PASSWORD" -T /usr/bin/codesign -T /usr/bin/security > /dev/null
security set-key-partition-list -S apple-tool:,apple: -s -k "$password" "$keychain" > /dev/null
security list-keychains -d user -s "$keychain" ${previous[@]+"${previous[@]}"}
identities=$(security find-identity -v -p codesigning "$keychain")
grep -Eq '"(Apple|iPhone) Distribution:' <<< "$identities" \
  || { echo "The P12 has no usable Apple Distribution identity." >&2; exit 1; }

profiles="$HOME/Library/MobileDevice/Provisioning Profiles"
mkdir -p "$profiles"
[[ ! -e "$profiles/$uuid.mobileprovision" ]] || { echo "This Mac already has the release profile installed." >&2; exit 1; }
installed="$profiles/$uuid.mobileprovision"
cp "$work/app.mobileprovision" "$installed"

# The build tools below run third-party code and do not need these values.
unset APPLE_DISTRIBUTION_P12_BASE64 APPLE_DISTRIBUTION_P12_PASSWORD APPLE_PROVISIONING_PROFILE_BASE64

# Sign the app target only. CocoaPods targets cannot take the app's profile.
PROFILE_UUID=$uuid ruby <<'RUBY'
require 'xcodeproj'
project = Xcodeproj::Project.open('ios/DiasporaUnlocked.xcodeproj')
target = project.targets.find { |item| item.name == 'DiasporaUnlocked' } or abort 'App target not found.'
target.build_configurations.select { |item| item.name == 'Release' }.each do |item|
  item.build_settings.merge!('CODE_SIGN_STYLE' => 'Manual', 'DEVELOPMENT_TEAM' => ENV.fetch('APPLE_TEAM_ID'),
                             'CODE_SIGN_IDENTITY' => 'Apple Distribution',
                             'CODE_SIGN_IDENTITY[sdk=iphoneos*]' => 'Apple Distribution',
                             'PROVISIONING_PROFILE_SPECIFIER' => ENV.fetch('PROFILE_UUID'))
end
project.save
RUBY

xcodebuild -workspace ios/DiasporaUnlocked.xcworkspace -scheme DiasporaUnlocked -configuration Release \
  -sdk iphoneos -destination 'generic/platform=iOS' -archivePath "$work/app.xcarchive" \
  -derivedDataPath "$work/build" OTHER_CODE_SIGN_FLAGS="--keychain $keychain" archive

python3 - "$work/export.plist" "$APPLE_TEAM_ID" "$package" "$uuid" <<'PY'
import plistlib, sys
path, team, package, profile = sys.argv[1:]
with open(path, 'wb') as stream:
    plistlib.dump({'method': 'app-store-connect', 'destination': 'export', 'signingStyle': 'manual',
                   'signingCertificate': 'Apple Distribution', 'teamID': team,
                   'provisioningProfiles': {package: profile}, 'manageAppVersionAndBuildNumber': False}, stream)
PY
xcodebuild -exportArchive -archivePath "$work/app.xcarchive" -exportPath "$work/export" -exportOptionsPlist "$work/export.plist"
files=("$work"/export/*.ipa)
[[ ${#files[@]} == 1 && -f "${files[0]}" ]] || { echo "Expected exactly one exported IPA." >&2; exit 1; }
cp "${files[0]}" "$output"
[[ -z "${GITHUB_ENV:-}" ]] || echo "IOS_APP_ID_PREFIX=$prefix" >> "$GITHUB_ENV"
echo "Signed $package with application identifier prefix $prefix."
