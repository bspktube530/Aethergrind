// Run after `npx cap add android`: applies our icon and a version number to the generated project.
import { cpSync, rmSync, readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';

const res = 'android/app/src/main/res';
cpSync('resources/android/res', res, { recursive: true });
rmSync(`${res}/mipmap-anydpi-v26`, { recursive: true, force: true }); // the default adaptive icon would override ours

const file = 'android/app/build.gradle';
const build = Number(process.env.BUILD_NUMBER || 1);
const { version } = JSON.parse(readFileSync('package.json', 'utf8'));
const gradle = readFileSync(file, 'utf8');
if (!/versionCode \d+/.test(gradle)) throw new Error('versionCode not found in build.gradle');
writeFileSync(file, gradle.replace(/versionCode \d+/, `versionCode ${build}`).replace(/versionName "[^"]*"/, `versionName "${version}.${build}"`));
console.log(`Android project prepared, version ${version}.${build}`);

// Sign with the project's own debug key by explicit path. Relying on ~/.android is unreliable on
// build servers, and a different key on each build makes Android refuse to install updates.
writeFileSync(file, `${readFileSync(file, 'utf8')}
android {
    signingConfigs {
        debug {
            storeFile file('../../android-signing/debug.keystore')
            storePassword 'android'
            keyAlias 'androiddebugkey'
            keyPassword 'android'
        }
    }
}
`);

// The build number the app compares against the newest release when it checks for updates.
writeFileSync('www/js/version.js', `// Written by the build. 0 means a development copy.\nexport const BUILD = ${build};\n`);

// A small native plugin that downloads the new APK and starts Android's installer (see src: android-plugin/).
const { appId } = JSON.parse(readFileSync('capacitor.config.json', 'utf8'));
const javaDir = `android/app/src/main/java/${appId.replaceAll('.', '/')}`;
mkdirSync(javaDir, { recursive: true });
for (const f of ['UpdaterPlugin.java', 'MainActivity.java']) writeFileSync(`${javaDir}/${f}`, readFileSync(`android-plugin/${f}`, 'utf8').replaceAll('__APP_ID__', appId));
const manifestFile = 'android/app/src/main/AndroidManifest.xml';
let manifest = readFileSync(manifestFile, 'utf8');
if (!manifest.includes('REQUEST_INSTALL_PACKAGES')) manifest = manifest.replace('</manifest>', '    <uses-permission android:name="android.permission.REQUEST_INSTALL_PACKAGES" />\n</manifest>');
if (!manifest.includes('.fileprovider')) throw new Error('The generated manifest has no FileProvider: the updater cannot hand the APK to Android.');
writeFileSync(manifestFile, manifest);
console.log('Updater plugin installed');
