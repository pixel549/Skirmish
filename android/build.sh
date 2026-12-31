#!/usr/bin/env bash
# Builds and signs Skirmish_v<versionName>.apk without Gradle or the Android SDK. Run `node build.mjs` first: it goes in as the
# built-in copy. Needs: apt install aapt apksigner zipalign dalvik-exchange, a JDK, and android-34's android.jar
# (github.com/Reginer/aosp-android-jar). KEYSTORE and KS_PASS are the owner's to keep and must never be committed: an APK
# signed with any other key won't install over the one people have.
set -euo pipefail
unset JAVA_TOOL_OPTIONS
cd "$(dirname "$0")"
: "${ANDROID_JAR:?}" "${KEYSTORE:?}" "${KS_PASS:?}"
OUT=build; rm -rf $OUT; mkdir -p $OUT/gen $OUT/obj $OUT/assets; cp ../index.html $OUT/assets/
aapt package -f -m -J $OUT/gen -S res -M AndroidManifest.xml -I "$ANDROID_JAR"
javac -nowarn -Xlint:-options -source 8 -target 8 -encoding UTF-8 -bootclasspath "$ANDROID_JAR" -d $OUT/obj $(find src $OUT/gen -name '*.java')
dalvik-exchange --dex --min-sdk-version=26 --output=$OUT/classes.dex $OUT/obj
aapt package -f -0 arsc -M AndroidManifest.xml -S res -A $OUT/assets -I "$ANDROID_JAR" -F $OUT/raw.apk   # Android 11+ refuses a squashed resources.arsc
(cd $OUT && aapt add raw.apk classes.dex >/dev/null)
zipalign -f -p 4 $OUT/raw.apk $OUT/aligned.apk
APK=../Skirmish_v$(sed -n 's/.*versionName="\([^"]*\)".*/\1/p' AndroidManifest.xml).apk
apksigner sign --v1-signing-enabled true --v2-signing-enabled true --v3-signing-enabled true --ks "$KEYSTORE" --ks-pass env:KS_PASS --out "$APK" $OUT/aligned.apk
rm -f "$APK.idsig"; apksigner verify --verbose "$APK" | head -4; zipalign -c -p 4 "$APK"; ls -la "$APK"
