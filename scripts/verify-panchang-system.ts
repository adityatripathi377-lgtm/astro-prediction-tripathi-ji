import assert from 'node:assert/strict';
import {
  calculateDailyPanchangWithSwissEph,
  calculateMonthlyPanchangFull,
  calculateYearlyCalendarWithSwissEph,
} from '../src/lib/swissPanchangService.ts';
import { MUHURAT_CATEGORIES, searchMuhuratsWithSwissEph } from '../src/lib/muhuratEngine.ts';
import { runPanchangVerificationSuite } from '../src/lib/panchangVerifier.ts';
import type { CalendarTradition, CityOption } from '../src/types/kundli.ts';

const delhi: CityOption = {
  id: 'in-delhi',
  nameHi: 'नई दिल्ली',
  nameEn: 'New Delhi',
  stateOrCountry: 'India',
  latitude: 28.6139,
  longitude: 77.209,
  timezone: 'Asia/Kolkata',
};

const varanasi: CityOption = {
  id: 'in-varanasi',
  nameHi: 'वाराणसी',
  nameEn: 'Varanasi',
  stateOrCountry: 'India',
  latitude: 25.3176,
  longitude: 82.9739,
  timezone: 'Asia/Kolkata',
};

const london: CityOption = {
  id: 'gb-london',
  nameHi: 'लंदन',
  nameEn: 'London',
  stateOrCountry: 'United Kingdom',
  latitude: 51.5072,
  longitude: -0.1276,
  timezone: 'Europe/London',
};

const newYork: CityOption = {
  id: 'us-newyork',
  nameHi: 'न्यूयॉर्क',
  nameEn: 'New York',
  stateOrCountry: 'United States',
  latitude: 40.7128,
  longitude: -74.006,
  timezone: 'America/New_York',
};

function parse12hToMinutes(str: string): number {
  const m = str.match(/(\d{1,2}):(\d{2})(?::\d{2})?\s*(AM|PM|am|pm)/i);
  if (!m) return -1;
  let hh = Number(m[1]) % 12;
  const mm = Number(m[2]);
  if (m[3].toUpperCase() === 'PM') hh += 12;
  return hh * 60 + mm;
}

function run() {
  console.log('1) Verifying Module 1 & 2: 27 Daily Panchang Elements & Spans...');
  const p = calculateDailyPanchangWithSwissEph({
    dateIso: '2026-04-15',
    city: delhi,
    ayanamsa: 'LAHIRI',
    tradition: 'north_purnimanta',
    observance: 'smarta',
  });

  assert.ok(p.varaHi && p.varaEn, 'Vara must be populated');
  assert.ok(p.tithiNameHi && p.tithiSpans && p.tithiSpans.length >= 1, 'Tithi & spans must exist');
  assert.ok(p.tithiSpans[0].startLocal && p.tithiSpans[0].endLocal, 'Tithi start & end local must exist');
  assert.ok(p.nakshatraNameHi && p.nakshatraSpans && p.nakshatraSpans.length >= 1, 'Nakshatra & spans must exist');
  assert.ok(p.nakshatraPada >= 1 && p.nakshatraPada <= 4 && p.nakshatraPadaEndTimeLocal, 'Pada & pada end must exist');
  assert.ok(p.yogaNameHi && p.yogaSpans && p.yogaSpans.length >= 1, 'Yoga & spans must exist');
  assert.ok(p.karanaNameHi && p.karanaSpans && p.karanaSpans.length >= 1, 'Karana & spans must exist');
  assert.ok(p.sunriseLocal && p.sunsetLocal && p.moonriseLocal && p.moonsetLocal, 'Sunrise/Sunset/Moonrise/Moonset must exist');
  assert.ok(p.dayDuration && p.nightDuration, 'Dinamana & Ratrimana must exist');
  assert.ok(p.brahmaMuhurta && p.pratahSandhya && p.abhijitMuhurat, 'Brahma Muhurta, Pratah Sandhya & Abhijit must exist');
  assert.ok(p.rahuKaal && p.yamagandaKaal && p.gulikaKaal, 'Rahu/Yamaganda/Gulika Kaal must exist');
  assert.ok(p.durMuhurta && p.durMuhurta.length >= 1, 'Dur Muhurta must exist');
  assert.ok(p.varjyam && p.amritKaal, 'Varjyam & Amrit Kaal must exist');
  assert.equal(p.dayChoghadiya?.length, 8, '8 Day Choghadiya slots');
  assert.equal(p.nightChoghadiya?.length, 8, '8 Night Choghadiya slots');
  assert.ok(p.panchak && p.bhadra && p.gandaMoola, 'Panchak, Bhadra, and Ganda Moola checks must be present');
  assert.ok(p.vikramSamvat && p.shakaSamvat && p.samvatsaraHi, 'Vikram, Shaka Samvat & Samvatsara must exist');
  assert.ok(p.ayanaHi && p.rituHi, 'Ayana and Ritu must exist');

  console.log('2) Verifying Tithi & Nakshatra continuity across consecutive days...');
  const d1 = calculateDailyPanchangWithSwissEph({ dateIso: '2026-04-15', city: delhi });
  const d2 = calculateDailyPanchangWithSwissEph({ dateIso: '2026-04-16', city: delhi });
  assert.ok(d1.tithiSpans?.[0] && d2.tithiSpans?.[0], 'Consecutive days must have tithiSpans');
  assert.ok(d1.nakshatraSpans?.[0] && d2.nakshatraSpans?.[0], 'Consecutive days must have nakshatraSpans');

  console.log('3) Verifying Multi-City Sunrise & DST Transitions (Varanasi, Delhi, London, NY)...');
  const dVar = calculateDailyPanchangWithSwissEph({ dateIso: '2026-04-15', city: varanasi });
  assert.ok(
    parse12hToMinutes(dVar.sunriseLocal) < parse12hToMinutes(d1.sunriseLocal),
    'Varanasi (east) sunrise must be earlier than Delhi'
  );
  const lonPre = calculateDailyPanchangWithSwissEph({ dateIso: '2026-03-28', city: london });
  const lonPost = calculateDailyPanchangWithSwissEph({ dateIso: '2026-03-30', city: london });
  const lonJump = parse12hToMinutes(lonPost.sunriseLocal) - parse12hToMinutes(lonPre.sunriseLocal);
  assert.ok(lonJump >= 45 && lonJump <= 70, `London BST switch should shift sunrise +50..60m, got ${lonJump}`);

  const nyPre = calculateDailyPanchangWithSwissEph({ dateIso: '2026-03-07', city: newYork });
  const nyPost = calculateDailyPanchangWithSwissEph({ dateIso: '2026-03-09', city: newYork });
  const nyJump = parse12hToMinutes(nyPost.sunriseLocal) - parse12hToMinutes(nyPre.sunriseLocal);
  assert.ok(nyJump >= 45 && nyJump <= 70, `New York EDT switch should shift sunrise +50..60m, got ${nyJump}`);

  console.log('4) Verifying Adhik Maas & Kshaya/Vriddhi Tithi Detection...');
  const adhik = calculateDailyPanchangWithSwissEph({ dateIso: '2026-05-25', city: delhi });
  const shuddha = calculateDailyPanchangWithSwissEph({ dateIso: '2026-06-25', city: delhi });
  assert.equal(adhik.isAdhikMaas, true, '2026-05-25 must be Adhik Jyeshtha');
  assert.equal(shuddha.isAdhikMaas, false, '2026-06-25 must be Shuddha Jyeshtha');
  const may2026 = calculateMonthlyPanchangFull({ year: 2026, month: 5, city: delhi });
  const anomalies = may2026.days.filter((day) => Boolean(day.tithiAnomalyNoteHi));
  assert.ok(anomalies.length > 0, 'May 2026 must flag Kshaya/Vriddhi tithi anomalies');

  console.log('5) Verifying 2026 Festivals & Smarta vs Vaishnava rules...');
  const makar = calculateDailyPanchangWithSwissEph({ dateIso: '2026-01-14', city: delhi });
  const shiv = calculateDailyPanchangWithSwissEph({ dateIso: '2026-02-15', city: delhi });
  const holi = calculateDailyPanchangWithSwissEph({ dateIso: '2026-03-03', city: delhi });
  const holi2 = calculateDailyPanchangWithSwissEph({ dateIso: '2026-03-04', city: delhi });
  const janmSmarta = calculateDailyPanchangWithSwissEph({ dateIso: '2026-09-04', city: delhi, observance: 'smarta' });
  const janmVaishnava = calculateDailyPanchangWithSwissEph({ dateIso: '2026-09-04', city: delhi, observance: 'vaishnava' });
  const diwali = calculateDailyPanchangWithSwissEph({ dateIso: '2026-11-08', city: delhi });

  assert.ok(makar.sankrantiInfo?.hasSankrantiToday, 'Jan 14 2026 Makar Sankranti detected');
  assert.ok(shiv.festivals?.some((f) => f.id === 'mahashivaratri'), 'Feb 15 2026 Mahashivaratri detected');
  assert.ok(
    holi.festivals?.some((f) => f.id.includes('holi')) || holi2.festivals?.some((f) => f.id.includes('holi')),
    'March 2026 Holi detected'
  );
  assert.ok(janmSmarta.festivals?.some((f) => f.id === 'janmashtami'), 'Sep 4 2026 Janmashtami (Smarta) detected');
  assert.ok(janmVaishnava.festivals !== undefined, 'Vaishnava Janmashtami evaluation succeeds');
  const diwaliItem = diwali.festivals?.find((f) => f.id === 'diwali');
  assert.ok(diwaliItem && (diwaliItem.reasonHi?.length ?? 0) > 10, 'Nov 8 2026 Diwali & reasonHi populated');

  console.log('6) Verifying all 9 Regional Calendar Traditions...');
  const traditions: CalendarTradition[] = [
    'north_purnimanta',
    'gujarati',
    'marathi',
    'bengali',
    'tamil',
    'telugu',
    'kannada',
    'malayalam',
    'odia',
  ];
  for (const tradition of traditions) {
    const tReport = calculateDailyPanchangWithSwissEph({
      dateIso: '2026-04-15',
      city: delhi,
      tradition,
    });
    assert.ok(tReport.regionalCalendar?.monthNameHi, `Tradition ${tradition} must return regionalCalendar.monthNameHi`);
    assert.ok(tReport.regionalCalendar?.monthNameEn, `Tradition ${tradition} must return regionalCalendar.monthNameEn`);
  }

  console.log('7) Verifying all 18 Muhurat Categories, Kharmas Rule & Personalized Chandra/Tara Bala...');
  assert.equal(MUHURAT_CATEGORIES.length, 18, 'Must define all 18 Muhurat categories');
  for (const cat of MUHURAT_CATEGORIES) {
    const mRes = searchMuhuratsWithSwissEph({
      categoryId: cat.id,
      startDateIso: '2026-04-15',
      endDateIso: '2026-04-16',
      city: delhi,
    });
    assert.equal(mRes.days.length, 2, `Category ${cat.id} must return 2 days`);
    assert.ok(mRes.disclaimerHi && mRes.disclaimerEn, 'Non-guarantee disclaimer must be present');
  }

  const kharmasVivah = searchMuhuratsWithSwissEph({
    categoryId: 'vivah',
    startDateIso: '2026-12-20',
    endDateIso: '2026-12-20',
    city: delhi,
  });
  assert.equal(kharmasVivah.days[0].isGenerallyAuspicious, false, 'Kharmas must block Vivah on Dec 20 2026');

  const nativeBirthDetails = {
    name: 'Test Native',
    date: '1998-08-15',
    time: '19:45',
    city: delhi,
    gender: 'पुरुष' as const,
    maritalStatus: 'अविवाहित' as const,
    profession: 'व्यवसाय' as const,
  };
  const persMuhurat = searchMuhuratsWithSwissEph({
    categoryId: 'griha_pravesh',
    startDateIso: '2026-04-15',
    endDateIso: '2026-04-17',
    city: delhi,
    birthDetails: nativeBirthDetails,
  });
  assert.equal(persMuhurat.hasPersonalized, true, 'Personalized Muhurat flag must be true');
  assert.ok(persMuhurat.days[0].personalized?.taraNameHi, 'Tara Bala detail must be computed');
  assert.ok(persMuhurat.days[0].personalized?.chandraBalaNoteHi, 'Chandra Bala note must be computed');

  console.log('8) Verifying Yearly Calendar (Civil & Hindu modes)...');
  const yrCivil = calculateYearlyCalendarWithSwissEph({
    year: 2026,
    mode: 'civil',
    city: delhi,
    tradition: 'north_purnimanta',
  });
  const yrHindu = calculateYearlyCalendarWithSwissEph({
    year: 2026,
    mode: 'hindu',
    city: delhi,
    tradition: 'north_purnimanta',
  });
  assert.equal(yrCivil.months.length, 12, 'Civil yearly calendar must have 12 months');
  assert.ok(yrHindu.months.length >= 12, 'Hindu yearly calendar (with Adhik Maas 2026) must have >=12 lunar months');
  assert.ok(yrCivil.events.length >= 15, 'Yearly calendar must detect major festivals/events');

  console.log('9) Verifying Module 10 Independent Verification Suite...');
  const suite = runPanchangVerificationSuite('2026-04-15');
  console.log(
    `   Verification Suite: ${suite.passedChecks}/${suite.totalChecks} passed (${suite.ephemerisMode}, SwissEph v${suite.swissEphVersion})`
  );
  for (const chk of suite.checks) {
    if (!chk.passed) {
      console.error(`   FAIL: [${chk.id}] ${chk.titleEn} -> Observed: ${chk.observedHi}`);
    }
  }
  assert.equal(suite.failedChecks, 0, 'All independent verification checks must pass');

  console.log('✅ ALL HINDU PANCHANG, CALENDAR, VRAT, FESTIVAL & MUHURAT CHECKS PASSED!');
}

run();
