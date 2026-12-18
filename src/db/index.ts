import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import path from 'path';
import fs from 'fs';
import * as schema from './schema';

export const dataDir = path.join(process.cwd(), 'data');
export const uploadsDir = path.join(process.cwd(), 'uploads');
export const dbPath = path.join(process.cwd(), 'database.sqlite');

if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

export const sqlite = new Database(dbPath);
sqlite.pragma('journal_mode = WAL');
sqlite.pragma('foreign_keys = ON');

export const db = drizzle(sqlite, { schema });

export function ensureDatabaseTables(): void {
  sqlite.exec(`
    CREATE TABLE IF NOT EXISTS people (
      id TEXT PRIMARY KEY,
      type TEXT NOT NULL,
      first_name TEXT NOT NULL,
      last_name TEXT NOT NULL,
      father_name TEXT,
      photo_url TEXT NOT NULL,
      course INTEGER,
      group_name TEXT NOT NULL,
      faculty TEXT NOT NULL,
      university TEXT NOT NULL,
      academic_title TEXT,
      graduation_year INTEGER,
      graduation_academic_year TEXT,
      current_workplace TEXT,
      is_researcher INTEGER DEFAULT 0,
      research_status TEXT,
      scientific_degree TEXT,
      research_topic TEXT,
      research_results TEXT,
      publications_count INTEGER DEFAULT 0,
      patents_count INTEGER DEFAULT 0,
      bio TEXT,
      email TEXT,
      phone TEXT,
      points INTEGER DEFAULT 0,
      gold_medals INTEGER DEFAULT 0,
      silver_medals INTEGER DEFAULT 0,
      bronze_medals INTEGER DEFAULT 0,
      total_awards INTEGER DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS categories (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT
    );

    CREATE TABLE IF NOT EXISTS faculties (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      short_code TEXT,
      description TEXT
    );

    CREATE TABLE IF NOT EXISTS competitions (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      level TEXT NOT NULL,
      date TEXT NOT NULL,
      format TEXT NOT NULL,
      category TEXT NOT NULL,
      location TEXT NOT NULL,
      organizer TEXT NOT NULL,
      description TEXT NOT NULL,
      supervisor_id TEXT NOT NULL,
      supervisor_name TEXT NOT NULL,
      main_award TEXT NOT NULL,
      has_overall_award INTEGER DEFAULT 1,
      image_url TEXT,
      certificate_number TEXT,
      media_photos TEXT,
      media_videos TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS competition_participants (
      id TEXT PRIMARY KEY,
      competition_id TEXT NOT NULL,
      student_id TEXT NOT NULL,
      student_name TEXT NOT NULL,
      award TEXT NOT NULL,
      score REAL,
      place_description TEXT,
      role_in_team TEXT,
      FOREIGN KEY (competition_id) REFERENCES competitions (id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS app_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TEXT
    );

    CREATE TABLE IF NOT EXISTS static_files (
      id TEXT PRIMARY KEY,
      original_name TEXT NOT NULL,
      filename TEXT NOT NULL,
      file_path TEXT NOT NULL,
      mime_type TEXT NOT NULL,
      size_bytes INTEGER NOT NULL,
      category TEXT DEFAULT 'general',
      entity_id TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      type TEXT NOT NULL,
      target_role TEXT NOT NULL,
      competition_id TEXT,
      competition_title TEXT,
      image_url TEXT,
      created_at TEXT NOT NULL,
      is_read INTEGER DEFAULT 0,
      priority TEXT DEFAULT 'normal'
    );

    CREATE TABLE IF NOT EXISTS exemplary_contests (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      scope TEXT NOT NULL,
      academic_year TEXT NOT NULL,
      date TEXT NOT NULL,
      location TEXT NOT NULL,
      description TEXT NOT NULL,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS exemplary_conditions (
      id TEXT PRIMARY KEY,
      contest_id TEXT NOT NULL,
      order_index INTEGER NOT NULL DEFAULT 0,
      title TEXT NOT NULL,
      description TEXT,
      max_points INTEGER NOT NULL DEFAULT 100,
      FOREIGN KEY (contest_id) REFERENCES exemplary_contests (id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS exemplary_entries (
      id TEXT PRIMARY KEY,
      contest_id TEXT NOT NULL,
      entry_type TEXT NOT NULL,
      person_id TEXT,
      name TEXT NOT NULL,
      faculty TEXT NOT NULL,
      course_or_year TEXT,
      supervisor_name TEXT,
      member_summary TEXT,
      photo_url TEXT,
      condition_scores TEXT NOT NULL DEFAULT '{}',
      total_points REAL NOT NULL DEFAULT 0,
      notes TEXT,
      created_at TEXT NOT NULL,
      FOREIGN KEY (contest_id) REFERENCES exemplary_contests (id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS student_works (
      id TEXT PRIMARY KEY,
      work_type TEXT NOT NULL,
      student_id TEXT,
      student_name TEXT NOT NULL,
      student_group TEXT,
      faculty TEXT,
      supervisor_id TEXT,
      supervisor_name TEXT NOT NULL,
      academic_year TEXT NOT NULL,
      topic TEXT NOT NULL,
      subject TEXT NOT NULL,
      grade TEXT NOT NULL,
      file_url TEXT,
      file_name TEXT,
      summary TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
  `);

  // Safe schema upgrades for existing SQLite databases
  const peopleCols = sqlite
    .prepare('PRAGMA table_info(people)')
    .all()
    .map((c: any) => String(c.name));

  const missingPeopleCols: Array<[string, string]> = [
    ['graduation_academic_year', 'TEXT'],
    ['is_researcher', 'INTEGER DEFAULT 0'],
    ['research_status', 'TEXT'],
    ['scientific_degree', 'TEXT'],
    ['research_topic', 'TEXT'],
    ['research_results', 'TEXT'],
    ['publications_count', 'INTEGER DEFAULT 0'],
    ['patents_count', 'INTEGER DEFAULT 0'],
  ];

  for (const [colName, colDef] of missingPeopleCols) {
    if (!peopleCols.includes(colName)) {
      sqlite.exec(`ALTER TABLE people ADD COLUMN ${colName} ${colDef};`);
    }
  }
}
