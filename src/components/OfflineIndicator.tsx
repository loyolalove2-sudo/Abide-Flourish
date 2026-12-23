import { useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';

export function OfflineIndicator() {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-5 left-5 z-[60] inline-flex items-center gap-2 px-4 py-2 rounded-md bg-[#EAE1D4] border border-[#C9B9A6] text-xs font-medium text-[#3A241A] shadow-md"
    >
      <WifiOff className="w-3.5 h-3.5 text-[#785B4C]" aria-hidden="true" />
      <span>Offline mode — entries remain saved on this device</span>
    </div>
  );
}
