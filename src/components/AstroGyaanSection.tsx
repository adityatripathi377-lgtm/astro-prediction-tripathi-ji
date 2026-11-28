import React, { useMemo, useState } from 'react';
import { BookOpen, ChevronDown, ChevronUp, MessageCircle, Search, Sparkles } from 'lucide-react';
import { ASTRO_GYAAN_ITEMS } from '../data/astroGyaanData.ts';
import { useSiteConfig } from '../context/SiteConfigContext.tsx';
import { AstrologerConsultStrip } from './AstrologerConsultStrip';
import type { AstroGyaanItem, LanguageCode } from '../types/kundli.ts';

interface AstroGyaanSectionProps {
  lang?: LanguageCode;
  onAskAstroVaani?: (question: string) => void;
}

type CategoryFilter = 'all' | AstroGyaanItem['category'];

const CATEGORY_LABELS: { id: CategoryFilter; labelHi: string; labelEn: string }[] = [
  { id: 'all', labelHi: 'सभी विषय', labelEn: 'All Topics' },
  { id: 'planets', labelHi: 'ग्रह व अयनांश', labelEn: 'Planets & Ayanamsa' },
  { id: 'houses', labelHi: 'भाव व लग्न', labelEn: 'Houses & Lagna' },
  { id: 'yogas_doshas', labelHi: 'योग व दोष', labelEn: 'Yogas & Doshas' },
  { id: 'dasha_gochar', labelHi: 'दशा व गोचर', labelEn: 'Dasha & Gochar' },
  { id: 'vargas', labelHi: 'वर्ग व षड्बल', labelEn: 'Vargas & Shadbala' },
  { id: 'remedies', labelHi: 'रत्न व उपाय', labelEn: 'Gems & Remedies' },
];

export const AstroGyaanSection: React.FC<AstroGyaanSectionProps> = ({
  lang = 'hi',
  onAskAstroVaani,
}) => {
  const { siteConfig } = useSiteConfig();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<CategoryFilter>('all');
  const [expandedId, setExpandedId] = useState<string>(ASTRO_GYAAN_ITEMS[0]?.id ?? '');
  const [displayLang, setDisplayLang] = useState<LanguageCode>(lang);

  const isEn = displayLang === 'en';

  const allItems = useMemo(() => {
    const custom = Array.isArray(siteConfig.customFaqs) ? siteConfig.customFaqs : [];
    return [...custom, ...ASTRO_GYAAN_ITEMS];
  }, [siteConfig.customFaqs]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allItems.filter((item) => {
      if (selectedCategory !== 'all' && item.category !== selectedCategory) return false;
      if (!q) return true;
      const haystack = [
        item.questionHi,
        item.questionEn,
        item.answerHi,
        item.answerEn,
        item.scripturalRefHi,
        item.scripturalRefEn,
        ...item.tags,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [allItems, searchQuery, selectedCategory]);

  return (
    <section className="mx-auto max-w-5xl px-4 py-6 sm:px-6 space-y-5">
      {/* Header Card */}
      <div className="rounded-xl border border-[#C6A15B]/30 bg-gradient-to-br from-[#121622] via-[#151A28] to-[#0D1017] p-5 sm:p-6 shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-lg bg-[#C6A15B]/15 border border-[#C6A15B]/40 flex items-center justify-center shrink-0">
              <BookOpen className="w-5 h-5 text-[#E2C285]" />
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-[0.18em] text-[#C6A15B] font-semibold">
                {isEn ? 'Verified Vedic Knowledge Base' : 'शास्त्रीय वैदिक ज्ञानकोष'}
              </p>
              <h1 className="text-xl sm:text-2xl font-bold text-[#F3EFE6] mt-0.5">
                {isEn ? 'Astro-Gyaan · Classical Jyotish FAQ' : 'एस्ट्रो-ज्ञान (Astro-Gyaan) · प्रामाणिक प्रश्नोत्तर'}
              </h1>
              <p className="text-xs sm:text-sm text-[#B8C0CC] mt-1">
                {isEn
                  ? 'Grounded directly in Brihat Parashara Hora Shastra (BPHS), Phaladeepika, Saravali, and Surya Siddhanta — works 100% offline.'
                  : 'बृहत् पाराशर होरा शास्त्र (BPHS), फलदीपिका, सारावली व सूर्य सिद्धांत पर आधारित प्रामाणिक उत्तर — बिना AI प्रतीक्षा के तुरंत उपलब्ध।'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-center">
            <button
              type="button"
              onClick={() => setDisplayLang('hi')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition cursor-pointer ${
                !isEn
                  ? 'bg-[#C6A15B] text-[#0D1017] border-[#C6A15B]'
                  : 'bg-[#0D1017] text-[#B8C0CC] border-white/15 hover:border-[#C6A15B]/40'
              }`}
            >
              हिंदी
            </button>
            <button
              type="button"
              onClick={() => setDisplayLang('en')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition cursor-pointer ${
                isEn
                  ? 'bg-[#C6A15B] text-[#0D1017] border-[#C6A15B]'
                  : 'bg-[#0D1017] text-[#B8C0CC] border-white/15 hover:border-[#C6A15B]/40'
              }`}
            >
              English
            </button>
          </div>
        </div>

        {/* Search Input */}
        <div className="mt-5 relative">
          <Search className="w-4 h-4 text-[#C6A15B] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={
              isEn
                ? 'Search Manglik, Sade Sati, D9 Navamsa, Shadbala, Lahiri, Remedies...'
                : 'खोजें: मांगलिक, साढ़ेसाती, नवांश D9, षड्बल, नीचभंग, रत्न, अयनांश...'
            }
            className="w-full rounded-lg border border-white/15 bg-[#0D1017]/90 pl-10 pr-4 py-2.5 text-sm text-[#F3EFE6] placeholder-[#7C8596] focus:border-[#C6A15B] focus:outline-none"
          />
        </div>

        {/* Category Filter Tabs */}
        <div className="mt-4 flex flex-wrap gap-2">
          {CATEGORY_LABELS.map((cat) => {
            const active = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium border transition cursor-pointer ${
                  active
                    ? 'bg-[#C6A15B]/20 text-[#E2C285] border-[#C6A15B]/60'
                    : 'bg-[#0D1017]/70 text-[#9CA6B8] border-white/10 hover:text-[#F3EFE6] hover:border-white/25'
                }`}
              >
                {isEn ? cat.labelEn : cat.labelHi}
              </button>
            );
          })}
        </div>
      </div>

      {/* Results Count */}
      <div className="flex items-center justify-between text-xs text-[#9CA6B8] px-1">
        <span>
          {isEn
            ? `Showing ${filteredItems.length} verified entries`
            : `${filteredItems.length} प्रामाणिक शास्त्रीय प्रविष्टियाँ`}
        </span>
        {siteConfig.customFaqs.length > 0 && (
          <span className="text-[#E2C285] flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5" />
            {isEn
              ? `Includes ${siteConfig.customFaqs.length} live institute updates`
              : `${siteConfig.customFaqs.length} संस्थान विशेष उत्तर सम्मिलित`}
          </span>
        )}
      </div>

      {/* FAQ Accordion List */}
      {filteredItems.length === 0 ? (
        <div className="rounded-xl border border-white/10 bg-[#121622] p-8 text-center">
          <p className="text-sm text-[#B8C0CC]">
            {isEn
              ? 'No matching Astro-Gyaan entry found for your query.'
              : 'आपके खोज शब्द से मेल खाने वाला कोई विषय नहीं मिला।'}
          </p>
          {onAskAstroVaani && searchQuery.trim() && (
            <button
              type="button"
              onClick={() => onAskAstroVaani(searchQuery.trim())}
              className="mt-3 inline-flex items-center gap-2 rounded-lg bg-[#C6A15B] px-4 py-2 text-xs font-semibold text-[#0D1017] hover:bg-[#D5B26E] transition cursor-pointer"
            >
              <MessageCircle className="w-4 h-4" />
              {isEn ? 'Ask Astro Vaani AI Instead' : 'यह प्रश्न Astro Vaani AI से पूछें'}
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {filteredItems.map((item) => {
            const isOpen = expandedId === item.id;
            const questionText = isEn ? item.questionEn : item.questionHi;
            const answerText = isEn ? item.answerEn : item.answerHi;
            const refText = isEn ? item.scripturalRefEn : item.scripturalRefHi;
            const catMeta = CATEGORY_LABELS.find((c) => c.id === item.category);

            return (
              <article
                key={item.id}
                className={`rounded-xl border transition ${
                  isOpen
                    ? 'border-[#C6A15B]/55 bg-[#141926]'
                    : 'border-white/10 bg-[#111520] hover:border-white/20'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setExpandedId(isOpen ? '' : item.id)}
                  className="w-full text-left px-4 py-3.5 sm:px-5 sm:py-4 flex items-start justify-between gap-3 cursor-pointer"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded bg-[#C6A15B]/15 text-[#E2C285] border border-[#C6A15B]/30">
                        {isEn ? catMeta?.labelEn : catMeta?.labelHi}
                      </span>
                      {item.isCustomAdmin && (
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                          {isEn ? 'Institute Note' : 'संस्थान विशेष'}
                        </span>
                      )}
                    </div>
                    <h2 className="text-sm sm:text-base font-semibold text-[#F3EFE6] leading-snug">
                      {questionText}
                    </h2>
                  </div>
                  <span className="mt-1 text-[#C6A15B] shrink-0">
                    {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </span>
                </button>

                {isOpen && (
                  <div className="px-4 pb-4 sm:px-5 sm:pb-5 pt-1 border-t border-white/10 space-y-3">
                    <p className="text-xs sm:text-sm text-[#D6DCE6] leading-relaxed">{answerText}</p>
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pt-2 border-t border-white/5">
                      <p className="text-[11px] text-[#C6A15B] font-medium">
                        {isEn ? 'Scriptural Source: ' : 'शास्त्रीय संदर्भ: '}
                        <span className="text-[#E8D5AE]">{refText}</span>
                      </p>
                      {onAskAstroVaani && (
                        <button
                          type="button"
                          onClick={() => onAskAstroVaani(questionText)}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0D1017] bg-[#C6A15B] hover:bg-[#D7B572] px-3 py-1.5 rounded-lg transition self-start sm:self-auto cursor-pointer"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          {isEn ? 'Apply to My Kundli (Astro Vaani)' : 'मेरी कुंडली पर Astro Vaani से पूछें'}
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      <AstrologerConsultStrip
        variant="obsidian"
        language={isEn ? 'en-IN' : 'hi-IN'}
        contextTopic={isEn ? 'Vedic Shastra & Jyotish Query' : 'वैदिक ज्योतिष एवं शास्त्र परामर्श'}
      />
    </section>
  );
};
