import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { DatabaseSync } from 'node:sqlite';
import type {
  AstroGyaanItem,
  BirthDetails,
  SavedKundliProfile,
  SavedReportRecord,
  SiteConfig,
  SavedAiAnswer,
  AiExpertMode,
  AiQuestionCategory,
} from '../src/types/kundli.ts';

const dataDir = path.resolve(process.cwd(), 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = path.join(dataDir, 'apni-kundli.db');
const db = new DatabaseSync(dbPath);

db.exec(`
  PRAGMA journal_mode = WAL;
  CREATE TABLE IF NOT EXISTS profiles (
    id TEXT PRIMARY KEY,
    user_email TEXT NOT NULL DEFAULT '',
    name TEXT NOT NULL,
    relation TEXT DEFAULT 'Self',
    birth_date TEXT NOT NULL,
    birth_time TEXT NOT NULL,
    city_name TEXT NOT NULL,
    birth_details_json TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS reports (
    id TEXT PRIMARY KEY,
    user_email TEXT NOT NULL DEFAULT '',
    profile_id TEXT,
    report_type TEXT NOT NULL,
    title TEXT NOT NULL,
    summary TEXT NOT NULL,
    birth_details_json TEXT,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS site_config (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    config_version INTEGER NOT NULL DEFAULT 1,
    config_json TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS admin_credentials (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    salt TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    totp_secret TEXT DEFAULT '',
    totp_enabled INTEGER NOT NULL DEFAULT 0,
    claimed_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS users (
    email TEXT PRIMARY KEY,
    name TEXT DEFAULT '',
    mobile TEXT DEFAULT '',
    salt TEXT DEFAULT '',
    password_hash TEXT DEFAULT '',
    email_verified INTEGER DEFAULT 0,
    mobile_verified INTEGER DEFAULT 0,
    login_method TEXT DEFAULT 'email',
    login_history TEXT DEFAULT '[]',
    last_active TEXT DEFAULT '',
    account_status TEXT DEFAULT 'active',
    role TEXT NOT NULL DEFAULT 'NORMAL_USER',
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS otps (
    identifier TEXT PRIMARY KEY,
    code_hash TEXT NOT NULL DEFAULT '',
    code TEXT NOT NULL DEFAULT '',
    attempts INTEGER NOT NULL DEFAULT 0,
    expires_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS sessions (
    id TEXT PRIMARY KEY,
    token_hash TEXT NOT NULL UNIQUE,
    user_email TEXT NOT NULL,
    role TEXT NOT NULL,
    device_info TEXT DEFAULT '',
    ip TEXT DEFAULT '',
    created_at TEXT NOT NULL,
    last_seen TEXT NOT NULL,
    expires_at INTEGER NOT NULL,
    revoked INTEGER NOT NULL DEFAULT 0,
    last_reauth_at INTEGER NOT NULL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS login_attempts (
    attempt_key TEXT PRIMARY KEY,
    fail_count INTEGER NOT NULL DEFAULT 0,
    first_fail_at INTEGER NOT NULL,
    locked_until INTEGER NOT NULL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS admin_audit_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    timestamp TEXT NOT NULL,
    action TEXT NOT NULL,
    actor_email TEXT NOT NULL,
    ip TEXT NOT NULL,
    success INTEGER NOT NULL,
    details TEXT DEFAULT ''
  );

  CREATE TABLE IF NOT EXISTS security_alerts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    timestamp TEXT NOT NULL,
    severity TEXT NOT NULL,
    event_type TEXT NOT NULL,
    message TEXT NOT NULL,
    ip TEXT DEFAULT '',
    acknowledged INTEGER NOT NULL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS global_settings (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    maintenance_mode INTEGER NOT NULL DEFAULT 0,
    allow_registration INTEGER NOT NULL DEFAULT 1,
    require_manual_approval INTEGER NOT NULL DEFAULT 0,
    last_backup_at TEXT DEFAULT ''
  );

  CREATE TABLE IF NOT EXISTS ai_chat_messages (
    id TEXT PRIMARY KEY,
    user_email TEXT NOT NULL,
    kundli_id TEXT DEFAULT '',
    kundli_name TEXT DEFAULT '',
    role TEXT NOT NULL,
    content TEXT NOT NULL,
    expert_mode TEXT DEFAULT 'kundli',
    category TEXT DEFAULT 'general',
    parsed_sections_json TEXT DEFAULT '{}',
    follow_ups_json TEXT DEFAULT '[]',
    created_at TEXT NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_ai_chat_user ON ai_chat_messages(user_email, created_at);

  CREATE TABLE IF NOT EXISTS ai_saved_answers (
    id TEXT PRIMARY KEY,
    user_email TEXT NOT NULL,
    kundli_id TEXT DEFAULT '',
    kundli_name TEXT DEFAULT '',
    question TEXT NOT NULL,
    answer TEXT NOT NULL,
    category TEXT DEFAULT 'general',
    notes TEXT DEFAULT '',
    created_at TEXT NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_ai_saved_user ON ai_saved_answers(user_email, created_at);

  CREATE TABLE IF NOT EXISTS ai_daily_usage (
    user_date_key TEXT PRIMARY KEY,
    query_count INTEGER NOT NULL DEFAULT 0,
    last_query_at TEXT NOT NULL
  );
`);

// Safe column migrations for existing databases
const migrations = [
  "ALTER TABLE profiles ADD COLUMN user_email TEXT NOT NULL DEFAULT ''",
  "ALTER TABLE reports ADD COLUMN user_email TEXT NOT NULL DEFAULT ''",
  "ALTER TABLE users ADD COLUMN name TEXT DEFAULT ''",
  "ALTER TABLE users ADD COLUMN mobile TEXT DEFAULT ''",
  "ALTER TABLE users ADD COLUMN salt TEXT DEFAULT ''",
  "ALTER TABLE users ADD COLUMN password_hash TEXT DEFAULT ''",
  "ALTER TABLE users ADD COLUMN email_verified INTEGER DEFAULT 0",
  "ALTER TABLE users ADD COLUMN mobile_verified INTEGER DEFAULT 0",
  "ALTER TABLE users ADD COLUMN login_method TEXT DEFAULT 'email'",
  "ALTER TABLE users ADD COLUMN login_history TEXT DEFAULT '[]'",
  "ALTER TABLE users ADD COLUMN last_active TEXT DEFAULT ''",
  "ALTER TABLE users ADD COLUMN account_status TEXT DEFAULT 'active'",
  "ALTER TABLE admin_credentials ADD COLUMN totp_secret TEXT DEFAULT ''",
  "ALTER TABLE admin_credentials ADD COLUMN totp_enabled INTEGER NOT NULL DEFAULT 0",
  "ALTER TABLE otps ADD COLUMN code_hash TEXT NOT NULL DEFAULT ''",
  "ALTER TABLE otps ADD COLUMN attempts INTEGER NOT NULL DEFAULT 0",
];
for (const sql of migrations) {
  try {
    db.exec(sql);
  } catch {
    // Column already exists
  }
}

try {
  db.prepare(`
    INSERT OR IGNORE INTO global_settings (id, maintenance_mode, allow_registration, require_manual_approval, last_backup_at)
    VALUES (1, 0, 1, 0, '')
  `).run();
} catch {
  // ignore
}

export function getOwnerEmail(): string {
  return process.env.OWNER_EMAIL?.trim().toLowerCase() || 'adityatripathi377@gmail.com';
}

// Enforce exclusive owner authority on boot:
// 1. Owner always holds SUPER_ADMIN and active status.
// 2. No other account in the database may retain SUPER_ADMIN.
try {
  const ownerEmail = getOwnerEmail();
  db.prepare(`
    INSERT INTO users (email, name, role, email_verified, mobile_verified, account_status, created_at)
    VALUES (?, 'Application Owner', 'SUPER_ADMIN', 1, 1, 'active', datetime('now'))
    ON CONFLICT(email) DO UPDATE SET role = 'SUPER_ADMIN', account_status = 'active'
  `).run(ownerEmail);
  db.prepare(`
    UPDATE users SET role = 'NORMAL_USER' WHERE LOWER(email) != ? AND role != 'NORMAL_USER'
  `).run(ownerEmail);
} catch {
  // ignore
}

export type UserRole = 'SUPER_ADMIN' | 'NORMAL_USER';
export type AccountStatus = 'pending' | 'active' | 'suspended' | 'blocked';

export function getUserRole(email: string): UserRole {
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail) return 'NORMAL_USER';
  return cleanEmail === getOwnerEmail() ? 'SUPER_ADMIN' : 'NORMAL_USER';
}

export function getUserAccountStatus(email: string): AccountStatus {
  const cleanEmail = email.trim().toLowerCase();
  if (cleanEmail === getOwnerEmail()) return 'active';
  const row = db
    .prepare('SELECT account_status FROM users WHERE email = ?')
    .get(cleanEmail) as { account_status: string } | undefined;
  if (!row) return 'active';
  const st = row.account_status;
  if (st === 'pending' || st === 'suspended' || st === 'blocked' || st === 'active') {
    return st;
  }
  return 'active';
}

export interface DetailedUserRecord {
  email: string;
  name: string;
  mobile: string;
  emailVerified: boolean;
  mobileVerified: boolean;
  loginMethod: string;
  loginHistory: string[];
  lastActive: string;
  accountStatus: AccountStatus;
  role: UserRole;
  isOwner: boolean;
  createdAt: string;
}

export function registerDetailedUser(data: {
  name: string;
  email: string;
  mobile?: string;
  password?: string;
  loginMethod?: string;
  emailVerified?: boolean;
  mobileVerified?: boolean;
}):
  | { ok: true; email: string; role: UserRole; accountStatus: AccountStatus }
  | { ok: false; code: 'OWNER_RESERVED' | 'ALREADY_EXISTS' | 'REGISTRATION_PAUSED' | 'INVALID_INPUT' } {
  const cleanEmail = data.email.trim().toLowerCase();
  const cleanName = data.name.trim().slice(0, 80);
  const cleanMobile = (data.mobile || '').replace(/\D/g, '').slice(-10);
  const loginMethod = data.loginMethod || 'email';

  if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return { ok: false, code: 'INVALID_INPUT' };
  }

  if (cleanEmail === getOwnerEmail()) {
    return { ok: false, code: 'OWNER_RESERVED' };
  }

  const globals = getGlobalSettings();
  if (!globals.allowRegistration) {
    return { ok: false, code: 'REGISTRATION_PAUSED' };
  }

  const existing = db.prepare('SELECT email FROM users WHERE email = ?').get(cleanEmail) as
    | { email: string }
    | undefined;
  if (existing) {
    return { ok: false, code: 'ALREADY_EXISTS' };
  }

  let salt = '';
  let passwordHash = '';
  if (data.password) {
    salt = crypto.randomBytes(16).toString('hex');
    passwordHash = crypto.scryptSync(data.password, salt, 64).toString('hex');
  }

  const emailVerified = data.emailVerified ? 1 : 0;
  const mobileVerified = data.mobileVerified ? 1 : 0;
  const accountStatus: AccountStatus = globals.requireManualApproval ? 'pending' : 'active';
  const now = new Date().toISOString();

  db.prepare(`
    INSERT INTO users (
      email, name, mobile, salt, password_hash, email_verified, mobile_verified,
      login_method, login_history, last_active, account_status, role, created_at
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'NORMAL_USER', ?)
  `).run(
    cleanEmail,
    cleanName || cleanEmail.split('@')[0],
    cleanMobile,
    salt,
    passwordHash,
    emailVerified,
    mobileVerified,
    loginMethod,
    JSON.stringify([{ time: now, method: loginMethod }]),
    now,
    accountStatus,
    now
  );

  return { ok: true, email: cleanEmail, role: 'NORMAL_USER', accountStatus };
}

export function verifyUserCredentials(
  email: string,
  password: string
):
  | {
      ok: true;
      user: { email: string; name: string; mobile: string; role: UserRole; accountStatus: AccountStatus };
    }
  | {
      ok: false;
      reason: 'invalid' | 'pending' | 'suspended' | 'blocked' | 'unconfigured';
    } {
  const cleanEmail = email.trim().toLowerCase();
  const cleanPass = password.trim();
  if (!cleanEmail || !cleanPass) {
    return { ok: false, reason: 'invalid' };
  }

  if (cleanEmail === getOwnerEmail()) {
    const status = getAdminAuthStatus();
    if (!status.configured) {
      return { ok: false, reason: 'unconfigured' };
    }
    if (!verifyAdminPasscode(cleanPass)) {
      return { ok: false, reason: 'invalid' };
    }
    const ownerRow = db
      .prepare('SELECT name, mobile FROM users WHERE email = ?')
      .get(cleanEmail) as { name?: string; mobile?: string } | undefined;
    return {
      ok: true,
      user: {
        email: cleanEmail,
        name: ownerRow?.name || 'Application Owner',
        mobile: ownerRow?.mobile || '',
        role: 'SUPER_ADMIN',
        accountStatus: 'active',
      },
    };
  }

  const row = db
    .prepare(
      'SELECT email, name, mobile, salt, password_hash, account_status FROM users WHERE email = ?'
    )
    .get(cleanEmail) as
    | {
        email: string;
        name: string;
        mobile: string;
        salt: string;
        password_hash: string;
        account_status: string;
      }
    | undefined;

  if (!row || !row.salt || !row.password_hash) {
    return { ok: false, reason: 'invalid' };
  }

  try {
    const derived = crypto.scryptSync(cleanPass, row.salt, 64);
    const stored = Buffer.from(row.password_hash, 'hex');
    if (derived.length !== stored.length || !crypto.timingSafeEqual(derived, stored)) {
      return { ok: false, reason: 'invalid' };
    }
  } catch {
    return { ok: false, reason: 'invalid' };
  }

  const acctStatus = getUserAccountStatus(cleanEmail);
  if (acctStatus === 'pending' || acctStatus === 'suspended' || acctStatus === 'blocked') {
    return { ok: false, reason: acctStatus };
  }

  return {
    ok: true,
    user: {
      email: row.email,
      name: row.name || row.email.split('@')[0],
      mobile: row.mobile || '',
      role: 'NORMAL_USER',
      accountStatus: 'active',
    },
  };
}

export function findUserByEmail(email: string): {
  email: string;
  name: string;
  mobile: string;
  role: UserRole;
  accountStatus: AccountStatus;
  emailVerified: boolean;
  mobileVerified: boolean;
} | null {
  const cleanEmail = email.trim().toLowerCase();
  const row = db
    .prepare(
      'SELECT email, name, mobile, account_status, email_verified, mobile_verified FROM users WHERE email = ?'
    )
    .get(cleanEmail) as
    | {
        email: string;
        name: string | null;
        mobile: string | null;
        account_status: string | null;
        email_verified: number;
        mobile_verified: number;
      }
    | undefined;
  if (!row) return null;
  const role = getUserRole(row.email);
  return {
    email: row.email,
    name: row.name || row.email.split('@')[0],
    mobile: row.mobile || '',
    role,
    accountStatus: role === 'SUPER_ADMIN' ? 'active' : getUserAccountStatus(row.email),
    emailVerified: Boolean(row.email_verified),
    mobileVerified: Boolean(row.mobile_verified),
  };
}

export function findUserByMobile(mobile: string): {
  email: string;
  name: string;
  mobile: string;
  role: UserRole;
  accountStatus: AccountStatus;
} | null {
  const digits = mobile.replace(/\D/g, '').slice(-10);
  if (!digits || digits.length < 10) return null;
  const row = db
    .prepare('SELECT email, name, mobile FROM users WHERE mobile = ? LIMIT 1')
    .get(digits) as { email: string; name: string | null; mobile: string | null } | undefined;
  if (!row) return null;
  const role = getUserRole(row.email);
  return {
    email: row.email,
    name: row.name || row.email.split('@')[0],
    mobile: row.mobile || digits,
    role,
    accountStatus: role === 'SUPER_ADMIN' ? 'active' : getUserAccountStatus(row.email),
  };
}

export function updateUserOwnProfile(
  email: string,
  updates: { name?: string; mobile?: string }
): { name: string; mobile: string } | null {
  const cleanEmail = email.trim().toLowerCase();
  const existing = db.prepare('SELECT name, mobile FROM users WHERE email = ?').get(cleanEmail) as
    | { name: string | null; mobile: string | null }
    | undefined;
  if (!existing) return null;

  const nextName =
    typeof updates.name === 'string' && updates.name.trim()
      ? updates.name.trim().slice(0, 80)
      : existing.name || '';
  const nextMobile =
    typeof updates.mobile === 'string'
      ? updates.mobile.replace(/\D/g, '').slice(-10)
      : existing.mobile || '';

  db.prepare('UPDATE users SET name = ?, mobile = ? WHERE email = ?').run(
    nextName,
    nextMobile,
    cleanEmail
  );
  return { name: nextName, mobile: nextMobile };
}

export function recordUserLogin(email: string, method: string): void {
  const cleanEmail = email.trim().toLowerCase();
  const now = new Date().toISOString();
  const row = db
    .prepare('SELECT login_history FROM users WHERE email = ?')
    .get(cleanEmail) as { login_history: string } | undefined;
  let history: { time: string; method: string }[] = [];
  try {
    history = JSON.parse(row?.login_history || '[]');
  } catch {
    history = [];
  }
  history.unshift({ time: now, method });
  if (history.length > 25) history.pop();

  db.prepare(
    'UPDATE users SET last_active = ?, login_history = ?, login_method = ? WHERE email = ?'
  ).run(now, JSON.stringify(history), method, cleanEmail);
}

export function generateAndStoreOtp(identifier: string): string {
  const cleanId = identifier.trim().toLowerCase();
  const code = crypto.randomInt(100000, 1000000).toString();
  const codeHash = crypto.createHash('sha256').update(`${cleanId}:${code}`).digest('hex');
  const expiresAt = Date.now() + 10 * 60 * 1000;
  db.prepare(`
    INSERT INTO otps (identifier, code_hash, code, attempts, expires_at)
    VALUES (?, ?, '', 0, ?)
    ON CONFLICT(identifier) DO UPDATE SET
      code_hash = excluded.code_hash,
      code = '',
      attempts = 0,
      expires_at = excluded.expires_at
  `).run(cleanId, codeHash, expiresAt);
  return code;
}

export function verifyStoredOtp(identifier: string, code: string): boolean {
  const cleanId = identifier.trim().toLowerCase();
  const cleanCode = code.trim();
  if (!cleanId || !/^\d{6}$/.test(cleanCode)) return false;

  const row = db
    .prepare('SELECT code_hash, attempts, expires_at FROM otps WHERE identifier = ?')
    .get(cleanId) as
    | { code_hash: string; attempts: number; expires_at: number }
    | undefined;

  if (!row || !row.code_hash) return false;
  if (Date.now() > row.expires_at || row.attempts >= 5) {
    db.prepare('DELETE FROM otps WHERE identifier = ?').run(cleanId);
    return false;
  }

  const candidateHash = crypto.createHash('sha256').update(`${cleanId}:${cleanCode}`).digest('hex');
  const a = Buffer.from(candidateHash, 'utf8');
  const b = Buffer.from(row.code_hash, 'utf8');
  if (a.length === b.length && crypto.timingSafeEqual(a, b)) {
    db.prepare('DELETE FROM otps WHERE identifier = ?').run(cleanId);
    return true;
  }

  db.prepare('UPDATE otps SET attempts = attempts + 1 WHERE identifier = ?').run(cleanId);
  return false;
}

export function listAllUsersDetailed(): DetailedUserRecord[] {
  const ownerEmail = getOwnerEmail();
  const stmt = db.prepare(`
    SELECT email, name, mobile, email_verified, mobile_verified, login_method, login_history, last_active, account_status, role, created_at
    FROM users ORDER BY CASE WHEN LOWER(email) = ? THEN 0 ELSE 1 END, created_at DESC
  `);
  const rows = stmt.all(ownerEmail) as {
    email: string;
    name: string | null;
    mobile: string | null;
    email_verified: number;
    mobile_verified: number;
    login_method: string | null;
    login_history: string | null;
    last_active: string | null;
    account_status: string | null;
    role: string;
    created_at: string;
  }[];

  return rows.map((r) => {
    let hist: string[] = [];
    try {
      const parsed = JSON.parse(r.login_history || '[]');
      hist = Array.isArray(parsed) ? parsed.map((h: { time?: string; method?: string }) => `${h.time} (${h.method})`) : [];
    } catch {
      hist = [];
    }
    const isOwner = r.email.toLowerCase() === ownerEmail;
    const statusRaw = r.account_status || 'active';
    const accountStatus: AccountStatus =
      statusRaw === 'pending' || statusRaw === 'suspended' || statusRaw === 'blocked'
        ? statusRaw
        : 'active';
    return {
      email: r.email,
      name: r.name || r.email.split('@')[0],
      mobile: r.mobile || '-',
      emailVerified: Boolean(r.email_verified),
      mobileVerified: Boolean(r.mobile_verified),
      loginMethod: r.login_method || 'email',
      loginHistory: hist,
      lastActive: r.last_active || r.created_at,
      accountStatus: isOwner ? 'active' : accountStatus,
      role: isOwner ? 'SUPER_ADMIN' : 'NORMAL_USER',
      isOwner,
      createdAt: r.created_at,
    };
  });
}

export function updateUserAccountStatus(
  email: string,
  status: AccountStatus
): { ok: true } | { ok: false; error: string } {
  const cleanEmail = email.trim().toLowerCase();
  if (cleanEmail === getOwnerEmail()) {
    return { ok: false, error: 'Owner account status is permanently active and immutable.' };
  }
  const info = db
    .prepare('UPDATE users SET account_status = ? WHERE email = ?')
    .run(status, cleanEmail);
  if (info.changes === 0) {
    return { ok: false, error: 'User not found.' };
  }
  if (status === 'suspended' || status === 'blocked') {
    revokeAllUserSessions(cleanEmail);
  }
  return { ok: true };
}

export function deleteNormalUser(email: string): { ok: true } | { ok: false; error: string } {
  const cleanEmail = email.trim().toLowerCase();
  if (cleanEmail === getOwnerEmail()) {
    return { ok: false, error: 'Owner account cannot be deleted.' };
  }
  revokeAllUserSessions(cleanEmail);
  db.prepare('DELETE FROM profiles WHERE user_email = ?').run(cleanEmail);
  db.prepare('DELETE FROM reports WHERE user_email = ?').run(cleanEmail);
  const info = db.prepare('DELETE FROM users WHERE email = ?').run(cleanEmail);
  if (info.changes === 0) {
    return { ok: false, error: 'User not found.' };
  }
  return { ok: true };
}

export function updateUserPassword(email: string, newPass: string): boolean {
  const cleanEmail = email.trim().toLowerCase();
  const cleanPass = newPass.trim();
  if (cleanPass.length < 6) return false;
  if (cleanEmail === getOwnerEmail()) {
    // Owner password cannot be reset via public forgot-password endpoint
    return false;
  }
  const salt = crypto.randomBytes(16).toString('hex');
  const passwordHash = crypto.scryptSync(cleanPass, salt, 64).toString('hex');
  const info = db
    .prepare('UPDATE users SET salt = ?, password_hash = ? WHERE email = ?')
    .run(salt, passwordHash, cleanEmail);
  if (info.changes > 0) {
    revokeAllUserSessions(cleanEmail);
  }
  return info.changes > 0;
}

export function verifyUserEmailStatus(email: string): void {
  const cleanEmail = email.trim().toLowerCase();
  db.prepare('UPDATE users SET email_verified = 1 WHERE email = ?').run(cleanEmail);
}

export function verifyUserMobileStatus(identifier: string): void {
  const clean = identifier.trim().toLowerCase();
  const digits = identifier.replace(/\D/g, '').slice(-10);
  db.prepare('UPDATE users SET mobile_verified = 1 WHERE email = ? OR mobile = ?').run(
    clean,
    digits || clean
  );
}

// ============================================================
// SERVER-SIDE SESSIONS, REVOCATION & RATE LIMITING
// ============================================================

export interface SessionRecord {
  id: string;
  userEmail: string;
  role: UserRole;
  deviceInfo: string;
  ip: string;
  createdAt: string;
  lastSeen: string;
  expiresAt: number;
  revoked: boolean;
  lastReauthAt: number;
}

export function createSession(params: {
  userEmail: string;
  role: UserRole;
  deviceInfo: string;
  ip: string;
  ttlMs: number;
  reauthenticated?: boolean;
}): { sessionId: string; rawToken: string; expiresAt: number } {
  const sessionId = `sess_${crypto.randomBytes(12).toString('hex')}`;
  const rawToken = `${sessionId}.${crypto.randomBytes(24).toString('hex')}`;
  const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
  const nowIso = new Date().toISOString();
  const nowMs = Date.now();
  const expiresAt = nowMs + params.ttlMs;
  const lastReauthAt = params.reauthenticated ? nowMs : 0;

  db.prepare(`
    INSERT INTO sessions (id, token_hash, user_email, role, device_info, ip, created_at, last_seen, expires_at, revoked, last_reauth_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?)
  `).run(
    sessionId,
    tokenHash,
    params.userEmail.trim().toLowerCase(),
    params.role,
    params.deviceInfo.slice(0, 180),
    params.ip.slice(0, 64),
    nowIso,
    nowIso,
    expiresAt,
    lastReauthAt
  );

  return { sessionId, rawToken, expiresAt };
}

export function getActiveSessionByToken(rawToken: string): SessionRecord | null {
  if (!rawToken) return null;
  const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
  const row = db
    .prepare(
      'SELECT id, user_email, role, device_info, ip, created_at, last_seen, expires_at, revoked, last_reauth_at FROM sessions WHERE token_hash = ?'
    )
    .get(tokenHash) as
    | {
        id: string;
        user_email: string;
        role: string;
        device_info: string;
        ip: string;
        created_at: string;
        last_seen: string;
        expires_at: number;
        revoked: number;
        last_reauth_at: number;
      }
    | undefined;

  if (!row || row.revoked !== 0 || row.expires_at <= Date.now()) {
    return null;
  }

  const email = row.user_email.trim().toLowerCase();
  const role = getUserRole(email);
  if (role === 'NORMAL_USER' && getUserAccountStatus(email) !== 'active') {
    return null;
  }

  // Update last_seen and slide persistent sessions forward to 365 days
  const nowMs = Date.now();
  const oneYearMs = 365 * 24 * 60 * 60 * 1000;
  const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
  const renewThresholdMs = 350 * 24 * 60 * 60 * 1000;
  let effectiveExpiresAt = row.expires_at;
  if (row.expires_at - nowMs > sevenDaysMs && row.expires_at - nowMs < renewThresholdMs) {
    effectiveExpiresAt = nowMs + oneYearMs;
  }

  try {
    if (effectiveExpiresAt !== row.expires_at) {
      db.prepare('UPDATE sessions SET last_seen = ?, expires_at = ? WHERE id = ?').run(
        new Date(nowMs).toISOString(),
        effectiveExpiresAt,
        row.id
      );
    } else {
      db.prepare('UPDATE sessions SET last_seen = ? WHERE id = ?').run(
        new Date(nowMs).toISOString(),
        row.id
      );
    }
  } catch {
    // ignore
  }

  return {
    id: row.id,
    userEmail: email,
    role,
    deviceInfo: row.device_info || 'Unknown Device',
    ip: row.ip || 'unknown',
    createdAt: row.created_at,
    lastSeen: row.last_seen,
    expiresAt: effectiveExpiresAt,
    revoked: false,
    lastReauthAt: row.last_reauth_at || 0,
  };
}

export function touchSessionReauth(sessionId: string): void {
  db.prepare('UPDATE sessions SET last_reauth_at = ? WHERE id = ?').run(Date.now(), sessionId);
}

export function revokeSessionById(sessionId: string, scopedEmail?: string): boolean {
  if (scopedEmail) {
    const info = db
      .prepare('UPDATE sessions SET revoked = 1 WHERE id = ? AND user_email = ?')
      .run(sessionId, scopedEmail.trim().toLowerCase());
    return info.changes > 0;
  }
  const info = db.prepare('UPDATE sessions SET revoked = 1 WHERE id = ?').run(sessionId);
  return info.changes > 0;
}

export function revokeAllUserSessions(email: string, exceptSessionId?: string): number {
  const clean = email.trim().toLowerCase();
  if (exceptSessionId) {
    const info = db
      .prepare('UPDATE sessions SET revoked = 1 WHERE user_email = ? AND id != ? AND revoked = 0')
      .run(clean, exceptSessionId);
    return Number(info.changes);
  }
  const info = db
    .prepare('UPDATE sessions SET revoked = 1 WHERE user_email = ? AND revoked = 0')
    .run(clean);
  return Number(info.changes);
}

export function revokeAllPlatformSessionsExcept(exceptSessionId: string): number {
  const info = db
    .prepare('UPDATE sessions SET revoked = 1 WHERE id != ? AND revoked = 0')
    .run(exceptSessionId);
  return Number(info.changes);
}

export function listSessions(scopedEmail?: string): SessionRecord[] {
  const now = Date.now();
  const rows = (
    scopedEmail
      ? db
          .prepare(
            'SELECT id, user_email, role, device_info, ip, created_at, last_seen, expires_at, revoked, last_reauth_at FROM sessions WHERE user_email = ? AND revoked = 0 AND expires_at > ? ORDER BY last_seen DESC LIMIT 50'
          )
          .all(scopedEmail.trim().toLowerCase(), now)
      : db
          .prepare(
            'SELECT id, user_email, role, device_info, ip, created_at, last_seen, expires_at, revoked, last_reauth_at FROM sessions WHERE revoked = 0 AND expires_at > ? ORDER BY last_seen DESC LIMIT 100'
          )
          .all(now)
  ) as {
    id: string;
    user_email: string;
    role: string;
    device_info: string;
    ip: string;
    created_at: string;
    last_seen: string;
    expires_at: number;
    revoked: number;
    last_reauth_at: number;
  }[];

  return rows.map((r) => ({
    id: r.id,
    userEmail: r.user_email,
    role: getUserRole(r.user_email),
    deviceInfo: r.device_info || 'Browser',
    ip: r.ip || 'unknown',
    createdAt: r.created_at,
    lastSeen: r.last_seen,
    expiresAt: r.expires_at,
    revoked: Boolean(r.revoked),
    lastReauthAt: r.last_reauth_at || 0,
  }));
}

const RATE_WINDOW_MS = 15 * 60 * 1000;
const LOCKOUT_MS = 15 * 60 * 1000;
const MAX_FAILED_ATTEMPTS = 5;

export function checkLoginRateLimit(key: string): { allowed: boolean; retryAfterSec: number } {
  const row = db
    .prepare('SELECT fail_count, first_fail_at, locked_until FROM login_attempts WHERE attempt_key = ?')
    .get(key) as { fail_count: number; first_fail_at: number; locked_until: number } | undefined;

  if (!row) return { allowed: true, retryAfterSec: 0 };
  const now = Date.now();
  if (row.locked_until > now) {
    return { allowed: false, retryAfterSec: Math.ceil((row.locked_until - now) / 1000) };
  }
  if (now - row.first_fail_at > RATE_WINDOW_MS) {
    db.prepare('DELETE FROM login_attempts WHERE attempt_key = ?').run(key);
    return { allowed: true, retryAfterSec: 0 };
  }
  return { allowed: true, retryAfterSec: 0 };
}

export function recordFailedLoginAttempt(key: string, ip: string, identifier: string): boolean {
  const now = Date.now();
  const row = db
    .prepare('SELECT fail_count, first_fail_at FROM login_attempts WHERE attempt_key = ?')
    .get(key) as { fail_count: number; first_fail_at: number } | undefined;

  let nextCount = 1;
  let firstFailAt = now;
  if (row && now - row.first_fail_at <= RATE_WINDOW_MS) {
    nextCount = row.fail_count + 1;
    firstFailAt = row.first_fail_at;
  }

  const lockedUntil = nextCount >= MAX_FAILED_ATTEMPTS ? now + LOCKOUT_MS : 0;
  db.prepare(`
    INSERT INTO login_attempts (attempt_key, fail_count, first_fail_at, locked_until)
    VALUES (?, ?, ?, ?)
    ON CONFLICT(attempt_key) DO UPDATE SET
      fail_count = excluded.fail_count,
      first_fail_at = excluded.first_fail_at,
      locked_until = excluded.locked_until
  `).run(key, nextCount, firstFailAt, lockedUntil);

  if (lockedUntil > 0) {
    createSecurityAlert(
      'high',
      'ACCOUNT_LOCKOUT',
      `Repeated failed login attempts locked identifier "${identifier.slice(0, 60)}" for 15 minutes.`,
      ip
    );
    return true;
  }
  return false;
}

export function clearLoginAttempts(key: string): void {
  db.prepare('DELETE FROM login_attempts WHERE attempt_key = ?').run(key);
}

// ============================================================
// PERSISTENT AUDIT LOGS & SECURITY ALERTS
// ============================================================

export interface AuditLogEntry {
  id: number;
  timestamp: string;
  action: string;
  email: string;
  ip: string;
  success: boolean;
  details: string;
}

export function appendAuditLog(
  action: string,
  actorEmail: string,
  ip: string,
  success: boolean,
  details = ''
): void {
  try {
    db.prepare(`
      INSERT INTO admin_audit_logs (timestamp, action, actor_email, ip, success, details)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(
      new Date().toISOString(),
      action.slice(0, 120),
      actorEmail.slice(0, 120),
      ip.slice(0, 64),
      success ? 1 : 0,
      details.slice(0, 300)
    );
  } catch {
    // ignore
  }
}

export function listAuditLogs(limit = 150): AuditLogEntry[] {
  const rows = db
    .prepare(
      'SELECT id, timestamp, action, actor_email, ip, success, details FROM admin_audit_logs ORDER BY id DESC LIMIT ?'
    )
    .all(limit) as {
    id: number;
    timestamp: string;
    action: string;
    actor_email: string;
    ip: string;
    success: number;
    details: string;
  }[];

  return rows.map((r) => ({
    id: r.id,
    timestamp: r.timestamp,
    action: r.action,
    email: r.actor_email,
    ip: r.ip,
    success: Boolean(r.success),
    details: r.details || '',
  }));
}

export interface SecurityAlertRecord {
  id: number;
  timestamp: string;
  severity: 'info' | 'warning' | 'high';
  eventType: string;
  message: string;
  ip: string;
  acknowledged: boolean;
}

export function createSecurityAlert(
  severity: 'info' | 'warning' | 'high',
  eventType: string,
  message: string,
  ip = ''
): void {
  try {
    db.prepare(`
      INSERT INTO security_alerts (timestamp, severity, event_type, message, ip, acknowledged)
      VALUES (?, ?, ?, ?, ?, 0)
    `).run(new Date().toISOString(), severity, eventType.slice(0, 60), message.slice(0, 300), ip.slice(0, 64));
  } catch {
    // ignore
  }
}

export function listSecurityAlerts(limit = 80): SecurityAlertRecord[] {
  const rows = db
    .prepare(
      'SELECT id, timestamp, severity, event_type, message, ip, acknowledged FROM security_alerts ORDER BY id DESC LIMIT ?'
    )
    .all(limit) as {
    id: number;
    timestamp: string;
    severity: string;
    event_type: string;
    message: string;
    ip: string;
    acknowledged: number;
  }[];

  return rows.map((r) => ({
    id: r.id,
    timestamp: r.timestamp,
    severity: (r.severity === 'high' || r.severity === 'warning' ? r.severity : 'info') as
      | 'info'
      | 'warning'
      | 'high',
    eventType: r.event_type,
    message: r.message,
    ip: r.ip || 'unknown',
    acknowledged: Boolean(r.acknowledged),
  }));
}

export function acknowledgeSecurityAlert(id?: number): void {
  if (typeof id === 'number' && Number.isInteger(id)) {
    db.prepare('UPDATE security_alerts SET acknowledged = 1 WHERE id = ?').run(id);
  } else {
    db.prepare('UPDATE security_alerts SET acknowledged = 1').run();
  }
}

// ============================================================
// GLOBAL ACCESS SETTINGS & DB METRICS
// ============================================================

export interface GlobalAccessSettings {
  maintenanceMode: boolean;
  allowRegistration: boolean;
  requireManualApproval: boolean;
  lastBackupAt: string;
}

export function getGlobalSettings(): GlobalAccessSettings {
  const row = db
    .prepare(
      'SELECT maintenance_mode, allow_registration, require_manual_approval, last_backup_at FROM global_settings WHERE id = 1'
    )
    .get() as
    | {
        maintenance_mode: number;
        allow_registration: number;
        require_manual_approval: number;
        last_backup_at: string;
      }
    | undefined;
  return {
    maintenanceMode: Boolean(row?.maintenance_mode),
    allowRegistration: row ? Boolean(row.allow_registration) : true,
    requireManualApproval: Boolean(row?.require_manual_approval),
    lastBackupAt: row?.last_backup_at || '',
  };
}

export function updateGlobalSettings(patch: Partial<GlobalAccessSettings>): GlobalAccessSettings {
  const curr = getGlobalSettings();
  const next: GlobalAccessSettings = {
    maintenanceMode:
      typeof patch.maintenanceMode === 'boolean' ? patch.maintenanceMode : curr.maintenanceMode,
    allowRegistration:
      typeof patch.allowRegistration === 'boolean' ? patch.allowRegistration : curr.allowRegistration,
    requireManualApproval:
      typeof patch.requireManualApproval === 'boolean'
        ? patch.requireManualApproval
        : curr.requireManualApproval,
    lastBackupAt:
      typeof patch.lastBackupAt === 'string' ? patch.lastBackupAt : curr.lastBackupAt,
  };
  db.prepare(`
    UPDATE global_settings
    SET maintenance_mode = ?, allow_registration = ?, require_manual_approval = ?, last_backup_at = ?
    WHERE id = 1
  `).run(
    next.maintenanceMode ? 1 : 0,
    next.allowRegistration ? 1 : 0,
    next.requireManualApproval ? 1 : 0,
    next.lastBackupAt
  );
  return next;
}

export function markBackupCompleted(): string {
  const now = new Date().toISOString();
  db.prepare('UPDATE global_settings SET last_backup_at = ? WHERE id = 1').run(now);
  return now;
}

export function getSecurityCenterMetrics() {
  const usersRow = db
    .prepare(`
      SELECT
        COUNT(*) AS total,
        SUM(CASE WHEN email_verified = 1 THEN 1 ELSE 0 END) AS verified,
        SUM(CASE WHEN account_status = 'pending' THEN 1 ELSE 0 END) AS pending,
        SUM(CASE WHEN account_status = 'active' THEN 1 ELSE 0 END) AS active,
        SUM(CASE WHEN account_status IN ('suspended', 'blocked') THEN 1 ELSE 0 END) AS restricted
      FROM users
    `)
    .get() as {
    total: number;
    verified: number;
    pending: number;
    active: number;
    restricted: number;
  };
  const activeSessionsRow = db
    .prepare('SELECT COUNT(*) AS cnt FROM sessions WHERE revoked = 0 AND expires_at > ?')
    .get(Date.now()) as { cnt: number };
  const alertsRow = db
    .prepare('SELECT COUNT(*) AS cnt FROM security_alerts WHERE acknowledged = 0')
    .get() as { cnt: number };
  const profilesRow = db.prepare('SELECT COUNT(*) AS cnt FROM profiles').get() as { cnt: number };
  const reportsRow = db.prepare('SELECT COUNT(*) AS cnt FROM reports').get() as { cnt: number };
  const globals = getGlobalSettings();

  let dbSizeBytes = 0;
  try {
    dbSizeBytes = fs.statSync(dbPath).size;
  } catch {
    dbSizeBytes = 0;
  }

  return {
    totalUsers: Number(usersRow?.total || 0),
    verifiedUsers: Number(usersRow?.verified || 0),
    pendingApprovals: Number(usersRow?.pending || 0),
    activeUsers: Number(usersRow?.active || 0),
    restrictedUsers: Number(usersRow?.restricted || 0),
    activeSessions: Number(activeSessionsRow?.cnt || 0),
    unacknowledgedAlerts: Number(alertsRow?.cnt || 0),
    savedProfilesCount: Number(profilesRow?.cnt || 0),
    savedReportsCount: Number(reportsRow?.cnt || 0),
    dbSizeBytes,
    lastBackupAt: globals.lastBackupAt,
  };
}

// ============================================================
// USER-SCOPED PROFILES & REPORTS (STRICT DATA ISOLATION)
// ============================================================

export function listSavedProfiles(userEmail: string): SavedKundliProfile[] {
  const cleanEmail = userEmail.trim().toLowerCase();
  if (!cleanEmail) return [];
  const stmt = db.prepare(
    'SELECT id, relation, birth_details_json, created_at FROM profiles WHERE user_email = ? ORDER BY created_at DESC LIMIT 60'
  );
  const rows = stmt.all(cleanEmail) as {
    id: string;
    relation: string | null;
    birth_details_json: string;
    created_at: string;
  }[];

  const out: SavedKundliProfile[] = [];
  for (const r of rows) {
    try {
      const birthDetails = JSON.parse(r.birth_details_json) as BirthDetails;
      out.push({
        id: r.id,
        relation: r.relation ?? birthDetails.relation ?? 'Self',
        createdAt: r.created_at,
        birthDetails,
      });
    } catch {
      // Skip malformed row safely
    }
  }
  return out;
}

export function upsertSavedProfile(
  details: BirthDetails,
  userEmail: string,
  explicitId?: string
): { ok: true; profile: SavedKundliProfile } | { ok: false; error: string } {
  const cleanEmail = userEmail.trim().toLowerCase();
  if (!cleanEmail) return { ok: false, error: 'Authentication required.' };

  const normalizedName = details.name.trim().slice(0, 80);
  const relation = (details.relation || 'Self').trim().slice(0, 40);
  const cleanDetails: BirthDetails = {
    ...details,
    name: normalizedName,
    relation,
  };

  if (explicitId) {
    const ownerRow = db
      .prepare('SELECT user_email FROM profiles WHERE id = ?')
      .get(explicitId) as { user_email: string } | undefined;
    if (ownerRow && ownerRow.user_email !== cleanEmail) {
      return { ok: false, error: 'Forbidden: cannot modify another user profile.' };
    }
  }

  const existingStmt = db.prepare(
    'SELECT id FROM profiles WHERE user_email = ? AND LOWER(name) = LOWER(?) AND birth_date = ? AND birth_time = ? AND city_name = ? LIMIT 1'
  );
  const existing = existingStmt.get(
    cleanEmail,
    normalizedName,
    cleanDetails.date,
    cleanDetails.time,
    cleanDetails.city.nameEn
  ) as { id: string } | undefined;

  const id =
    explicitId ||
    existing?.id ||
    `kundli-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
  const createdAt = new Date().toISOString();

  db.prepare(`
    INSERT INTO profiles (id, user_email, name, relation, birth_date, birth_time, city_name, birth_details_json, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      name = excluded.name,
      relation = excluded.relation,
      birth_date = excluded.birth_date,
      birth_time = excluded.birth_time,
      city_name = excluded.city_name,
      birth_details_json = excluded.birth_details_json,
      created_at = excluded.created_at
    WHERE profiles.user_email = excluded.user_email
  `).run(
    id,
    cleanEmail,
    normalizedName,
    relation,
    cleanDetails.date,
    cleanDetails.time,
    cleanDetails.city.nameEn,
    JSON.stringify(cleanDetails),
    createdAt
  );

  return {
    ok: true,
    profile: {
      id,
      relation,
      createdAt,
      birthDetails: cleanDetails,
    },
  };
}

export function removeSavedProfile(id: string, userEmail: string): boolean {
  const cleanEmail = userEmail.trim().toLowerCase();
  const stmt = db.prepare('DELETE FROM profiles WHERE id = ? AND user_email = ?');
  const info = stmt.run(id, cleanEmail);
  return info.changes > 0;
}

export function listSavedReports(userEmail: string): SavedReportRecord[] {
  const cleanEmail = userEmail.trim().toLowerCase();
  if (!cleanEmail) return [];
  const stmt = db.prepare(
    'SELECT id, profile_id, report_type, title, summary, birth_details_json, created_at FROM reports WHERE user_email = ? ORDER BY created_at DESC LIMIT 40'
  );
  const rows = stmt.all(cleanEmail) as {
    id: string;
    profile_id: string | null;
    report_type: string;
    title: string;
    summary: string;
    birth_details_json: string | null;
    created_at: string;
  }[];

  const out: SavedReportRecord[] = [];
  for (const r of rows) {
    let birthDetails: BirthDetails | undefined;
    if (r.birth_details_json) {
      try {
        birthDetails = JSON.parse(r.birth_details_json) as BirthDetails;
      } catch {
        birthDetails = undefined;
      }
    }
    out.push({
      id: r.id,
      profileId: r.profile_id ?? undefined,
      reportType: r.report_type,
      title: r.title,
      summary: r.summary,
      createdAt: r.created_at,
      birthDetails,
    });
  }
  return out;
}

export function insertSavedReport(
  record: {
    profileId?: string;
    reportType: string;
    title: string;
    summary: string;
    birthDetails?: BirthDetails;
  },
  userEmail: string
): SavedReportRecord {
  const cleanEmail = userEmail.trim().toLowerCase();
  const id = `rep-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
  const createdAt = new Date().toISOString();
  const stmt = db.prepare(`
    INSERT INTO reports (id, user_email, profile_id, report_type, title, summary, birth_details_json, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  stmt.run(
    id,
    cleanEmail,
    record.profileId ?? null,
    record.reportType.slice(0, 40),
    record.title.slice(0, 120),
    record.summary.slice(0, 320),
    record.birthDetails ? JSON.stringify(record.birthDetails) : null,
    createdAt
  );

  return {
    id,
    profileId: record.profileId,
    reportType: record.reportType,
    title: record.title,
    summary: record.summary,
    createdAt,
    birthDetails: record.birthDetails,
  };
}

export function removeSavedReport(id: string, userEmail: string): boolean {
  const cleanEmail = userEmail.trim().toLowerCase();
  const stmt = db.prepare('DELETE FROM reports WHERE id = ? AND user_email = ?');
  const info = stmt.run(id, cleanEmail);
  return info.changes > 0;
}

// ============================================================
// SITE CONFIG (PUBLIC BRANDING + FEATURE TOGGLES)
// ============================================================

export const DEFAULT_SITE_CONFIG: SiteConfig = {
  configVersion: 1,
  siteTitle: 'ASTRO PREDICTION TRIPATHI JI',
  taglineHi: 'सटीक वैदिक जन्म कुंडली · Swiss Ephemeris आधारित ज्योतिष संस्थान',
  taglineEn: 'Precision Vedic Birth Kundli · Swiss Ephemeris Astrology Portal',
  logoUrl: '/logo.jpg',
  accentColor: '#C6A15B',
  announcementHi: '',
  announcementEn: '',
  maintenanceMode: false,
  allowRegistration: true,
  featureToggles: {
    astroGyaan: true,
    aiVaani: true,
    kundliMatching: true,
    panchangCalendar: true,
    liveTransits: true,
  },
  customFaqs: [],
  updatedAt: new Date().toISOString(),
};

export function getSiteConfig(): SiteConfig {
  const globals = getGlobalSettings();
  const row = db
    .prepare('SELECT config_version, config_json, updated_at FROM site_config WHERE id = 1')
    .get() as { config_version: number; config_json: string; updated_at: string } | undefined;

  if (!row) {
    const initial: SiteConfig = {
      ...DEFAULT_SITE_CONFIG,
      maintenanceMode: globals.maintenanceMode,
      allowRegistration: globals.allowRegistration,
      updatedAt: new Date().toISOString(),
    };
    db.prepare(
      'INSERT INTO site_config (id, config_version, config_json, updated_at) VALUES (1, ?, ?, ?)'
    ).run(initial.configVersion, JSON.stringify(initial), initial.updatedAt);
    return initial;
  }

  try {
    const parsed = JSON.parse(row.config_json) as Partial<SiteConfig>;
    return {
      ...DEFAULT_SITE_CONFIG,
      ...parsed,
      maintenanceMode: globals.maintenanceMode,
      allowRegistration: globals.allowRegistration,
      featureToggles: {
        ...DEFAULT_SITE_CONFIG.featureToggles,
        ...(parsed.featureToggles || {}),
      },
      customFaqs: Array.isArray(parsed.customFaqs) ? parsed.customFaqs : [],
      configVersion: row.config_version,
      updatedAt: row.updated_at,
    };
  } catch {
    return {
      ...DEFAULT_SITE_CONFIG,
      maintenanceMode: globals.maintenanceMode,
      allowRegistration: globals.allowRegistration,
    };
  }
}

function sanitizeFaqList(raw: unknown): AstroGyaanItem[] {
  if (!Array.isArray(raw)) return [];
  const validCategories = new Set([
    'planets',
    'houses',
    'yogas_doshas',
    'dasha_gochar',
    'vargas',
    'remedies',
  ]);
  const out: AstroGyaanItem[] = [];
  for (const item of raw.slice(0, 50)) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const qHi = typeof obj.questionHi === 'string' ? obj.questionHi.trim().slice(0, 240) : '';
    const aHi = typeof obj.answerHi === 'string' ? obj.answerHi.trim().slice(0, 1200) : '';
    if (!qHi || !aHi) continue;
    const cat = validCategories.has(String(obj.category))
      ? (obj.category as AstroGyaanItem['category'])
      : 'yogas_doshas';
    out.push({
      id:
        typeof obj.id === 'string' && obj.id.trim()
          ? obj.id.trim().slice(0, 60)
          : `faq-${Date.now()}-${out.length}`,
      category: cat,
      questionHi: qHi,
      questionEn:
        typeof obj.questionEn === 'string' && obj.questionEn.trim()
          ? obj.questionEn.trim().slice(0, 240)
          : qHi,
      answerHi: aHi,
      answerEn:
        typeof obj.answerEn === 'string' && obj.answerEn.trim()
          ? obj.answerEn.trim().slice(0, 1200)
          : aHi,
      scripturalRefHi:
        typeof obj.scripturalRefHi === 'string' && obj.scripturalRefHi.trim()
          ? obj.scripturalRefHi.trim().slice(0, 180)
          : 'बृहत् पाराशर होरा शास्त्र (BPHS)',
      scripturalRefEn:
        typeof obj.scripturalRefEn === 'string' && obj.scripturalRefEn.trim()
          ? obj.scripturalRefEn.trim().slice(0, 180)
          : 'Brihat Parashara Hora Shastra',
      tags: Array.isArray(obj.tags)
        ? obj.tags.filter((t): t is string => typeof t === 'string').slice(0, 8)
        : [],
      isCustomAdmin: true,
    });
  }
  return out;
}

function sanitizeSafeLogoUrl(raw: unknown, fallback: string): string {
  if (typeof raw !== 'string') return fallback;
  const trimmed = raw.trim().slice(0, 400);
  if (!trimmed) return fallback;
  if (trimmed.startsWith('/')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    // ignore invalid URL
  }
  return fallback;
}

export function updateSiteConfig(patch: Partial<SiteConfig>): SiteConfig {
  const current = getSiteConfig();
  const nextVersion = current.configVersion + 1;
  const updatedAt = new Date().toISOString();

  const accentCandidate =
    typeof patch.accentColor === 'string' && /^#[0-9A-Fa-f]{6}$/.test(patch.accentColor.trim())
      ? patch.accentColor.trim()
      : current.accentColor;

  const nextConfig: SiteConfig = {
    configVersion: nextVersion,
    siteTitle:
      typeof patch.siteTitle === 'string' && patch.siteTitle.trim()
        ? patch.siteTitle.trim().slice(0, 90)
        : current.siteTitle,
    taglineHi:
      typeof patch.taglineHi === 'string'
        ? patch.taglineHi.trim().slice(0, 180)
        : current.taglineHi,
    taglineEn:
      typeof patch.taglineEn === 'string'
        ? patch.taglineEn.trim().slice(0, 180)
        : current.taglineEn,
    logoUrl:
      patch.logoUrl !== undefined
        ? sanitizeSafeLogoUrl(patch.logoUrl, current.logoUrl)
        : current.logoUrl,
    accentColor: accentCandidate,
    announcementHi:
      typeof patch.announcementHi === 'string'
        ? patch.announcementHi.trim().slice(0, 320)
        : current.announcementHi,
    announcementEn:
      typeof patch.announcementEn === 'string'
        ? patch.announcementEn.trim().slice(0, 320)
        : current.announcementEn,
    featureToggles: {
      ...current.featureToggles,
      ...(patch.featureToggles && typeof patch.featureToggles === 'object'
        ? {
            astroGyaan:
              typeof patch.featureToggles.astroGyaan === 'boolean'
                ? patch.featureToggles.astroGyaan
                : current.featureToggles.astroGyaan,
            aiVaani:
              typeof patch.featureToggles.aiVaani === 'boolean'
                ? patch.featureToggles.aiVaani
                : current.featureToggles.aiVaani,
            kundliMatching:
              typeof patch.featureToggles.kundliMatching === 'boolean'
                ? patch.featureToggles.kundliMatching
                : current.featureToggles.kundliMatching,
            panchangCalendar:
              typeof patch.featureToggles.panchangCalendar === 'boolean'
                ? patch.featureToggles.panchangCalendar
                : current.featureToggles.panchangCalendar,
            liveTransits:
              typeof patch.featureToggles.liveTransits === 'boolean'
                ? patch.featureToggles.liveTransits
                : current.featureToggles.liveTransits,
          }
        : {}),
    },
    customFaqs:
      patch.customFaqs !== undefined
        ? sanitizeFaqList(patch.customFaqs)
        : current.customFaqs,
    updatedAt,
  };

  db.prepare(`
    INSERT INTO site_config (id, config_version, config_json, updated_at)
    VALUES (1, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      config_version = excluded.config_version,
      config_json = excluded.config_json,
      updated_at = excluded.updated_at
  `).run(nextVersion, JSON.stringify(nextConfig), updatedAt);

  return getSiteConfig();
}

// ============================================================
// OWNER CREDENTIALS & TOTP 2FA (NO HARDCODED PASSWORDS)
// ============================================================

export function getAdminAuthStatus(): {
  configured: boolean;
  mode: 'env' | 'claimed' | 'unclaimed';
  totpRequired: boolean;
} {
  const envTotp = Boolean(process.env.OWNER_TOTP_SECRET?.trim());
  const envPass = process.env.ADMIN_PASSCODE?.trim();
  const row = db
    .prepare('SELECT id, totp_enabled, totp_secret FROM admin_credentials WHERE id = 1')
    .get() as { id: number; totp_enabled: number; totp_secret: string } | undefined;

  const totpRequired = envTotp || Boolean(row?.totp_enabled && row?.totp_secret);

  if (envPass) {
    return { configured: true, mode: 'env', totpRequired };
  }
  if (row) {
    return { configured: true, mode: 'claimed', totpRequired };
  }
  return { configured: false, mode: 'unclaimed', totpRequired: envTotp };
}

export function claimInitialAdminPasscode(passcode: string): boolean {
  if (process.env.ADMIN_PASSCODE?.trim()) {
    return false;
  }
  const clean = passcode.trim();
  if (clean.length < 8) return false;
  const existing = db.prepare('SELECT id FROM admin_credentials WHERE id = 1').get();
  if (existing) {
    return false;
  }
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(clean, salt, 64).toString('hex');
  const claimedAt = new Date().toISOString();
  const info = db
    .prepare(
      "INSERT OR IGNORE INTO admin_credentials (id, salt, password_hash, totp_secret, totp_enabled, claimed_at) VALUES (1, ?, ?, '', 0, ?)"
    )
    .run(salt, derived, claimedAt);
  return info.changes > 0;
}

export function verifyAdminPasscode(candidate: string): boolean {
  const clean = candidate.trim();
  if (!clean) return false;

  const envPass = process.env.ADMIN_PASSCODE?.trim();
  if (envPass) {
    const a = Buffer.from(clean, 'utf8');
    const b = Buffer.from(envPass, 'utf8');
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
  }

  const row = db
    .prepare('SELECT salt, password_hash FROM admin_credentials WHERE id = 1')
    .get() as { salt: string; password_hash: string } | undefined;
  if (!row) return false;
  try {
    const derived = crypto.scryptSync(clean, row.salt, 64);
    const stored = Buffer.from(row.password_hash, 'hex');
    if (derived.length !== stored.length) return false;
    return crypto.timingSafeEqual(derived, stored);
  } catch {
    return false;
  }
}

export function updateAdminPasscode(newPasscode: string): boolean {
  const clean = newPasscode.trim();
  if (clean.length < 8) return false;
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(clean, salt, 64).toString('hex');
  const claimedAt = new Date().toISOString();
  db.prepare(`
    INSERT INTO admin_credentials (id, salt, password_hash, totp_secret, totp_enabled, claimed_at)
    VALUES (1, ?, ?, '', 0, ?)
    ON CONFLICT(id) DO UPDATE SET
      salt = excluded.salt,
      password_hash = excluded.password_hash,
      claimed_at = excluded.claimed_at
  `).run(salt, derived, claimedAt);
  return true;
}

// RFC 4648 Base32 decode + RFC 6238 TOTP (6 digits, 30s window)
const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

function base32Encode(buf: Buffer): string {
  let bits = 0;
  let value = 0;
  let output = '';
  for (let i = 0; i < buf.length; i++) {
    value = (value << 8) | buf[i];
    bits += 8;
    while (bits >= 5) {
      output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) {
    output += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  }
  return output;
}

function base32Decode(input: string): Buffer {
  const clean = input.toUpperCase().replace(/[^A-Z2-7]/g, '');
  let bits = 0;
  let value = 0;
  const bytes: number[] = [];
  for (let i = 0; i < clean.length; i++) {
    const idx = BASE32_ALPHABET.indexOf(clean[i]);
    if (idx === -1) continue;
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  return Buffer.from(bytes);
}

function computeTotpAtStep(secretBase32: string, step: number): string {
  const key = base32Decode(secretBase32);
  const msg = Buffer.alloc(8);
  msg.writeBigInt64BE(BigInt(step), 0);
  const hmac = crypto.createHmac('sha1', key).update(msg).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const codeInt =
    (((hmac[offset] & 0x7f) << 24) |
      ((hmac[offset + 1] & 0xff) << 16) |
      ((hmac[offset + 2] & 0xff) << 8) |
      (hmac[offset + 3] & 0xff)) %
    1_000_000;
  return codeInt.toString().padStart(6, '0');
}

export function verifyTotpCode(secretBase32: string, candidateCode: string): boolean {
  const clean = candidateCode.trim();
  if (!/^\d{6}$/.test(clean) || !secretBase32) return false;
  const currentStep = Math.floor(Date.now() / 30000);
  for (let offset = -1; offset <= 1; offset++) {
    const expected = computeTotpAtStep(secretBase32, currentStep + offset);
    if (crypto.timingSafeEqual(Buffer.from(clean), Buffer.from(expected))) {
      return true;
    }
  }
  return false;
}

export function getActiveOwnerTotpSecret(): string | null {
  const envSecret = process.env.OWNER_TOTP_SECRET?.trim();
  if (envSecret) return envSecret;
  const row = db
    .prepare('SELECT totp_secret, totp_enabled FROM admin_credentials WHERE id = 1')
    .get() as { totp_secret: string; totp_enabled: number } | undefined;
  if (row?.totp_enabled && row?.totp_secret) {
    return row.totp_secret;
  }
  return null;
}

export function generatePendingOwnerTotpSetup(): { secret: string; otpauthUrl: string } {
  const secret = base32Encode(crypto.randomBytes(20));
  const owner = getOwnerEmail();
  const otpauthUrl = `otpauth://totp/ApniKundli:${encodeURIComponent(owner)}?secret=${secret}&issuer=ApniKundli&algorithm=SHA1&digits=6&period=30`;
  return { secret, otpauthUrl };
}

export function activateOwnerTotp(secret: string, verificationCode: string): boolean {
  if (!verifyTotpCode(secret, verificationCode)) return false;
  const existing = db.prepare('SELECT id FROM admin_credentials WHERE id = 1').get();
  if (!existing) return false;
  db.prepare('UPDATE admin_credentials SET totp_secret = ?, totp_enabled = 1 WHERE id = 1').run(
    secret
  );
  return true;
}

export function disableOwnerTotp(): boolean {
  if (process.env.OWNER_TOTP_SECRET?.trim()) {
    return false;
  }
  db.prepare("UPDATE admin_credentials SET totp_secret = '', totp_enabled = 0 WHERE id = 1").run();
  return true;
}

export function listAllUsers(): { email: string; role: UserRole; createdAt: string }[] {
  const ownerEmail = getOwnerEmail();
  const stmt = db.prepare('SELECT email, role, created_at FROM users ORDER BY created_at DESC');
  const rows = stmt.all() as { email: string; role: string; created_at: string }[];
  return rows.map((r) => ({
    email: r.email,
    role: r.email.toLowerCase() === ownerEmail ? 'SUPER_ADMIN' : 'NORMAL_USER',
    createdAt: r.created_at,
  }));
}

export interface StoredAiChatMessage {
  id: string;
  user_email: string;
  kundli_id: string;
  kundli_name: string;
  role: 'user' | 'assistant';
  content: string;
  expert_mode: AiExpertMode;
  category: AiQuestionCategory;
  parsed_sections_json: string;
  follow_ups_json: string;
  created_at: string;
}

export function saveAiChatMessage(msg: {
  id: string;
  user_email: string;
  kundli_id?: string;
  kundli_name?: string;
  role: 'user' | 'assistant';
  content: string;
  expert_mode?: string;
  category?: string;
  parsed_sections_json?: string;
  follow_ups_json?: string;
  created_at?: string;
}): void {
  const stmt = db.prepare(`
    INSERT INTO ai_chat_messages (
      id, user_email, kundli_id, kundli_name, role, content,
      expert_mode, category, parsed_sections_json, follow_ups_json, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  stmt.run(
    msg.id,
    msg.user_email.toLowerCase().trim(),
    msg.kundli_id || '',
    msg.kundli_name || '',
    msg.role,
    msg.content,
    msg.expert_mode || 'kundli',
    msg.category || 'general',
    msg.parsed_sections_json || '{}',
    msg.follow_ups_json || '[]',
    msg.created_at || new Date().toISOString()
  );
}

export function getAiChatHistory(
  user_email: string,
  kundli_id?: string,
  limit = 50
): StoredAiChatMessage[] {
  const email = user_email.toLowerCase().trim();
  if (kundli_id) {
    const stmt = db.prepare(`
      SELECT * FROM ai_chat_messages
      WHERE user_email = ? AND (kundli_id = ? OR kundli_id = '')
      ORDER BY created_at ASC
      LIMIT ?
    `);
    return stmt.all(email, kundli_id, limit) as unknown as StoredAiChatMessage[];
  }
  const stmt = db.prepare(`
    SELECT * FROM ai_chat_messages
    WHERE user_email = ?
    ORDER BY created_at ASC
    LIMIT ?
  `);
  return stmt.all(email, limit) as unknown as StoredAiChatMessage[];
}

export function clearAiChatHistory(user_email: string, kundli_id?: string): void {
  const email = user_email.toLowerCase().trim();
  if (kundli_id) {
    db.prepare(`
      DELETE FROM ai_chat_messages
      WHERE user_email = ? AND kundli_id = ?
    `).run(email, kundli_id);
  } else {
    db.prepare(`
      DELETE FROM ai_chat_messages
      WHERE user_email = ?
    `).run(email);
  }
}

export function saveAiAnswer(item: {
  id: string;
  user_email: string;
  kundli_id?: string;
  kundli_name?: string;
  question: string;
  answer: string;
  category?: string;
  notes?: string;
}): void {
  const stmt = db.prepare(`
    INSERT OR REPLACE INTO ai_saved_answers (
      id, user_email, kundli_id, kundli_name, question, answer, category, notes, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  stmt.run(
    item.id,
    item.user_email.toLowerCase().trim(),
    item.kundli_id || '',
    item.kundli_name || '',
    item.question,
    item.answer,
    item.category || 'general',
    item.notes || '',
    new Date().toISOString()
  );
}

export function listSavedAiAnswers(user_email: string): SavedAiAnswer[] {
  const email = user_email.toLowerCase().trim();
  const stmt = db.prepare(`
    SELECT * FROM ai_saved_answers
    WHERE user_email = ?
    ORDER BY created_at DESC
  `);
  return stmt.all(email) as unknown as SavedAiAnswer[];
}

export function deleteSavedAiAnswer(id: string, user_email: string): boolean {
  const email = user_email.toLowerCase().trim();
  const info = db.prepare(`
    DELETE FROM ai_saved_answers
    WHERE id = ? AND user_email = ?
  `).run(id, email);
  return info.changes > 0;
}

export function checkAndIncrementAiUsage(
  user_email: string,
  maxPerDay = 50
): { allowed: boolean; count: number; remaining: number } {
  const email = user_email.toLowerCase().trim();
  const todayKey = `${email}:${new Date().toISOString().slice(0, 10)}`;
  const now = new Date().toISOString();

  const row = db.prepare(`
    SELECT query_count FROM ai_daily_usage WHERE user_date_key = ?
  `).get(todayKey) as { query_count: number } | undefined;

  const currentCount = row ? row.query_count : 0;
  if (currentCount >= maxPerDay) {
    return { allowed: false, count: currentCount, remaining: 0 };
  }

  db.prepare(`
    INSERT INTO ai_daily_usage (user_date_key, query_count, last_query_at)
    VALUES (?, 1, ?)
    ON CONFLICT(user_date_key) DO UPDATE SET
      query_count = query_count + 1,
      last_query_at = excluded.last_query_at
  `).run(todayKey, now);

  const updatedCount = currentCount + 1;
  return {
    allowed: true,
    count: updatedCount,
    remaining: Math.max(0, maxPerDay - updatedCount),
  };
}

export function getAiDailyUsage(
  user_email: string,
  maxPerDay = 50
): { count: number; remaining: number } {
  const email = user_email.toLowerCase().trim();
  const todayKey = `${email}:${new Date().toISOString().slice(0, 10)}`;
  const row = db.prepare(`
    SELECT query_count FROM ai_daily_usage WHERE user_date_key = ?
  `).get(todayKey) as { query_count: number } | undefined;
  const count = row ? row.query_count : 0;
  return {
    count,
    remaining: Math.max(0, maxPerDay - count),
  };
}
