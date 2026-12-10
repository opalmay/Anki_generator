import { useRegisterSW } from 'virtual:pwa-register/react';
import { RefreshCw, X } from 'lucide-react';

/** Offline-ready / new-version bar driven by the service worker registration. */
export function UpdatePrompt() {
  const {
    offlineReady: [offlineReady, setOfflineReady],
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW();

  if (!offlineReady && !needRefresh) return null;

  const close = () => {
    setOfflineReady(false);
    setNeedRefresh(false);
  };

  return (
    <div className="fixed bottom-4 right-4 z-50 max-w-sm bg-ctp-base border border-ctp-surface1 rounded-lg shadow-lg p-3 flex items-start gap-3">
      <div className="text-sm text-ctp-text flex-1">
        {needRefresh ? 'A new version is available.' : 'Ready to work offline.'}
      </div>
      {needRefresh && (
        <button
          onClick={() => void updateServiceWorker(true)}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium bg-ctp-mauve text-ctp-crust rounded hover:bg-ctp-lavender"
        >
          <RefreshCw className="w-3 h-3" /> Reload
        </button>
      )}
      <button onClick={close} aria-label="Dismiss" className="p-1 hover:bg-ctp-surface0 rounded">
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}
