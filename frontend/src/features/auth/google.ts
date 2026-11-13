/**
 * Google-ээр нэвтрэх (Google Identity Services, OAuth popup). Client ID: frontend/.env дотор VITE_GOOGLE_CLIENT_ID.
 * Авсан access token-ийг backend (/api/auth/google) шалгаж, өөрийн token олгоно.
 */
const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined;
const SRC = 'https://accounts.google.com/gsi/client';

type TokenResponse = { access_token?: string; error?: string };
type TokenClient = { requestAccessToken: () => void };
type Gis = { accounts: { oauth2: { initTokenClient: (cfg: { client_id: string; scope: string; callback: (r: TokenResponse) => void; error_callback: (e: { type?: string }) => void }) => TokenClient } } };

const gis = () => (window as unknown as { google?: Gis }).google;

let script: Promise<void> | undefined;

/** Скриптийг урьдчилан ачаална (товшилтын үед popup хориглогдохгүй байхын тулд) */
export function preloadGoogle(): Promise<void> {
  if (!CLIENT_ID) return Promise.resolve();
  script ??= new Promise((resolve, reject) => {
    const el = document.createElement('script');
    el.src = SRC;
    el.async = true;
    el.onload = () => resolve();
    el.onerror = () => { script = undefined; reject(new Error('google script')); };
    document.head.appendChild(el);
  });
  return script;
}

export class GoogleError extends Error {
  readonly reason: 'cancelled' | 'unavailable' | 'failed';

  constructor(reason: 'cancelled' | 'unavailable' | 'failed') {
    super(reason);
    this.reason = reason;
  }
}

export function requestGoogleToken(): Promise<string> {
  return new Promise((resolve, reject) => {
    const api = gis();
    if (!CLIENT_ID) return reject(new GoogleError('unavailable'));
    if (!api) return reject(new GoogleError('failed'));
    api.accounts.oauth2
      .initTokenClient({
        client_id: CLIENT_ID,
        scope: 'openid email profile',
        callback: (r) => (r.access_token ? resolve(r.access_token) : reject(new GoogleError('failed'))),
        error_callback: (e) => reject(new GoogleError(e.type === 'popup_closed' ? 'cancelled' : 'failed')),
      })
      .requestAccessToken();
  });
}
