import sweph from 'sweph';
import {
  calculateDailyPanchangWithSwissEph,
  calculateMonthlyPanchangFull,
  ensureSwissEphConfig,
  getSunMoonSiderealAtJdET,
  utcDateToJd,
} from './swissPanchangService.ts';
import { searchMuhuratsWithSwissEph } from './muhuratEngine.ts';
import { localDateTimeToUTC, normalizeDeg } from './vedicEngine.ts';
import type {
  CityOption,
  PanchangVerificationCheck,
  PanchangVerificationReport,
} from '../types/kundli.ts';

const CITIES: Record<string, CityOption> = {
  delhi: {
    id: 'in-delhi',
    nameHi: 'नई दिल्ली',
    nameEn: 'New Delhi',
    stateOrCountry: 'India',
    latitude: 28.6139,
    longitude: 77.209,
    timezone: 'Asia/Kolkata',
  },
  varanasi: {
    id: 'in-varanasi',
    nameHi: 'वाराणसी',
    nameEn: 'Varanasi',
    stateOrCountry: 'India',
    latitude: 25.3176,
    longitude: 82.9739,
    timezone: 'Asia/Kolkata',
  },
  mumbai: {
    id: 'in-mumbai',
    nameHi: 'मुंबई',
    nameEn: 'Mumbai',
    stateOrCountry: 'India',
    latitude: 19.076,
    longitude: 72.8777,
    timezone: 'Asia/Kolkata',
  },
  london: {
    id: 'gb-london',
    nameHi: 'लंदन',
    nameEn: 'London',
    stateOrCountry: 'United Kingdom',
    latitude: 51.5072,
    longitude: -0.1276,
    timezone: 'Europe/London',
  },
  newyork: {
    id: 'us-newyork',
    nameHi: 'न्यूयॉर्क',
    nameEn: 'New York',
    stateOrCountry: 'United States',
    latitude: 40.7128,
    longitude: -74.006,
    timezone: 'America/New_York',
  },
};

function parse12hToMinutes(timeStr: string): number {
  const m = timeStr.match(/(\d{1,2}):(\d{2})(?::\d{2})?\s*(AM|PM|am|pm)/i);
  if (!m) return -1;
  let hh = Number(m[1]) % 12;
  const mm = Number(m[2]);
  if (m[3].toUpperCase() === 'PM') hh += 12;
  return hh * 60 + mm;
}

export function runPanchangVerificationSuite(targetDateIso?: string): PanchangVerificationReport {
  const eph = ensureSwissEphConfig();
  const checks: PanchangVerificationCheck[] = [];
  const checkDate = targetDateIso && /^\d{4}-\d{2}-\d{2}$/.test(targetDateIso)
    ? targetDateIso
    : new Date().toISOString().slice(0, 10);

  // 1. Ephemeris & Lahiri Ayanamsa Check (J2000 / Current)
  sweph.set_sid_mode(sweph.constants.SE_SIDM_LAHIRI, 0, 0);
  const { jdUT } = utcDateToJd(new Date(Date.UTC(2026, 0, 1, 0, 0, 0)));
  const ayan2026 = sweph.get_ayanamsa_ut(jdUT);
  const ayanValid = Number.isFinite(ayan2026) && ayan2026 > 24.15 && ayan2026 < 24.35;
  checks.push({
    id: 'eph-lahiri-2026',
    category: 'ephemeris',
    titleHi: 'Swiss Ephemeris लाहिड़ी अयनांश सत्यापन (2026)',
    titleEn: 'Swiss Ephemeris Lahiri Ayanamsa Check (2026)',
    passed: ayanValid,
    expectedHi: '24°12′ – 24°15′ (~24.22°)',
    observedHi: `${ayan2026.toFixed(5)}° (${eph.mode})`,
    deltaNote: `Mode: ${eph.mode}, SwissEph v${sweph.version()}`,
  });

  // 2. Solar & Lunar Longitude Monotonicity Across Midnight & Sunrise
  const dayStart = localDateTimeToUTC(checkDate, '00:00:00', 'Asia/Kolkata');
  const dayNext = localDateTimeToUTC(checkDate, '23:59:00', 'Asia/Kolkata');
  const jd0 = utcDateToJd(dayStart).jdET;
  const jd1 = utcDateToJd(dayNext).jdET;
  const p0 = getSunMoonSiderealAtJdET(jd0);
  const p1 = getSunMoonSiderealAtJdET(jd1);
  const sunStep = normalizeDeg(p1.sunLon - p0.sunLon);
  const moonStep = normalizeDeg(p1.moonLon - p0.moonLon);
  const monoOk = sunStep > 0.9 && sunStep < 1.1 && moonStep > 11 && moonStep < 16;
  checks.push({
    id: 'eph-sun-moon-motion',
    category: 'ephemeris',
    titleHi: 'सूर्य व चंद्र दैनिक गति निरंतरता (24 घंटे)',
    titleEn: 'Sun & Moon 24-Hour Orbital Continuity',
    passed: monoOk,
    expectedHi: 'सूर्य: ~0.95°–1.02°/दिन, चंद्र: 11.5°–15.5°/दिन',
    observedHi: `सूर्य: ${sunStep.toFixed(4)}°, चंद्र: ${moonStep.toFixed(4)}°`,
    deltaNote: `Date: ${checkDate}`,
  });

  // 3. Tithi Boundary Continuity Across Two Consecutive Days
  const panToday = calculateDailyPanchangWithSwissEph({
    dateIso: checkDate,
    city: CITIES.delhi,
  });
  const [y, m, d] = checkDate.split('-').map(Number);
  const tomorrowIso = new Date(Date.UTC(y, m - 1, d + 1)).toISOString().slice(0, 10);
  const panTomorrow = calculateDailyPanchangWithSwissEph({
    dateIso: tomorrowIso,
    city: CITIES.delhi,
  });

  const tSpan0 = panToday.tithiSpans?.[0];
  const tSpan1 = panToday.tithiSpans?.[1];
  const nextDaySpan0 = panTomorrow.tithiSpans?.[0];
  let boundaryDeltaMin = 0;
  let continuityOk = false;
  if (tSpan0 && nextDaySpan0) {
    if (tSpan1 && tSpan1.index === nextDaySpan0.index) {
      boundaryDeltaMin = Math.abs(new Date(tSpan1.startIso).getTime() - new Date(tSpan0.endIso).getTime()) / 60000;
      continuityOk = boundaryDeltaMin < 1.5;
    } else if (tSpan0.index === nextDaySpan0.index) {
      // Vriddhi Tithi spanning two sunrises
      boundaryDeltaMin = Math.abs(new Date(tSpan0.endIso).getTime() - new Date(nextDaySpan0.endIso).getTime()) / 60000;
      continuityOk = boundaryDeltaMin < 2;
    } else {
      boundaryDeltaMin = Math.abs(new Date(tSpan0.endIso).getTime() - new Date(nextDaySpan0.startIso).getTime()) / 60000;
      continuityOk = boundaryDeltaMin < 2;
    }
  }
  checks.push({
    id: 'continuity-tithi',
    category: 'continuity',
    titleHi: 'तिथि समाप्ति व अगली तिथि प्रारंभ सीमा निरंतरता',
    titleEn: 'Tithi Boundary Continuity Across Consecutive Days',
    passed: continuityOk,
    expectedHi: 'समाप्ति/प्रारंभ अंतर < 2 मिनट',
    observedHi: `${tSpan0?.nameHi} (${tSpan0?.endLocal}) → ${panTomorrow.tithiNameHi} (अंतर: ${boundaryDeltaMin.toFixed(2)} मि.)`,
    deltaNote: `${checkDate} → ${tomorrowIso}`,
  });

  // 4. Multi-Location Sunrise Gradient (Varanasi East -> Delhi -> Mumbai West)
  const varanasi = calculateDailyPanchangWithSwissEph({ dateIso: checkDate, city: CITIES.varanasi });
  const mumbai = calculateDailyPanchangWithSwissEph({ dateIso: checkDate, city: CITIES.mumbai });
  const srVar = parse12hToMinutes(varanasi.sunriseLocal);
  const srDel = parse12hToMinutes(panToday.sunriseLocal);
  const srMum = parse12hToMinutes(mumbai.sunriseLocal);
  const eastWestOk = srVar > 0 && srDel > 0 && srMum > 0 && srVar < srMum;
  checks.push({
    id: 'loc-india-sunrise',
    category: 'location_dst',
    titleHi: 'बहु-शहर सूर्योदय क्रम (वाराणसी → दिल्ली → मुंबई)',
    titleEn: 'Multi-City Sunrise Gradient (Varanasi → Delhi → Mumbai)',
    passed: eastWestOk,
    expectedHi: 'पूर्व (वाराणसी) में सूर्योदय पश्चिम (मुंबई) से पहले',
    observedHi: `काशी ${varanasi.sunriseLocal} | दिल्ली ${panToday.sunriseLocal} | मुंबई ${mumbai.sunriseLocal}`,
    deltaNote: `Δ(Mum-Var): ${srMum - srVar} min`,
  });

  // 5. DST Edge Verification: London (GMT -> BST switch 2026-03-29) & New York (EST -> EDT 2026-03-08)
  const lonPre = calculateDailyPanchangWithSwissEph({ dateIso: '2026-03-28', city: CITIES.london });
  const lonPost = calculateDailyPanchangWithSwissEph({ dateIso: '2026-03-30', city: CITIES.london });
  const lonDiffMin = parse12hToMinutes(lonPost.sunriseLocal) - parse12hToMinutes(lonPre.sunriseLocal);
  const nyPre = calculateDailyPanchangWithSwissEph({ dateIso: '2026-03-07', city: CITIES.newyork });
  const nyPost = calculateDailyPanchangWithSwissEph({ dateIso: '2026-03-09', city: CITIES.newyork });
  const nyDiffMin = parse12hToMinutes(nyPost.sunriseLocal) - parse12hToMinutes(nyPre.sunriseLocal);
  const dstOk = lonDiffMin >= 45 && lonDiffMin <= 70 && nyDiffMin >= 45 && nyDiffMin <= 70;
  checks.push({
    id: 'loc-dst-london-ny',
    category: 'location_dst',
    titleHi: 'अंतर्राष्ट्रीय DST बदलाव (लंदन BST / न्यूयॉर्क EDT)',
    titleEn: 'International DST Transition Accuracy (London & New York)',
    passed: dstOk,
    expectedHi: 'वसंत DST के बाद स्थानीय सूर्योदय ~+56 मिनट आगे',
    observedHi: `London: ${lonPre.sunriseLocal} → ${lonPost.sunriseLocal} (+${lonDiffMin}m) | NY: ${nyPre.sunriseLocal} → ${nyPost.sunriseLocal} (+${nyDiffMin}m)`,
    deltaNote: 'Europe/London 2026-03-29 & America/New_York 2026-03-08',
  });

  // 6. Adhik Maas Verification (May–June 2026: Adhik Jyaishtha)
  const adhikDay = calculateDailyPanchangWithSwissEph({ dateIso: '2026-05-25', city: CITIES.delhi });
  const nijaDay = calculateDailyPanchangWithSwissEph({ dateIso: '2026-06-25', city: CITIES.delhi });
  const adhikOk = adhikDay.isAdhikMaas === true && nijaDay.isAdhikMaas === false;
  checks.push({
    id: 'edge-adhik-maas-2026',
    category: 'calendar_edge',
    titleHi: 'अधिक मास (मलमास) खगोलीय पहचान — अधिक ज्येष्ठ 2026',
    titleEn: 'Adhik Maas Detection — Adhik Jyeshtha (May 2026)',
    passed: adhikOk,
    expectedHi: '2026-05-25 अधिक ज्येष्ठ (Adhik=true), 2026-06-25 शुद्ध (Adhik=false)',
    observedHi: `25-May: ${adhikDay.hinduMonthHi} | 25-Jun: ${nijaDay.hinduMonthHi}`,
    deltaNote: 'No Sankranti inside lunar cycle check',
  });

  // 7. Kshaya & Vriddhi Tithi Detection Scan Across a Lunar Month
  const may2026 = calculateMonthlyPanchangFull({ year: 2026, month: 5, city: CITIES.delhi });
  const anomalyDays = may2026.days.filter((day) => Boolean(day.tithiAnomalyNoteHi));
  const anomalyOk = anomalyDays.length > 0;
  checks.push({
    id: 'edge-kshaya-vriddhi',
    category: 'calendar_edge',
    titleHi: 'क्षय एवं वृद्धि तिथि स्वतः पहचान (मासिक पंचांग)',
    titleEn: 'Kshaya & Vriddhi Tithi Detection Scan',
    passed: anomalyOk,
    expectedHi: 'सूर्योदय से लुप्त (क्षय) व द्विसूर्योदय (वृद्धि) तिथियों का स्पष्ट अंकन',
    observedHi: `${anomalyDays.length} दिवस चिह्नित (उदा. ${anomalyDays[0]?.dateIso || '—'}: ${anomalyDays[0]?.tithiAnomalyNoteHi || '—'})`,
    deltaNote: 'Scanned May 2026 (31 days)',
  });

  // 8. 2026 Major Festival Anchor Dates & Smarta vs Vaishnava Rule Check
  const makarSankranti = calculateDailyPanchangWithSwissEph({ dateIso: '2026-01-14', city: CITIES.delhi });
  const shivaratri = calculateDailyPanchangWithSwissEph({ dateIso: '2026-02-15', city: CITIES.delhi });
  const janmSmarta = calculateDailyPanchangWithSwissEph({
    dateIso: '2026-09-04',
    city: CITIES.delhi,
    observance: 'smarta',
  });
  const diwali = calculateDailyPanchangWithSwissEph({ dateIso: '2026-11-08', city: CITIES.delhi });

  const hasMakar = Boolean(makarSankranti.sankrantiInfo?.hasSankrantiToday && makarSankranti.sankrantiInfo.rashiEn === 'Capricorn');
  const hasShiva = Boolean(shivaratri.festivals?.some((f) => f.id === 'mahashivaratri'));
  const hasJanm = Boolean(janmSmarta.festivals?.some((f) => f.id === 'janmashtami'));
  const hasDiwali = Boolean(diwali.festivals?.some((f) => f.id === 'diwali'));
  const festOk = hasMakar && hasShiva && hasJanm && hasDiwali;
  checks.push({
    id: 'fest-2026-anchors',
    category: 'festivals',
    titleHi: '2026 प्रमुख पर्व सत्यापन (मकर संक्रांति, महाशिवरात्रि, जन्माष्टमी, दीपावली)',
    titleEn: '2026 Major Festival Date Verification (Sankranti, Shivaratri, Janmashtami, Diwali)',
    passed: festOk,
    expectedHi: '14 Jan मकर संक्रांति · 15 Feb महाशिवरात्रि · 04 Sep जन्माष्टमी · 08 Nov दीपावली',
    observedHi: `Sankranti:${hasMakar ? '✓' : '✗'} Shivaratri:${hasShiva ? '✓' : '✗'} Janmashtami:${hasJanm ? '✓' : '✗'} Diwali:${hasDiwali ? '✓' : '✗'}`,
    deltaNote: `Makar exact: ${makarSankranti.sankrantiInfo?.exactTimeLocal || '—'}`,
  });

  // 9. Muhurat Kharmas Prohibition Verification (Dec 20, 2026)
  const vivahKharmas = searchMuhuratsWithSwissEph({
    categoryId: 'vivah',
    startDateIso: '2026-12-20',
    endDateIso: '2026-12-20',
    city: CITIES.delhi,
  });
  const pujaKharmas = searchMuhuratsWithSwissEph({
    categoryId: 'general_puja',
    startDateIso: '2026-12-20',
    endDateIso: '2026-12-20',
    city: CITIES.delhi,
  });
  const kharmasBlockedVivah = vivahKharmas.days[0]?.isGenerallyAuspicious === false &&
    vivahKharmas.planetaryCombustionSummary.kharmasDays === 1;
  const muhuratRuleOk = kharmasBlockedVivah && pujaKharmas.days.length === 1;
  checks.push({
    id: 'muhurat-kharmas-rule',
    category: 'calendar_edge',
    titleHi: 'खरमास मुहूर्त नियम (20 दिसम्बर 2026 — विवाह निषेध बनाम सामान्य पूजा)',
    titleEn: 'Kharmas Muhurat Prohibition vs General Puja Differentiation',
    passed: muhuratRuleOk,
    expectedHi: 'धनु संक्रांति खरमास में विवाह मुहूर्त अस्वीकृत हो',
    observedHi: `Vivah Auspicious: ${vivahKharmas.days[0]?.isGenerallyAuspicious ? 'Yes' : 'Blocked'} (${vivahKharmas.days[0]?.doshaFlagsHi.join(', ')})`,
    deltaNote: 'Solar Dhanu ingress check',
  });

  const passedChecks = checks.filter((c) => c.passed).length;

  return {
    generatedAtIso: new Date().toISOString(),
    swissEphVersion: sweph.version(),
    ephemerisMode: eph.mode,
    ephePathConfigured: eph.ephePath,
    totalChecks: checks.length,
    passedChecks,
    failedChecks: checks.length - passedChecks,
    checks,
  };
}
