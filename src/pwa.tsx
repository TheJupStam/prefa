import { useEffect, useState } from 'react';
import { registerSW } from 'virtual:pwa-register';
import { getDict, type Lang } from './ui/i18n';

declare const __APP_VERSION__: string;
export const APP_VERSION = __APP_VERSION__;

const CHECK_EVERY_MS = 3 * 60 * 60 * 1000;

/** Offline support + update flow: a new version downloads in the background and the banner asks before reloading. */
export function UpdateBanner() {
  const [apply, setApply] = useState<null | (() => void)>(null);

  useEffect(() => {
    const updateSW = registerSW({
      onNeedRefresh: () => setApply(() => () => void updateSW(true)),
      onRegisteredSW(_url, reg) {
        if (!reg) return;
        const check = () => {
          if (navigator.onLine) reg.update().catch(() => {});
        };
        // An installed app can stay open for days without navigating, so check on return to foreground and periodically.
        const onVis = () => document.visibilityState === 'visible' && check();
        document.addEventListener('visibilitychange', onVis);
        window.addEventListener('online', check);
        setInterval(check, CHECK_EVERY_MS);
      },
    });
  }, []);

  if (!apply) return null;
  const d = getDict(((localStorage.getItem('prefa-lang') as Lang) || 'el'));
  return (
    <div className="update-banner" role="status">
      <span>{d.updateReady}</span>
      <button className="primary" onClick={apply}>
        {d.updateBtn}
      </button>
    </div>
  );
}
