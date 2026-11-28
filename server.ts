import 'dotenv/config';
import crypto from 'crypto';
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
import { calculateYearlyCalendarWithSwissEph } from './src/lib/swissPanchangService.ts';
import { MUHURAT_CATEGORIES, searchMuhuratsWithSwissEph } from './src/lib/muhuratEngine.ts';
import { runPanchangVerificationSuite } from './src/lib/panchangVerifier.ts';
import { computeKundliMatch } from './src/lib/matchingEngine.ts';
import { buildDeterministicPramanaModules } from './src/lib/pramanaVerifier.ts';
import {
  generateAiKundliPrediction,
  generateAstroVaaniReply,
  generateVargaAiExplanation,
  runPramanaFullAuditAI,
  verifyClaimWithPramanaAI,
  verifyPanchangRuleWithSearchGrounding,
} from './src/lib/geminiAstrologer.ts';
import {
  acknowledgeSecurityAlert,
  activateOwnerTotp,
  appendAuditLog,
  checkLoginRateLimit,
  claimInitialAdminPasscode,
  clearLoginAttempts,
  createSecurityAlert,
  createSession,
  deleteNormalUser,
  disableOwnerTotp,
  findUserByEmail,
  findUserByMobile,
  generateAndStoreOtp,
  generatePendingOwnerTotpSetup,
  getActiveOwnerTotpSecret,
  getActiveSessionByToken,
  getAdminAuthStatus,
  getGlobalSettings,
  getOwnerEmail,
  getSecurityCenterMetrics,
  getSiteConfig,
  insertSavedReport,
  listAllUsers,
  listAllUsersDetailed,
  listAuditLogs,
  listSavedProfiles,
  listSavedReports,
  listSecurityAlerts,
  listSessions,
  markBackupCompleted,
  recordFailedLoginAttempt,
  recordUserLogin,
  registerDetailedUser,
  removeSavedProfile,
  removeSavedReport,
  revokeAllPlatformSessionsExcept,
  revokeAllUserSessions,
  revokeSessionById,
  touchSessionReauth,
  updateAdminPasscode,
  updateGlobalSettings,
  updateSiteConfig,
  updateUserAccountStatus,
  updateUserOwnProfile,
  updateUserPassword,
  upsertSavedProfile,
  verifyAdminPasscode,
  verifyStoredOtp,
  verifyTotpCode,
  verifyUserCredentials,
  verifyUserEmailStatus,
  verifyUserMobileStatus,
  saveAiChatMessage,
  getAiChatHistory,
  clearAiChatHistory,
  saveAiAnswer,
  listSavedAiAnswers,
  deleteSavedAiAnswer,
  checkAndIncrementAiUsage,
  getAiDailyUsage,
  type AccountStatus,
  type SessionRecord,
} from './server/db.ts';
import type {
  AiExpertMode,
  AiQuestionCategory,
  Ai10PartAnalysis,
  AyanamsaCode,
  BirthDetails,
  CalculationSettings,
  CalendarTradition,
  CityOption,
  DashaYearConvention,
  DivisionId,
  HouseSystemCode,
  LanguageCode,
  MuhuratCategoryId,
  NodeType,
  ObservanceConvention,
  RahuKetuAspectTradition,
} from './src/types/kundli.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const SESSION_COOKIE_NAME = 'ak_session';
const SESSION_TTL_MS = 365 * 24 * 60 * 60 * 1000; // 365-day persistent one-time login until explicit logout
const REAUTH_WINDOW_MS = 15 * 60 * 1000;

interface AuthedRequest extends express.Request {
  authSession?: SessionRecord;
  authViaCookie?: boolean;
}

function getClientIp(req: express.Request): string {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.trim()) {
    return fwd.split(',')[0].trim();
  }
  return req.ip || req.socket.remoteAddress || 'unknown';
}

function parseCookies(cookieHeader?: string): Record<string, string> {
  const out: Record<string, string> = {};
  if (!cookieHeader) return out;
  const parts = cookieHeader.split(';');
  for (const part of parts) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    try {
      out[key] = decodeURIComponent(val);
    } catch {
      out[key] = val;
    }
  }
  return out;
}

function isHttpsRequest(req: express.Request): boolean {
  const proto = req.get('x-forwarded-proto')?.split(',')[0]?.trim().toLowerCase();
  return req.secure || proto === 'https';
}

function setSessionCookie(req: express.Request, res: express.Response, rawToken: string): void {
  const maxAge = Math.floor(SESSION_TTL_MS / 1000);
  const expiresUtc = new Date(Date.now() + SESSION_TTL_MS).toUTCString();
  const https = isHttpsRequest(req);
  const attrs = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(rawToken)}`,
    'Path=/',
    'HttpOnly',
    `Max-Age=${maxAge}`,
    `Expires=${expiresUtc}`,
  ];
  if (https) {
    attrs.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    attrs.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', attrs.join('; '));
}

function clearSessionCookie(req: express.Request, res: express.Response): void {
  const https = isHttpsRequest(req);
  const attrs = [
    `${SESSION_COOKIE_NAME}=`,
    'Path=/',
    'HttpOnly',
    'Max-Age=0',
    'Expires=Thu, 01 Jan 1970 00:00:00 GMT',
  ];
  if (https) {
    attrs.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    attrs.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', attrs.join('; '));
}

function extractAuthSession(req: express.Request): {
  session: SessionRecord | null;
  viaCookie: boolean;
  rawToken?: string;
} {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const bearer = authHeader.slice(7).trim();
    const session = getActiveSessionByToken(bearer);
    return { session, viaCookie: false, rawToken: bearer };
  }
  const cookies = parseCookies(req.headers.cookie);
  const cookieToken = cookies[SESSION_COOKIE_NAME];
  if (cookieToken) {
    const session = getActiveSessionByToken(cookieToken);
    return { session, viaCookie: true, rawToken: cookieToken };
  }
  return { session: null, viaCookie: false };
}

function verifyCsrfForCookieMutation(req: express.Request): boolean {
  const method = req.method.toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') return true;
  if (req.get('x-requested-with') === 'XMLHttpRequest') return true;
  const expectedHost = (req.get('x-forwarded-host') || req.get('host') || '').split(',')[0].trim();
  const origin = req.get('origin');
  if (origin && expectedHost) {
    try {
      const originHost = new URL(origin).host;
      if (originHost === expectedHost) return true;
    } catch {
      return false;
    }
  }
  const referer = req.get('referer');
  if (referer && expectedHost) {
    try {
      const refHost = new URL(referer).host;
      if (refHost === expectedHost) return true;
    } catch {
      return false;
    }
  }
  return false;
}

function requireAuth(req: express.Request, res: express.Response, next: express.NextFunction): void {
  const { session, viaCookie } = extractAuthSession(req);
  if (!session) {
    res.status(401).json({
      error: 'Authentication required. Please log in to continue.',
    });
    return;
  }
  if (viaCookie && !verifyCsrfForCookieMutation(req)) {
    res.status(403).json({
      error: 'CSRF verification failed for state-changing request.',
    });
    return;
  }
  const globals = getGlobalSettings();
  if (globals.maintenanceMode && session.role !== 'SUPER_ADMIN') {
    res.status(503).json({
      error: 'Portal is currently undergoing scheduled maintenance by the administrator.',
      code: 'MAINTENANCE_MODE',
    });
    return;
  }
  (req as AuthedRequest).authSession = session;
  (req as AuthedRequest).authViaCookie = viaCookie;
  next();
}

function requireSuperAdmin(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction
): void {
  const { session, viaCookie } = extractAuthSession(req);
  const ip = getClientIp(req);
  const ownerEmail = getOwnerEmail();

  if (!session || session.role !== 'SUPER_ADMIN' || session.userEmail !== ownerEmail) {
    appendAuditLog(req.path, session?.userEmail || 'anonymous', ip, false, 'Unauthorized admin access attempt');
    createSecurityAlert(
      'warning',
      'UNAUTHORIZED_ADMIN_ACCESS',
      `Blocked ${session?.userEmail || 'anonymous'} from accessing ${req.path}.`,
      ip
    );
    res.status(403).json({
      error: 'Access Denied: HTTP 403 Forbidden. Exclusive Owner SUPER_ADMIN privileges required.',
    });
    return;
  }

  if (viaCookie && !verifyCsrfForCookieMutation(req)) {
    appendAuditLog(req.path, session.userEmail, ip, false, 'CSRF failure');
    res.status(403).json({ error: 'CSRF verification failed.' });
    return;
  }

  (req as AuthedRequest).authSession = session;
  (req as AuthedRequest).authViaCookie = viaCookie;
  appendAuditLog(req.path, session.userEmail, ip, true);
  next();
}

function verifyRecentReauth(req: express.Request, session: SessionRecord): boolean {
  const body = req.body as Record<string, unknown> | undefined;
  const currentPassword =
    typeof body?.currentPassword === 'string' ? body.currentPassword.trim() : '';
  if (currentPassword) {
    if (verifyAdminPasscode(currentPassword)) {
      touchSessionReauth(session.id);
      return true;
    }
    return false;
  }
  return Date.now() - session.lastReauthAt <= REAUTH_WINDOW_MS;
}

async function dispatchOtpDelivery(params: {
  channel: 'sms' | 'email';
  recipient: string;
  code: string;
  purpose: string;
}): Promise<{ delivered: boolean; reason?: string }> {
  const { channel, recipient, code, purpose } = params;

  if (channel === 'sms') {
    const sid = process.env.TWILIO_ACCOUNT_SID?.trim();
    const authToken = process.env.TWILIO_AUTH_TOKEN?.trim();
    const fromNum = process.env.TWILIO_FROM_NUMBER?.trim();
    if (!sid || !authToken || !fromNum) {
      return {
        delivered: false,
        reason: 'SMS gateway is not configured on the server (set TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_FROM_NUMBER).',
      };
    }
    try {
      const toNum = recipient.startsWith('+') ? recipient : `+91${recipient.replace(/\D/g, '').slice(-10)}`;
      const form = new URLSearchParams({
        To: toNum,
        From: fromNum,
        Body: `Apni Kundli ${purpose} verification code: ${code}. Valid for 10 minutes.`,
      });
      const resp = await fetch(
        `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(sid)}/Messages.json`,
        {
          method: 'POST',
          headers: {
            Authorization: `Basic ${Buffer.from(`${sid}:${authToken}`).toString('base64')}`,
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: form.toString(),
        }
      );
      if (!resp.ok) {
        return { delivered: false, reason: 'SMS delivery provider rejected the request.' };
      }
      return { delivered: true };
    } catch {
      return { delivered: false, reason: 'Failed to reach SMS gateway.' };
    }
  }

  // Email delivery via Resend / generic configured webhook if present
  const resendKey = process.env.RESEND_API_KEY?.trim();
  const smtpFrom = process.env.SMTP_FROM?.trim() || 'no-reply@apnikundli.local';
  if (resendKey) {
    try {
      const resp = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: smtpFrom,
          to: [recipient],
          subject: `Apni Kundli — ${purpose} Verification Code`,
          text: `Your verification code is ${code}. It expires in 10 minutes.`,
        }),
      });
      if (!resp.ok) {
        return { delivered: false, reason: 'Email delivery provider rejected the request.' };
      }
      return { delivered: true };
    } catch {
      return { delivered: false, reason: 'Failed to reach email gateway.' };
    }
  }

  return {
    delivered: false,
    reason: 'Email delivery is not configured on the server (set RESEND_API_KEY or SMTP secrets).',
  };
}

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
const CACHE_TTL_MS = 1000 * 60 * 60;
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
const VALID_DASHA_CONVENTIONS = new Set<DashaYearConvention>([
  '365.2425',
  '365.25636',
  '360',
]);
const VALID_RAHU_KETU_ASPECTS = new Set<RahuKetuAspectTradition>([
  'parashari_5_7_9',
  'seventh_only',
]);
const VALID_TRADITIONS = new Set<CalendarTradition>([
  'north_purnimanta',
  'gujarati',
  'marathi',
  'bengali',
  'tamil',
  'telugu',
  'kannada',
  'malayalam',
  'odia',
]);
const VALID_OBSERVANCES = new Set<ObservanceConvention>(['smarta', 'vaishnava']);
const VALID_MUHURAT_CATEGORIES = new Set<MuhuratCategoryId>(
  MUHURAT_CATEGORIES.map((c) => c.id)
);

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

function sanitizeCityInput(
  rawCityInput: unknown
): { ok: true; city: CityOption } | { ok: false; error: string } {
  const rawCity = (rawCityInput && typeof rawCityInput === 'object'
    ? rawCityInput
    : {
        id: 'in-delhi',
        nameHi: 'नई दिल्ली',
        nameEn: 'New Delhi',
        stateOrCountry: 'दिल्ली, भारत',
        latitude: 28.6139,
        longitude: 77.209,
        timezone: 'Asia/Kolkata',
      }) as Record<string, unknown>;

  const lat = Number(rawCity.latitude);
  const lon = Number(rawCity.longitude);
  if (
    !Number.isFinite(lat) ||
    !Number.isFinite(lon) ||
    lat < -90 ||
    lat > 90 ||
    lon < -180 ||
    lon > 180
  ) {
    return { ok: false, error: 'अमान्य स्थान निर्देशांक (Latitude -90..90, Longitude -180..180)।' };
  }

  let tz = typeof rawCity.timezone === 'string' ? rawCity.timezone.trim() : '';
  if (!tz || !isValidTimeZone(tz)) {
    try {
      tz = tzlookup(lat, lon);
    } catch {
      tz = 'Asia/Kolkata';
    }
  }

  const nameHi =
    typeof rawCity.nameHi === 'string' && rawCity.nameHi.trim()
      ? rawCity.nameHi.trim().slice(0, 80)
      : 'नई दिल्ली';
  const nameEn =
    typeof rawCity.nameEn === 'string' && rawCity.nameEn.trim()
      ? rawCity.nameEn.trim().slice(0, 80)
      : nameHi;

  return {
    ok: true,
    city: {
      id: typeof rawCity.id === 'string' ? rawCity.id.slice(0, 60) : 'custom',
      nameHi,
      nameEn,
      stateOrCountry:
        typeof rawCity.stateOrCountry === 'string'
          ? rawCity.stateOrCountry.trim().slice(0, 120)
          : '',
      country: typeof rawCity.country === 'string' ? rawCity.country.trim().slice(0, 60) : undefined,
      state: typeof rawCity.state === 'string' ? rawCity.state.trim().slice(0, 60) : undefined,
      latitude: lat,
      longitude: lon,
      timezone: tz,
    },
  };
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
  const dashaYearConvention = VALID_DASHA_CONVENTIONS.has(
    s.dashaYearConvention as DashaYearConvention
  )
    ? (s.dashaYearConvention as DashaYearConvention)
    : '365.2425';
  const rahuKetuAspects = VALID_RAHU_KETU_ASPECTS.has(
    s.rahuKetuAspects as RahuKetuAspectTradition
  )
    ? (s.rahuKetuAspects as RahuKetuAspectTradition)
    : 'parashari_5_7_9';
  return { ayanamsa, nodeType, houseSystem, dashaYearConvention, rahuKetuAspects };
}

function validateBirthDetails(
  body: unknown
): { ok: true; data: BirthDetails } | { ok: false; error: string } {
  if (!body || typeof body !== 'object') {
    return { ok: false, error: 'अमान्य अनुरोध डेटा।' };
  }

  const raw = body as Record<string, unknown>;
  const name = typeof raw.name === 'string' ? raw.name.trim().slice(0, 80) : '';
  const date = typeof raw.date === 'string' ? raw.date.trim() : '';
  const time = typeof raw.time === 'string' ? raw.time.trim() : '';
  const relation =
    typeof raw.relation === 'string' ? raw.relation.trim().slice(0, 40) : undefined;
  const gender = raw.gender === 'पुरुष' || raw.gender === 'स्त्री' ? raw.gender : undefined;
  const maritalStatus =
    raw.maritalStatus === 'अविवाहित' ||
    raw.maritalStatus === 'विवाहित' ||
    raw.maritalStatus === 'अन्य'
      ? raw.maritalStatus
      : undefined;
  const profession =
    typeof raw.profession === 'string' && raw.profession.trim()
      ? raw.profession.trim().slice(0, 60)
      : undefined;
  const notes =
    typeof raw.notes === 'string' && raw.notes.trim()
      ? raw.notes.trim().slice(0, 400)
      : undefined;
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
      gender,
      maritalStatus,
      profession,
      notes,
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
    const proto = publicHost.endsWith('.run.app') ? 'https' : forwardedProto || 'https';
    return `${proto}://${publicHost}`;
  }

  const envAppUrl = process.env.APP_URL?.trim().replace(/\/+$/, '');
  if (envAppUrl && envAppUrl !== 'MY_APP_URL' && /^https?:\/\//i.test(envAppUrl)) {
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

  // Public site configuration (non-sensitive branding & toggles only — zero owner info)
  app.get('/api/site-config', (req, res) => {
    try {
      const cfg = getSiteConfig();
      const etag = `"v${cfg.configVersion}-${cfg.maintenanceMode ? 'm1' : 'm0'}-${cfg.allowRegistration ? 'r1' : 'r0'}"`;
      res.setHeader('ETag', etag);
      res.setHeader('Cache-Control', 'no-cache, must-revalidate');
      if (req.headers['if-none-match'] === etag) {
        res.status(304).end();
        return;
      }
      res.json(cfg);
    } catch (err) {
      console.error('Site config read error:', err);
      res.status(500).json({ error: 'साइट कॉन्फ़िगरेशन लोड करने में समस्या आई।' });
    }
  });

  // First-run setup check (only indicates whether owner initial password setup is needed; never exposes owner identity)
  app.get('/api/auth/setup-status', (_req, res) => {
    const status = getAdminAuthStatus();
    res.json({
      ownerSetupRequired: !status.configured,
      googleEnabled: Boolean(process.env.GOOGLE_CLIENT_ID?.trim()),
    });
  });

  // One-time Owner initial passcode claim (locked forever once claimed or when ADMIN_PASSCODE env is set)
  app.post('/api/auth/owner-setup', (req, res) => {
    if (!verifyCsrfForCookieMutation(req)) {
      res.status(403).json({ error: 'CSRF check failed.' });
      return;
    }
    const status = getAdminAuthStatus();
    if (status.configured) {
      res.status(403).json({ error: 'Owner credentials are already configured.' });
      return;
    }
    const body = req.body as Record<string, unknown> | undefined;
    const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
    const passcode = typeof body?.passcode === 'string' ? body.passcode.trim() : '';
    const ip = getClientIp(req);

    if (!email || email !== getOwnerEmail()) {
      appendAuditLog('OWNER_INITIAL_CLAIM', email || 'unknown', ip, false, 'Non-owner email attempted claim');
      res.status(403).json({ error: 'Only the verified application owner account can initialize admin access.' });
      return;
    }
    if (passcode.length < 8) {
      res.status(400).json({ error: 'Owner passcode must be at least 8 characters.' });
      return;
    }
    const ok = claimInitialAdminPasscode(passcode);
    if (!ok) {
      res.status(409).json({ error: 'Owner passcode already initialized.' });
      return;
    }

    const session = createSession({
      userEmail: email,
      role: 'SUPER_ADMIN',
      deviceInfo: req.get('user-agent') || 'Browser',
      ip,
      ttlMs: SESSION_TTL_MS,
      reauthenticated: true,
    });
    recordUserLogin(email, 'owner_setup');
    appendAuditLog('OWNER_INITIAL_CLAIM', email, ip, true);
    createSecurityAlert('info', 'OWNER_INITIALIZED', `Owner password initialized from IP ${ip}.`, ip);
    setSessionCookie(req, res, session.rawToken);
    res.json({
      ok: true,
      user: { email, name: 'Application Owner', role: 'SUPER_ADMIN' },
    });
  });

  // Current authenticated user session inspection
  app.get('/api/user/role', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    try {
      const { session, viaCookie, rawToken } = extractAuthSession(req);
      if (!session) {
        res.json({ role: 'NORMAL_USER', user: null });
        return;
      }
      if (viaCookie && rawToken) {
        setSessionCookie(req, res, rawToken);
      }
      const user = findUserByEmail(session.userEmail);
      res.json({
        role: session.role,
        sessionId: session.id,
        user: {
          email: session.userEmail,
          name: user?.name || session.userEmail.split('@')[0],
          mobile: user?.mobile || '',
          role: session.role,
          emailVerified: user?.emailVerified ?? true,
          mobileVerified: user?.mobileVerified ?? false,
          accountStatus: user?.accountStatus ?? 'active',
        },
      });
    } catch (err) {
      console.error('User role error:', err);
      res.status(500).json({ role: 'NORMAL_USER', user: null });
    }
  });

  // User own profile update (Normal User & Owner self-service — cannot change role or status)
  app.put('/api/user/profile', requireAuth, (req, res) => {
    const session = (req as AuthedRequest).authSession!;
    const body = req.body as Record<string, unknown> | undefined;
    const name = typeof body?.name === 'string' ? body.name.trim() : undefined;
    const mobile = typeof body?.mobile === 'string' ? body.mobile.trim() : undefined;
    const updated = updateUserOwnProfile(session.userEmail, { name, mobile });
    if (!updated) {
      res.status(404).json({ error: 'User profile not found.' });
      return;
    }
    res.json({ ok: true, profile: updated });
  });

  // User own password change (for NORMAL_USER)
  app.post('/api/user/change-password', requireAuth, (req, res) => {
    const session = (req as AuthedRequest).authSession!;
    if (session.role === 'SUPER_ADMIN') {
      res.status(403).json({ error: 'Owner password must be updated through the Owner Security Center.' });
      return;
    }
    const body = req.body as Record<string, unknown> | undefined;
    const currentPassword = typeof body?.currentPassword === 'string' ? body.currentPassword.trim() : '';
    const newPassword = typeof body?.newPassword === 'string' ? body.newPassword.trim() : '';
    if (!currentPassword || newPassword.length < 6) {
      res.status(400).json({ error: 'Current password and new password (min 6 chars) are required.' });
      return;
    }
    const check = verifyUserCredentials(session.userEmail, currentPassword);
    if (!check.ok) {
      res.status(401).json({ error: 'Current password is incorrect.' });
      return;
    }
    updateUserPassword(session.userEmail, newPassword);
    res.json({ ok: true, message: 'Password updated successfully.' });
  });

  // User own sessions management
  app.get('/api/user/sessions', requireAuth, (req, res) => {
    const session = (req as AuthedRequest).authSession!;
    const sessions = listSessions(session.userEmail).map((s) => ({
      ...s,
      isCurrent: s.id === session.id,
    }));
    res.json({ sessions });
  });

  app.post('/api/user/sessions/revoke', requireAuth, (req, res) => {
    const session = (req as AuthedRequest).authSession!;
    const body = req.body as Record<string, unknown> | undefined;
    const targetId = typeof body?.sessionId === 'string' ? body.sessionId.trim() : '';
    if (!targetId) {
      res.status(400).json({ error: 'sessionId required.' });
      return;
    }
    const ok = revokeSessionById(targetId, session.userEmail);
    if (!ok) {
      res.status(404).json({ error: 'Session not found.' });
      return;
    }
    res.json({ ok: true });
  });

  // Login endpoint (Email+Password OR verified Mobile+OTP; strict scrypt verification + rate limit + MFA)
  app.post('/api/auth/login', (req, res) => {
    if (!verifyCsrfForCookieMutation(req)) {
      res.status(403).json({ error: 'CSRF verification failed.' });
      return;
    }

    const body = req.body as Record<string, unknown> | undefined;
    const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body?.password === 'string' ? body.password.trim() : '';
    const mobile = typeof body?.mobile === 'string' ? body.mobile.trim() : '';
    const otp = typeof body?.otp === 'string' ? body.otp.trim() : '';
    const totpCode = typeof body?.totpCode === 'string' ? body.totpCode.trim() : '';
    const ip = getClientIp(req);
    const deviceInfo = req.get('user-agent') || 'Browser';

    // Reject unverified Google boolean bypass unconditionally
    if (body?.google) {
      res.status(403).json({
        error: 'Direct Google login assertion is disabled. Use verified Google OAuth ID token via /api/auth/google.',
      });
      return;
    }

    const rateKey = `login:${ip}:${email || mobile}`;
    const rate = checkLoginRateLimit(rateKey);
    if (!rate.allowed) {
      res.status(429).json({
        error: `Too many failed login attempts. Try again in ${Math.ceil(rate.retryAfterSec / 60)} minutes.`,
        retryAfterSec: rate.retryAfterSec,
      });
      return;
    }

    // Mobile + OTP Login (STRICT: resolves only registered users by mobile number)
    if (mobile && otp) {
      const cleanDigits = mobile.replace(/\D/g, '').slice(-10);
      const userRecord = findUserByMobile(cleanDigits);
      const ok = verifyStoredOtp(cleanDigits, otp);
      if (!ok || !userRecord) {
        recordFailedLoginAttempt(rateKey, ip, cleanDigits);
        res.status(401).json({ error: 'अमान्य या समाप्त OTP अथवा पंजीकृत मोबाइल नहीं मिला।' });
        return;
      }
      if (userRecord.role === 'SUPER_ADMIN') {
        // Owner cannot bypass password/MFA using SMS OTP alone
        res.status(403).json({ error: 'Owner sign-in requires password verification.' });
        return;
      }
      if (userRecord.accountStatus !== 'active') {
        res.status(403).json({ error: `Account is currently ${userRecord.accountStatus}. Contact administrator.` });
        return;
      }
      const globals = getGlobalSettings();
      if (globals.maintenanceMode) {
        res.status(503).json({ error: 'Portal is under maintenance. Only Owner may access right now.' });
        return;
      }
      clearLoginAttempts(rateKey);
      verifyUserMobileStatus(cleanDigits);
      recordUserLogin(userRecord.email, 'mobile_otp');
      const session = createSession({
        userEmail: userRecord.email,
        role: 'NORMAL_USER',
        deviceInfo,
        ip,
        ttlMs: SESSION_TTL_MS,
      });
      setSessionCookie(req, res, session.rawToken);
      res.json({
        ok: true,
        user: { email: userRecord.email, name: userRecord.name, role: 'NORMAL_USER' },
      });
      return;
    }

    if (!email || !password) {
      res.status(400).json({ error: 'कृपया ईमेल और पासवर्ड दर्ज करें।' });
      return;
    }

    const verified = verifyUserCredentials(email, password);
    if (!verified.ok) {
      if (verified.reason === 'unconfigured') {
        res.status(428).json({
          error: 'Owner password has not been initialized yet. Complete first-time owner setup.',
          code: 'OWNER_SETUP_REQUIRED',
        });
        return;
      }
      if (verified.reason === 'pending') {
        res.status(403).json({ error: 'Your account is pending administrator approval.' });
        return;
      }
      if (verified.reason === 'suspended' || verified.reason === 'blocked') {
        res.status(403).json({ error: `Your account has been ${verified.reason}.` });
        return;
      }

      const locked = recordFailedLoginAttempt(rateKey, ip, email);
      if (email === getOwnerEmail()) {
        appendAuditLog('OWNER_LOGIN_FAILED', email, ip, false, 'Invalid owner credentials');
        createSecurityAlert('high', 'OWNER_LOGIN_FAILED', `Failed owner login attempt from IP ${ip}.`, ip);
      }
      res.status(locked ? 429 : 401).json({
        error: locked
          ? 'Too many failed attempts. Account temporarily locked for 15 minutes.'
          : 'अमान्य ईमेल या पासवर्ड।',
      });
      return;
    }

    // Owner MFA check (when TOTP 2FA is enabled or OWNER_TOTP_SECRET env is configured)
    if (verified.user.role === 'SUPER_ADMIN') {
      const totpSecret = getActiveOwnerTotpSecret();
      if (totpSecret) {
        if (!totpCode) {
          res.status(401).json({
            mfaRequired: true,
            error: 'Two-factor authentication code required.',
          });
          return;
        }
        if (!verifyTotpCode(totpSecret, totpCode)) {
          recordFailedLoginAttempt(rateKey, ip, email);
          appendAuditLog('OWNER_MFA_FAILED', email, ip, false, 'Invalid TOTP code');
          createSecurityAlert('high', 'OWNER_MFA_FAILED', `Invalid 2FA code for owner login from ${ip}.`, ip);
          res.status(401).json({ mfaRequired: true, error: 'Invalid 6-digit authenticator code.' });
          return;
        }
      }
    } else {
      const globals = getGlobalSettings();
      if (globals.maintenanceMode) {
        res.status(503).json({ error: 'Portal is under scheduled maintenance. Please try again later.' });
        return;
      }
    }

    clearLoginAttempts(rateKey);
    recordUserLogin(verified.user.email, 'password');

    const session = createSession({
      userEmail: verified.user.email,
      role: verified.user.role,
      deviceInfo,
      ip,
      ttlMs: SESSION_TTL_MS,
      reauthenticated: verified.user.role === 'SUPER_ADMIN',
    });

    if (verified.user.role === 'SUPER_ADMIN') {
      appendAuditLog('OWNER_LOGIN_SUCCESS', verified.user.email, ip, true);
      createSecurityAlert('info', 'OWNER_LOGIN', `Verified owner signed in from IP ${ip}.`, ip);
    }

    setSessionCookie(req, res, session.rawToken);
    res.json({
      ok: true,
      user: {
        email: verified.user.email,
        name: verified.user.name,
        role: verified.user.role,
      },
    });
  });

  // Verified Google Sign-In via ID token validation against Google tokeninfo
  app.post('/api/auth/google', async (req, res) => {
    if (!verifyCsrfForCookieMutation(req)) {
      res.status(403).json({ error: 'CSRF check failed.' });
      return;
    }
    const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
    if (!clientId) {
      res.status(503).json({
        error: 'Google Sign-In is not configured on this server (missing GOOGLE_CLIENT_ID secret).',
        code: 'GOOGLE_NOT_CONFIGURED',
      });
      return;
    }

    const body = req.body as Record<string, unknown> | undefined;
    const credential = typeof body?.credential === 'string' ? body.credential.trim() : '';
    if (!credential) {
      res.status(400).json({ error: 'Google ID token credential is required.' });
      return;
    }

    try {
      const verifyResp = await fetch(
        `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`
      );
      if (!verifyResp.ok) {
        res.status(401).json({ error: 'Invalid Google ID token.' });
        return;
      }
      const tokenInfo = (await verifyResp.json()) as {
        aud?: string;
        email?: string;
        email_verified?: string;
        name?: string;
      };
      if (
        tokenInfo.aud !== clientId ||
        !tokenInfo.email ||
        tokenInfo.email_verified !== 'true'
      ) {
        res.status(401).json({ error: 'Google token audience or email verification invalid.' });
        return;
      }

      const email = tokenInfo.email.trim().toLowerCase();
      if (email === getOwnerEmail()) {
        res.status(403).json({
          error: 'Owner account must sign in with Owner Password and security verification.',
        });
        return;
      }

      const existing = findUserByEmail(email);
      if (!existing) {
        const reg = registerDetailedUser({
          name: tokenInfo.name || email.split('@')[0],
          email,
          loginMethod: 'google',
          emailVerified: true,
        });
        if (!reg.ok) {
          res.status(403).json({ error: 'New registrations are currently paused.' });
          return;
        }
        if (reg.accountStatus === 'pending') {
          res.status(202).json({
            ok: true,
            pendingApproval: true,
            message: 'Account created and awaiting administrator approval.',
          });
          return;
        }
      } else if (existing.accountStatus !== 'active') {
        res.status(403).json({ error: `Account is currently ${existing.accountStatus}.` });
        return;
      }

      const globals = getGlobalSettings();
      if (globals.maintenanceMode) {
        res.status(503).json({ error: 'Portal is under maintenance.' });
        return;
      }

      recordUserLogin(email, 'google');
      const session = createSession({
        userEmail: email,
        role: 'NORMAL_USER',
        deviceInfo: req.get('user-agent') || 'Browser',
        ip: getClientIp(req),
        ttlMs: SESSION_TTL_MS,
      });
      setSessionCookie(req, res, session.rawToken);
      res.json({
        ok: true,
        user: { email, name: tokenInfo.name || existing?.name || email, role: 'NORMAL_USER' },
      });
    } catch {
      res.status(502).json({ error: 'Could not verify Google token with Google OAuth.' });
    }
  });

  // Normal User Registration (never grants SUPER_ADMIN, never overwrites existing account)
  app.post('/api/auth/register', (req, res) => {
    if (!verifyCsrfForCookieMutation(req)) {
      res.status(403).json({ error: 'CSRF check failed.' });
      return;
    }

    const body = req.body as Record<string, unknown> | undefined;
    const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
    const name =
      typeof body?.name === 'string' && body.name.trim() ? body.name.trim() : email.split('@')[0];
    const mobile = typeof body?.mobile === 'string' ? body.mobile.trim() : '';
    const password = typeof body?.password === 'string' ? body.password.trim() : '';

    if (!email || !password) {
      res.status(400).json({ error: 'कृपया ईमेल और पासवर्ड दर्ज करें।' });
      return;
    }
    if (password.length < 6) {
      res.status(400).json({ error: 'पासवर्ड कम से कम 6 अक्षरों का होना चाहिए।' });
      return;
    }

    const globals = getGlobalSettings();
    if (globals.maintenanceMode) {
      res.status(503).json({ error: 'Portal is under maintenance. Registration temporarily unavailable.' });
      return;
    }

    const reg = registerDetailedUser({
      name,
      email,
      mobile,
      password,
      loginMethod: 'email',
      emailVerified: false,
      mobileVerified: false,
    });

    if (!reg.ok) {
      if (reg.code === 'OWNER_RESERVED') {
        res.status(403).json({ error: 'ओनर अकाउंट पंजीकरण सार्वजनिक रूप से संभव नहीं है।' });
        return;
      }
      if (reg.code === 'ALREADY_EXISTS') {
        res.status(409).json({ error: 'इस ईमेल से पहले से एक खाता मौजूद है। कृपया लॉगिन करें।' });
        return;
      }
      if (reg.code === 'REGISTRATION_PAUSED') {
        res.status(403).json({ error: 'नए उपयोगकर्ता पंजीकरण अभी एडमिन द्वारा अस्थायी रूप से रोके गए हैं।' });
        return;
      }
      res.status(400).json({ error: 'कृपया वैध ईमेल पता दर्ज करें।' });
      return;
    }

    if (reg.accountStatus === 'pending') {
      res.status(202).json({
        ok: true,
        pendingApproval: true,
        message: 'खाता पंजीकृत हो गया है। एडमिन अनुमोदन (Approval) के बाद आप लॉगिन कर सकेंगे।',
      });
      return;
    }

    recordUserLogin(email, 'registration');
    const session = createSession({
      userEmail: email,
      role: 'NORMAL_USER',
      deviceInfo: req.get('user-agent') || 'Browser',
      ip: getClientIp(req),
      ttlMs: SESSION_TTL_MS,
    });
    setSessionCookie(req, res, session.rawToken);
    res.json({
      ok: true,
      user: { email, name, role: 'NORMAL_USER' },
    });
  });

  // OTP Send (never returns debugOtp in HTTP response!)
  app.post('/api/auth/send-otp', async (req, res) => {
    if (!verifyCsrfForCookieMutation(req)) {
      res.status(403).json({ error: 'CSRF check failed.' });
      return;
    }
    const body = req.body as Record<string, unknown> | undefined;
    const rawIdentifier = typeof body?.identifier === 'string' ? body.identifier.trim() : '';
    const ip = getClientIp(req);
    if (!rawIdentifier) {
      res.status(400).json({ error: 'मोबाइल नंबर या ईमेल आवश्यक है।' });
      return;
    }

    const rateKey = `otp:${ip}:${rawIdentifier.toLowerCase()}`;
    const rate = checkLoginRateLimit(rateKey);
    if (!rate.allowed) {
      res.status(429).json({ error: 'Too many OTP requests. Please wait before trying again.' });
      return;
    }

    const isEmail = rawIdentifier.includes('@');
    const identifier = isEmail
      ? rawIdentifier.toLowerCase()
      : rawIdentifier.replace(/\D/g, '').slice(-10);

    if (!isEmail && identifier.length < 10) {
      res.status(400).json({ error: 'कृपया वैध 10-अंकों का मोबाइल नंबर दर्ज करें।' });
      return;
    }
    if (isEmail && identifier === getOwnerEmail()) {
      res.status(403).json({ error: 'Owner account cannot use public OTP recovery.' });
      return;
    }

    const code = generateAndStoreOtp(identifier);
    const delivery = await dispatchOtpDelivery({
      channel: isEmail ? 'email' : 'sms',
      recipient: identifier,
      code,
      purpose: 'Login',
    });

    if (!delivery.delivered) {
      res.status(503).json({
        error: delivery.reason || 'OTP delivery gateway is not configured.',
        code: 'DELIVERY_NOT_CONFIGURED',
      });
      return;
    }

    res.json({ ok: true, message: 'OTP सफलतापूर्वक भेज दिया गया है।' });
  });

  app.post('/api/auth/verify-otp', (req, res) => {
    if (!verifyCsrfForCookieMutation(req)) {
      res.status(403).json({ error: 'CSRF check failed.' });
      return;
    }
    const body = req.body as Record<string, unknown> | undefined;
    const rawIdentifier = typeof body?.identifier === 'string' ? body.identifier.trim() : '';
    const code = typeof body?.code === 'string' ? body.code.trim() : '';
    const ip = getClientIp(req);

    if (!rawIdentifier || !code) {
      res.status(400).json({ error: 'पहचानकर्ता और OTP कोड दोनों आवश्यक हैं।' });
      return;
    }

    const isEmail = rawIdentifier.includes('@');
    const identifier = isEmail
      ? rawIdentifier.toLowerCase()
      : rawIdentifier.replace(/\D/g, '').slice(-10);

    const rateKey = `verify_otp:${ip}:${identifier}`;
    const rate = checkLoginRateLimit(rateKey);
    if (!rate.allowed) {
      res.status(429).json({ error: 'Too many failed OTP attempts.' });
      return;
    }

    const ok = verifyStoredOtp(identifier, code);
    if (!ok) {
      recordFailedLoginAttempt(rateKey, ip, identifier);
      res.status(400).json({ error: 'अमान्य या समाप्त OTP कोड।' });
      return;
    }

    clearLoginAttempts(rateKey);
    if (isEmail) {
      verifyUserEmailStatus(identifier);
    } else {
      verifyUserMobileStatus(identifier);
    }
    res.json({ ok: true, message: 'सत्यापन सफल रहा।' });
  });

  app.post('/api/auth/forgot-password', async (req, res) => {
    if (!verifyCsrfForCookieMutation(req)) {
      res.status(403).json({ error: 'CSRF check failed.' });
      return;
    }
    const body = req.body as Record<string, unknown> | undefined;
    const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
    const ip = getClientIp(req);
    if (!email) {
      res.status(400).json({ error: 'ईमेल पता आवश्यक है।' });
      return;
    }
    if (email === getOwnerEmail()) {
      res.status(403).json({
        error: 'Owner password recovery must be performed via server Secrets (ADMIN_PASSCODE) or authenticated Owner Security Center.',
      });
      return;
    }

    const rateKey = `forgot:${ip}:${email}`;
    const rate = checkLoginRateLimit(rateKey);
    if (!rate.allowed) {
      res.status(429).json({ error: 'Too many password reset requests. Please try later.' });
      return;
    }

    const existing = findUserByEmail(email);
    if (!existing) {
      // Avoid enumerating whether an email exists if gateway is active
      res.json({ ok: true, message: 'यदि खाता पंजीकृत है, तो रीसेट कोड भेज दिया गया है।' });
      return;
    }

    const code = generateAndStoreOtp(email);
    const delivery = await dispatchOtpDelivery({
      channel: 'email',
      recipient: email,
      code,
      purpose: 'Password Reset',
    });

    if (!delivery.delivered) {
      res.status(503).json({
        error: delivery.reason || 'Email reset gateway is not configured.',
        code: 'DELIVERY_NOT_CONFIGURED',
      });
      return;
    }

    res.json({ ok: true, message: 'पासवर्ड रीसेट निर्देश एवं OTP ईमेल पर भेज दिए गए हैं।' });
  });

  app.post('/api/auth/reset-password', (req, res) => {
    if (!verifyCsrfForCookieMutation(req)) {
      res.status(403).json({ error: 'CSRF check failed.' });
      return;
    }
    const body = req.body as Record<string, unknown> | undefined;
    const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
    const code = typeof body?.code === 'string' ? body.code.trim() : '';
    const newPassword = typeof body?.newPassword === 'string' ? body.newPassword.trim() : '';

    if (!email || !code || newPassword.length < 6) {
      res.status(400).json({ error: 'सभी फ़ील्ड भरना अनिवार्य है (पासवर्ड न्यूनतम 6 अक्षर)।' });
      return;
    }
    if (email === getOwnerEmail()) {
      res.status(403).json({ error: 'Owner password cannot be changed through public reset.' });
      return;
    }

    const ok = verifyStoredOtp(email, code);
    if (!ok) {
      res.status(400).json({ error: 'अमान्य या समाप्त रीसेट कोड।' });
      return;
    }

    const updated = updateUserPassword(email, newPassword);
    if (!updated) {
      res.status(404).json({ error: 'उपयोगकर्ता खाता नहीं मिला।' });
      return;
    }

    res.json({ ok: true, message: 'पासवर्ड सफलतापूर्वक बदल दिया गया है। अब नए पासवर्ड से लॉगिन करें।' });
  });

  app.post('/api/auth/logout', (req, res) => {
    const { session, viaCookie } = extractAuthSession(req);
    if (viaCookie && !verifyCsrfForCookieMutation(req)) {
      res.status(403).json({ error: 'CSRF check failed.' });
      return;
    }
    if (session) {
      revokeSessionById(session.id);
    }
    clearSessionCookie(req, res);
    res.json({ ok: true });
  });

  // ============================================================
  // EXCLUSIVE OWNER SUPER ADMIN ENDPOINTS (requireSuperAdmin)
  // ============================================================

  app.get('/api/admin/status', requireSuperAdmin, (_req, res) => {
    try {
      const status = getAdminAuthStatus();
      const metrics = getSecurityCenterMetrics();
      const globalSettings = getGlobalSettings();
      res.json({
        configured: status.configured,
        envControlled: status.mode === 'env',
        mode: status.mode,
        totpRequired: status.totpRequired,
        metrics,
        globalSettings,
      });
    } catch (err) {
      console.error('Admin status error:', err);
      res.status(500).json({ error: 'एडमिन स्थिति जाँचने में त्रुटि हुई।' });
    }
  });

  app.post('/api/admin/reauth', requireSuperAdmin, (req, res) => {
    const session = (req as AuthedRequest).authSession!;
    const body = req.body as Record<string, unknown> | undefined;
    const password = typeof body?.password === 'string' ? body.password.trim() : '';
    const totpCode = typeof body?.totpCode === 'string' ? body.totpCode.trim() : '';

    if (!verifyAdminPasscode(password)) {
      appendAuditLog('ADMIN_REAUTH_FAILED', session.userEmail, getClientIp(req), false);
      res.status(401).json({ error: 'Invalid owner password.' });
      return;
    }
    const totpSecret = getActiveOwnerTotpSecret();
    if (totpSecret && !verifyTotpCode(totpSecret, totpCode)) {
      appendAuditLog('ADMIN_REAUTH_MFA_FAILED', session.userEmail, getClientIp(req), false);
      res.status(401).json({ error: 'Invalid 2FA authenticator code.' });
      return;
    }
    touchSessionReauth(session.id);
    res.json({ ok: true, reauthenticatedAt: Date.now() });
  });

  app.get('/api/admin/users-detailed', requireSuperAdmin, (_req, res) => {
    try {
      res.json({ users: listAllUsersDetailed() });
    } catch (err) {
      console.error('List detailed users error:', err);
      res.status(500).json({ error: 'यूजर विवरण लोड करने में त्रुटि हुई।' });
    }
  });

  app.get('/api/admin/users', requireSuperAdmin, (_req, res) => {
    try {
      res.json({ users: listAllUsers() });
    } catch (err) {
      console.error('List users error:', err);
      res.status(500).json({ error: 'यूजर सूची लोड करने में त्रुटि हुई।' });
    }
  });

  // Role escalation permanently blocked — only single owner may hold SUPER_ADMIN
  app.post('/api/admin/users/role', requireSuperAdmin, (req, res) => {
    const body = req.body as Record<string, unknown> | undefined;
    const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
    const requestedRole = body?.role;

    if (!email) {
      res.status(400).json({ error: 'ईमेल आवश्यक है।' });
      return;
    }
    if (email === getOwnerEmail() && requestedRole !== 'SUPER_ADMIN') {
      res.status(403).json({ error: 'ओनर अकाउंट की सुपर एडमिन भूमिका बदली नहीं जा सकती।' });
      return;
    }
    if (requestedRole === 'SUPER_ADMIN' && email !== getOwnerEmail()) {
      res.status(403).json({
        error: 'SUPER_ADMIN role is strictly exclusive to the verified application owner and cannot be assigned to other users.',
      });
      return;
    }

    res.json({ ok: true, users: listAllUsers() });
  });

  // Approve, suspend, or block normal user accounts
  app.post('/api/admin/users/status', requireSuperAdmin, (req, res) => {
    const session = (req as AuthedRequest).authSession!;
    const body = req.body as Record<string, unknown> | undefined;
    const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
    const status = body?.status;

    if (!email || (status !== 'active' && status !== 'suspended' && status !== 'blocked' && status !== 'pending')) {
      res.status(400).json({ error: 'Valid email and status (active | suspended | blocked | pending) are required.' });
      return;
    }
    const result = updateUserAccountStatus(email, status as AccountStatus);
    if (!result.ok) {
      res.status(403).json({ error: result.error });
      return;
    }
    appendAuditLog('USER_STATUS_CHANGE', session.userEmail, getClientIp(req), true, `${email} -> ${status}`);
    res.json({ ok: true, users: listAllUsersDetailed() });
  });

  // Delete a normal user account (requires recent re-auth)
  app.delete('/api/admin/users/:email', requireSuperAdmin, (req, res) => {
    const session = (req as AuthedRequest).authSession!;
    if (!verifyRecentReauth(req, session)) {
      res.status(403).json({ error: 'Password re-authentication required.', code: 'REAUTH_REQUIRED' });
      return;
    }
    const targetEmail = decodeURIComponent(req.params.email || '').trim().toLowerCase();
    const result = deleteNormalUser(targetEmail);
    if (!result.ok) {
      res.status(403).json({ error: result.error });
      return;
    }
    appendAuditLog('USER_DELETED', session.userEmail, getClientIp(req), true, targetEmail);
    res.json({ ok: true, users: listAllUsersDetailed() });
  });

  // Sessions & Device Management
  app.get('/api/admin/sessions', requireSuperAdmin, (req, res) => {
    const currentSession = (req as AuthedRequest).authSession!;
    const sessions = listSessions().map((s) => ({
      ...s,
      isCurrent: s.id === currentSession.id,
    }));
    res.json({ sessions });
  });

  app.post('/api/admin/sessions/revoke', requireSuperAdmin, (req, res) => {
    const currentSession = (req as AuthedRequest).authSession!;
    const body = req.body as Record<string, unknown> | undefined;
    const sessionId = typeof body?.sessionId === 'string' ? body.sessionId.trim() : '';
    if (!sessionId) {
      res.status(400).json({ error: 'sessionId required.' });
      return;
    }
    const ok = revokeSessionById(sessionId);
    if (!ok) {
      res.status(404).json({ error: 'Session not found.' });
      return;
    }
    appendAuditLog('SESSION_REVOKED', currentSession.userEmail, getClientIp(req), true, sessionId);
    res.json({
      ok: true,
      sessions: listSessions().map((s) => ({ ...s, isCurrent: s.id === currentSession.id })),
    });
  });

  app.post('/api/admin/sessions/revoke-all', requireSuperAdmin, (req, res) => {
    const currentSession = (req as AuthedRequest).authSession!;
    if (!verifyRecentReauth(req, currentSession)) {
      res.status(403).json({ error: 'Password re-authentication required.', code: 'REAUTH_REQUIRED' });
      return;
    }
    const count = revokeAllPlatformSessionsExcept(currentSession.id);
    appendAuditLog('REVOKE_ALL_SESSIONS', currentSession.userEmail, getClientIp(req), true, `Revoked ${count}`);
    res.json({
      ok: true,
      revokedCount: count,
      sessions: listSessions().map((s) => ({ ...s, isCurrent: s.id === currentSession.id })),
    });
  });

  // Security Alerts
  app.get('/api/admin/security-alerts', requireSuperAdmin, (_req, res) => {
    res.json({ alerts: listSecurityAlerts() });
  });

  app.post('/api/admin/security-alerts/ack', requireSuperAdmin, (req, res) => {
    const body = req.body as Record<string, unknown> | undefined;
    const alertId = typeof body?.id === 'number' ? body.id : undefined;
    acknowledgeSecurityAlert(alertId);
    res.json({ ok: true, alerts: listSecurityAlerts() });
  });

  // Global Access Controls
  app.get('/api/admin/global-access', requireSuperAdmin, (_req, res) => {
    res.json({ globalSettings: getGlobalSettings(), metrics: getSecurityCenterMetrics() });
  });

  app.put('/api/admin/global-access', requireSuperAdmin, (req, res) => {
    const session = (req as AuthedRequest).authSession!;
    if (!verifyRecentReauth(req, session)) {
      res.status(403).json({ error: 'Password re-authentication required.', code: 'REAUTH_REQUIRED' });
      return;
    }
    const body = req.body as Record<string, unknown> | undefined;
    const next = updateGlobalSettings({
      maintenanceMode: typeof body?.maintenanceMode === 'boolean' ? body.maintenanceMode : undefined,
      allowRegistration: typeof body?.allowRegistration === 'boolean' ? body.allowRegistration : undefined,
      requireManualApproval:
        typeof body?.requireManualApproval === 'boolean' ? body.requireManualApproval : undefined,
    });
    appendAuditLog('GLOBAL_ACCESS_UPDATED', session.userEmail, getClientIp(req), true, JSON.stringify(next));
    res.json({ ok: true, globalSettings: next });
  });

  // Owner TOTP 2FA Management
  app.post('/api/admin/totp/setup', requireSuperAdmin, (req, res) => {
    const session = (req as AuthedRequest).authSession!;
    if (!verifyRecentReauth(req, session)) {
      res.status(403).json({ error: 'Password re-authentication required.', code: 'REAUTH_REQUIRED' });
      return;
    }
    const setup = generatePendingOwnerTotpSetup();
    res.json({ ok: true, ...setup });
  });

  app.post('/api/admin/totp/enable', requireSuperAdmin, (req, res) => {
    const session = (req as AuthedRequest).authSession!;
    const body = req.body as Record<string, unknown> | undefined;
    const secret = typeof body?.secret === 'string' ? body.secret.trim() : '';
    const code = typeof body?.code === 'string' ? body.code.trim() : '';
    if (!secret || !code) {
      res.status(400).json({ error: 'TOTP secret and 6-digit verification code required.' });
      return;
    }
    const ok = activateOwnerTotp(secret, code);
    if (!ok) {
      res.status(400).json({ error: 'Invalid verification code or secret.' });
      return;
    }
    appendAuditLog('OWNER_2FA_ENABLED', session.userEmail, getClientIp(req), true);
    res.json({ ok: true, totpRequired: true });
  });

  app.post('/api/admin/totp/disable', requireSuperAdmin, (req, res) => {
    const session = (req as AuthedRequest).authSession!;
    if (!verifyRecentReauth(req, session)) {
      res.status(403).json({ error: 'Password re-authentication required.', code: 'REAUTH_REQUIRED' });
      return;
    }
    const ok = disableOwnerTotp();
    if (!ok) {
      res.status(400).json({ error: 'Cannot disable 2FA while OWNER_TOTP_SECRET env variable is set.' });
      return;
    }
    appendAuditLog('OWNER_2FA_DISABLED', session.userEmail, getClientIp(req), true);
    res.json({ ok: true, totpRequired: false });
  });

  app.post('/api/admin/passcode', requireSuperAdmin, (req, res) => {
    const session = (req as AuthedRequest).authSession!;
    if (!verifyRecentReauth(req, session)) {
      res.status(403).json({ error: 'Current password verification required.', code: 'REAUTH_REQUIRED' });
      return;
    }
    const body = req.body as Record<string, unknown> | undefined;
    const passcode = typeof body?.passcode === 'string' ? body.passcode.trim() : '';
    if (passcode.length < 8) {
      res.status(400).json({ error: 'कम से कम 8 अक्षरों का सुरक्षित पासकोड दर्ज करें।' });
      return;
    }
    const ok = updateAdminPasscode(passcode);
    if (!ok) {
      res.status(500).json({ error: 'पासकोड अपडेट करने में समस्या आई।' });
      return;
    }
    revokeAllUserSessions(session.userEmail, session.id);
    appendAuditLog('OWNER_PASSCODE_CHANGED', session.userEmail, getClientIp(req), true);
    createSecurityAlert('warning', 'OWNER_PASSWORD_CHANGED', 'Owner passcode was changed; other owner sessions revoked.', getClientIp(req));
    res.json({ ok: true, message: 'ओनर पासकोड सफलतापूर्वक बदल दिया गया।' });
  });

  // Disabled public admin escalation endpoints
  app.post('/api/admin/claim', (_req, res) => {
    res.status(403).json({
      error: 'Public admin claiming is disabled. SUPER_ADMIN role is strictly reserved for the single verified application owner.',
    });
  });

  app.post('/api/admin/verify', (_req, res) => {
    res.status(403).json({
      error: 'Passcode-only login endpoint is disabled. Sign in with verified owner credentials.',
    });
  });

  app.put('/api/admin/site-config', requireSuperAdmin, (req, res) => {
    const body = req.body as Record<string, unknown> | undefined;
    if (!body || typeof body !== 'object') {
      res.status(400).json({ error: 'अमान्य कॉन्फ़िगरेशन डेटा।' });
      return;
    }
    try {
      const updated = updateSiteConfig(body);
      res.setHeader('ETag', `"v${updated.configVersion}"`);
      res.setHeader('Cache-Control', 'no-cache, must-revalidate');
      res.json({ siteConfig: updated });
    } catch (err) {
      console.error('Update site-config error:', err);
      res.status(500).json({ error: 'लाइव अपडेट सेव करने में समस्या आई।' });
    }
  });

  app.get('/api/admin/audit-logs', requireSuperAdmin, (_req, res) => {
    res.json({ auditLogs: listAuditLogs() });
  });

  app.post('/api/admin/backup', requireSuperAdmin, (req, res) => {
    const session = (req as AuthedRequest).authSession!;
    if (!verifyRecentReauth(req, session)) {
      res.status(403).json({ error: 'Password re-authentication required for database backup.', code: 'REAUTH_REQUIRED' });
      return;
    }
    try {
      const dbFilePath = path.resolve(process.cwd(), 'data', 'apni-kundli.db');
      if (fs.existsSync(dbFilePath)) {
        const fileBuffer = fs.readFileSync(dbFilePath);
        markBackupCompleted();
        appendAuditLog('DATABASE_BACKUP_EXPORTED', session.userEmail, getClientIp(req), true);
        res.setHeader('Content-Type', 'application/octet-stream');
        res.setHeader('Content-Disposition', 'attachment; filename="apni-kundli-backup.db"');
        res.send(fileBuffer);
        return;
      }
      res.status(404).json({ error: 'डेटाबेस फ़ाइल नहीं मिली।' });
    } catch (err) {
      console.error('Backup error:', err);
      res.status(500).json({ error: 'डेटाबेस बैकअप लेने में त्रुटि हुई।' });
    }
  });

  // ============================================================
  // AUTHENTICATED ASTROLOGY & USER-SCOPED DATA ENDPOINTS
  // ============================================================

  app.post('/api/kundli', requireAuth, (req, res) => {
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

  app.post('/api/kundli/match', requireAuth, (req, res) => {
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

  app.post('/api/transits', requireAuth, (req, res) => {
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

  app.post('/api/varshaphal', requireAuth, (req, res) => {
    const body = req.body as Record<string, unknown> | undefined;
    const validated = validateBirthDetails(body?.birthDetails);
    if (!validated.ok) {
      res.status(400).json({ error: validated.error });
      return;
    }
    const currentYear = new Date().getUTCFullYear();
    const rawYear = Number(body?.year);
    const year =
      Number.isInteger(rawYear) && rawYear >= 1900 && rawYear <= 2150 ? rawYear : currentYear;
    try {
      const kundli = calculateKundliWithSwissEph(validated.data);
      const report = calculateVarshaphalWithSwissEph(kundli, year);
      res.json(report);
    } catch (err) {
      console.error('Varshaphal calc error:', err);
      res.status(500).json({ error: 'वर्षफल गणना में त्रुटि हुई।' });
    }
  });

  app.post('/api/panchang', requireAuth, (req, res) => {
    const body = req.body as Record<string, unknown> | undefined;
    const cityRes = sanitizeCityInput(body?.city);
    if (!cityRes.ok) {
      res.status(400).json({ error: cityRes.error });
      return;
    }

    const dateIso =
      typeof body?.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.date)
        ? body.date
        : new Date().toISOString().slice(0, 10);

    const ayanamsa = VALID_AYANAMSAS.has(body?.ayanamsa as AyanamsaCode)
      ? (body?.ayanamsa as AyanamsaCode)
      : 'LAHIRI';
    const tradition: CalendarTradition = VALID_TRADITIONS.has(body?.tradition as CalendarTradition)
      ? (body?.tradition as CalendarTradition)
      : 'north_purnimanta';
    const observance: ObservanceConvention = VALID_OBSERVANCES.has(
      body?.observance as ObservanceConvention
    )
      ? (body?.observance as ObservanceConvention)
      : 'smarta';

    try {
      const report = calculatePanchangWithSwissEph({
        dateIso,
        ayanamsa,
        tradition,
        observance,
        city: cityRes.city,
      });
      res.json(report);
    } catch (err) {
      console.error('Panchang error:', err);
      res.status(500).json({ error: 'पंचांग गणना में त्रुटि हुई।' });
    }
  });

  app.post('/api/panchang/month', requireAuth, (req, res) => {
    const body = req.body as Record<string, unknown> | undefined;
    const cityRes = sanitizeCityInput(body?.city);
    if (!cityRes.ok) {
      res.status(400).json({ error: cityRes.error });
      return;
    }

    const now = new Date();
    const rawYear = Number(body?.year);
    const rawMonth = Number(body?.month);
    const year =
      Number.isInteger(rawYear) && rawYear >= 1950 && rawYear <= 2050 ? rawYear : now.getFullYear();
    const month =
      Number.isInteger(rawMonth) && rawMonth >= 1 && rawMonth <= 12
        ? rawMonth
        : now.getMonth() + 1;
    const ayanamsa = VALID_AYANAMSAS.has(body?.ayanamsa as AyanamsaCode)
      ? (body?.ayanamsa as AyanamsaCode)
      : 'LAHIRI';
    const tradition: CalendarTradition = VALID_TRADITIONS.has(body?.tradition as CalendarTradition)
      ? (body?.tradition as CalendarTradition)
      : 'north_purnimanta';
    const observance: ObservanceConvention = VALID_OBSERVANCES.has(
      body?.observance as ObservanceConvention
    )
      ? (body?.observance as ObservanceConvention)
      : 'smarta';

    try {
      const summary = calculateMonthlyPanchangWithSwissEph({
        year,
        month,
        ayanamsa,
        tradition,
        observance,
        city: cityRes.city,
      });
      res.json(summary);
    } catch (err) {
      console.error('Monthly Panchang error:', err);
      res.status(500).json({ error: 'मासिक पंचांग गणना में त्रुटि हुई।' });
    }
  });

  app.post('/api/panchang/year', requireAuth, (req, res) => {
    const body = req.body as Record<string, unknown> | undefined;
    const cityRes = sanitizeCityInput(body?.city);
    if (!cityRes.ok) {
      res.status(400).json({ error: cityRes.error });
      return;
    }

    const now = new Date();
    const rawYear = Number(body?.year);
    const year =
      Number.isInteger(rawYear) && rawYear >= 1950 && rawYear <= 2050 ? rawYear : now.getFullYear();
    const mode = body?.mode === 'hindu' ? 'hindu' : 'civil';
    const ayanamsa = VALID_AYANAMSAS.has(body?.ayanamsa as AyanamsaCode)
      ? (body?.ayanamsa as AyanamsaCode)
      : 'LAHIRI';
    const tradition: CalendarTradition = VALID_TRADITIONS.has(body?.tradition as CalendarTradition)
      ? (body?.tradition as CalendarTradition)
      : 'north_purnimanta';
    const observance: ObservanceConvention = VALID_OBSERVANCES.has(
      body?.observance as ObservanceConvention
    )
      ? (body?.observance as ObservanceConvention)
      : 'smarta';

    try {
      const yearly = calculateYearlyCalendarWithSwissEph({
        year,
        mode,
        city: cityRes.city,
        ayanamsa,
        tradition,
        observance,
      });
      res.json(yearly);
    } catch (err) {
      console.error('Yearly Calendar error:', err);
      res.status(500).json({ error: 'वार्षिक पंचांग कैलेंडर गणना में त्रुटि हुई।' });
    }
  });

  app.post('/api/muhurat/search', requireAuth, (req, res) => {
    const body = req.body as Record<string, unknown> | undefined;
    const cityRes = sanitizeCityInput(body?.city);
    if (!cityRes.ok) {
      res.status(400).json({ error: cityRes.error });
      return;
    }

    const categoryId: MuhuratCategoryId = VALID_MUHURAT_CATEGORIES.has(
      body?.categoryId as MuhuratCategoryId
    )
      ? (body?.categoryId as MuhuratCategoryId)
      : 'general_puja';

    const todayIso = new Date().toISOString().slice(0, 10);
    const startDateIso =
      typeof body?.startDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.startDate)
        ? body.startDate
        : todayIso;

    let endDateIso =
      typeof body?.endDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.endDate)
        ? body.endDate
        : '';
    if (!endDateIso || endDateIso < startDateIso) {
      const [y, m, d] = startDateIso.split('-').map(Number);
      endDateIso = new Date(Date.UTC(y, m - 1, d + 20)).toISOString().slice(0, 10);
    }

    const diffDays =
      (new Date(`${endDateIso}T00:00:00Z`).getTime() -
        new Date(`${startDateIso}T00:00:00Z`).getTime()) /
      86400000;
    if (!Number.isFinite(diffDays) || diffDays < 0 || diffDays > 60) {
      res.status(400).json({
        error: 'मुहूर्त खोज सीमा अधिकतम 60 दिनों की होनी चाहिए।',
      });
      return;
    }

    const ayanamsa = VALID_AYANAMSAS.has(body?.ayanamsa as AyanamsaCode)
      ? (body?.ayanamsa as AyanamsaCode)
      : 'LAHIRI';

    let birthDetails: BirthDetails | null = null;
    if (body?.birthDetails) {
      const validated = validateBirthDetails(body.birthDetails);
      if (!validated.ok) {
        res.status(400).json({ error: `व्यक्तिगत जन्म विवरण त्रुटि: ${validated.error}` });
        return;
      }
      birthDetails = validated.data;
    }

    try {
      const result = searchMuhuratsWithSwissEph({
        categoryId,
        startDateIso,
        endDateIso,
        city: cityRes.city,
        ayanamsa,
        birthDetails,
      });
      res.json(result);
    } catch (err) {
      console.error('Muhurat search error:', err);
      res.status(500).json({ error: 'मुहूर्त गणना में तकनीकी त्रुटि हुई।' });
    }
  });

  app.post('/api/panchang/verify', requireAuth, (req, res) => {
    const body = req.body as Record<string, unknown> | undefined;
    const targetDate =
      typeof body?.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.date)
        ? body.date
        : undefined;
    try {
      const report = runPanchangVerificationSuite(targetDate);
      res.json(report);
    } catch (err) {
      console.error('Panchang verification error:', err);
      res.status(500).json({ error: 'पंचांग सत्यापन सूट चलाने में त्रुटि हुई।' });
    }
  });

  app.get('/api/panchang/timezone', requireAuth, (req, res) => {
    const lat = Number(req.query.lat);
    const lon = Number(req.query.lon);
    if (
      !Number.isFinite(lat) ||
      !Number.isFinite(lon) ||
      lat < -90 ||
      lat > 90 ||
      lon < -180 ||
      lon > 180
    ) {
      res.status(400).json({ error: 'अमान्य अक्षांश/देशांतर।' });
      return;
    }
    try {
      const timezone = tzlookup(lat, lon);
      res.json({ timezone });
    } catch {
      res.json({ timezone: 'UTC' });
    }
  });

  app.post('/api/panchang/grounding', requireAuth, async (req, res) => {
    const body = req.body as Record<string, unknown> | undefined;
    const question =
      typeof body?.question === 'string' ? body.question.trim().slice(0, 500) : '';
    if (!question) {
      res.status(400).json({ error: 'कृपया धर्मशास्त्र या पंचांग नियम संबंधी प्रश्न लिखें।' });
      return;
    }

    const language: LanguageCode = body?.language === 'en' ? 'en' : 'hi';
    const validCtx = new Set(['festival', 'muhurat', 'calendar', 'general']);
    const contextType = validCtx.has(String(body?.contextType))
      ? (body?.contextType as 'festival' | 'muhurat' | 'calendar' | 'general')
      : 'general';

    let computedPanchang = null;
    if (body?.date || body?.city) {
      const cityRes = sanitizeCityInput(body?.city);
      if (cityRes.ok) {
        const dateIso =
          typeof body?.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.date)
            ? body.date
            : new Date().toISOString().slice(0, 10);
        const ayanamsa = VALID_AYANAMSAS.has(body?.ayanamsa as AyanamsaCode)
          ? (body?.ayanamsa as AyanamsaCode)
          : 'LAHIRI';
        const tradition: CalendarTradition = VALID_TRADITIONS.has(
          body?.tradition as CalendarTradition
        )
          ? (body?.tradition as CalendarTradition)
          : 'north_purnimanta';
        const observance: ObservanceConvention = VALID_OBSERVANCES.has(
          body?.observance as ObservanceConvention
        )
          ? (body?.observance as ObservanceConvention)
          : 'smarta';
        try {
          computedPanchang = calculatePanchangWithSwissEph({
            dateIso,
            city: cityRes.city,
            ayanamsa,
            tradition,
            observance,
          });
        } catch {
          computedPanchang = null;
        }
      }
    }

    try {
      const result = await verifyPanchangRuleWithSearchGrounding({
        question,
        computedPanchang,
        language,
        contextType,
      });
      res.json(result);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error('Panchang grounding error:', msg);
      if (
        msg === 'MISSING_API_KEY' ||
        msg.includes('API_KEY_INVALID') ||
        msg.includes('PERMISSION_DENIED') ||
        msg.includes('API key not valid')
      ) {
        res.status(503).json({
          error:
            'Google Search Grounding सत्यापन के लिए GEMINI_API_KEY Settings > Secrets में कॉन्फ़िगर होना आवश्यक है।',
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
          error: 'AI सत्यापन सेवा पर अभी अधिक लोड है। कृपया कुछ सेकंड बाद पुनः प्रयास करें।',
        });
        return;
      }
      res.status(500).json({
        error: 'संदर्भ सत्यापन प्राप्त करने में अस्थायी समस्या आई।',
      });
    }
  });

  app.post('/api/full-report-bundle', requireAuth, (req, res) => {
    const body = req.body as Record<string, unknown> | undefined;
    const validated = validateBirthDetails(body?.birthDetails ?? body);
    if (!validated.ok) {
      res.status(400).json({ error: validated.error });
      return;
    }

    const details = validated.data;
    const ayanamsa = details.settings?.ayanamsa ?? 'LAHIRI';
    const currentYear = new Date().getUTCFullYear();
    const rawYear = Number(body?.targetYear);
    const targetYear =
      Number.isInteger(rawYear) && rawYear >= 1900 && rawYear <= 2150 ? rawYear : currentYear;
    const targetDate =
      typeof body?.targetDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.targetDate)
        ? body.targetDate
        : new Date().toISOString().slice(0, 10);

    try {
      const kundli = calculateKundliWithSwissEph(details);
      let birthPanchang = null;
      let todayPanchang = null;
      let transits = null;
      let varshaphal = null;

      try {
        birthPanchang = calculatePanchangWithSwissEph({
          dateIso: details.date,
          city: details.city,
          ayanamsa,
        });
      } catch {
        birthPanchang = null;
      }

      try {
        todayPanchang = calculatePanchangWithSwissEph({
          dateIso: targetDate,
          city: details.city,
          ayanamsa,
        });
      } catch {
        todayPanchang = null;
      }

      try {
        transits = calculateTransitsWithSwissEph(kundli, targetDate);
      } catch {
        transits = null;
      }

      try {
        varshaphal = calculateVarshaphalWithSwissEph(kundli, targetYear);
      } catch {
        varshaphal = null;
      }

      res.json({
        kundli,
        birthPanchang,
        todayPanchang,
        transits,
        varshaphal,
        generatedAtIso: new Date().toISOString(),
      });
    } catch (err) {
      console.error('Full report bundle error:', err);
      res.status(500).json({ error: 'संपूर्ण कुंडली रिपोर्ट डेटा तैयार करने में त्रुटि हुई।' });
    }
  });

  app.post('/api/astro-chat', requireAuth, async (req, res) => {
    const session = (req as AuthedRequest).authSession!;
    const body = req.body as Record<string, unknown> | undefined;
    const question =
      typeof body?.question === 'string' ? body.question.trim().slice(0, 1000) : '';
    if (!question) {
      res.status(400).json({ error: 'कृपया अपना प्रश्न लिखें या बोलें।' });
      return;
    }

    const config = getSiteConfig();
    const maxDaily = config.aiQuotaPerDay || 50;
    const usageCheck = checkAndIncrementAiUsage(session.userEmail, maxDaily);
    if (!usageCheck.allowed && session.role !== 'SUPER_ADMIN') {
      res.status(429).json({
        error: `आज की दैनिक AI प्रश्न सीमा (${maxDaily} प्रश्न) समाप्त हो गई है। कृपया कल पुनः प्रयास करें।`,
        code: 'DAILY_QUOTA_EXCEEDED',
      });
      return;
    }

    const personalized = body?.personalized !== false;
    const language = typeof body?.language === 'string' ? body.language : 'hi-IN';
    const answerStyle =
      body?.answerStyle === 'short' || body?.answerStyle === 'technical'
        ? body.answerStyle
        : 'detailed';
    const validExperts = new Set<AiExpertMode>([
      'kundli',
      'marriage',
      'career',
      'wealth',
      'business',
      'education',
      'foreign',
      'health',
      'children',
      'spirituality',
      'strengths',
      'dasha',
      'future',
    ]);
    const expertMode: AiExpertMode = validExperts.has(body?.expertMode as AiExpertMode)
      ? (body?.expertMode as AiExpertMode)
      : 'kundli';
    const category: AiQuestionCategory = (body?.category as AiQuestionCategory) || (expertMode as AiQuestionCategory) || 'kundli';
    const predictionYears = [1, 3, 5, 10].includes(Number(body?.predictionYears))
      ? (Number(body?.predictionYears) as 1 | 3 | 5 | 10)
      : undefined;
    const history = Array.isArray(body?.history) ? body.history : [];

    let kundli = null;
    let transits = null;
    let kundliName = '';
    let kundliId = typeof body?.kundliId === 'string' ? body.kundliId : '';

    if (personalized && body?.birthDetails) {
      const validated = validateBirthDetails(body.birthDetails);
      if (validated.ok) {
        try {
          kundli = calculateKundliWithSwissEph(validated.data);
          transits = calculateTransitsWithSwissEph(kundli);
          kundliName = validated.data.name || '';
        } catch {
          kundli = null;
        }
      }
    }

    try {
      const reply = await generateAstroVaaniReply({
        question,
        language,
        answerStyle,
        expertMode,
        category,
        predictionYears,
        kundli,
        transits,
        history,
      });

      // Persist user chat message and assistant reply in user's isolated SQLite history
      try {
        const userMsgId = `u-${Date.now()}`;
        saveAiChatMessage({
          id: userMsgId,
          user_email: session.userEmail,
          kundli_id: kundliId,
          kundli_name: kundliName,
          role: 'user',
          content: question,
          expert_mode: expertMode,
          category,
          created_at: new Date().toISOString(),
        });

        const aiMsgId = `a-${Date.now()}`;
        saveAiChatMessage({
          id: aiMsgId,
          user_email: session.userEmail,
          kundli_id: kundliId,
          kundli_name: kundliName,
          role: 'assistant',
          content: reply.answer,
          expert_mode: expertMode,
          category: reply.category,
          parsed_sections_json: reply.tenPartAnalysis ? JSON.stringify(reply.tenPartAnalysis) : '{}',
          follow_ups_json: JSON.stringify(reply.followUps || []),
          created_at: new Date().toISOString(),
        });
      } catch (persistErr) {
        console.warn('Could not persist chat message to SQLite:', persistErr);
      }

      res.json({
        answer: reply.answer,
        followUps: reply.followUps,
        category: reply.category,
        tenPartAnalysis: reply.tenPartAnalysis,
        usage: {
          count: usageCheck.count,
          remaining: usageCheck.remaining,
          maxDaily,
        },
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error('AI Jyotish Guru chat error:', msg);
      if (
        msg === 'MISSING_API_KEY' ||
        msg.includes('API_KEY_INVALID') ||
        msg.includes('PERMISSION_DENIED') ||
        msg.includes('API key not valid')
      ) {
        res.status(503).json({
          error:
            'AI Jyotish Guru सेवा के लिए GEMINI_API_KEY Settings > Secrets में कॉन्फ़िगर होना आवश्यक है।',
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
        error: 'AI Jyotish Guru से उत्तर प्राप्त करने में अस्थायी समस्या आई।',
      });
    }
  });

  // AI Chat History Endpoints
  app.get('/api/ai/history', requireAuth, (req, res) => {
    const session = (req as AuthedRequest).authSession!;
    const kundliId = typeof req.query.kundliId === 'string' ? req.query.kundliId : undefined;
    const history = getAiChatHistory(session.userEmail, kundliId, 60);
    res.json({ history });
  });

  app.post('/api/ai/clear-history', requireAuth, (req, res) => {
    const session = (req as AuthedRequest).authSession!;
    const kundliId = typeof req.body?.kundliId === 'string' ? req.body.kundliId : undefined;
    clearAiChatHistory(session.userEmail, kundliId);
    res.json({ success: true });
  });

  // AI Saved Answers / Insights Endpoints
  app.get('/api/ai/saved-answers', requireAuth, (req, res) => {
    const session = (req as AuthedRequest).authSession!;
    const saved = listSavedAiAnswers(session.userEmail);
    res.json({ savedAnswers: saved });
  });

  app.post('/api/ai/save-answer', requireAuth, (req, res) => {
    const session = (req as AuthedRequest).authSession!;
    const body = req.body as Record<string, unknown> | undefined;
    const id = typeof body?.id === 'string' && body.id ? body.id : `save-${Date.now()}`;
    const question = typeof body?.question === 'string' ? body.question.trim() : '';
    const answer = typeof body?.answer === 'string' ? body.answer.trim() : '';
    if (!question || !answer) {
      res.status(400).json({ error: 'Question and answer are required' });
      return;
    }
    saveAiAnswer({
      id,
      user_email: session.userEmail,
      kundli_id: typeof body?.kundli_id === 'string' ? body.kundli_id : '',
      kundli_name: typeof body?.kundli_name === 'string' ? body.kundli_name : '',
      question,
      answer,
      category: typeof body?.category === 'string' ? body.category : 'general',
      notes: typeof body?.notes === 'string' ? body.notes : '',
    });
    res.json({ success: true, id });
  });

  app.delete('/api/ai/saved-answers/:id', requireAuth, (req, res) => {
    const session = (req as AuthedRequest).authSession!;
    const ok = deleteSavedAiAnswer(req.params.id, session.userEmail);
    res.json({ success: ok });
  });

  app.get('/api/ai/usage', requireAuth, (req, res) => {
    const session = (req as AuthedRequest).authSession!;
    const config = getSiteConfig();
    const maxDaily = config.aiQuotaPerDay || 50;
    const usage = getAiDailyUsage(session.userEmail, maxDaily);
    res.json({ count: usage.count, remaining: usage.remaining, maxDaily });
  });

  // Strictly User-Scoped Saved Kundli Profiles & Recent Reports
  app.get('/api/profiles', requireAuth, (req, res) => {
    const session = (req as AuthedRequest).authSession!;
    try {
      res.json({ profiles: listSavedProfiles(session.userEmail) });
    } catch (err) {
      console.error('List profiles error:', err);
      res.status(500).json({ error: 'प्रोफ़ाइल लोड करने में समस्या आई।' });
    }
  });

  app.post('/api/profiles', requireAuth, (req, res) => {
    const session = (req as AuthedRequest).authSession!;
    const body = req.body as Record<string, unknown> | undefined;
    const validated = validateBirthDetails(body?.birthDetails ?? body);
    if (!validated.ok) {
      res.status(400).json({ error: validated.error });
      return;
    }
    try {
      const explicitId = typeof body?.id === 'string' ? body.id.slice(0, 60) : undefined;
      const saved = upsertSavedProfile(validated.data, session.userEmail, explicitId);
      if (!saved.ok) {
        res.status(403).json({ error: saved.error });
        return;
      }
      res.json({ profile: saved.profile, profiles: listSavedProfiles(session.userEmail) });
    } catch (err) {
      console.error('Save profile error:', err);
      res.status(500).json({ error: 'प्रोफ़ाइल सहेजने में त्रुटि हुई।' });
    }
  });

  app.delete('/api/profiles/:id', requireAuth, (req, res) => {
    const session = (req as AuthedRequest).authSession!;
    try {
      const removed = removeSavedProfile(req.params.id.slice(0, 80), session.userEmail);
      if (!removed) {
        res.status(404).json({ error: 'Profile not found or access denied.' });
        return;
      }
      res.json({ profiles: listSavedProfiles(session.userEmail) });
    } catch (err) {
      console.error('Delete profile error:', err);
      res.status(500).json({ error: 'प्रोफ़ाइल हटाने में त्रुटि हुई।' });
    }
  });

  app.get('/api/reports', requireAuth, (req, res) => {
    const session = (req as AuthedRequest).authSession!;
    try {
      res.json({ reports: listSavedReports(session.userEmail) });
    } catch (err) {
      console.error('List reports error:', err);
      res.status(500).json({ error: 'रिपोर्ट लोड करने में समस्या आई।' });
    }
  });

  app.post('/api/reports', requireAuth, (req, res) => {
    const session = (req as AuthedRequest).authSession!;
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
      const record = insertSavedReport(
        {
          profileId: typeof body?.profileId === 'string' ? body.profileId.slice(0, 80) : undefined,
          reportType,
          title,
          summary,
          birthDetails: validatedDetails && validatedDetails.ok ? validatedDetails.data : undefined,
        },
        session.userEmail
      );
      res.json({ report: record, reports: listSavedReports(session.userEmail) });
    } catch (err) {
      console.error('Save report error:', err);
      res.status(500).json({ error: 'रिपोर्ट सहेजने में त्रुटि हुई।' });
    }
  });

  app.delete('/api/reports/:id', requireAuth, (req, res) => {
    const session = (req as AuthedRequest).authSession!;
    try {
      const removed = removeSavedReport(req.params.id.slice(0, 80), session.userEmail);
      if (!removed) {
        res.status(404).json({ error: 'Report not found or access denied.' });
        return;
      }
      res.json({ reports: listSavedReports(session.userEmail) });
    } catch (err) {
      console.error('Delete report error:', err);
      res.status(500).json({ error: 'रिपोर्ट हटाने में त्रुटि हुई।' });
    }
  });

  app.post('/api/ai-prediction', requireAuth, async (req, res) => {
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

      if (
        msg === 'MISSING_API_KEY' ||
        msg.includes('API_KEY_INVALID') ||
        msg.includes('PERMISSION_DENIED') ||
        msg.includes('API key not valid')
      ) {
        res.status(503).json({
          error: 'AI भविष्यफल सेवा के लिए GEMINI_API_KEY Settings > Secrets में कॉन्फ़िगर होना आवश्यक है।',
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

  app.post('/api/ai-varga', requireAuth, async (req, res) => {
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
      if (
        msg === 'MISSING_API_KEY' ||
        msg.includes('API_KEY_INVALID') ||
        msg.includes('PERMISSION_DENIED')
      ) {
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
        res.status(503).json({
          error: 'AI सेवा पर अभी अधिक लोड है। कृपया कुछ सेकंड बाद पुनः प्रयास करें।',
        });
        return;
      }
      res.status(500).json({ error: 'वर्ग चार्ट AI विश्लेषण में त्रुटि हुई।' });
    }
  });

  app.post('/api/pramana/audit', requireAuth, async (req, res) => {
    const body = req.body as Record<string, unknown> | undefined;
    const validated = validateBirthDetails(body?.birthDetails ?? body);
    if (!validated.ok) {
      res.status(400).json({ error: validated.error });
      return;
    }

    const language: LanguageCode = body?.language === 'en' ? 'en' : 'hi';
    const targetDate =
      typeof body?.targetDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.targetDate)
        ? body.targetDate
        : new Date().toISOString().slice(0, 10);

    try {
      const kundli = calculateKundliWithSwissEph(validated.data);
      const transits = calculateTransitsWithSwissEph(kundli, targetDate);
      let todayPanchang = null;
      try {
        todayPanchang = calculatePanchangWithSwissEph({
          dateIso: targetDate,
          city: validated.data.city,
          ayanamsa: kundli.calculationSettings.ayanamsa,
        });
      } catch {
        todayPanchang = null;
      }

      let partnerMatch = null;
      if (body?.partnerBirthDetails) {
        const partnerValidated = validateBirthDetails(body.partnerBirthDetails);
        if (partnerValidated.ok) {
          try {
            const partnerKundli = calculateKundliWithSwissEph(partnerValidated.data);
            partnerMatch = computeKundliMatch(kundli, partnerKundli);
          } catch {
            partnerMatch = null;
          }
        }
      }

      const deterministic = buildDeterministicPramanaModules({
        kundli,
        transits,
        todayPanchang,
        partnerMatch,
        language,
      });

      const toolsExecuted = [
        'swissEph_chart_engine',
        'check_birth_time_sensitivity',
        'audit_shadbala_and_vargas',
        'audit_ratna_pariksha_safety',
      ];
      if (partnerMatch) toolsExecuted.push('compute_ashtakoota_parihar');

      let aiExecutiveVerdict: string | null = null;
      let aiStatusError: string | null = null;
      let citations: { title: string; uri: string }[] = [];
      let searchQueries: string[] = [];
      let modelUsed: string | undefined;

      try {
        const aiAudit = await runPramanaFullAuditAI({
          kundli,
          deterministicAudit: deterministic,
          transits,
          todayPanchang,
          language,
        });
        aiExecutiveVerdict = aiAudit.aiExecutiveVerdict;
        citations = aiAudit.citations;
        searchQueries = aiAudit.searchQueries;
        modelUsed = aiAudit.modelUsed;
        toolsExecuted.push('gemini_google_search_grounding');
      } catch (aiErr) {
        const msg = aiErr instanceof Error ? aiErr.message : String(aiErr);
        if (
          msg === 'MISSING_API_KEY' ||
          msg.includes('API_KEY_INVALID') ||
          msg.includes('PERMISSION_DENIED') ||
          msg.includes('API key not valid')
        ) {
          aiStatusError =
            language === 'en'
              ? 'GEMINI_API_KEY is not configured in Settings > Secrets. Mathematical Swiss Ephemeris audit completed; configure your API key to attach live Shastra & Google Search synthesis.'
              : 'Settings > Secrets में GEMINI_API_KEY कॉन्फ़िगर नहीं है। Swiss Ephemeris गणितीय ऑडिट पूर्ण है; लाइव शास्त्र व Google Search निष्कर्ष जोड़ने के लिए API Key सेट करें।';
        } else {
          aiStatusError =
            language === 'en'
              ? 'AI Grounding synthesis is temporarily busy; mathematical Swiss Ephemeris evidence below is 100% live.'
              : 'AI ग्राउंडिंग सेवा अभी व्यस्त है; नीचे दिए गए सभी Swiss Ephemeris गणितीय प्रमाण 100% लाइव हैं।';
        }
      }

      res.json({
        overallAccuracyScore: deterministic.overallAccuracyScore,
        ephemerisEngine: `${kundli.engineName} (${kundli.ephemerisPrecision || 'SWIEPH'})`,
        ayanamsaUsed: `${kundli.ayanamsaName} (${kundli.ayanamsaFormatted})`,
        birthTimeStabilityLabel: deterministic.birthTimeStabilityLabel,
        sensitivityAlerts: deterministic.sensitivityAlerts,
        recommendedSafeStones: deterministic.recommendedSafeStones,
        avoidStones: deterministic.avoidStones,
        modules: deterministic.modules,
        aiExecutiveVerdict,
        aiStatusError,
        citations,
        searchQueries,
        toolsExecuted,
        modelUsed,
        generatedAtIso: new Date().toISOString(),
      });
    } catch (err) {
      console.error('Pramana audit error:', err);
      res.status(500).json({ error: 'प्रमाण AI ऑडिट तैयार करने में त्रुटि हुई।' });
    }
  });

  app.post('/api/pramana/verify-claim', requireAuth, async (req, res) => {
    const body = req.body as Record<string, unknown> | undefined;
    const claim =
      typeof body?.claim === 'string' ? body.claim.trim().slice(0, 600) : '';
    if (!claim) {
      res.status(400).json({ error: 'कृपया सत्यापित करने के लिए प्रश्न या दावा लिखें।' });
      return;
    }

    const validated = validateBirthDetails(body?.birthDetails);
    if (!validated.ok) {
      res.status(400).json({ error: validated.error });
      return;
    }

    const language: LanguageCode = body?.language === 'en' ? 'en' : 'hi';
    const targetDate =
      typeof body?.targetDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.targetDate)
        ? body.targetDate
        : new Date().toISOString().slice(0, 10);

    try {
      const kundli = calculateKundliWithSwissEph(validated.data);
      const transits = calculateTransitsWithSwissEph(kundli, targetDate);
      let todayPanchang = null;
      try {
        todayPanchang = calculatePanchangWithSwissEph({
          dateIso: targetDate,
          city: validated.data.city,
          ayanamsa: kundli.calculationSettings.ayanamsa,
        });
      } catch {
        todayPanchang = null;
      }

      const result = await verifyClaimWithPramanaAI({
        claim,
        kundli,
        transits,
        todayPanchang,
        language,
      });
      res.json(result);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error('Pramana claim verification error:', msg);
      if (
        msg === 'MISSING_API_KEY' ||
        msg.includes('API_KEY_INVALID') ||
        msg.includes('PERMISSION_DENIED') ||
        msg.includes('API key not valid')
      ) {
        res.status(503).json({
          error:
            language === 'en'
              ? 'Please configure GEMINI_API_KEY in Settings > Secrets to run live Pramana AI hybrid verification.'
              : 'लाइव प्रमाण AI हाइब्रिड सत्यापन के लिए Settings > Secrets में GEMINI_API_KEY कॉन्फ़िगर होना आवश्यक है।',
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
          error:
            language === 'en'
              ? 'AI verification service is temporarily busy. Please try again in a few seconds.'
              : 'AI सत्यापन सेवा पर अभी अधिक लोड है। कृपया कुछ सेकंड बाद पुनः प्रयास करें।',
        });
        return;
      }
      res.status(500).json({
        error:
          language === 'en'
            ? 'Could not complete claim verification. Please try again.'
            : 'दावे का सत्यापन करने में अस्थायी समस्या आई। कृपया पुनः प्रयास करें।',
      });
    }
  });

  app.get('/api/cities', requireAuth, async (req, res) => {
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
        ].filter(
          (part, idx, arr) => Boolean(part) && part !== primaryName && arr.indexOf(part) === idx
        );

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
    console.log(
      `Apni Kundli server listening on http://0.0.0.0:${PORT} (${isDev ? 'dev' : 'production'})`
    );
  });
}

createServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
