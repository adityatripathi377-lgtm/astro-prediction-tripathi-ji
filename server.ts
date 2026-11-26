import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import tzlookup from 'tz-lookup';
import {
  calculateKundliWithSwissEph,
  calculateMonthlyPanchangWithSwissEph,
  calculatePanchangWithSwissEph,
  calculateTransitsWithSwissEph,
  calculateVarshaphalWithSwissEph,
} from './src/lib/swissEphemerisEngine.ts';
import { computeKundliMatch } from './src/lib/matchingEngine.ts';
import {
  generateAiKundliPrediction,
  generateAstroVaaniReply,
  generateVargaAiExplanation,
} from './src/lib/geminiAstrologer.ts';
import {
  insertSavedReport,
  listSavedProfiles,
  listSavedReports,
  removeSavedProfile,
  removeSavedReport,
  upsertSavedProfile,
} from './server/db.ts';
import type {
  AyanamsaCode,
  BirthDetails,
  CalculationSettings,
  DivisionId,
  HouseSystemCode,
  LanguageCode,
  NodeType,
} from './src/types/kundli.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface NominatimItem {
  place_id: number;
  display_name: string;
  lat: string;
  lon: string;
  name?: string;
  address?: {
    city?: string;
    town?: string;
    village?: string;
    state_district?: string;
    state?: string;
    country?: string;
  };
}

interface CityApiResult {
  id: string;
  nameHi: string;
  nameEn: string;
  stateOrCountry: string;
  country?: string;
  state?: string;
  latitude: number;
  longitude: number;
  timezone: string;
}

const geocodeCache = new Map<string, { expiresAt: number; data: CityApiResult[] }>();
const CACHE_TTL_MS = 1000 * 60 * 60; // 1 hour
const MAX_CACHE_ENTRIES = 400;

const VALID_AYANAMSAS = new Set<AyanamsaCode>([
  'LAHIRI',
  'KP',
  'RAMAN',
  'FAGAN_BRADLEY',
  'YUKTESHWAR',
  'TRUE_CITRA',
]);
const VALID_NODES = new Set<NodeType>(['MEAN', 'TRUE']);
const VALID_HOUSE_SYSTEMS = new Set<HouseSystemCode>(['W', 'E', 'P', 'C']);

function sanitizeQuery(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.trim().slice(0, 80);
}

function isValidTimeZone(tz: string): boolean {
  try {
    Intl.DateTimeFormat(undefined, { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

function sanitizeSettings(raw: unknown): CalculationSettings {
  const s = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const ayanamsa = VALID_AYANAMSAS.has(s.ayanamsa as AyanamsaCode)
    ? (s.ayanamsa as AyanamsaCode)
    : 'LAHIRI';
  const nodeType = VALID_NODES.has(s.nodeType as NodeType)
    ? (s.nodeType as NodeType)
    : 'MEAN';
  const houseSystem = VALID_HOUSE_SYSTEMS.has(s.houseSystem as HouseSystemCode)
    ? (s.houseSystem as HouseSystemCode)
    : 'W';
  return { ayanamsa, nodeType, houseSystem };
}

function validateBirthDetails(body: unknown): { ok: true; data: BirthDetails } | { ok: false; error: string } {
  if (!body || typeof body !== 'object') {
    return { ok: false, error: 'अमान्य अनुरोध डेटा।' };
  }

  const raw = body as Record<string, unknown>;
  const name = typeof raw.name === 'string' ? raw.name.trim().slice(0, 80) : '';
  const date = typeof raw.date === 'string' ? raw.date.trim() : '';
  const time = typeof raw.time === 'string' ? raw.time.trim() : '';
  const relation = typeof raw.relation === 'string' ? raw.relation.trim().slice(0, 40) : undefined;
  const city = raw.city as Record<string, unknown> | undefined;

  if (!name) {
    return { ok: false, error: 'कृपया जातक का नाम दर्ज करें।' };
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return { ok: false, error: 'कृपया सही जन्म तारीख (YYYY-MM-DD) दर्ज करें।' };
  }
  if (!/^\d{2}:\d{2}(:\d{2})?$/.test(time)) {
    return { ok: false, error: 'कृपया सही जन्म समय (HH:MM:SS) दर्ज करें।' };
  }
  if (!city || typeof city !== 'object') {
    return { ok: false, error: 'कृपया जन्म स्थान का चयन करें।' };
  }

  const latitude = Number(city.latitude);
  const longitude = Number(city.longitude);
  if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90) {
    return { ok: false, error: 'अक्षांश (Latitude) -90 से +90 के बीच होना चाहिए।' };
  }
  if (!Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
    return { ok: false, error: 'देशांतर (Longitude) -180 से +180 के बीच होना चाहिए।' };
  }

  let timezone = typeof city.timezone === 'string' ? city.timezone.trim() : '';
  if (!timezone || !isValidTimeZone(timezone)) {
    try {
      timezone = tzlookup(latitude, longitude);
    } catch {
      timezone = 'Asia/Kolkata';
    }
  }

  const nameHi =
    typeof city.nameHi === 'string' && city.nameHi.trim()
      ? city.nameHi.trim().slice(0, 80)
      : 'चयनित स्थान';
  const nameEn =
    typeof city.nameEn === 'string' && city.nameEn.trim()
      ? city.nameEn.trim().slice(0, 80)
      : nameHi;
  const stateOrCountry =
    typeof city.stateOrCountry === 'string'
      ? city.stateOrCountry.trim().slice(0, 120)
      : '';

  return {
    ok: true,
    data: {
      name,
      date,
      time: time.length === 5 ? `${time}:00` : time,
      relation,
      settings: sanitizeSettings(raw.settings),
      city: {
        id: typeof city.id === 'string' ? city.id.slice(0, 60) : 'custom',
        nameHi,
        nameEn,
        stateOrCountry,
        country: typeof city.country === 'string' ? city.country.slice(0, 60) : undefined,
        state: typeof city.state === 'string' ? city.state.slice(0, 60) : undefined,
        latitude,
        longitude,
        timezone,
      },
    },
  };
}

const DEFAULT_PUBLIC_ORIGIN =
  'https://ais-pre-beyrkr3rcu675x77kakdnx-685209897086.asia-northeast1.run.app';

function normalizePublicHost(host: string): string {
  return host.startsWith('ais-dev-') ? host.replace(/^ais-dev-/, 'ais-pre-') : host;
}

function resolveAppOrigin(req: express.Request): string {
  const forwardedHost = (req.get('x-forwarded-host') || req.get('host') || '')
    .split(',')[0]
    .trim();
  const forwardedProto = (req.get('x-forwarded-proto') || req.protocol || 'https')
    .split(',')[0]
    .trim();
  const isLocalHost =
    !forwardedHost ||
    /^(localhost|127\.0\.0\.1|0\.0\.0\.0)(:\d+)?$/i.test(forwardedHost);

  if (!isLocalHost) {
    const publicHost = normalizePublicHost(forwardedHost);
    const proto = publicHost.endsWith('.run.app')
      ? 'https'
      : forwardedProto || 'https';
    return `${proto}://${publicHost}`;
  }

  const envAppUrl = process.env.APP_URL?.trim().replace(/\/+$/, '');
  if (
    envAppUrl &&
    envAppUrl !== 'MY_APP_URL' &&
    /^https?:\/\//i.test(envAppUrl)
  ) {
    try {
      const parsed = new URL(envAppUrl);
      const publicHost = normalizePublicHost(parsed.host);
      return `https://${publicHost}`;
    } catch {
      return envAppUrl.replace(/^http:\/\//i, 'https://');
    }
  }

  return DEFAULT_PUBLIC_ORIGIN;
}

function injectDynamicSocialMeta(html: string, req: express.Request): string {
  const origin = resolveAppOrigin(req);
  if (origin === DEFAULT_PUBLIC_ORIGIN) {
    return html;
  }
  return html.split(DEFAULT_PUBLIC_ORIGIN).join(origin);
}

async function createServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.set('trust proxy', true);
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });
  app.use(express.json({ limit: '300kb' }));

  const httpServer = http.createServer(app);

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.get('/healthz', (_req, res) => {
    res.status(200).json({ ok: true });
  });

  // Authentic Swiss Ephemeris Kundli calculation endpoint
  app.post('/api/kundli', (req, res) => {
    const validated = validateBirthDetails(req.body);
    if (!validated.ok) {
      res.status(400).json({ error: validated.error });
      return;
    }

    try {
      const result = calculateKundliWithSwissEph(validated.data);
      res.json(result);
    } catch (err) {
      console.error('Swiss Ephemeris calculation error:', err);
      res.status(500).json({
        error: 'Swiss Ephemeris गणना में तकनीकी त्रुटि हुई। कृपया जन्म विवरण जाँचें।',
      });
    }
  });

  // Kundli Matching (Milan) Endpoint
  app.post('/api/kundli/match', (req, res) => {
    const body = req.body as Record<string, unknown> | undefined;
    const p1 = validateBirthDetails(body?.person1);
    const p2 = validateBirthDetails(body?.person2);
    if (!p1.ok) {
      res.status(400).json({ error: `प्रथम व्यक्ति: ${p1.error}` });
      return;
    }
    if (!p2.ok) {
      res.status(400).json({ error: `द्वितीय व्यक्ति: ${p2.error}` });
      return;
    }
    try {
      const k1 = calculateKundliWithSwissEph(p1.data);
      const k2 = calculateKundliWithSwissEph(p2.data);
      const match = computeKundliMatch(k1, k2);
      res.json(match);
    } catch (err) {
      console.error('Kundli match error:', err);
      res.status(500).json({ error: 'कुंडली मिलान गणना में त्रुटि हुई।' });
    }
  });

  // Live Transits (Gochar) Endpoint
  app.post('/api/transits', (req, res) => {
    const body = req.body as Record<string, unknown> | undefined;
    const validated = validateBirthDetails(body?.birthDetails);
    if (!validated.ok) {
      res.status(400).json({ error: validated.error });
      return;
    }
    const targetDate =
      typeof body?.targetDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.targetDate)
        ? body.targetDate
        : undefined;
    try {
      const kundli = calculateKundliWithSwissEph(validated.data);
      const report = calculateTransitsWithSwissEph(kundli, targetDate);
      res.json(report);
    } catch (err) {
      console.error('Transit calc error:', err);
      res.status(500).json({ error: 'गोचर गणना में त्रुटि हुई।' });
    }
  });

  // Tajika Solar Return Varshaphal Endpoint
  app.post('/api/varshaphal', (req, res) => {
    const body = req.body as Record<string, unknown> | undefined;
    const validated = validateBirthDetails(body?.birthDetails);
    if (!validated.ok) {
      res.status(400).json({ error: validated.error });
      return;
    }
    const currentYear = new Date().getUTCFullYear();
    const rawYear = Number(body?.year);
    const year =
      Number.isInteger(rawYear) && rawYear >= 1900 && rawYear <= 2150
        ? rawYear
        : currentYear;
    try {
      const kundli = calculateKundliWithSwissEph(validated.data);
      const report = calculateVarshaphalWithSwissEph(kundli, year);
      res.json(report);
    } catch (err) {
      console.error('Varshaphal calc error:', err);
      res.status(500).json({ error: 'वर्षफल गणना में त्रुटि हुई।' });
    }
  });

  // Panchang Endpoint (Swiss Ephemeris + Sunrise/Sunset + Rahu Kaal)
  app.post('/api/panchang', (req, res) => {
    const body = req.body as Record<string, unknown> | undefined;
    const rawCity = (body?.city ?? {
      id: 'in-delhi',
      nameHi: 'नई दिल्ली',
      nameEn: 'New Delhi',
      stateOrCountry: 'India',
      latitude: 28.6139,
      longitude: 77.209,
      timezone: 'Asia/Kolkata',
    }) as Record<string, unknown>;

    const lat = Number(rawCity.latitude);
    const lon = Number(rawCity.longitude);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
      res.status(400).json({ error: 'अमान्य स्थान निर्देशांक।' });
      return;
    }

    let tz = typeof rawCity.timezone === 'string' ? rawCity.timezone.trim() : '';
    if (!tz || !isValidTimeZone(tz)) {
      try {
        tz = tzlookup(lat, lon);
      } catch {
        tz = 'Asia/Kolkata';
      }
    }

    const dateIso =
      typeof body?.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.date)
        ? body.date
        : new Date().toISOString().slice(0, 10);

    try {
      const ayanamsa = VALID_AYANAMSAS.has(body?.ayanamsa as AyanamsaCode)
        ? (body?.ayanamsa as AyanamsaCode)
        : 'LAHIRI';
      const report = calculatePanchangWithSwissEph({
        dateIso,
        ayanamsa,
        city: {
          id: typeof rawCity.id === 'string' ? rawCity.id : 'custom',
          nameHi: typeof rawCity.nameHi === 'string' ? rawCity.nameHi : 'नई दिल्ली',
          nameEn: typeof rawCity.nameEn === 'string' ? rawCity.nameEn : 'New Delhi',
          stateOrCountry:
            typeof rawCity.stateOrCountry === 'string' ? rawCity.stateOrCountry : '',
          latitude: lat,
          longitude: lon,
          timezone: tz,
        },
      });
      res.json(report);
    } catch (err) {
      console.error('Panchang error:', err);
      res.status(500).json({ error: 'पंचांग गणना में त्रुटि हुई।' });
    }
  });

  // Monthly Panchang Calendar Endpoint (Swiss Ephemeris + Rise/Set + Choghadiya + Festivals)
  app.post('/api/panchang/month', (req, res) => {
    const body = req.body as Record<string, unknown> | undefined;
    const rawCity = (body?.city ?? {
      id: 'in-delhi',
      nameHi: 'नई दिल्ली',
      nameEn: 'New Delhi',
      stateOrCountry: 'India',
      latitude: 28.6139,
      longitude: 77.209,
      timezone: 'Asia/Kolkata',
    }) as Record<string, unknown>;

    const lat = Number(rawCity.latitude);
    const lon = Number(rawCity.longitude);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
      res.status(400).json({ error: 'अमान्य स्थान निर्देशांक।' });
      return;
    }

    let tz = typeof rawCity.timezone === 'string' ? rawCity.timezone.trim() : '';
    if (!tz || !isValidTimeZone(tz)) {
      try {
        tz = tzlookup(lat, lon);
      } catch {
        tz = 'Asia/Kolkata';
      }
    }

    const now = new Date();
    const rawYear = Number(body?.year);
    const rawMonth = Number(body?.month);
    const year = Number.isInteger(rawYear) && rawYear >= 1900 && rawYear <= 2150 ? rawYear : now.getFullYear();
    const month = Number.isInteger(rawMonth) && rawMonth >= 1 && rawMonth <= 12 ? rawMonth : now.getMonth() + 1;
    const ayanamsa = VALID_AYANAMSAS.has(body?.ayanamsa as AyanamsaCode)
      ? (body?.ayanamsa as AyanamsaCode)
      : 'LAHIRI';

    try {
      const summary = calculateMonthlyPanchangWithSwissEph({
        year,
        month,
        ayanamsa,
        city: {
          id: typeof rawCity.id === 'string' ? rawCity.id : 'custom',
          nameHi: typeof rawCity.nameHi === 'string' ? rawCity.nameHi : 'नई दिल्ली',
          nameEn: typeof rawCity.nameEn === 'string' ? rawCity.nameEn : 'New Delhi',
          stateOrCountry:
            typeof rawCity.stateOrCountry === 'string' ? rawCity.stateOrCountry : '',
          latitude: lat,
          longitude: lon,
          timezone: tz,
        },
      });
      res.json(summary);
    } catch (err) {
      console.error('Monthly Panchang error:', err);
      res.status(500).json({ error: 'मासिक पंचांग गणना में त्रुटि हुई।' });
    }
  });

  // Astro Vaani AI Conversational Voice & Chat Endpoint
  app.post('/api/astro-chat', async (req, res) => {
    const body = req.body as Record<string, unknown> | undefined;
    const question =
      typeof body?.question === 'string' ? body.question.trim().slice(0, 800) : '';
    if (!question) {
      res.status(400).json({ error: 'कृपया अपना प्रश्न लिखें या बोलें।' });
      return;
    }

    const personalized = body?.personalized !== false;
    const language = typeof body?.language === 'string' ? body.language : 'hi-IN';
    const answerStyle =
      body?.answerStyle === 'short' || body?.answerStyle === 'technical'
        ? body.answerStyle
        : 'detailed';
    const history = Array.isArray(body?.history) ? body.history : [];

    let kundli = null;
    let transits = null;
    if (personalized && body?.birthDetails) {
      const validated = validateBirthDetails(body.birthDetails);
      if (validated.ok) {
        try {
          kundli = calculateKundliWithSwissEph(validated.data);
          transits = calculateTransitsWithSwissEph(kundli);
        } catch {
          kundli = null;
        }
      }
    }

    try {
      const answer = await generateAstroVaaniReply({
        question,
        language,
        answerStyle,
        kundli,
        transits,
        history,
      });
      res.json({ answer });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error('Astro Vaani chat error:', msg);
      if (
        msg === 'MISSING_API_KEY' ||
        msg.includes('API_KEY_INVALID') ||
        msg.includes('PERMISSION_DENIED') ||
        msg.includes('API key not valid')
      ) {
        res.status(503).json({
          error: 'Astro Vaani AI सेवा के लिए GEMINI_API_KEY Settings > Secrets में कॉन्फ़िगर होना आवश्यक है।',
          code: 'API_KEY_ERROR',
        });
        return;
      }
      if (
        msg.includes('RESOURCE_EXHAUSTED') ||
        msg.includes('429') ||
        msg.includes('UNAVAILABLE') ||
        msg.includes('503') ||
        msg.includes('AI_TIMEOUT')
      ) {
        res.status(503).json({
          error: 'AI सेवा पर अभी अधिक लोड है। कृपया कुछ सेकंड बाद पुनः प्रयास करें।',
        });
        return;
      }
      res.status(500).json({
        error: 'Astro Vaani AI से उत्तर प्राप्त करने में अस्थायी समस्या आई।',
      });
    }
  });

  // Saved Kundli Profiles & Recent Reports (SQLite persistence)
  app.get('/api/profiles', (_req, res) => {
    try {
      res.json({ profiles: listSavedProfiles() });
    } catch (err) {
      console.error('List profiles error:', err);
      res.status(500).json({ error: 'प्रोफ़ाइल लोड करने में समस्या आई।' });
    }
  });

  app.post('/api/profiles', (req, res) => {
    const body = req.body as Record<string, unknown> | undefined;
    const validated = validateBirthDetails(body?.birthDetails ?? body);
    if (!validated.ok) {
      res.status(400).json({ error: validated.error });
      return;
    }
    try {
      const explicitId = typeof body?.id === 'string' ? body.id.slice(0, 60) : undefined;
      const saved = upsertSavedProfile(validated.data, explicitId);
      res.json({ profile: saved, profiles: listSavedProfiles() });
    } catch (err) {
      console.error('Save profile error:', err);
      res.status(500).json({ error: 'प्रोफ़ाइल सहेजने में त्रुटि हुई।' });
    }
  });

  app.delete('/api/profiles/:id', (req, res) => {
    try {
      removeSavedProfile(req.params.id.slice(0, 80));
      res.json({ profiles: listSavedProfiles() });
    } catch (err) {
      console.error('Delete profile error:', err);
      res.status(500).json({ error: 'प्रोफ़ाइल हटाने में त्रुटि हुई।' });
    }
  });

  app.get('/api/reports', (_req, res) => {
    try {
      res.json({ reports: listSavedReports() });
    } catch (err) {
      console.error('List reports error:', err);
      res.status(500).json({ error: 'रिपोर्ट लोड करने में समस्या आई।' });
    }
  });

  app.post('/api/reports', (req, res) => {
    const body = req.body as Record<string, unknown> | undefined;
    const reportType = typeof body?.reportType === 'string' ? body.reportType.trim() : '';
    const title = typeof body?.title === 'string' ? body.title.trim() : '';
    const summary = typeof body?.summary === 'string' ? body.summary.trim() : '';
    if (!reportType || !title) {
      res.status(400).json({ error: 'अमान्य रिपोर्ट डेटा।' });
      return;
    }
    const validatedDetails = body?.birthDetails ? validateBirthDetails(body.birthDetails) : null;
    try {
      const record = insertSavedReport({
        profileId: typeof body?.profileId === 'string' ? body.profileId.slice(0, 80) : undefined,
        reportType,
        title,
        summary,
        birthDetails: validatedDetails && validatedDetails.ok ? validatedDetails.data : undefined,
      });
      res.json({ report: record, reports: listSavedReports() });
    } catch (err) {
      console.error('Save report error:', err);
      res.status(500).json({ error: 'रिपोर्ट सहेजने में त्रुटि हुई।' });
    }
  });

  app.delete('/api/reports/:id', (req, res) => {
    try {
      removeSavedReport(req.params.id.slice(0, 80));
      res.json({ reports: listSavedReports() });
    } catch (err) {
      console.error('Delete report error:', err);
      res.status(500).json({ error: 'रिपोर्ट हटाने में त्रुटि हुई।' });
    }
  });

  // Server-side AI Future Prediction powered by Gemini + Swiss Ephemeris Kundli
  app.post('/api/ai-prediction', async (req, res) => {
    const body = req.body as Record<string, unknown> | undefined;
    const validated = validateBirthDetails(body?.birthDetails);
    if (!validated.ok) {
      res.status(400).json({ error: validated.error });
      return;
    }

    const customQuestion =
      typeof body?.customQuestion === 'string'
        ? body.customQuestion.trim().slice(0, 400)
        : undefined;
    const focusArea =
      typeof body?.focusArea === 'string' ? body.focusArea.trim().slice(0, 40) : 'all';
    const timeframe =
      typeof body?.timeframe === 'string' ? body.timeframe.trim().slice(0, 20) : '1yr';
    const language: LanguageCode = body?.language === 'en' ? 'en' : 'hi';

    try {
      const kundli = calculateKundliWithSwissEph(validated.data);
      const transits = calculateTransitsWithSwissEph(kundli);
      const prediction = await generateAiKundliPrediction(kundli, customQuestion, language, {
        transits,
        focusArea,
        timeframe,
      });
      res.json(prediction);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error('AI prediction error:', msg);

      if (msg === 'MISSING_API_KEY' || msg.includes('API_KEY_INVALID') || msg.includes('PERMISSION_DENIED') || msg.includes('API key not valid')) {
        res.status(503).json({
          error:
            'AI भविष्यफल सेवा के लिए GEMINI_API_KEY Settings > Secrets में कॉन्फ़िगर होना आवश्यक है।',
        });
        return;
      }
      if (
        msg.includes('RESOURCE_EXHAUSTED') ||
        msg.includes('429') ||
        msg.includes('UNAVAILABLE') ||
        msg.includes('503') ||
        msg.includes('AI_TIMEOUT')
      ) {
        res.status(503).json({
          error: 'AI सेवा पर अभी अधिक लोड है। कृपया कुछ सेकंड बाद पुनः प्रयास करें।',
        });
        return;
      }

      res.status(500).json({
        error: 'AI भविष्यफल तैयार करने में अस्थायी समस्या आई। कृपया पुनः प्रयास करें।',
      });
    }
  });

  // AI Divisional Chart Explanation
  app.post('/api/ai-varga', async (req, res) => {
    const body = req.body as Record<string, unknown> | undefined;
    const validated = validateBirthDetails(body?.birthDetails);
    if (!validated.ok) {
      res.status(400).json({ error: validated.error });
      return;
    }
    const vargaId = (typeof body?.vargaId === 'string' ? body.vargaId.trim() : 'D9') as DivisionId;
    const language: LanguageCode = body?.language === 'en' ? 'en' : 'hi';

    try {
      const kundli = calculateKundliWithSwissEph(validated.data);
      const result = await generateVargaAiExplanation(kundli, vargaId, language);
      res.json(result);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error('AI Varga error:', msg);
      if (msg === 'MISSING_API_KEY' || msg.includes('API_KEY_INVALID') || msg.includes('PERMISSION_DENIED')) {
        res.status(503).json({ error: 'GEMINI_API_KEY कॉन्फ़िगर नहीं है।' });
        return;
      }
      if (
        msg.includes('RESOURCE_EXHAUSTED') ||
        msg.includes('429') ||
        msg.includes('UNAVAILABLE') ||
        msg.includes('503') ||
        msg.includes('AI_TIMEOUT')
      ) {
        res.status(503).json({ error: 'AI सेवा पर अभी अधिक लोड है। कृपया कुछ सेकंड बाद पुनः प्रयास करें।' });
        return;
      }
      res.status(500).json({ error: 'वर्ग चार्ट AI विश्लेषण में त्रुटि हुई।' });
    }
  });

  // Safe server-side proxy for global city/town geocoding via OpenStreetMap Nominatim + tz-lookup
  app.get('/api/cities', async (req, res) => {
    const q = sanitizeQuery(req.query.q);
    if (q.length < 2) {
      res.json({ cities: [] });
      return;
    }

    const cacheKey = q.toLowerCase();
    const cached = geocodeCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      res.json({ cities: cached.data });
      return;
    }

    try {
      const url = new URL('https://nominatim.openstreetmap.org/search');
      url.searchParams.set('q', q);
      url.searchParams.set('format', 'jsonv2');
      url.searchParams.set('addressdetails', '1');
      url.searchParams.set('limit', '8');
      url.searchParams.set('accept-language', 'hi,en');

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);

      const response = await fetch(url.toString(), {
        headers: {
          'User-Agent': 'ApniKundli-VedicAstrologyApp/1.0',
          Accept: 'application/json',
        },
        signal: controller.signal,
      });
      clearTimeout(timeout);

      if (!response.ok) {
        res.json({ cities: [] });
        return;
      }

      const items = (await response.json()) as NominatimItem[];
      const cities: CityApiResult[] = [];

      for (const item of items) {
        const lat = Number(item.lat);
        const lon = Number(item.lon);
        if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue;

        let timezone = 'Asia/Kolkata';
        try {
          timezone = tzlookup(lat, lon);
        } catch {
          timezone = 'UTC';
        }

        const primaryName =
          item.address?.city ||
          item.address?.town ||
          item.address?.village ||
          item.name ||
          item.display_name.split(',')[0]?.trim() ||
          q;

        const regionParts = [
          item.address?.state_district,
          item.address?.state,
          item.address?.country,
        ].filter((part, idx, arr) => Boolean(part) && part !== primaryName && arr.indexOf(part) === idx);

        cities.push({
          id: `osm-${item.place_id}`,
          nameHi: primaryName,
          nameEn: primaryName,
          stateOrCountry: regionParts.join(', ') || item.display_name,
          country: item.address?.country,
          state: item.address?.state,
          latitude: Number(lat.toFixed(4)),
          longitude: Number(lon.toFixed(4)),
          timezone,
        });
      }

      if (geocodeCache.size >= MAX_CACHE_ENTRIES) {
        const oldestKey = geocodeCache.keys().next().value;
        if (oldestKey) geocodeCache.delete(oldestKey);
      }
      geocodeCache.set(cacheKey, {
        expiresAt: Date.now() + CACHE_TTL_MS,
        data: cities,
      });

      res.json({ cities });
    } catch {
      res.json({ cities: [] });
    }
  });

  const distPath = path.resolve(__dirname, 'dist');
  const distIndexPath = path.join(distPath, 'index.html');
  const runningUnderTsx =
    process.env.npm_lifecycle_event === 'dev' ||
    process.execArgv.some((arg) => arg.includes('tsx')) ||
    process.argv.some((arg) => arg.includes('tsx'));
  const isDev =
    process.env.NODE_ENV !== 'production' &&
    (runningUnderTsx || !fs.existsSync(distIndexPath));

  if (isDev) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ws: { server: httpServer },
        hmr: process.env.DISABLE_HMR !== 'true',
      },
      appType: 'spa',
    });

    app.use(async (req, res, next) => {
      const isHtmlRoute =
        req.method === 'GET' &&
        !req.path.startsWith('/api/') &&
        !req.path.startsWith('/@') &&
        !req.path.startsWith('/src/') &&
        !req.path.startsWith('/node_modules/') &&
        !path.extname(req.path);

      if (!isHtmlRoute) {
        return next();
      }

      try {
        const indexHtmlPath = path.resolve(__dirname, 'index.html');
        const template = fs.readFileSync(indexHtmlPath, 'utf-8');
        const transformed = await vite.transformIndexHtml(req.originalUrl, template);
        const html = injectDynamicSocialMeta(transformed, req);
        res.status(200).set({ 'Content-Type': 'text/html; charset=utf-8' }).end(html);
      } catch (err) {
        vite.ssrFixStacktrace(err as Error);
        next(err);
      }
    });

    app.use(vite.middlewares);
  } else {
    app.use(
      express.static(distPath, {
        index: false,
        setHeaders: (res, filePath) => {
          if (
            filePath.endsWith('og-logo.jpg') ||
            filePath.endsWith('logo.jpg') ||
            filePath.endsWith('favicon.ico') ||
            filePath.endsWith('.png') ||
            filePath.endsWith('.svg')
          ) {
            res.setHeader('Cache-Control', 'public, max-age=86400');
            res.setHeader('Access-Control-Allow-Origin', '*');
          } else if (filePath.endsWith('sw.js') || filePath.endsWith('manifest.webmanifest')) {
            res.setHeader('Cache-Control', 'no-cache');
            if (filePath.endsWith('sw.js')) {
              res.setHeader('Service-Worker-Allowed', '/');
            }
          }
        },
      })
    );
    app.get('*', (req, res) => {
      if (fs.existsSync(distIndexPath)) {
        const rawHtml = fs.readFileSync(distIndexPath, 'utf-8');
        const html = injectDynamicSocialMeta(rawHtml, req);
        res.status(200).set({ 'Content-Type': 'text/html; charset=utf-8' }).end(html);
      } else {
        res.status(503).send('Build output not found. Run npm run build.');
      }
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Apni Kundli server listening on http://0.0.0.0:${PORT} (${isDev ? 'dev' : 'production'})`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
