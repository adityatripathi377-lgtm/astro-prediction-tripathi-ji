import React, { useEffect, useRef, useState } from 'react';
import { Check, Copy, ExternalLink, Share2 } from 'lucide-react';
import {
  SHARE_DESCRIPTION,
  SHARE_TITLE,
  getPublicAppUrl,
  getWhatsAppShareUrl,
  shareAppWithOriginalLogo,
} from '../lib/shareApp';

interface ShareAppButtonProps {
  variant?: 'header' | 'toolbar';
  language?: 'hi-IN' | 'en-IN';
}

export const ShareAppButton: React.FC<ShareAppButtonProps> = ({
  variant = 'header',
  language = 'hi-IN',
}) => {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [sharing, setSharing] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const isEn = language.startsWith('en');

  const shareUrl = getPublicAppUrl();
  const whatsappUrl = getWhatsAppShareUrl(shareUrl);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const handleShareClick = async () => {
    if (sharing) return;
    setSharing(true);
    try {
      const result = await shareAppWithOriginalLogo();
      if (result === 'fallback') {
        setOpen((prev) => !prev);
      }
    } finally {
      setSharing(false);
    }
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // Fallback ignored gracefully
    }
  };

  return (
    <div ref={containerRef} className="relative shrink-0 no-print">
      <button
        type="button"
        onClick={handleShareClick}
        disabled={sharing}
        aria-expanded={open}
        aria-label={isEn ? 'Share Apni Kundli' : 'ऐप और Logo शेयर करें'}
        title={isEn ? 'Share on WhatsApp / Mobile' : 'WhatsApp / Android पर शेयर करें'}
        className={
          variant === 'header'
            ? 'min-h-[40px] px-2.5 sm:px-3.5 py-2 rounded-lg obsidian-btn-outline text-xs sm:text-sm font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C6A15B]'
            : 'min-h-[42px] px-3.5 py-2 rounded-xl obsidian-btn-outline text-xs sm:text-sm font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer'
        }
      >
        <Share2 className="w-4 h-4 text-[var(--ak-gold)]" />
        <span className={variant === 'header' ? 'hidden md:inline' : 'inline'}>
          {isEn ? 'Share' : 'शेयर'}
        </span>
      </button>

      {open && (
        <div
          role="dialog"
          aria-label={isEn ? 'Share Options' : 'ऐप शेयर विकल्प'}
          className="absolute right-0 mt-2 w-72 sm:w-80 rounded-2xl obsidian-card p-3.5 z-50 text-left"
        >
          <div className="flex items-center gap-3 pb-3 border-b border-[var(--ak-border)]">
            <img
              src="/logo.jpg"
              alt="Apni Kundli Original Logo"
              className="w-12 h-12 rounded-xl object-cover border border-[#C6A15B] shrink-0"
            />
            <div className="min-w-0">
              <div className="text-xs font-bold text-[var(--ak-text)] truncate">
                {SHARE_TITLE}
              </div>
              <p className="mt-0.5 text-[11px] text-[var(--ak-muted)] line-clamp-2 leading-snug">
                {SHARE_DESCRIPTION}
              </p>
            </div>
          </div>

          <div className="mt-3 space-y-2">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setOpen(false)}
              className="w-full min-h-[40px] px-3.5 py-2 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold flex items-center justify-between transition-colors"
            >
              <span>{isEn ? 'Share via WhatsApp' : 'WhatsApp पर शेयर करें'}</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>

            <button
              type="button"
              onClick={handleCopyLink}
              className="w-full min-h-[40px] px-3.5 py-2 rounded-xl obsidian-btn-outline text-xs font-medium flex items-center justify-between cursor-pointer"
            >
              <span>
                {copied
                  ? isEn
                    ? 'Link Copied!'
                    : 'लिंक कॉपी हो गया!'
                  : isEn
                  ? 'Copy App Link'
                  : 'ऐप लिंक कॉपी करें'}
              </span>
              {copied ? (
                <Check className="w-3.5 h-3.5 text-emerald-500" />
              ) : (
                <Copy className="w-3.5 h-3.5 text-[var(--ak-muted)]" />
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
