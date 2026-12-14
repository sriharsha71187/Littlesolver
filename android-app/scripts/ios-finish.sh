#!/usr/bin/env bash
# Finishes the generated iOS project (after `npm run prepare-ios`) for the App Store:
# version numbers, iPhone only for now (no iPad screenshots or layout review yet), and the
# export-compliance answer (the app only uses HTTPS, which is exempt).
# Usage: scripts/ios-finish.sh <version, e.g. 1.0.0> <build number, e.g. 3>
set -euo pipefail
cd "$(dirname "$0")/.."
VERSION="${1:?version}"; BUILD="${2:?build number}"
PLIST=ios/App/App/Info.plist
PBX=ios/App/App.xcodeproj/project.pbxproj
/usr/libexec/PlistBuddy -c "Delete :ITSAppUsesNonExemptEncryption" "$PLIST" 2>/dev/null || true
/usr/libexec/PlistBuddy -c "Add :ITSAppUsesNonExemptEncryption bool false" "$PLIST"
sed -i '' -E "s/MARKETING_VERSION = [^;]+;/MARKETING_VERSION = $VERSION;/; s/CURRENT_PROJECT_VERSION = [^;]+;/CURRENT_PROJECT_VERSION = $BUILD;/; s/TARGETED_DEVICE_FAMILY = \"?[0-9,]+\"?;/TARGETED_DEVICE_FAMILY = 1;/" "$PBX"
grep -E "MARKETING_VERSION|CURRENT_PROJECT_VERSION|TARGETED_DEVICE_FAMILY" "$PBX" | sort -u
