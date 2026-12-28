# Distributing Diaspora Unlocked on phones

## First release

Both stores already have this app. To send a new version, go to [Upload from GitHub](#upload-from-github) and choose `android-internal-testing` or `ios-testflight`. The app is published from the Onesa developer accounts. The items below were needed once, to set the app up.

1. **Developer accounts.** Both Onesa accounts should be registered as an organization. Google’s [Play Console requirements](https://support.google.com/googleplay/android-developer/answer/10788890) ask for an organization account for financial services, and the Care pages cover funeral cash plans. A new personal Google account also needs [a closed test with at least 12 testers for 14 days](https://support.google.com/googleplay/android-developer/answer/14151465) before public release. Organization accounts with [Apple](https://developer.apple.com/help/account/membership/program-enrollment/) and [Google](https://support.google.com/googleplay/android-developer/answer/13628312) need the legal entity’s D-U-N-S number, which can take up to 30 days to arrive.
2. **Android upload key.** Create it on an owner-controlled computer, outside the repository, and keep a protected backup. Play creates the separate app-signing key when Play App Signing is accepted.

   ```sh
   keytool -genkeypair -keystore du-play-upload.p12 -storetype PKCS12 -alias du-upload -keyalg RSA -keysize 4096 -validity 10000
   keytool -list -v -keystore du-play-upload.p12 -alias du-upload
   ```

   The second command prints the SHA-256 fingerprint for `PLAY_UPLOAD_CERT_SHA256`.
3. **App records.** In Play Console create the app, then open an internal testing track. In the Apple Developer account register `com.diasporaunlocked.app` with Associated Domains, then create the app in App Store Connect with that identifier.
4. **Listing.** Use the copy in `STORE-LISTING.md`, the graphics in `store-assets/` and the screenshots saved by the Installed mobile store screenshots workflow.
5. **Declarations.** Complete Apple App Privacy, Play Data safety and Play’s [Financial features declaration](https://support.google.com/googleplay/android-developer/answer/13849271), which lists insurance as a feature. The app shows funeral cover information and sends visitors to the provider. The owner decides the answer.

## Upload from GitHub

**Actions → Signed store upload → Run workflow** signs the version on `main` and sends it to internal testing. It never publishes to customers. It runs only when someone starts it.

In this repository open **Settings → Environments**, create `mobile-store`, limit it to the `main` branch and add the values below. The names match Onesa’s own pipeline. GitHub never shows a saved secret again, so take each value from where the Onesa owner keeps the originals.

| Android | Kind | Value |
| --- | --- | --- |
| `ANDROID_PLAY_UPLOAD_KEYSTORE_BASE64` | Secret | The upload keystore file, encoded as base64 |
| `ANDROID_PLAY_UPLOAD_STORE_PASSWORD` | Secret | Keystore password |
| `ANDROID_PLAY_UPLOAD_KEY_PASSWORD` | Secret | Key password. A PKCS12 keystore uses the keystore password. |
| `ANDROID_PLAY_UPLOAD_ALIAS` | Variable | Key alias, such as `du-upload` |
| `ANDROID_PLAY_UPLOAD_CERT_SHA256` | Variable | SHA-256 fingerprint of the upload certificate |
| `GOOGLE_PLAY_SERVICE_ACCOUNT_EMAIL` | Variable | The Google service account that may release this app to testing |
| `GOOGLE_PLAY_WORKLOAD_IDENTITY_PROVIDER` | Variable | The Google sign-in rule made for this app, so Onesa’s value will not work: `projects/<number>/locations/global/workloadIdentityPools/<pool>/providers/<provider>` |

| iPhone | Kind | Value |
| --- | --- | --- |
| `APPLE_TEAM_ID` | Variable | Onesa’s Apple team ID |
| `APPLE_DISTRIBUTION_P12_BASE64` | Secret | Onesa’s Apple Distribution certificate with its private key, encoded as base64 |
| `APPLE_DISTRIBUTION_P12_PASSWORD` | Secret | Password for that file |
| `APPLE_PROVISIONING_PROFILE_BASE64` | Secret | A new App Store profile for `com.diasporaunlocked.app` with Associated Domains, encoded as base64 |
| `APP_STORE_CONNECT_PRIVATE_KEY` | Secret | The full text of the App Store Connect API `.p8` key |
| `APP_STORE_CONNECT_KEY_ID` | Variable | API key ID |
| `APP_STORE_CONNECT_ISSUER_ID` | Variable | API issuer ID |

On a Mac, `base64 -i <file> | pbcopy` copies a file in the right form.

- **Android.** Look at **Publishing overview** in Play Console first: Google can send other changes that are ready there for review along with the release. If **Send app for review** is greyed out, the changes listed there are locked and stay where they are. Then choose `android-internal-testing`, write the release notes and tick the box. The run signs the bundle and releases it to the internal testers.
- **First upload of a new Android app.** Google accepts the first bundle only through Play Console. Choose `android-first-bundle`, download the signed bundle from the run within seven days and upload it to Internal testing.
- **iPhone.** Create the app in App Store Connect first, then choose `ios-testflight`.

A run stops before building when a value is missing and lists the missing names. Raise the build number in every version file before uploading again. If only the last step of an Android run failed, read its message, look at Publishing overview again, then use **Re-run failed jobs** to send the same signed bundle again.

### How GitHub signs in to Google Play

No Google key is stored anywhere. GitHub vouches for the running job and Google gives it ten minutes of access. The setup has three parts:

1. **Google Cloud**, project `onesa-mobile-releases`: a workload identity pool and provider for GitHub (`https://token.actions.githubusercontent.com`) that maps `google.subject` to `assertion.repository_id`. Its condition accepts only this repository and owner by number, the `main` branch, the `mobile-store` environment, a run started by hand and this workflow file.
2. **The service account** has no keys and no project roles. Only this repository's identity in that pool has the **Workload Identity User** role on it.
3. **Play Console → Users and permissions**: the service account can view this app and **release apps to testing tracks**. It has no production access.

Renaming the workflow file, the environment or the repository breaks this sign-in until the condition in Google Cloud matches again.

## Android

Build from the release commit in this mobile directory with the supported Node and Java versions and the Android SDK. Confirm the native version code increases for an update. The Android manifest must identify `com.diasporaunlocked.app`.

```sh
npm ci
export EXPO_PUBLIC_API_URL=https://www.diasporaunlocked.com/api
(cd android && bash gradlew :app:assembleRelease)
```

Use the owner’s app-signing keystore for direct downloads. Updates to an existing installation require the same signing identity. A Play upload key is appropriate for a Play submission and may differ from the app-signing certificate on customers’ devices. If Google controls that app-signing key, use an APK signed by Google for compatible direct distribution. For a first release, create the key on an owner-controlled system, keep a protected backup and record the public SHA-256 certificate fingerprint separately.

In the signing shell, set `ANDROID_RELEASE_KEYSTORE` to the private keystore path, `ANDROID_RELEASE_ALIAS` to the key alias and `ANDROID_RELEASE_CERT_SHA256` to the independently recorded public fingerprint. Supply `ANDROID_RELEASE_STORE_PASSWORD` and `ANDROID_RELEASE_KEY_PASSWORD` through the owner’s secret manager. The credentials are needed for signing only. `ANDROID_HOME` locates Android Build Tools 36.0.0. `ANDROID_BUILD_TOOLS` can point directly to a compatible installation.

```sh
release_dir=android/app/build/outputs/apk/release
scripts/sign-release-apk.sh sign "$release_dir/app-release-unsigned.apk" "diaspora-unlocked-1.0.1.apk"
scripts/sign-release-apk.sh verify "diaspora-unlocked-1.0.1.apk"
```

Choose the filename for the actual version. The helper checks the package, launcher, release manifest, page alignment, APK signatures and owner certificate, then prints the file SHA-256. QA signing identities and debug builds must stay out of customer distribution. A smoke test on a supported Android phone can confirm installation and behavior on that device. Diaspora Unlocked’s native journey and application readiness checks apply to the features and release claims they cover. An owner-signed preview can be published with its tested scope and known limitations identified in the public release notes. For Play use an Android App Bundle from `:app:bundleRelease`, sign it with the registered upload key and complete the relevant release track in Play Console.

Upload the verified APK to `https://www.diasporaunlocked.com/downloads/` or to a versioned GitHub Release asset in the product’s repository. Fetch it while signed out and compare the published bytes to the verified local file, then set the website’s `VITE_ANDROID_DOWNLOAD_URL` and `VITE_ANDROID_APK_SHA256` to the verified URL and digest. The direct button downloads the APK. Android handles the install confirmation and permission for this source.

```sh
curl --fail --location --proto '=https' --proto-redir '=https' "$PUBLIC_APK_URL" -o downloaded-release.apk
cmp "diaspora-unlocked-1.0.1.apk" downloaded-release.apk
scripts/sign-release-apk.sh verify downloaded-release.apk
```

With Android SDK Platform 36 and Build Tools 36.0.0 installed, run `python3 scripts/test-release-apk.py` to exercise signing and rejection of tampered, debuggable and incorrectly signed samples. The test deletes its temporary files and disposable key.

### Google Play App Bundle

In the Play Console app for `com.diasporaunlocked.app`, check the highest version code across all tracks and the registered **upload certificate** fingerprint under App integrity. Use the release code approved for the next upload, update the Expo and tracked native versions together (`tests/releaseVersion.test.ts` fails if any of them differ), and build the full release bundle. The Android release packaging workflow builds the full AAB and checks each configured ABI, R8’s mapping file and the permissions. Pull requests from release/ branches in this repository retain the original unsigned bundle for owner signing for two days. The manual “Retain the complete unsigned AAB” option also saves it for two days. The separate directly installable QA APK targets arm64.

```sh
export EXPO_PUBLIC_API_URL=https://www.diasporaunlocked.com/api
(cd android && bash gradlew :app:bundleRelease)
```

Use JDK 17 or later, Python 3.11 or later, and the Google bundletool JAR (`BUNDLETOOL_JAR`, version and SHA-256 pinned in the Android workflow). Set `PLAY_UPLOAD_KEYSTORE`, `PLAY_UPLOAD_ALIAS`, `PLAY_UPLOAD_STORE_PASSWORD`, `PLAY_UPLOAD_KEY_PASSWORD` and `PLAY_UPLOAD_CERT_SHA256` in the signing environment. Set `RELEASE_VERSION_CODE` to the intended numeric code. The first command refuses a bundle that is missing native libraries or R8’s mapping file, or that asks for a permission blocked in `app.json`. Google Play reads the mapping file from the bundle, so crash reports show the original names. The signing step verifies the package, manifest, version, JAR signature and selected upload certificate before recording the SHA-256. The certificate password stays in the environment.

```sh
bundle=android/app/build/outputs/bundle/release/app-release.aab
python3 scripts/check-play-bundle.py "$bundle"
python3 scripts/sign-play-bundle.py sign "$bundle" play-upload.aab --version-code "$RELEASE_VERSION_CODE"
python3 scripts/sign-play-bundle.py verify play-upload.aab --version-code "$RELEASE_VERSION_CODE"
```

Upload the checked AAB to the testing track. Record the version code and processing outcome. Install from that track and verify sign-in, itinerary handoff and the account-deletion request with a disposable reviewer account. Promote the same tested bundle using the existing release settings and retain the Publishing overview submission status. The separate packaging workflow only uses a temporary QA key.

## iOS

Select the owner’s App Store Connect record for `com.diasporaunlocked.app`. Match the team, registered identifier, version history and next available build number before archiving. Select that team in Xcode and configure the app’s release signing and distribution profile. Enable Associated Domains for the registered app ID if the app uses universal links. Its entitlement names `applinks:www.diasporaunlocked.com`. Publish the AASA configuration for the actual team and bundle identifier to enable those links. The repository’s EAS production profile has no linked Expo project ID or Apple credentials. The checked-in native Xcode project can be archived independently. Release-branch pull requests retain the unsigned iPhoneOS archive for two days. A manual run of Generic iOS Release archive can also retain it. The GitHub job summary includes its SHA-256. CI simulator apps cannot be installed through TestFlight or the App Store.

On a Mac with the supported Xcode and a signed-in owner account, set `APPLE_TEAM_ID` to the team identifier. From this mobile directory create a Release archive for a physical iOS destination.

```sh
npm ci
export EXPO_PUBLIC_API_URL=https://www.diasporaunlocked.com/api
(cd ios && pod install)
xcodebuild -workspace ios/DiasporaUnlocked.xcworkspace -scheme DiasporaUnlocked \
  -configuration Release -destination 'generic/platform=iOS' \
  -archivePath "$PWD/build/diaspora-unlocked.xcarchive" \
  DEVELOPMENT_TEAM="$APPLE_TEAM_ID" CODE_SIGN_STYLE=Automatic archive
```

In Xcode Organizer, validate the archive and distribute to App Store Connect with the owner’s distribution signing. For public beta installs, complete external TestFlight review and enable a public invitation. For general availability, complete App Review and release the listing. Open the actual link from a signed-out iPhone and verify it identifies Diaspora Unlocked before setting the website’s `VITE_IOS_DOWNLOAD_URL` to its verified customer App Store listing. Use the private TestFlight group for pre-release testing. The current native projects use the same product identifier for preview and release.

### HTTPS links from email and the website

Set the public identifiers in the Vercel web project's Production environment and rebuild the website. Each platform can be activated independently.

| Variable | Value from the registered app |
| --- | --- |
| `IOS_APP_ID_PREFIX` | The ten-character prefix before `.com.diasporaunlocked.app` in the signed app’s `application-identifier` entitlement. Confirm it on the distribution build. |
| `PLAY_APP_SIGNING_CERT_SHA256` | The colon-separated SHA-256 fingerprint under Play Console → App integrity → App signing key certificate. If Play serves multiple signing certificates after rotation, enter their fingerprints separated by commas. The upload certificate signs the submitted bundle and belongs in the separate upload verification step. |

After deployment, fetch `https://www.diasporaunlocked.com/.well-known/apple-app-site-association` and `https://www.diasporaunlocked.com/.well-known/assetlinks.json` directly. Compare each 200 JSON response with the signed app or Play Console. On a TestFlight install and a Play-track install, follow a reset link from a controlled mailbox, a product link and a Travel link. Record which app opened and whether the intended task was restored.

### Upload the signed build for store testing

The iPhone file can also be uploaded from an authorised release workstation using Fastlane. Keep credential files outside the repository. Read the version and track from the existing listing before choosing the file.

- **TestFlight.** Export the App Store distribution IPA from the archive in Organizer. On macOS, set `ASC_API_KEY_JSON` to the local Fastlane App Store Connect API key JSON, and set `IOS_APP_ID_PREFIX`, `IOS_RELEASE_VERSION` and `IOS_RELEASE_BUILD` to the approved values. Run `scripts/upload-testflight.sh path/to/DiasporaUnlocked.ipa`. The helper verifies the signed app and its distribution profile and uploads to that bundle ID. Select the processed build in TestFlight and add it to the test group.
- **Google Play testing.** Use the GitHub run above, which needs no key. Without GitHub, upload the signed bundle in Play Console. After an interrupted upload, first check the build or version code in the store before retrying.

Record both the console’s processing status and the installation through its testing service. Once the installed sign-in and Travel checks pass, use App Review or Play Publishing overview to submit the verified release with the listing’s existing settings.
