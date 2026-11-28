import assert from 'node:assert/strict';
import {
  calculateKundliWithSwissEph,
  calculateVarshaphalWithSwissEph,
  calculatePanchangWithSwissEph,
} from '../src/lib/swissEphemerisEngine.ts';
import {
  computeSookshmaPeriods,
  computePranaPeriods,
  getDivisionalSignIndex,
} from '../src/lib/advancedJyotish.ts';
import {
  buildGrahaDeepProfile,
  getKundliSpecificDashaReading,
} from '../src/lib/grahaDeepAnalysis.ts';
import { evaluateDignity } from '../src/lib/vedicEngine.ts';
import { buildChartContextSummary } from '../src/lib/geminiAstrologer.ts';
import type { BirthDetails, CityOption } from '../src/types/kundli.ts';

const delhi: CityOption = {
  id: 'delhi-in',
  nameHi: 'नई दिल्ली',
  nameEn: 'New Delhi',
  stateOrCountry: 'India',
  latitude: 28.6139,
  longitude: 77.209,
  timezone: 'Asia/Kolkata',
};

const varanasi: CityOption = {
  id: 'varanasi-in',
  nameHi: 'वाराणसी',
  nameEn: 'Varanasi',
  stateOrCountry: 'India',
  latitude: 25.3176,
  longitude: 82.9739,
  timezone: 'Asia/Kolkata',
};

const newYork: CityOption = {
  id: 'nyc-us',
  nameHi: 'न्यूयॉर्क',
  nameEn: 'New York',
  stateOrCountry: 'USA',
  latitude: 40.7128,
  longitude: -74.006,
  timezone: 'America/New_York',
};

function runEngineVerification() {
  console.log('1) Verifying benchmark charts & Swiss Ephemeris accuracy engine...');

  const delhiDetails: BirthDetails = {
    name: 'Test Native Delhi',
    date: '1998-08-15',
    time: '19:45:00',
    city: delhi,
    gender: 'पुरुष',
    maritalStatus: 'अविवाहित',
    profession: 'व्यवसाय',
    settings: {
      ayanamsa: 'LAHIRI',
      nodeType: 'MEAN',
      houseSystem: 'W',
      dashaYearConvention: '365.2425',
      rahuKetuAspects: 'parashari_5_7_9',
    },
  };

  const kundli1 = calculateKundliWithSwissEph(delhiDetails);
  const kundliRepeat = calculateKundliWithSwissEph(delhiDetails);
  assert.equal(kundli1.planets.length, 9, 'Must compute all 9 grahas');
  assert.ok(kundli1.divisionalCharts, 'divisionalCharts must be defined');
  assert.equal(kundli1.divisionalCharts.length, 21, 'Must compute all 21 divisional charts (D1-D81)');
  assert.equal(kundli1.ashtakvarga.grandTotal, 337, 'Total Sarvashtakvarga bindus must equal 337');

  // Strict determinism check across repeated invocations
  assert.deepEqual(
    kundli1.planets.map((p) => p.longitude),
    kundliRepeat.planets.map((p) => p.longitude),
    'Planetary longitudes must be strictly deterministic across identical inputs'
  );
  assert.equal(
    kundli1.ascendant.longitude,
    kundliRepeat.ascendant.longitude,
    'Ascendant longitude must be deterministic'
  );

  // Verify seconds-level precision sensitivity
  const kundliSec = calculateKundliWithSwissEph({
    ...delhiDetails,
    time: '19:45:45',
  });
  assert.notEqual(
    kundli1.ascendant.longitude,
    kundliSec.ascendant.longitude,
    'Seconds-level time differences must alter Ascendant degree accurately'
  );

  // Verify multiple Ayanamsa calculations
  const kundliKp = calculateKundliWithSwissEph({
    ...delhiDetails,
    settings: { ...delhiDetails.settings!, ayanamsa: 'KP' },
  });
  const kundliRaman = calculateKundliWithSwissEph({
    ...delhiDetails,
    settings: { ...delhiDetails.settings!, ayanamsa: 'RAMAN' },
  });
  assert.notEqual(
    kundli1.calculationAudit?.ayanamsaDeg,
    kundliRaman.calculationAudit?.ayanamsaDeg,
    'RAMAN ayanamsa value must differ from LAHIRI'
  );
  assert.notEqual(
    kundli1.calculationAudit?.ayanamsaDeg,
    kundliKp.calculationAudit?.ayanamsaDeg,
    'KP ayanamsa value must differ from LAHIRI'
  );

  // Verify Mool Trikona dignity rules
  assert.equal(evaluateDignity('Surya', 4, 5).dignity, 'मूलत्रिकोण', 'Sun 0-20° in Leo must be Mool Trikona');
  assert.equal(evaluateDignity('Surya', 4, 25).dignity, 'स्वराशि', 'Sun 20-30° in Leo must be Swakshetra');
  assert.equal(evaluateDignity('Shani', 10, 10).dignity, 'मूलत्रिकोण', 'Saturn 0-20° in Aquarius must be Mool Trikona');

  // Verify Avasthas & Rahu-Ketu aspect tradition
  for (const p of kundli1.planets) {
    assert.ok(p.avasthas, `Planet ${p.id} must have Avasthas calculated`);
    assert.ok(p.avasthas!.baladiHi && p.avasthas!.jagradadiHi && p.avasthas!.deeptadiHi);
  }
  const rahuParashari = kundli1.planets.find((p) => p.id === 'Rahu')!;
  assert.equal(rahuParashari.aspectsToHouses.length, 3, 'Parashari Rahu casts 5th, 7th, 9th aspects');
  assert.equal(kundli1.calculationAudit?.rahuKetuAspects, 'parashari_5_7_9');

  const kundliSeventhOnly = calculateKundliWithSwissEph({
    ...delhiDetails,
    settings: { ...delhiDetails.settings!, rahuKetuAspects: 'seventh_only' },
  });
  const rahuSeventh = kundliSeventhOnly.planets.find((p) => p.id === 'Rahu')!;
  assert.equal(rahuSeventh.aspectsToHouses.length, 1, '7th-only tradition limits Rahu aspect to 7th house');
  assert.equal(kundliSeventhOnly.calculationAudit?.rahuKetuAspects, 'seventh_only');

  // Verify classical Yoga groups & cancellation audit
  const expectedYogaIds = [
    'dhan-yoga',
    'gajakesari-yog',
    'budhaditya-yog',
    'pancha-mahapurusha',
    'vipreet-rajyog',
    'neech-bhang-rajyog',
    'lakshmi-yoga',
    'dharma-karmadhipati',
    'chandra-mangal-yog',
    'manglik-dosha',
    'kaalsarp-yog',
  ];
  const presentIds = new Set(kundli1.yogasAndDoshas.map((y) => y.id));
  for (const yid of expectedYogaIds) {
    assert.ok(presentIds.has(yid), `Yoga audit must evaluate ${yid}`);
  }
  for (const y of kundli1.yogasAndDoshas) {
    assert.ok(y.statusType, `Yoga ${y.id} must declare statusType`);
    assert.ok(y.explanationEn, `Yoga ${y.id} must include bilingual English explanation`);
  }

  // Verify GrahaDeepModal builder + Dasha synthesis
  for (const p of kundli1.planets) {
    const profile = buildGrahaDeepProfile(kundli1, p.id, 'D9');
    assert.equal(profile.planet.id, p.id);
    assert.ok(profile.vargaContext && profile.vargaContext.chart.id === 'D9');
    assert.ok(profile.detailedInterpretation.domains.length >= 4);
  }
  const dashaReading = getKundliSpecificDashaReading(
    kundli1,
    kundli1.currentMahadasha!,
    kundli1.currentAntardasha
  );
  assert.ok(dashaReading.readingHi.length > 20 && dashaReading.readingEn.length > 20);

  // Verify calculationAudit metadata & sensitivity table
  assert.ok(kundli1.calculationAudit, 'calculationAudit must be populated');
  assert.equal(kundli1.calculationAudit.dstStatus, 'standard', 'IST must resolve as standard');
  assert.equal(kundli1.calculationAudit.dashaYearDays, 365.2425);
  assert.equal(kundli1.calculationAudit.sensitivityTable.length, 6, 'Sensitivity table must have 6 offsets (-5..+15)');
  assert.ok(
    kundli1.calculationAudit.julianDayTT > kundli1.calculationAudit.julianDayUT,
    'JD(TT) must exceed JD(UT) by Delta T'
  );
  assert.ok(kundli1.calculationAudit.deltaTSeconds > 50, 'Delta T in 1998 must be > 50 seconds');

  // Verify D81 Navanavamsha distinct calculation vs D9 and D60
  const d81Signs = new Set<number>();
  for (let deg = 0; deg < 30; deg += 0.4) {
    d81Signs.add(getDivisionalSignIndex(deg, 'D81'));
  }
  assert.ok(d81Signs.size >= 10, 'D81 math must distribute longitudes cleanly across rashis');

  // Verify 5-level Vimshottari Dasha continuous epoch continuity
  const refNow = new Date('2026-06-15T12:00:00Z');
  assert.ok(kundli1.mahadashas[0].antardashas.length >= 1, 'Birth balance MD has >=1 antardashas');
  const fullMd = kundli1.mahadashas[1];
  assert.equal(fullMd.antardashas.length, 9, '9 antardashas per full MD');
  const firstAd = fullMd.antardashas[0];
  assert.ok(firstAd.pratyantardashas && firstAd.pratyantardashas.length === 9, '9 pratyantardashas per AD');
  const firstPd = firstAd.pratyantardashas![0];
  const sookshmas = computeSookshmaPeriods(firstPd, refNow, true);
  assert.equal(sookshmas.length, 9, '9 Sookshma periods per Pratyantardasha');
  const pranas = computePranaPeriods(sookshmas[0], refNow);
  assert.equal(pranas.length, 9, '9 Prana periods per Sookshma');

  // Compare Dasha year conventions (365.2425 vs 365.25636 vs 360)
  const kundliSidereal = calculateKundliWithSwissEph({
    ...delhiDetails,
    settings: { ...delhiDetails.settings!, dashaYearConvention: '365.25636' },
  });
  const kundliSavana = calculateKundliWithSwissEph({
    ...delhiDetails,
    settings: { ...delhiDetails.settings!, dashaYearConvention: '360' },
  });
  assert.equal(kundliSidereal.calculationAudit?.dashaYearDays, 365.25636);
  assert.equal(kundliSavana.calculationAudit?.dashaYearDays, 360);
  assert.notEqual(
    kundli1.mahadashas[8].endDate,
    kundliSavana.mahadashas[8].endDate,
    '360-day Savana convention should produce materially different end dates from 365.2425'
  );

  // Varanasi chart sanity
  const varanasiChart = calculateKundliWithSwissEph({
    name: 'Test Native Varanasi',
    date: '1995-11-14',
    time: '07:45',
    city: varanasi,
  });
  assert.equal(varanasiChart.ashtakvarga.grandTotal, 337);

  // DST checks: US Fall-back ambiguous fold & Spring-forward nonexistent gap
  console.log('2) Verifying IANA DST validation (fold & spring-forward gap)...');
  const nyDst = calculateKundliWithSwissEph({
    name: 'NYC Summer DST',
    date: '2023-07-15',
    time: '14:30',
    city: newYork,
  });
  assert.equal(nyDst.calculationAudit?.dstStatus, 'dst');

  const nyFold = calculateKundliWithSwissEph({
    name: 'NYC Ambiguous Fold',
    date: '2023-11-05',
    time: '01:30',
    city: newYork,
  });
  assert.equal(nyFold.calculationAudit?.dstStatus, 'ambiguous');

  const nyGap = calculateKundliWithSwissEph({
    name: 'NYC Spring Gap',
    date: '2023-03-12',
    time: '02:30',
    city: newYork,
  });
  assert.equal(nyGap.calculationAudit?.dstStatus, 'nonexistent');

  // Varshaphal check
  console.log('3) Verifying Tajika Varshaphal & Panchang...');
  const varsha = calculateVarshaphalWithSwissEph(kundli1, 2026);
  assert.equal(varsha.year, 2026);
  assert.equal(varsha.planets.length, 9);
  assert.equal(varsha.muddaDashas.length, 9);

  // Panchang check
  const panchang = calculatePanchangWithSwissEph({
    dateIso: '2026-04-14',
    city: delhi,
    ayanamsa: 'LAHIRI',
  });
  assert.ok(panchang.sunriseLocal && panchang.sunsetLocal, 'Sunrise & Sunset must be populated');
  assert.ok(panchang.tithiNameHi, 'Tithi must be populated');
  assert.ok(panchang.nakshatraNameHi, 'Nakshatra must be populated');

  // Grounding summary check
  const summary = buildChartContextSummary(kundli1);
  assert.ok(summary.includes('लग्न'), 'Context summary must include Lagna');
  assert.ok(summary.includes('नवांश (D9 Navamsa) संपूर्ण ग्रह स्थिति'), 'Context summary must include full D9 placements');
  assert.ok(summary.includes('दशमांश (D10 Dashamsha) संपूर्ण ग्रह स्थिति'), 'Context summary must include full D10 placements');
  assert.ok(summary.includes('12 भाव विश्लेषण'), 'Context summary must include all 12 houses');
  assert.ok(summary.includes('बल अवस्था:'), 'Context summary must include Avasthas');
  assert.ok(summary.includes('पुरुष'), 'Context summary must include gender');
  assert.ok(summary.includes('व्यवसाय'), 'Context summary must include profession');

  console.log('PASS: All astronomical, precision, Ayanamsa, Avastha, Yoga, GrahaDeep, DST, D81, 5-level Dasha, Varshaphal, Panchang & AI grounding checks passed!');
}

runEngineVerification();
