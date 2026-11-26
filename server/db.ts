import fs from 'fs';
import path from 'path';
import { DatabaseSync } from 'node:sqlite';
import type {
  BirthDetails,
  SavedKundliProfile,
  SavedReportRecord,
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
    profile_id TEXT,
    report_type TEXT NOT NULL,
    title TEXT NOT NULL,
    summary TEXT NOT NULL,
    birth_details_json TEXT,
    created_at TEXT NOT NULL
  );
`);

export function listSavedProfiles(): SavedKundliProfile[] {
  const stmt = db.prepare(
    'SELECT id, relation, birth_details_json, created_at FROM profiles ORDER BY created_at DESC LIMIT 60'
  );
  const rows = stmt.all() as {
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
  explicitId?: string
): SavedKundliProfile {
  const normalizedName = details.name.trim().slice(0, 80);
  const relation = (details.relation || 'Self').trim().slice(0, 40);
  const cleanDetails: BirthDetails = {
    ...details,
    name: normalizedName,
    relation,
  };

  // Deduplicate by name+date+time+city if no explicitId given
  const existingStmt = db.prepare(
    'SELECT id FROM profiles WHERE LOWER(name) = LOWER(?) AND birth_date = ? AND birth_time = ? AND city_name = ? LIMIT 1'
  );
  const existing = existingStmt.get(
    normalizedName,
    cleanDetails.date,
    cleanDetails.time,
    cleanDetails.city.nameEn
  ) as { id: string } | undefined;

  const id =
    explicitId ||
    existing?.id ||
    `kundli-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const createdAt = new Date().toISOString();

  const upsertStmt = db.prepare(`
    INSERT INTO profiles (id, name, relation, birth_date, birth_time, city_name, birth_details_json, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      name = excluded.name,
      relation = excluded.relation,
      birth_date = excluded.birth_date,
      birth_time = excluded.birth_time,
      city_name = excluded.city_name,
      birth_details_json = excluded.birth_details_json,
      created_at = excluded.created_at
  `);

  upsertStmt.run(
    id,
    normalizedName,
    relation,
    cleanDetails.date,
    cleanDetails.time,
    cleanDetails.city.nameEn,
    JSON.stringify(cleanDetails),
    createdAt
  );

  return {
    id,
    relation,
    createdAt,
    birthDetails: cleanDetails,
  };
}

export function removeSavedProfile(id: string): void {
  const stmt = db.prepare('DELETE FROM profiles WHERE id = ?');
  stmt.run(id);
}

export function listSavedReports(): SavedReportRecord[] {
  const stmt = db.prepare(
    'SELECT id, profile_id, report_type, title, summary, birth_details_json, created_at FROM reports ORDER BY created_at DESC LIMIT 40'
  );
  const rows = stmt.all() as {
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

export function insertSavedReport(record: {
  profileId?: string;
  reportType: string;
  title: string;
  summary: string;
  birthDetails?: BirthDetails;
}): SavedReportRecord {
  const id = `rep-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const createdAt = new Date().toISOString();
  const stmt = db.prepare(`
    INSERT INTO reports (id, profile_id, report_type, title, summary, birth_details_json, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  stmt.run(
    id,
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

export function removeSavedReport(id: string): void {
  const stmt = db.prepare('DELETE FROM reports WHERE id = ?');
  stmt.run(id);
}
