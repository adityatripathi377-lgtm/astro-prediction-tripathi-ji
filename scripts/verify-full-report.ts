import assert from 'node:assert/strict';
import {
  calculateKundliWithSwissEph,
  calculatePanchangWithSwissEph,
  calculateTransitsWithSwissEph,
  calculateVarshaphalWithSwissEph,
} from '../src/lib/swissEphemerisEngine.ts';
import { buildFullKundliReport } from '../src/lib/fullReportBuilder.ts';
import type { BirthDetails, CityOption, FullReportBundle } from '../src/types/kundli.ts';

const delhi: CityOption = {
  id: 'delhi-in',
  nameHi: 'नई दिल्ली',
  nameEn: 'New Delhi',
  stateOrCountry: 'India',
  latitude: 28.6139,
  longitude: 77.209,
  timezone: 'Asia/Kolkata',
};

const birthDetails: BirthDetails = {
  name: 'आदित्य शर्मा (Verify Native)',
  date: '1996-05-14',
  time: '07:45',
  city: delhi,
  gender: 'पुरुष',
  maritalStatus: 'विवाहित',
  profession: 'प्रौद्योगिकी एवं व्यवसाय',
  settings: {
    ayanamsa: 'LAHIRI',
    nodeType: 'MEAN',
    houseSystem: 'W',
    dashaYearConvention: '365.2425',
  },
};

function verifyReportDocument(lang: 'hi' | 'en', bundle: FullReportBundle) {
  const doc = buildFullKundliReport(bundle, lang);

  console.log(
    `[${lang.toUpperCase()}] Total pages: ${doc.totalPages}, TOC modules: ${doc.toc.length}`
  );

  // 1. Page count target: ~100–150 pages
  assert.ok(
    doc.totalPages >= 100 && doc.totalPages <= 150,
    `Expected 100–150 pages for ${lang}, got ${doc.totalPages}`
  );

  // 2. All 26 modules must exist
  assert.equal(doc.toc.length, 26, `Expected 26 TOC modules, got ${doc.toc.length}`);
  for (let m = 1; m <= 26; m++) {
    const found = doc.toc.find((t) => t.moduleNumber === m);
    assert.ok(found, `Module ${m} missing from TOC in ${lang}`);
    assert.ok(found.pageCount >= 1, `Module ${m} must have >= 1 page`);
    assert.equal(
      doc.pages[found.startPage - 1]?.moduleNumber,
      m,
      `TOC startPage mismatch for Module ${m}`
    );
  }

  // 3. Sequential page numbering
  assert.equal(doc.pages.length, doc.totalPages);
  doc.pages.forEach((p, idx) => {
    assert.equal(p.pageNumber, idx + 1, `Page index ${idx} has mismatched pageNumber`);
    assert.ok(p.classicalSource.length > 0, `Page ${p.pageNumber} missing classicalSource`);
    assert.ok(p.blocks.length >= 1, `Page ${p.pageNumber} has zero blocks`);
  });

  // 4. All 16 Shodashvarga charts rendered inside Module 3
  const shodashIds = [
    'D1',
    'D2',
    'D3',
    'D4',
    'D7',
    'D9',
    'D10',
    'D12',
    'D16',
    'D20',
    'D24',
    'D27',
    'D30',
    'D40',
    'D45',
    'D60',
  ];
  const m3Pages = doc.pages.filter((p) => p.moduleNumber === 3);
  const renderedVargaIds = new Set<string>();
  for (const p of m3Pages) {
    for (const b of p.blocks) {
      if (b.kind === 'varga_single') {
        renderedVargaIds.add(b.varga.id);
      }
    }
  }
  for (const vid of shodashIds) {
    assert.ok(renderedVargaIds.has(vid), `Shodashvarga ${vid} missing from Module 3 (${lang})`);
  }

  // 5. Verify TOC block on Page 2 is populated
  const tocPage = doc.pages[1];
  const tocBlock = tocPage.blocks.find((b) => b.kind === 'toc');
  assert.ok(tocBlock && tocBlock.kind === 'toc', 'Page 2 must contain TOC block');
  assert.equal(tocBlock.entries.length, 26, 'Page 2 TOC block must list all 26 modules');
}

function run() {
  console.log('1) Computing live Swiss Ephemeris full bundle...');
  const kundli = calculateKundliWithSwissEph(birthDetails);
  const birthPanchang = calculatePanchangWithSwissEph({
    dateIso: birthDetails.date,
    city: birthDetails.city,
    ayanamsa: 'LAHIRI',
  });
  const todayIso = new Date().toISOString().slice(0, 10);
  const todayPanchang = calculatePanchangWithSwissEph({
    dateIso: todayIso,
    city: birthDetails.city,
    ayanamsa: 'LAHIRI',
  });
  const transits = calculateTransitsWithSwissEph(kundli, todayIso);
  const varshaphal = calculateVarshaphalWithSwissEph(kundli, new Date().getFullYear());

  const fullBundle: FullReportBundle = {
    kundli,
    birthPanchang,
    todayPanchang,
    transits,
    varshaphal,
    generatedAtIso: new Date().toISOString(),
  };

  console.log('2) Verifying Hindi (hi) and English (en) 100–150 page reports...');
  verifyReportDocument('hi', fullBundle);
  verifyReportDocument('en', fullBundle);

  console.log('3) Verifying graceful Unavailable handling when optional live bundles are null...');
  const partialBundle: FullReportBundle = {
    kundli,
    birthPanchang: null,
    todayPanchang: null,
    transits: null,
    varshaphal: null,
    generatedAtIso: new Date().toISOString(),
  };
  const partialHi = buildFullKundliReport(partialBundle, 'hi');
  const unavailableCount = partialHi.pages.reduce(
    (sum, p) => sum + p.blocks.filter((b) => b.kind === 'unavailable_notice').length,
    0
  );
  assert.ok(
    unavailableCount >= 4,
    `Expected explicit unavailable_notice blocks when live data is null, got ${unavailableCount}`
  );
  assert.equal(partialHi.toc.length, 26, 'All 26 modules must still remain structured');

  console.log('ALL FULL REPORT VERIFICATION CHECKS PASSED!');
}

run();
