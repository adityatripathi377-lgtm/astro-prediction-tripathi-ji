import fs from 'node:fs';
import path from 'node:path';
import sweph from 'sweph';
import {
  AYANAMSA_LABELS,
  buildKundliFromEphemeris,
  formatDegMinSec,
  GRAHA_META,
  localDateTimeToUTC,
  NAKSHATRAS,
  normalizeDeg,
  RASHIS,
  resolveDashaDaysPerYear,
  resolveLocalDateTimeUTC,
  type RawEphemerisBody,
} from './vedicEngine.ts';
import { getDivisionalSignIndex } from './advancedJyotish.ts';
import {
  calculateDailyPanchangWithSwissEph,
  calculateMonthlyPanchangFull,
} from './swissPanchangService.ts';
import type {
  AyanamsaCode,
  BirthDetails,
  CalculationAuditInfo,
  CalculationSettings,
  CalendarTradition,
  CityOption,
  GrahaId,
  KundliResult,
  ObservanceConvention,
  PanchangMonthSummary,
  PanchangReport,
  PlanetPosition,
  SensitivityShiftRow,
  TransitPlanetRow,
  TransitReport,
  VarshaphalReport,
} from '../types/kundli.ts';

interface EpheState {
  initialized: boolean;
  ephePath: string;
  mode: 'SWIEPH' | 'MOSEPH';
  epheFlag: number;
}

const epheState: EpheState = {
  initialized: false,
  ephePath: './ephemeris',
  mode: 'MOSEPH',
  epheFlag: sweph.constants.SEFLG_MOSEPH,
};

export function initSwissEphemerisPath(): EpheState {
  if (epheState.initialized) return epheState;

  const candidates = [
    process.env.SWISSEPH_PATH,
    path.resolve(process.cwd(), 'ephemeris'),
    path.resolve(process.cwd(), 'public', 'ephemeris'),
  ].filter((p): p is string => Boolean(p));

  let selectedPath = path.resolve(process.cwd(), 'ephemeris');
  let hasSe1 = false;

  for (const dir of candidates) {
    try {
      if (fs.existsSync(dir)) {
        const files = fs.readdirSync(dir);
        if (files.some((f) => f.endsWith('.se1'))) {
          selectedPath = dir;
          hasSe1 = true;
          break;
        }
      }
    } catch {
      // ignore fs permission errors
    }
  }

  sweph.set_ephe_path(selectedPath);
  epheState.ephePath = selectedPath;
  epheState.mode = hasSe1 ? 'SWIEPH' : 'MOSEPH';
  epheState.epheFlag = hasSe1
    ? sweph.constants.SEFLG_SWIEPH
    : sweph.constants.SEFLG_MOSEPH;
  epheState.initialized = true;
  return epheState;
}

function getSweAyanamsaMode(code: AyanamsaCode): number {
  switch (code) {
    case 'KP':
      return sweph.constants.SE_SIDM_KRISHNAMURTI;
    case 'RAMAN':
      return sweph.constants.SE_SIDM_RAMAN;
    case 'FAGAN_BRADLEY':
      return sweph.constants.SE_SIDM_FAGAN_BRADLEY;
    case 'YUKTESHWAR':
      return sweph.constants.SE_SIDM_YUKTESHWAR;
    case 'TRUE_CITRA':
      return sweph.constants.SE_SIDM_TRUE_CITRA;
    default:
      return sweph.constants.SE_SIDM_LAHIRI;
  }
}

function dateToJdUT(d: Date): { jdET: number; jdUT: number } {
  const jdRes = sweph.utc_to_jd(
    d.getUTCFullYear(),
    d.getUTCMonth() + 1,
    d.getUTCDate(),
    d.getUTCHours(),
    d.getUTCMinutes(),
    d.getUTCSeconds() + d.getUTCMilliseconds() / 1000,
    sweph.constants.SE_GREG_CAL
  );
  if (jdRes.flag !== sweph.constants.OK) {
    throw new Error(jdRes.error || 'Swiss Ephemeris JD conversion failed');
  }
  return { jdET: jdRes.data[0], jdUT: jdRes.data[1] };
}

function jdUtToDate(jdUt: number): Date {
  const res = sweph.jdut1_to_utc(jdUt, sweph.constants.SE_GREG_CAL);
  const wholeSec = Math.floor(res.second);
  const ms = Math.round((res.second - wholeSec) * 1000);
  return new Date(Date.UTC(res.year, res.month - 1, res.day, res.hour, res.minute, wholeSec, ms));
}

function computeSiderealBodies(
  jdET: number,
  nodeType: CalculationSettings['nodeType'],
  includeDeclination = true
): RawEphemerisBody[] {
  const { epheFlag } = initSwissEphemerisPath();
  const calcFlags =
    epheFlag | sweph.constants.SEFLG_SIDEREAL | sweph.constants.SEFLG_SPEED;
  const eqFlags = epheFlag | sweph.constants.SEFLG_EQUATORIAL;

  const rahuSweId =
    nodeType === 'TRUE'
      ? sweph.constants.SE_TRUE_NODE
      : sweph.constants.SE_MEAN_NODE;

  const planetSpecs: { id: GrahaId; sweId: number }[] = [
    { id: 'Surya', sweId: sweph.constants.SE_SUN },
    { id: 'Chandra', sweId: sweph.constants.SE_MOON },
    { id: 'Mangal', sweId: sweph.constants.SE_MARS },
    { id: 'Budha', sweId: sweph.constants.SE_MERCURY },
    { id: 'Guru', sweId: sweph.constants.SE_JUPITER },
    { id: 'Shukra', sweId: sweph.constants.SE_VENUS },
    { id: 'Shani', sweId: sweph.constants.SE_SATURN },
    { id: 'Rahu', sweId: rahuSweId },
  ];

  const rawBodies: RawEphemerisBody[] = [];
  let rahuLon = 0;

  for (const spec of planetSpecs) {
    const res = sweph.calc(jdET, spec.sweId, calcFlags);
    if (res.flag < 0) {
      throw new Error(res.error || `Swiss Ephemeris calc failed for ${spec.id}`);
    }
    const lon = normalizeDeg(res.data[0]);
    const speed = res.data[3];
    let declinationDeg: number | undefined;
    if (includeDeclination) {
      const eqRes = sweph.calc(jdET, spec.sweId, eqFlags);
      if (eqRes.flag >= 0 && typeof eqRes.data[1] === 'number') {
        declinationDeg = eqRes.data[1];
      }
    }
    if (spec.id === 'Rahu') {
      rahuLon = lon;
    }
    rawBodies.push({ id: spec.id, lon, speed, declinationDeg });
  }

  rawBodies.push({
    id: 'Ketu',
    lon: normalizeDeg(rahuLon + 180),
    speed: rawBodies.find((b) => b.id === 'Rahu')?.speed ?? -0.05295,
  });

  return rawBodies;
}

function buildSensitivityTable(params: {
  birthUtc: Date;
  timezone: string;
  latitude: number;
  longitude: number;
  houseSystem: CalculationSettings['houseSystem'];
  epheFlag: number;
  baseLagnaIdx: number;
  baseNavamsaIdx: number;
  baseMoonNakIdx: number;
  baseMoonPada: number;
}): SensitivityShiftRow[] {
  const offsets = [-5, 0, 1, 5, 10, 15];
  const nakSpan = 360 / 27;
  const calcFlags = params.epheFlag | sweph.constants.SEFLG_SIDEREAL | sweph.constants.SEFLG_SPEED;

  const fmtTime = new Intl.DateTimeFormat('en-IN', {
    timeZone: params.timezone,
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });

  return offsets.map((offsetMinutes) => {
    const shiftedDate = new Date(params.birthUtc.getTime() + offsetMinutes * 60000);
    const { jdET, jdUT } = dateToJdUT(shiftedDate);
    const hRes = sweph.houses_ex(
      jdUT,
      sweph.constants.SEFLG_SIDEREAL,
      params.latitude,
      params.longitude,
      params.houseSystem || 'W'
    );
    const ascLon = normalizeDeg(hRes.data.points[0]);
    const lagnaIdx = Math.floor(ascLon / 30);
    const navIdx = getDivisionalSignIndex(ascLon, 'D9');

    const moonRes = sweph.calc(jdET, sweph.constants.SE_MOON, calcFlags);
    const moonLon = normalizeDeg(moonRes.data[0]);
    const moonNakIdx = Math.min(26, Math.floor(moonLon / nakSpan));
    const moonPada = Math.min(4, Math.floor((moonLon % nakSpan) / (nakSpan / 4)) + 1);

    const changedFromBase =
      lagnaIdx !== params.baseLagnaIdx ||
      navIdx !== params.baseNavamsaIdx ||
      moonNakIdx !== params.baseMoonNakIdx ||
      moonPada !== params.baseMoonPada;

    return {
      offsetMinutes,
      localTimeFormatted: fmtTime.format(shiftedDate),
      lagnaRashiNameHi: RASHIS[lagnaIdx].nameHi,
      lagnaDegreeFormatted: formatDegMinSec(ascLon % 30),
      navamsaRashiNameHi: RASHIS[navIdx].nameHi,
      moonNakshatraNameHi: NAKSHATRAS[moonNakIdx].nameHi,
      moonPada,
      changedFromBase,
    };
  });
}

function getVarshaBhavaChalitHouse(lon: number, cusps: number[], ascLon: number): number {
  if (cusps.length === 12) {
    for (let i = 0; i < 12; i++) {
      const prev = cusps[(i + 11) % 12];
      const curr = cusps[i];
      const next = cusps[(i + 1) % 12];
      const start = normalizeDeg(prev + normalizeDeg(curr - prev) / 2);
      const end = normalizeDeg(curr + normalizeDeg(next - curr) / 2);
      const inArc = start <= end ? lon >= start && lon < end : lon >= start || lon < end;
      if (inArc) return i + 1;
    }
  }
  const lagnaStart = normalizeDeg(ascLon - 15);
  return Math.min(12, Math.floor(normalizeDeg(lon - lagnaStart) / 30) + 1);
}

/**
 * Server-side Kundli calculation powered by native Swiss Ephemeris (sweph 2.10.3).
 * Supports configurable Ayanamsa (Lahiri/KP/Raman/Fagan-Bradley/Yukteshwar/True Citra),
 * Mean/True Rahu-Ketu, Whole-Sign/Equal/Placidus/Campanus houses, and Dasha conventions.
 */
export function calculateKundliWithSwissEph(details: BirthDetails): KundliResult {
  const { ephePath, mode, epheFlag } = initSwissEphemerisPath();
  const settings: CalculationSettings = {
    ayanamsa: details.settings?.ayanamsa ?? 'LAHIRI',
    nodeType: details.settings?.nodeType ?? 'MEAN',
    houseSystem: details.settings?.houseSystem ?? 'W',
    dashaYearConvention: details.settings?.dashaYearConvention ?? '365.2425',
    rahuKetuAspects: details.settings?.rahuKetuAspects ?? 'parashari_5_7_9',
  };

  const tz = details.city.timezone || 'Asia/Kolkata';
  const tzResolved = resolveLocalDateTimeUTC(details.date, details.time, tz);
  const { birthUtc, offsetMinutes, offsetLabel, dstStatus } = tzResolved;

  const { jdET, jdUT } = dateToJdUT(birthUtc);
  sweph.set_sid_mode(getSweAyanamsaMode(settings.ayanamsa), 0, 0);

  const ayanRes = sweph.get_ayanamsa_ex_ut(jdUT, epheFlag);
  const ayanamsaDeg = ayanRes.data;

  const housesRes = sweph.houses_ex(
    jdUT,
    sweph.constants.SEFLG_SIDEREAL,
    details.city.latitude,
    details.city.longitude,
    settings.houseSystem || 'W'
  );

  if (housesRes.flag < 0) {
    throw new Error('Swiss Ephemeris houses calculation failed');
  }

  const ascSiderealLon = normalizeDeg(housesRes.data.points[0]);
  const midheavenLon = normalizeDeg(housesRes.data.points[1] ?? ascSiderealLon + 270);
  const bhavaCusps = Array.isArray(housesRes.data.houses)
    ? housesRes.data.houses.slice(0, 12).map((d) => normalizeDeg(d))
    : undefined;

  const rawBodies = computeSiderealBodies(jdET, settings.nodeType, true);
  const moonBody = rawBodies.find((b) => b.id === 'Chandra')!;
  const nakSpan = 360 / 27;
  const baseLagnaIdx = Math.floor(ascSiderealLon / 30);
  const baseNavamsaIdx = getDivisionalSignIndex(ascSiderealLon, 'D9');
  const baseMoonNakIdx = Math.min(26, Math.floor(moonBody.lon / nakSpan));
  const baseMoonPada = Math.min(4, Math.floor((moonBody.lon % nakSpan) / (nakSpan / 4)) + 1);

  const sensitivityTable = buildSensitivityTable({
    birthUtc,
    timezone: tz,
    latitude: details.city.latitude,
    longitude: details.city.longitude,
    houseSystem: settings.houseSystem,
    epheFlag,
    baseLagnaIdx,
    baseNavamsaIdx,
    baseMoonNakIdx,
    baseMoonPada,
  });

  const deltaTSeconds = Number(((jdET - jdUT) * 86400).toFixed(2));
  const calculationAudit: CalculationAuditInfo = {
    ephemerisMode: mode,
    ephePathConfigured: ephePath,
    swissEphVersion: sweph.version(),
    utcTimestampIso: birthUtc.toISOString(),
    timezone: tz,
    timezoneOffsetMinutes: offsetMinutes,
    timezoneOffsetLabel: offsetLabel,
    dstStatus,
    julianDayUT: Number(jdUT.toFixed(6)),
    julianDayTT: Number(jdET.toFixed(6)),
    deltaTSeconds,
    ayanamsaDeg: Number(ayanamsaDeg.toFixed(6)),
    dashaYearDays: resolveDashaDaysPerYear(settings.dashaYearConvention),
    nodeType: settings.nodeType,
    houseSystem: settings.houseSystem,
    rahuKetuAspects: settings.rahuKetuAspects,
    sensitivityTable,
  };

  return buildKundliFromEphemeris({
    details,
    birthUtc,
    julianDayUT: jdUT,
    julianDayTT: jdET,
    ephemerisPrecision: mode,
    dstStatus,
    timezoneOffsetMinutes: offsetMinutes,
    calculationAudit,
    ayanamsaDeg,
    ascSiderealLon,
    midheavenLon,
    bhavaCusps,
    settings,
    rawBodies,
    engineName: `Swiss Ephemeris v${sweph.version()} [${mode}] (${AYANAMSA_LABELS[settings.ayanamsa]?.en ?? settings.ayanamsa})`,
  });
}

/**
 * Live Gochar (Planetary Transits) powered by Swiss Ephemeris for any target date.
 */
export function calculateTransitsWithSwissEph(
  kundli: KundliResult,
  targetDateIso?: string
): TransitReport {
  const { epheFlag } = initSwissEphemerisPath();
  const settings: CalculationSettings = kundli.calculationSettings ?? {
    ayanamsa: 'LAHIRI',
    nodeType: 'MEAN',
    houseSystem: 'W',
  };
  sweph.set_sid_mode(getSweAyanamsaMode(settings.ayanamsa), 0, 0);

  const refDate =
    targetDateIso && /^\d{4}-\d{2}-\d{2}$/.test(targetDateIso)
      ? new Date(`${targetDateIso}T12:00:00Z`)
      : new Date();

  const { jdET, jdUT } = dateToJdUT(refDate);
  const ayanRes = sweph.get_ayanamsa_ex_ut(jdUT, epheFlag);
  const bodies = computeSiderealBodies(jdET, settings.nodeType, false);

  const natalLagSign = kundli.ascendant.rashiIndex;
  const natalMoonSign = kundli.moonSignInfo.rashiIndex;
  const nakSpan = 360 / 27;

  const transits: TransitPlanetRow[] = bodies.map((b) => {
    const rashiIdx = Math.floor(b.lon / 30);
    const degInSign = b.lon % 30;
    const nakIdx = Math.floor(b.lon / nakSpan);
    const houseFromLagna = ((rashiIdx - natalLagSign + 12) % 12) + 1;
    const houseFromMoon = ((rashiIdx - natalMoonSign + 12) % 12) + 1;
    const isRetrograde = b.id !== 'Surya' && b.id !== 'Chandra' && b.speed < 0;

    const bavRow = kundli.ashtakvarga.bhinnashtakvarga.find((r) => r.planetId === b.id);
    const bindus = bavRow ? bavRow.bindusByRashi[rashiIdx] : 4;

    const goodFromMoon: Record<GrahaId, number[]> = {
      Surya: [3, 6, 10, 11],
      Chandra: [1, 3, 6, 7, 10, 11],
      Mangal: [3, 6, 11],
      Budha: [2, 4, 6, 8, 10, 11],
      Guru: [2, 5, 7, 9, 11],
      Shukra: [1, 2, 3, 4, 5, 8, 9, 11, 12],
      Shani: [3, 6, 11],
      Rahu: [3, 6, 11],
      Ketu: [3, 6, 11],
    };

    const isGoodHouse = goodFromMoon[b.id].includes(houseFromMoon);
    let effectLabelHi: TransitPlanetRow['effectLabelHi'] = 'मध्यम';
    if (isGoodHouse && bindus >= 4) effectLabelHi = 'अति शुभ';
    else if (isGoodHouse || bindus >= 5) effectLabelHi = 'शुभ';
    else if (!isGoodHouse && bindus <= 3) effectLabelHi = 'सावधानी';

    const meta = GRAHA_META[b.id];
    const rashiName = RASHIS[rashiIdx].nameHi;
    const nakName = NAKSHATRAS[nakIdx].nameHi;

    const interpretationHi = `${meta.nameHi} अभी ${rashiName} (${nakName} नक्षत्र) में गोचर कर रहे हैं — यह जन्म लग्न से ${houseFromLagna}वाँ तथा चंद्र राशि से ${houseFromMoon}वाँ भाव है (अष्टकवर्ग बल: ${bindus}/8)। ${
      isGoodHouse
        ? 'गोचर सिद्धांत अनुसार यह स्थिति कार्य-सफलता और सहयोग दिलाने में सहायक है।'
        : 'इस भाव में नियमित प्रयास, धैर्य और संयमित निर्णय से अच्छे परिणाम मिलेंगे।'
    }`;

    return {
      id: b.id,
      nameHi: meta.nameHi,
      nameEn: meta.nameEn,
      transitLongitude: b.lon,
      degreeFormatted: formatDegMinSec(degInSign),
      transitRashiIndex: rashiIdx,
      transitRashiNameHi: rashiName,
      nakshatraNameHi: nakName,
      isRetrograde,
      houseFromLagna,
      houseFromMoon,
      ashtakvargaBindusInTransitSign: bindus,
      effectLabelHi,
      interpretationHi,
    };
  });

  const saturnT = transits.find((t) => t.id === 'Shani')!;
  const jupiterT = transits.find((t) => t.id === 'Guru')!;
  const rahuT = transits.find((t) => t.id === 'Rahu')!;
  const ketuT = transits.find((t) => t.id === 'Ketu')!;

  const sadeActive = [12, 1, 2].includes(saturnT.houseFromMoon);
  const sadePhaseHi =
    saturnT.houseFromMoon === 12
      ? 'प्रथम चरण (उदय — मानसिक व व्यय परीक्षण)'
      : saturnT.houseFromMoon === 1
        ? 'द्वितीय चरण (शिखर — कर्म एवं धैर्य परीक्षा)'
        : saturnT.houseFromMoon === 2
          ? 'तृतीय चरण (अस्त — आर्थिक व पारिवारिक पुनर्गठन)'
          : 'साढ़ेसाती सक्रिय नहीं है';

  const dhaiyaActive = [4, 8].includes(saturnT.houseFromMoon);

  const mdName = kundli.currentMahadasha?.lordNameHi ?? 'प्रमुख';
  const adName = kundli.currentAntardasha?.lordNameHi ?? 'सहायक';

  const dashaGocharCombinedHi = `वर्तमान ${mdName} महादशा / ${adName} अंतर्दशा के साथ गुरु का चंद्र से ${jupiterT.houseFromMoon}वाँ गोचर (${jupiterT.transitRashiNameHi}) और शनि का ${saturnT.houseFromMoon}वाँ गोचर (${saturnT.transitRashiNameHi}) मिलकर बताता है कि ${
    [2, 5, 7, 9, 11].includes(jupiterT.houseFromMoon)
      ? 'गुरु की शुभ दृष्टि करियर, शिक्षा व परिवार में प्रगति के अवसर खोल रही है।'
      : 'अनुशासित परिश्रम व दशानाथ के अनुकूल कर्म करने से स्थिर परिणाम प्राप्त होंगे।'
  }`;

  const getSlowPlanetSignAtOffsetDays = (sweId: number, offsetDays: number) => {
    const d = new Date(refDate.getTime() + offsetDays * 86400000);
    const { jdET: j } = dateToJdUT(d);
    const res = sweph.calc(j, sweId, epheFlag | sweph.constants.SEFLG_SIDEREAL);
    const idx = Math.floor(normalizeDeg(res.data[0]) / 30);
    return RASHIS[idx].nameHi;
  };

  const timelines = [
    {
      planetNameHi: 'शनि (Saturn)',
      pastPeriodHi: `${getSlowPlanetSignAtOffsetDays(sweph.constants.SE_SATURN, -540)} राशि में पिछला संचरण`,
      currentPeriodHi: `वर्तमान: ${saturnT.transitRashiNameHi} (चंद्र से ${saturnT.houseFromMoon}वाँ भाव)`,
      upcomingPeriodHi: `आगामी (~1.5 वर्ष): ${getSlowPlanetSignAtOffsetDays(sweph.constants.SE_SATURN, 540)}`,
    },
    {
      planetNameHi: 'बृहस्पति (Jupiter)',
      pastPeriodHi: `${getSlowPlanetSignAtOffsetDays(sweph.constants.SE_JUPITER, -365)} राशि में पिछला गोचर`,
      currentPeriodHi: `वर्तमान: ${jupiterT.transitRashiNameHi} (चंद्र से ${jupiterT.houseFromMoon}वाँ भाव)`,
      upcomingPeriodHi: `आगामी (~1 वर्ष): ${getSlowPlanetSignAtOffsetDays(sweph.constants.SE_JUPITER, 365)}`,
    },
    {
      planetNameHi: 'राहु–केतु अक्ष',
      pastPeriodHi: `${getSlowPlanetSignAtOffsetDays(sweph.constants.SE_MEAN_NODE, -540)} अक्ष से पूर्व गति`,
      currentPeriodHi: `वर्तमान: राहु ${rahuT.transitRashiNameHi} (${rahuT.houseFromLagna}वाँ) / केतु ${ketuT.transitRashiNameHi} (${ketuT.houseFromLagna}वाँ)`,
      upcomingPeriodHi: `आगामी (~1.5 वर्ष): राहु ${getSlowPlanetSignAtOffsetDays(sweph.constants.SE_MEAN_NODE, 540)}`,
    },
  ];

  return {
    targetDateIso: refDate.toISOString().slice(0, 10),
    ayanamsaFormatted: formatDegMinSec(ayanRes.data),
    sadeSatiStatus: {
      active: sadeActive,
      phaseHi: sadePhaseHi,
      explanationHi: sadeActive
        ? `शनि आपकी चंद्र राशि (${kundli.moonSignInfo.rashiNameHi}) से ${saturnT.houseFromMoon}वें भाव में गोचर कर रहे हैं। अनुशासन, सेवा और हनुमान उपासना से यह काल अत्यंत परिपक्व व सफल बनता है।`
        : `शनि चंद्र से ${saturnT.houseFromMoon}वें भाव में हैं, अतः वर्तमान में साढ़ेसाती नहीं चल रही है।`,
    },
    dhaiyaStatus: {
      active: dhaiyaActive,
      houseFromMoon: saturnT.houseFromMoon,
      explanationHi: dhaiyaActive
        ? `शनि चंद्र से ${saturnT.houseFromMoon}वें भाव में होने से लघु ढैय्या सक्रिय है; भूमि-वाहन या स्वास्थ्य विषयों में धैर्यपूर्ण योजना रखें।`
        : 'वर्तमान में शनि की 4थी/8वीं ढैय्या सक्रिय नहीं है।',
    },
    dashaGocharCombinedHi,
    transits,
    timelines,
  };
}

/**
 * Tajika Solar Return (Varshaphal) powered by Swiss Ephemeris Newton-Raphson solver.
 * Fixed: computes true D9 Navamsha placements, Surya Siddhanta planetary combustion orbs,
 * and Sripati Bhava Chalit house placements.
 */
export function calculateVarshaphalWithSwissEph(
  kundli: KundliResult,
  targetYear: number
): VarshaphalReport {
  const { epheFlag } = initSwissEphemerisPath();
  const settings: CalculationSettings = kundli.calculationSettings ?? {
    ayanamsa: 'LAHIRI',
    nodeType: 'MEAN',
    houseSystem: 'W',
  };
  sweph.set_sid_mode(getSweAyanamsaMode(settings.ayanamsa), 0, 0);

  const natalSun = kundli.planets.find((p) => p.id === 'Surya')!.longitude;
  const birthDate = new Date(kundli.utcTimestampIso);
  const birthYear = birthDate.getUTCFullYear();

  let guessMs = Date.UTC(
    targetYear,
    birthDate.getUTCMonth(),
    birthDate.getUTCDate(),
    birthDate.getUTCHours(),
    birthDate.getUTCMinutes(),
    birthDate.getUTCSeconds()
  );

  const sunFlags = epheFlag | sweph.constants.SEFLG_SIDEREAL | sweph.constants.SEFLG_SPEED;

  for (let iter = 0; iter < 12; iter++) {
    const { jdET } = dateToJdUT(new Date(guessMs));
    const sunRes = sweph.calc(jdET, sweph.constants.SE_SUN, sunFlags);
    const sunLon = normalizeDeg(sunRes.data[0]);
    const sunSpeed = sunRes.data[3] || 0.9856;

    let diff = natalSun - sunLon;
    if (diff > 180) diff -= 360;
    if (diff < -180) diff += 360;
    if (Math.abs(diff) < 0.00005) break;

    const deltaDays = diff / sunSpeed;
    guessMs += deltaDays * 86400000;
  }

  const solarReturnUtc = new Date(guessMs);
  const { jdET, jdUT } = dateToJdUT(solarReturnUtc);
  const housesRes = sweph.houses_ex(
    jdUT,
    sweph.constants.SEFLG_SIDEREAL,
    kundli.birthDetails.city.latitude,
    kundli.birthDetails.city.longitude,
    settings.houseSystem || 'W'
  );
  const varshaAscLon = normalizeDeg(housesRes.data.points[0]);
  const varshaLagnaRashiIndex = Math.floor(varshaAscLon / 30);
  const varshaNavamsaLagnaIdx = getDivisionalSignIndex(varshaAscLon, 'D9');
  const varshaCusps = Array.isArray(housesRes.data.houses)
    ? housesRes.data.houses.slice(0, 12).map((d) => normalizeDeg(d))
    : [];

  const rawBodies = computeSiderealBodies(jdET, settings.nodeType, false);
  const nakSpan = 360 / 27;
  const sunLonRet = rawBodies.find((b) => b.id === 'Surya')?.lon ?? natalSun;

  const planets: PlanetPosition[] = rawBodies.map((b) => {
    const rashiIdx = Math.floor(b.lon / 30);
    const degInSign = b.lon % 30;
    const nakIdx = Math.floor(b.lon / nakSpan);
    const pada = Math.min(4, Math.floor((b.lon % nakSpan) / (nakSpan / 4)) + 1);
    const house = ((rashiIdx - varshaLagnaRashiIndex + 12) % 12) + 1;
    const bhavaChalitHouse = getVarshaBhavaChalitHouse(b.lon, varshaCusps, varshaAscLon);
    const navamsaRashiIndex = getDivisionalSignIndex(b.lon, 'D9');
    const navamsaHouse = ((navamsaRashiIndex - varshaNavamsaLagnaIdx + 12) % 12) + 1;
    const meta = GRAHA_META[b.id];
    const rashiMeta = RASHIS[rashiIdx];
    const nakMeta = NAKSHATRAS[nakIdx];
    const isRetrograde = b.id !== 'Surya' && b.id !== 'Chandra' && b.speed < 0;

    let angDiff = Math.abs(b.lon - sunLonRet);
    if (angDiff > 180) angDiff = 360 - angDiff;
    let isCombust = false;
    if (b.id === 'Chandra') isCombust = angDiff <= 12;
    else if (b.id === 'Mangal') isCombust = angDiff <= 17;
    else if (b.id === 'Budha') isCombust = angDiff <= (isRetrograde ? 12 : 14);
    else if (b.id === 'Guru') isCombust = angDiff <= 11;
    else if (b.id === 'Shukra') isCombust = angDiff <= (isRetrograde ? 8 : 10);
    else if (b.id === 'Shani') isCombust = angDiff <= 15;

    return {
      id: b.id,
      nameHi: meta.nameHi,
      shortHi: meta.shortHi,
      nameEn: meta.nameEn,
      longitude: b.lon,
      rashiIndex: rashiIdx,
      rashiNameHi: rashiMeta.nameHi,
      rashiLordHi: rashiMeta.lordHi,
      degreeInSign: degInSign,
      degreeFormatted: formatDegMinSec(degInSign),
      nakshatraIndex: nakIdx,
      nakshatraNameHi: nakMeta.nameHi,
      nakshatraLordHi: nakMeta.lordHi,
      pada,
      house,
      bhavaChalitHouse,
      navamsaRashiIndex,
      navamsaRashiNameHi: RASHIS[navamsaRashiIndex].nameHi,
      navamsaHouse,
      isRetrograde,
      isCombust,
      dignity: 'सम राशि',
      nature: meta.nature,
      functionalNature: 'सम',
      lordshipHouses: [],
      aspectsToHouses: [],
      conjunctions: [],
      speedDegPerDay: Number(b.speed.toFixed(4)),
    };
  });

  const completedYears = Math.max(0, targetYear - birthYear);
  const munthaRashiIndex = (kundli.ascendant.rashiIndex + completedYears) % 12;
  const munthaHouseInVarsha = ((munthaRashiIndex - varshaLagnaRashiIndex + 12) % 12) + 1;
  const munthaLordNameHi = RASHIS[munthaRashiIndex].lordHi;
  const varsheshLordNameHi = RASHIS[varshaLagnaRashiIndex].lordHi;

  const varshaMoon = planets.find((p) => p.id === 'Chandra')!;
  const muddaSeq: { id: GrahaId; nameHi: string; years: number; themeHi: string }[] = [
    { id: 'Ketu', nameHi: 'केतु', years: 7, themeHi: 'आत्मचिंतन, आध्यात्मिक स्पष्टता एवं अनावश्यक तनाव से दूरी।' },
    { id: 'Shukra', nameHi: 'शुक्र', years: 20, themeHi: 'सुख-सुविधा, कला, संबंधों में मधुरता व आर्थिक लाभ।' },
    { id: 'Surya', nameHi: 'सूर्य', years: 6, themeHi: 'सम्मान, नेतृत्व, सरकारी/प्रशासनिक कार्य व पिता पक्ष से लाभ।' },
    { id: 'Chandra', nameHi: 'चंद्र', years: 10, themeHi: 'मन की शांति, यात्रा, पारिवारिक सहयोग और रचनात्मक गति।' },
    { id: 'Mangal', nameHi: 'मंगल', years: 7, themeHi: 'साहस, भूमि-संपत्ति प्रयास, ऊर्जा एवं लक्ष्य प्राप्ति।' },
    { id: 'Rahu', nameHi: 'राहु', years: 18, themeHi: 'नए अवसर, तकनीक/विदेश संपर्क और अप्रत्याशित मोड़।' },
    { id: 'Guru', nameHi: 'गुरु', years: 16, themeHi: 'ज्ञान, सौभाग्य, सलाहकार/शिक्षा प्रगति और शुभ मांगलिक कार्य।' },
    { id: 'Shani', nameHi: 'शनि', years: 19, themeHi: 'कठोर परिश्रम का ठोस प्रतिफल, करियर स्थिरता व अनुशासन।' },
    { id: 'Budha', nameHi: 'बुध', years: 17, themeHi: 'व्यापार, संचार, लेखन, सीखने और स्मार्ट निर्णयों का समय।' },
  ];
  const startLord = NAKSHATRAS[varshaMoon.nakshatraIndex].lordId;
  const startIdx = muddaSeq.findIndex((m) => m.id === startLord);
  const muddaDashas: VarshaphalReport['muddaDashas'] = [];
  let cursor = solarReturnUtc;
  for (let i = 0; i < 9; i++) {
    const item = muddaSeq[(startIdx + i) % 9];
    const days = Math.round((item.years / 120) * 365.2425);
    const end = new Date(cursor.getTime() + days * 86400000);
    muddaDashas.push({
      lordNameHi: item.nameHi,
      startDate: cursor.toISOString().slice(0, 10),
      endDate: end.toISOString().slice(0, 10),
      days,
      themeHi: item.themeHi,
    });
    cursor = end;
  }

  const tz = kundli.birthDetails.city.timezone || 'Asia/Kolkata';
  const localFmt = new Intl.DateTimeFormat('hi-IN', {
    timeZone: tz,
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(solarReturnUtc);

  const munthaGoodHouses = [1, 2, 3, 5, 9, 10, 11];
  const munthaFavorable = munthaGoodHouses.includes(munthaHouseInVarsha);

  return {
    year: targetYear,
    solarReturnUtcIso: solarReturnUtc.toISOString(),
    solarReturnLocalFormatted: localFmt,
    varshaLagnaRashiIndex,
    varshaLagnaRashiNameHi: RASHIS[varshaLagnaRashiIndex].nameHi,
    munthaRashiIndex,
    munthaHouseInVarsha,
    munthaLordNameHi,
    varsheshLordNameHi,
    planets,
    muddaDashas,
    yearSummaryHi: `वर्ष ${targetYear} का वर्षफल लग्न ${RASHIS[varshaLagnaRashiIndex].nameHi} (वर्षेश ${varsheshLordNameHi}) है। मुंथा ${RASHIS[munthaRashiIndex].nameHi} राशि में होकर वर्ष कुंडली के ${munthaHouseInVarsha}वें भाव में स्थित है, जो ${
      munthaFavorable
        ? 'उन्नति, मान-सम्मान और नई उपलब्धियों के लिए अत्यंत अनुकूल वर्ष दर्शाता है।'
        : 'धैर्य, स्वास्थ्य सजगता और सोचे-समझे निवेश के साथ क्रमिक प्रगति का वर्ष दर्शाता है।'
    }`,
    yearSummaryEn: `Solar Return ${targetYear} rises in ${RASHIS[varshaLagnaRashiIndex].nameEn} (Varshesh: ${varsheshLordNameHi}) with Muntha placed in house ${munthaHouseInVarsha} (${RASHIS[munthaRashiIndex].nameEn}), signaling ${
      munthaFavorable ? 'an active, growth-oriented year.' : 'a year favoring steady discipline and measured planning.'
    }`,
  };
}

export function calculatePanchangWithSwissEph(params: {
  dateIso?: string;
  city: CityOption;
  ayanamsa?: AyanamsaCode;
  tradition?: CalendarTradition;
  observance?: ObservanceConvention;
}): PanchangReport {
  return calculateDailyPanchangWithSwissEph(params);
}

export function calculateMonthlyPanchangWithSwissEph(params: {
  year: number;
  month: number; // 1..12
  city: CityOption;
  ayanamsa?: AyanamsaCode;
  tradition?: CalendarTradition;
  observance?: ObservanceConvention;
}): PanchangMonthSummary {
  return calculateMonthlyPanchangFull(params);
}
