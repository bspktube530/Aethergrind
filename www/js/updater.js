// In-app updates (Android app only): look at the newest GitHub release, offer it, download it, hand it to Android's installer.
import { BUILD } from './version.js';

export const REPO = 'bspktube530/Aethergrind';
const plugin = () => window.Capacitor?.Plugins?.Updater;
export const isApp = () => !!(window.Capacitor?.isNativePlatform?.() && plugin());
export { BUILD };

// Reads a GitHub "latest release" answer. Returns null when it is not one of ours.
export function parseRelease(json) {
  const build = Number(/^build-(\d+)$/.exec(json?.tag_name || '')?.[1]);
  const asset = (json?.assets || []).find((a) => a.name === 'aethergrind.apk');
  if (!build || !asset?.browser_download_url?.startsWith('https://')) return null;
  return { build, url: asset.browser_download_url, size: asset.size || 0 };
}
export const isNewer = (release, mine = BUILD) => !!release && release.build > mine;

export async function latestRelease(fetcher = fetch) {
  const res = await fetcher(`https://api.github.com/repos/${REPO}/releases/latest`, { headers: { Accept: 'application/vnd.github+json' }, cache: 'no-store' });
  if (res.status === 404 || res.status === 401 || res.status === 403) throw new Error('private');
  if (!res.ok) throw new Error(`http ${res.status}`);
  const release = parseRelease(await res.json());
  if (!release) throw new Error('unrecognised');
  return release;
}

export const canInstall = async () => (await plugin().canInstall()).value;
export const openInstallSettings = () => plugin().openInstallSettings();
export async function downloadAndInstall(url, onProgress) {
  const sub = await plugin().addListener('progress', (e) => onProgress(e.loaded, e.total));
  try { await plugin().download({ url }); } finally { sub.remove?.(); }
  await plugin().install();
}
