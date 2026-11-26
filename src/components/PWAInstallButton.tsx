import React, { useState } from 'react';
import { Download, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  language?: 'hi-IN' | 'en-IN';
  variant?: 'header' | 'card';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  language = 'hi-IN',
  variant = 'header',
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const isEn = language.startsWith('en');

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        aria-label={isEn ? 'Install Apni Kundli App' : 'ऐप इंस्टॉल करें'}
        title={isEn ? 'Add to Home Screen' : 'होम स्क्रीन पर जोड़ें'}
        className={
          variant === 'card'
            ? 'min-h-[42px] px-4 py-2 rounded-xl obsidian-btn-gold text-xs sm:text-sm font-semibold flex items-center gap-2 cursor-pointer whitespace-nowrap'
            : 'min-h-[38px] sm:min-h-[40px] px-2.5 py-2 rounded-lg obsidian-btn-outline text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0'
        }
      >
        <Download className="w-4 h-4 text-[var(--ak-gold)]" />
        <span className={variant === 'header' ? 'hidden md:inline' : ''}>
          {isEn ? 'Install App' : 'इंस्टॉल'}
        </span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          aria-label={isEn ? 'Install on iPhone / iPad' : 'iPhone पर इंस्टॉल करें'}
          title={isEn ? 'Add to Home Screen' : 'होम स्क्रीन पर जोड़ें'}
          className={
            variant === 'card'
              ? 'min-h-[42px] px-4 py-2 rounded-xl obsidian-btn-outline text-xs sm:text-sm font-semibold flex items-center gap-2 cursor-pointer whitespace-nowrap'
              : 'min-h-[38px] sm:min-h-[40px] px-2 sm:px-2.5 py-2 rounded-lg obsidian-btn-outline text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0'
          }
        >
          <Smartphone className="w-4 h-4 text-[var(--ak-gold)]" />
          <span className={variant === 'header' ? 'hidden md:inline' : ''}>
            {isEn ? 'Add App' : 'ऐप जोड़ें'}
          </span>
        </button>

        {showIOSGuide && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="ios-install-title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
          >
            <div className="w-full max-w-sm obsidian-card rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <h3
                  id="ios-install-title"
                  className="text-lg font-display font-bold text-[var(--ak-gold-champagne)]"
                >
                  {isEn ? 'Install on iPhone / iPad' : 'iPhone / iPad पर इंस्टॉल करें'}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Close"
                  className="min-h-[36px] min-w-[36px] rounded-lg obsidian-btn-outline flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <ol className="space-y-2.5 text-sm text-[var(--ak-text)] leading-relaxed">
                <li className="flex items-start gap-2">
                  <span className="font-bold text-[var(--ak-gold)]">1.</span>
                  <span>
                    {isEn ? (
                      <>
                        Tap the <strong>Share</strong> icon (<Share className="inline w-3.5 h-3.5" />) in Safari’s bottom/top bar.
                      </>
                    ) : (
                      <>
                        Safari बार में नीचे/ऊपर <strong>Share</strong> बटन (<Share className="inline w-3.5 h-3.5" />) पर टैप करें।
                      </>
                    )}
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="font-bold text-[var(--ak-gold)]">2.</span>
                  <span>
                    {isEn ? (
                      <>
                        Scroll down and tap <strong>Add to Home Screen</strong>.
                      </>
                    ) : (
                      <>
                        नीचे स्क्रॉल करके <strong>Add to Home Screen</strong> चुनें।
                      </>
                    )}
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="font-bold text-[var(--ak-gold)]">3.</span>
                  <span>
                    {isEn
                      ? 'Tap Add in the top-right corner to launch Apni Kundli like a native app.'
                      : 'ऊपर दाईं ओर Add दबाएँ — Apni Kundli ऐप की तरह होम स्क्रीन पर जुड़ जाएगा।'}
                  </span>
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full min-h-[44px] rounded-xl obsidian-btn-gold text-sm cursor-pointer"
              >
                {isEn ? 'Got It' : 'ठीक है'}
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
