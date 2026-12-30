// Offers the home screen before the first draw. It never blocks anyone who doesn't want it.

interface InstallEvent extends Event { prompt(): Promise<unknown> }
let ready: InstallEvent | null = null;
addEventListener('beforeinstallprompt', e => {
  e.preventDefault();
  ready = e as InstallEvent;
});

const installed = () =>
  matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;
const isApple = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
const isPhone = () => isApple() || /Android/.test(navigator.userAgent);

export const shouldOffer = () => isPhone() && !installed();
export const canInstallNow = () => ready !== null;
export const installNow = async () => { await ready?.prompt(); ready = null; };

export const WHY = isApple()
  ? 'Keep Lola’s Notebook on your home screen? It opens like an app, and your cards are safer there. Safari can clear them if you don’t visit for a week.'
  : 'Keep Lola’s Notebook on your home screen? It opens like an app, and your cards are safer there.';
export const HOW = isApple()
  ? 'Tap Share, then Add to Home Screen. If you can’t see Share, tap the three dots first. Then open it from your home screen, because cards drawn here may not move across.'
  : 'Open your browser’s menu and tap Add to home screen, or Install.';

/** Works offline after the first visit. Only possible on a secure address. */
export function workOffline() {
  if (import.meta.env.PROD && 'serviceWorker' in navigator)
    addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => { /* it still works online */ }));
}

/** Ask the phone not to clear the notebook when it runs low on space. */
export function askToStay() {
  void navigator.storage?.persist?.().catch(() => false);
}
