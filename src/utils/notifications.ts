const VAPID_PUBLIC_KEY = 'BBwHQSQYulKzEvVvV86F9PptAFkmx-sHN77uEQOTtfArZLYQFC1Mh2_tqNeeS_luVP86TmO9R5GIgVsle-fHVB0';
const BASE_PATH = "/";
const SW_PATH = '/sw.js';
const SUBSCRIBE_API_URL = '/api/notifiche/subscribe.php';

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);

  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export function isPushSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window
  );
}

async function getOrRegisterServiceWorker(): Promise<ServiceWorkerRegistration> {
  if (!('serviceWorker' in navigator)) {
    throw new Error('Service Worker non supportato.');
  }

  let registration = await navigator.serviceWorker.getRegistration(BASE_PATH);

  if (!registration) {
    registration = await navigator.serviceWorker.register(SW_PATH, {
      scope: BASE_PATH,
    });
  }

  if (registration.active) {
    return registration;
  }

  const pendingWorker = registration.installing || registration.waiting;
  if (pendingWorker) {
    await new Promise<void>((resolve) => {
      if (pendingWorker.state === 'activated') {
        return resolve();
      }
      pendingWorker.addEventListener('statechange', (event: any) => {
        if (event.target.state === 'activated') {
          resolve();
        }
      });
      setTimeout(resolve, 3000);
    });
  }

  const readyPromise = navigator.serviceWorker.ready;
  const timeoutPromise = new Promise<ServiceWorkerRegistration>((resolve) =>
    setTimeout(() => resolve(registration!), 3000)
  );

  return await Promise.race([readyPromise, timeoutPromise]);
}

export async function isNotificationConsentApproved(): Promise<boolean> {
  if (!isPushSupported() || Notification.permission !== 'granted') {
    return false;
  }

  try {
    const registration = await navigator.serviceWorker.getRegistration(BASE_PATH);
    if (!registration) {
      return false;
    }

    const subscription = await registration.pushManager.getSubscription();
    return subscription !== null;
  } catch {
    return false;
  }
}

export async function askNotificationConsent(NCAStatus: boolean, classe?: string, docente?: string): Promise<boolean> {
  if (!isPushSupported()) {
    return false;
  }

  try {
    const permission = await Notification.requestPermission();
    if (permission !== 'granted') {
      return false;
    }

    const registration = await getOrRegisterServiceWorker();
    let subscription = await registration.pushManager.getSubscription();
    if (!subscription) {
      const applicationServerKey = urlBase64ToUint8Array(VAPID_PUBLIC_KEY);
      subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: applicationServerKey as BufferSource,
      });
    }

    const payload = {
      ...subscription.toJSON(),
      data: {
        NCAStatus: NCAStatus,
        classe: classe ?? null,
        docente: docente ?? null
      },
    };

    const res = await fetch(SUBSCRIBE_API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    return res.ok;
  } catch (err) {
    console.error('[WebPush] Errore salvataggio notifica:', err);
    return false;
  }
}

/**
 * Invia al server i dati di una sottoscrizione push già esistente,
 * senza richiedere nuovamente il permesso e senza crearne una nuova.
 */
export async function pushExistentDataToServer(
  NCAStatus: boolean,
  classe?: string,
  docente?: string
): Promise<boolean> {
  if (!isPushSupported()) {
    console.warn('[WebPush] Push non supportato: invio dati dispositivo saltato.');
    return false;
  }

  try {
    const registration = await navigator.serviceWorker.getRegistration(BASE_PATH);
    if (!registration) {
      console.warn('[WebPush] Nessuna registrazione service worker nello scope atteso.');
      return false;
    }

    const subscription = await registration.pushManager.getSubscription();
    if (!subscription) {
      console.warn('[WebPush] Nessuna sottoscrizione push esistente da inviare.');
      return false;
    }

    const payload = {
      ...subscription.toJSON(),
      data: {
        NCAStatus,
        classe: classe ?? null,
        docente: docente ?? null,
      },
    };

    const response = await fetch(SUBSCRIBE_API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    return response.ok;
  } catch (err) {
    console.error('[WebPush] Errore invio subscription esistente:', err);
    return false;
  }
}