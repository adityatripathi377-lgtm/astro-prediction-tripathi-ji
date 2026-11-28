import React from 'react';
import { MessageCircle, Phone } from 'lucide-react';
import type { KundliResult } from '../types/kundli';

export interface AstrologerContact {
  id: string;
  name: string;
  roleHi: string;
  roleEn: string;
  phones: string[];
}

export const ASTROLOGERS: AstrologerContact[] = [
  {
    id: 'shiv_shankar_tiwari',
    name: 'Astrologer Shiv Shankar Tiwari Ji',
    roleHi: 'वरिष्ठ वैदिक ज्योतिषाचार्य · कुंडली, विवाह व मुहूर्त परामर्श',
    roleEn: 'Senior Vedic Astrologer · Kundli, Milan & Muhurat Consultation',
    phones: ['9891199085', '8800619065'],
  },
  {
    id: 'aditya_tripathi',
    name: 'Astrologer Aditya Tripathi',
    roleHi: 'वैदिक ज्योतिष एवं कुंडली विश्लेषक · रत्न व उपाय परामर्श',
    roleEn: 'Vedic Astrologer · Kundli Analysis, Gemstones & Remedies',
    phones: ['9711269596'],
  },
];

export function buildWhatsAppChatUrl(
  mobile10: string,
  astrologerName?: string,
  activeKundli?: KundliResult | null,
  contextTopic?: string
): string {
  const digits = mobile10.replace(/\D/g, '').slice(-10);
  const lines: string[] = [
    astrologerName
      ? `नमस्ते ${astrologerName} 🙏 मुझे Apni Kundli ऐप से आपसे ज्योतिष परामर्श लेना है।`
      : 'नमस्ते आचार्य जी 🙏 मुझे Apni Kundli ऐप से आपसे ज्योतिष परामर्श लेना है।',
  ];

  if (contextTopic) {
    lines.push(`विषय: ${contextTopic}`);
  }

  if (activeKundli) {
    const bd = activeKundli.birthDetails;
    lines.push(
      `कुंडली विवरण: ${bd.name} (${bd.date}, ${bd.time}, ${bd.city.nameHi}) · ${activeKundli.ascendant.rashiNameHi} लग्न`
    );
  }

  return `https://wa.me/91${digits}?text=${encodeURIComponent(lines.join('\n'))}`;
}

interface AstrologerConsultStripProps {
  variant?: 'home-cream' | 'obsidian' | 'light-form' | 'compact' | 'footer';
  language?: 'hi-IN' | 'en-IN';
  activeKundli?: KundliResult | null;
  contextTopic?: string;
}

export const AstrologerConsultStrip: React.FC<AstrologerConsultStripProps> = ({
  variant = 'obsidian',
  language = 'hi-IN',
  activeKundli = null,
  contextTopic,
}) => {
  const isEn = language.startsWith('en');

  if (variant === 'footer') {
    return (
      <div className="w-full flex flex-col md:flex-row md:items-center justify-between gap-3 pt-3 border-t border-[var(--ak-border)]/60">
        <div className="flex items-center gap-2 text-xs font-semibold text-[var(--ak-gold-champagne)]">
          <MessageCircle className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>
            {isEn
              ? 'Talk Directly to Our Astrologers on WhatsApp:'
              : 'आचार्य जी से WhatsApp पर सीधी बात करें:'}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          {ASTROLOGERS.map((astro) =>
            astro.phones.map((phone) => (
              <a
                key={`${astro.id}-${phone}`}
                href={buildWhatsAppChatUrl(phone, astro.name, activeKundli, contextTopic)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-xl bg-emerald-500/12 border border-emerald-500/35 text-emerald-200 hover:bg-emerald-500/22 hover:border-emerald-400 transition whitespace-nowrap"
              >
                <MessageCircle className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span className="font-semibold">{astro.name}:</span>
                <span className="font-mono-tabular font-bold text-white">{phone}</span>
              </a>
            ))
          )}
        </div>
      </div>
    );
  }

  if (variant === 'compact') {
    return (
      <div className="rounded-2xl border border-emerald-500/35 bg-[#0F1722]/90 p-3.5 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-bold text-emerald-300">
            <MessageCircle className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>
              {isEn ? 'Talk to Astrologer (Direct WhatsApp)' : 'ज्योतिषी से सीधी बात (WhatsApp)'}
            </span>
          </div>
          <span className="text-[11px] text-[var(--ak-muted)]">
            {isEn ? 'Tap number' : 'टच करें'}
          </span>
        </div>

        <div className="space-y-2">
          {ASTROLOGERS.map((astro) => (
            <div
              key={astro.id}
              className="rounded-xl bg-black/30 border border-white/10 p-2.5 space-y-1.5"
            >
              <div className="text-xs font-bold text-[var(--ak-gold-champagne)]">
                {astro.name}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {astro.phones.map((phone) => (
                  <a
                    key={phone}
                    href={buildWhatsAppChatUrl(phone, astro.name, activeKundli, contextTopic)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold tabular-nums transition shadow-sm"
                  >
                    <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{phone}</span>
                  </a>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (variant === 'light-form') {
    return (
      <div className="border-t border-orange-200 bg-[#FFF9F2] p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-bold text-[#2A114B]">
            <MessageCircle className="w-4 h-4 text-[#128C7E] shrink-0" />
            <span>
              {isEn
                ? 'Talk Directly to Astrologer on WhatsApp'
                : 'आचार्य जी से WhatsApp पर सीधी बात करें'}
            </span>
          </div>
          <span className="text-[11px] font-semibold text-[#128C7E]">
            {isEn ? 'Tap to Chat' : 'चैट खोलें'}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-2.5">
          {ASTROLOGERS.map((astro) => (
            <div
              key={astro.id}
              className="rounded-xl border border-orange-200 bg-white p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 shadow-xs"
            >
              <div className="min-w-0">
                <div className="text-sm font-bold text-[#1F1F1F]">{astro.name}</div>
                <div className="text-[11px] text-gray-600">
                  {isEn ? astro.roleEn : astro.roleHi}
                </div>
              </div>
              <div className="flex flex-wrap gap-2 shrink-0">
                {astro.phones.map((phone) => (
                  <a
                    key={phone}
                    href={buildWhatsAppChatUrl(phone, astro.name, activeKundli, contextTopic)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 min-h-[42px] px-3.5 py-2 rounded-lg bg-[#1FAF5A] hover:bg-[#19994D] text-white text-xs font-bold tabular-nums shadow-xs transition"
                  >
                    <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{phone}</span>
                  </a>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (variant === 'home-cream') {
    return (
      <section
        aria-label={isEn ? 'Talk to Astrologer on WhatsApp' : 'ज्योतिषी से सीधी WhatsApp बात'}
        className="rounded-3xl p-4 sm:p-6 border border-[#C6A15B]/55 shadow-[0_10px_28px_rgba(42,17,75,0.1)] space-y-4"
        style={{
          background: 'linear-gradient(160deg, #FFFDF8 0%, #F9EED7 100%)',
        }}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#C6A15B]/35">
          <div className="space-y-0.5">
            <h2 className="text-base sm:text-lg font-display font-bold text-[#2A114B] flex items-center gap-2">
              <MessageCircle className="w-5 h-5 text-[#17984E] shrink-0" />
              <span>
                {isEn
                  ? 'Talk to Astrologer · Direct WhatsApp Chat'
                  : 'आचार्य जी से सीधी बात करें · WhatsApp परामर्श'}
              </span>
            </h2>
            <p className="text-xs text-[#5B4578]">
              {isEn
                ? 'Tap any mobile number below to open WhatsApp consultation directly.'
                : 'सीधे WhatsApp चैट शुरू करने के लिए नीचे किसी भी नंबर पर टच करें।'}
            </p>
          </div>
          <span className="text-[11px] font-bold text-[#17984E] whitespace-nowrap">
            WhatsApp Consultation · +91
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {ASTROLOGERS.map((astro) => (
            <div
              key={astro.id}
              className="rounded-2xl p-4 border border-[#C6A15B]/45 bg-white/90 shadow-xs flex flex-col justify-between gap-3"
            >
              <div className="space-y-1">
                <div className="text-sm sm:text-base font-bold text-[#240E42]">
                  {astro.name}
                </div>
                <p className="text-xs text-[#5B4578] leading-snug">
                  {isEn ? astro.roleEn : astro.roleHi}
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                {astro.phones.map((phone) => (
                  <a
                    key={phone}
                    href={buildWhatsAppChatUrl(phone, astro.name, activeKundli, contextTopic)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-xl bg-[#1FAF5A] hover:bg-[#19994D] active:scale-[0.98] text-white text-xs sm:text-sm font-bold tabular-nums shadow-sm transition"
                  >
                    <MessageCircle className="w-4 h-4 shrink-0" />
                    <span>{phone}</span>
                    <span className="text-[11px] font-semibold opacity-95">
                      · WhatsApp
                    </span>
                  </a>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>
    );
  }

  // Default: variant === 'obsidian' (matches all inner royal obsidian cards)
  return (
    <section
      aria-label={isEn ? 'Talk to Astrologer on WhatsApp' : 'ज्योतिषी से सीधी WhatsApp बात'}
      className="obsidian-card rounded-2xl p-4 sm:p-6 border border-[#C6A15B]/40 space-y-4 no-print"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[var(--ak-border)]">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-300">
            <MessageCircle className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>
              {isEn ? 'DIRECT ASTROLOGER CONSULTATION' : 'सीधा ज्योतिष परामर्श · WHATSAPP चैट'}
            </span>
          </div>
          <h2 className="text-base sm:text-lg font-display font-bold text-[var(--ak-gold-champagne)]">
            {isEn
              ? 'Talk to Our Astrologers Directly on WhatsApp'
              : 'आचार्य जी से कुंडली व उपाय हेतु WhatsApp पर सीधी बात करें'}
          </h2>
        </div>
        <span className="text-xs text-[var(--ak-muted)] whitespace-nowrap">
          {isEn ? 'Tap any number to open WhatsApp' : 'टच करते ही WhatsApp चैट खुलेगी'}
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {ASTROLOGERS.map((astro) => (
          <div
            key={astro.id}
            className="obsidian-surface-sub rounded-xl p-4 flex flex-col justify-between gap-3"
          >
            <div className="space-y-1">
              <div className="text-sm sm:text-base font-bold text-[var(--ak-gold-champagne)]">
                {astro.name}
              </div>
              <div className="text-xs text-[var(--ak-muted)] leading-snug">
                {isEn ? astro.roleEn : astro.roleHi}
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {astro.phones.map((phone) => (
                <a
                  key={phone}
                  href={buildWhatsAppChatUrl(phone, astro.name, activeKundli, contextTopic)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-xl bg-[#1FAF5A] hover:bg-[#19994D] active:scale-[0.98] text-white text-xs sm:text-sm font-bold tabular-nums shadow-sm transition"
                >
                  <MessageCircle className="w-4 h-4 shrink-0" />
                  <Phone className="w-3.5 h-3.5 shrink-0 opacity-90" />
                  <span>{phone}</span>
                </a>
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};
