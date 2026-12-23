import { useEffect, useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'cover' | 'subtle';
}

export function PWAInstallButton({ variant = 'cover' }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, isAndroid, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  useEffect(() => {
    if (!showGuide) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowGuide(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showGuide]);

  // Hide once already installed & opened from the home screen
  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      const outcome = await install();
      if (outcome === 'unavailable') {
        setShowGuide(true);
      }
      return;
    }
    setShowGuide(true);
  };

  const label = isInstallable
    ? 'Install on Device'
    : isAndroid
      ? 'Install on Android'
      : isIOS
        ? 'Install on iPad / iPhone'
        : 'Install on Tablet / Phone';

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={
          variant === 'cover'
            ? 'min-h-[44px] inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-[#5C3F31] hover:text-[#3A241A] border-b border-transparent hover:border-[#A68145] transition-colors cursor-pointer whitespace-nowrap shrink-0'
            : 'min-h-[42px] inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-[#3A241A] bg-[#EAE1D4] hover:bg-[#DFD3C2] rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0'
        }
      >
        {isInstallable ? (
          <Download className="w-3.5 h-3.5 text-[#A68145]" aria-hidden="true" />
        ) : (
          <Smartphone className="w-3.5 h-3.5 text-[#A68145]" aria-hidden="true" />
        )}
        <span>{label}</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Install Abide & Flourish on your device"
        >
          <button
            type="button"
            onClick={() => setShowGuide(false)}
            aria-label="Close installation guide"
            className="absolute inset-0 bg-[#3A241A]/35 backdrop-blur-[1px] cursor-pointer"
          />

          <div className="relative z-10 w-full max-w-md rounded-xl bg-[#FBF8F4] border border-[#D8CCC0] p-6 sm:p-7 shadow-2xl animate-page-settle text-left">
            <div className="flex items-start justify-between gap-4 border-b border-[#E6DDD1] pb-4">
              <div>
                <h3 className="font-display text-2xl font-medium text-[#3A241A] leading-tight">
                  Install Abide &amp; Flourish
                </h3>
                <p className="font-body text-xs text-[#785B4C] mt-1">
                  Add to your home screen for offline use on tablet or phone
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Close guide"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-md text-[#5C3F31] hover:text-[#3A241A] hover:bg-[#EAE1D4] cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-5 space-y-5 font-body text-sm leading-relaxed text-[#5C3F31]">
              <div>
                <p className="font-medium text-[#3A241A] mb-1.5">
                  Android Phone or Tablet (Chrome / Edge / Samsung Internet)
                </p>
                <ol className="list-decimal list-inside space-y-1 text-[13.5px]">
                  <li>Open the shared app link directly in your Android browser (not inside another app preview).</li>
                  <li>Tap the browser menu icon (three dots in the top or bottom corner).</li>
                  <li>Choose <span className="font-medium text-[#3A241A]">Install app</span> or <span className="font-medium text-[#3A241A]">Add to Home screen</span>.</li>
                  <li>Confirm to download the <span className="font-medium text-[#3A241A]">Abide</span> icon to your home screen.</li>
                </ol>
              </div>

              <div className="pt-4 border-t border-[#E6DDD1]">
                <p className="font-medium text-[#3A241A] mb-1.5">
                  iPad or iPhone (Safari)
                </p>
                <ol className="list-decimal list-inside space-y-1 text-[13.5px]">
                  <li>Tap the <span className="font-medium text-[#3A241A]">Share</span> button in Safari&rsquo;s toolbar.</li>
                  <li>Scroll down and tap <span className="font-medium text-[#3A241A]">Add to Home Screen</span>.</li>
                  <li>Tap <span className="font-medium text-[#3A241A]">Add</span> to launch it full-screen like a native app.</li>
                </ol>
              </div>

              <p className="text-xs italic text-[#785B4C] pt-2">
                Once installed, all 365 pages, doodles, and bookmarks open smoothly offline and stay
                saved privately on your device.
              </p>
            </div>

            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="min-h-[44px] px-6 bg-[#3A241A] text-[#FBF8F4] text-xs font-medium rounded-md hover:bg-[#4E3427] transition-colors cursor-pointer"
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
