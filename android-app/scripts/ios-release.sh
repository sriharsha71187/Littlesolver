#!/usr/bin/env bash
# Builds, signs and uploads LittleSolver to App Store Connect. Runs on a Mac with Xcode, where the
# Apple developer account is signed in (Xcode > Settings > Accounts). Use a throwaway clone of the
# repo, because scripts/build-app.sh edits the working tree.
# Usage: TEAM_ID=ABCDE12345 android-app/scripts/ios-release.sh <version> <build number> [--no-upload]
set -euo pipefail
cd "$(dirname "$0")/../.."
: "${TEAM_ID:?Set TEAM_ID to the 10-character Apple team id}"
VERSION="${1:?version}"; BUILD="${2:?build number}"; UPLOAD="${3:-}"
npm ci
./scripts/build-app.sh --here
cd android-app
rm -rf ios
npm ci
npm run prepare-ios
./scripts/ios-finish.sh "$VERSION" "$BUILD"
OUT="$PWD/build-ios"; rm -rf "$OUT"; mkdir -p "$OUT"
xcodebuild -project ios/App/App.xcodeproj -scheme App -configuration Release \
  -destination "generic/platform=iOS" -archivePath "$OUT/LittleSolver.xcarchive" \
  -allowProvisioningUpdates DEVELOPMENT_TEAM="$TEAM_ID" CODE_SIGN_STYLE=Automatic archive
DEST=upload; [ "$UPLOAD" = "--no-upload" ] && DEST=export
cat > "$OUT/ExportOptions.plist" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>method</key><string>app-store-connect</string>
  <key>destination</key><string>$DEST</string>
  <key>teamID</key><string>$TEAM_ID</string>
  <key>signingStyle</key><string>automatic</string>
  <key>uploadSymbols</key><true/>
  <key>manageAppVersionAndBuildNumber</key><false/>
</dict></plist>
PLIST
xcodebuild -exportArchive -archivePath "$OUT/LittleSolver.xcarchive" -exportPath "$OUT/export" \
  -exportOptionsPlist "$OUT/ExportOptions.plist" -allowProvisioningUpdates
echo "Done: $DEST of LittleSolver $VERSION ($BUILD)."
