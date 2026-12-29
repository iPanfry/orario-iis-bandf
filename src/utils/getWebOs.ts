export type WebOS = 'macos' | 'ios' | 'windows' | 'android' | 'linux' | 'unknown';

export default function getWebOS(): WebOS {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return 'unknown';
  }

  // 1. API moderna per browser Chromium (Chrome, Edge, Opera, ecc.)
  const nav = navigator as any;
  const platformData = nav.userAgentData?.platform?.toLowerCase();

  if (platformData) {
    if (platformData.includes('mac')) return 'macos';
    if (platformData.includes('win')) return 'windows';
    if (platformData.includes('android')) return 'android';
    if (platformData.includes('linux')) return 'linux';
  }

  // 2. UserAgent (Necessario per Safari, Firefox e versioni precedenti)
  const ua = navigator.userAgent;

  // Gestione specifica iPad (Safari su iPadOS si spaccia per Mac ma ha touch screen)
  const isIPad = /Macintosh/i.test(ua) && (navigator.maxTouchPoints ?? 0) > 1;
  if (isIPad || /iPhone|iPod|iPad/i.test(ua)) return 'ios';

  if (/Android/i.test(ua)) return 'android';
  if (/Win/i.test(ua)) return 'windows';
  if (/Mac/i.test(ua)) return 'macos';
  if (/Linux/i.test(ua)) return 'linux';

  return 'unknown';
}
