// Run after `npx cap add android`: applies our icon and a version number to the generated project.
import { cpSync, rmSync, readFileSync, writeFileSync } from 'node:fs';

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
