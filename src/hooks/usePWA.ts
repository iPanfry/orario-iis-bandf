import { useCallback, useEffect, useState } from 'react';
import { Platform } from 'react-native';

interface UsePWAReturn {
  isOpened: boolean;
  isInstalledOnAndroid: boolean;
  triggerInstall: () => Promise<'accepted' | 'dismissed' | null>;
  androidHasAccepted: 'accepted' | 'dismissed' | null;
}

const MANIFEST_URL = 'https://iisbandf.altervista.org/manifest.json';

export default function usePWA(): UsePWAReturn {
  const [isOpened, setIsOpened] = useState(() => {
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      return window.matchMedia('(display-mode: standalone)').matches;
    }
    return false;
  });

  const [isInstalledOnAndroid, setIsInstalledOnAndroid] = useState(false);
  const [androidHasAccepted, setAndroidHasAccepted] = useState<'accepted' | 'dismissed' | null>(null);

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') {
      return;
    }

    setIsOpened(window.matchMedia('(display-mode: standalone)').matches);

    const handlePrompt = (e: Event) => {
      e.preventDefault();
      (window as any).__pwaInstallPrompt = e;
    };

    window.addEventListener('beforeinstallprompt', handlePrompt);

    let interval: ReturnType<typeof setInterval> | null = null;

    const checkInstalled = async () => {
      if ('getInstalledRelatedApps' in navigator) {
        const relatedApps = await (navigator as any).getInstalledRelatedApps();
        const isMatched = relatedApps.some(
          (app: any) => app.platform === 'webapp' && app.url === MANIFEST_URL
        );

        if (isMatched) {
          setIsInstalledOnAndroid(true);
          if (interval) clearInterval(interval);
          return true;
        }
      }
      return false;
    };

    checkInstalled().then((alreadyInstalled) => {
      if (!alreadyInstalled) {
        interval = setInterval(checkInstalled, 2000);
      }
    });

    return () => {
      if (interval) clearInterval(interval);
      window.removeEventListener('beforeinstallprompt', handlePrompt);
    };
  }, []);

  const triggerInstall = useCallback(async (): Promise<'accepted' | 'dismissed' | null> => {
    const prompt = typeof window !== 'undefined' ? (window as any).__pwaInstallPrompt : null;

    if (!prompt) {
      return null;
    }

    await prompt.prompt();
    const choiceResult = await prompt.userChoice;
    setAndroidHasAccepted(choiceResult.outcome);

    if (choiceResult.outcome === 'accepted' && typeof window !== 'undefined') {
      (window as any).__pwaInstallPrompt = null;
    }

    return choiceResult.outcome;
  }, []);

  return {
    isOpened,
    isInstalledOnAndroid,
    triggerInstall,
    androidHasAccepted,
  };
}
