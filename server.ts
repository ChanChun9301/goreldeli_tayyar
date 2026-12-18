import 'dotenv/config';
import express, { Request, Response, NextFunction } from 'express';
import Database from 'better-sqlite3';
import crypto from 'crypto';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import multer from 'multer';
import { dataDir, uploadsDir, dbPath } from './src/db/index';
import {
  initAndSeedDatabase,
  getAllPeople,
  upsertPerson,
  deletePersonById,
  getAllCompetitions,
  upsertCompetition,
  deleteCompetitionById,
  getAllCategories,
  upsertCategory,
  deleteCategoryById,
  getAllFaculties,
  upsertFaculty,
  deleteFacultyById,
  getSettingValue,
  setSettingValue,
  isPublicSettingKey,
  isProtectedAuthSettingKey,
  getAllStaticFiles,
  insertStaticFileRecord,
  deleteStaticFileById,
  getAllNotifications,
  upsertNotification,
  setNotificationReadState,
  markAllNotificationsRead,
  deleteNotificationById,
  getAllExemplaryContests,
  upsertExemplaryContest,
  deleteExemplaryContestById,
  upsertExemplaryEntry,
  saveExemplaryContestScores,
  deleteExemplaryEntryById,
  getAllStudentWorks,
  upsertStudentWork,
  deleteStudentWorkById,
  checkpointDatabase,
  restoreDatabaseFromRows,
  resetDatabaseToDefaults,
} from './src/db/queries';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || process.env.VITE_HOST || '0.0.0.0';
const isProd = process.env.NODE_ENV === 'production';

// Ephemeral CSPRNG fallback when SESSION_SECRET is unset (never a hardcoded literal)
const SESSION_SECRET = process.env.SESSION_SECRET?.trim() || crypto.randomBytes(32).toString('hex');
const SESSION_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours
const revokedTokens = new Set<string>();

function sha256Equal(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyScryptPassword(password: string, stored: string): boolean {
  const parts = stored.split(':');
  if (parts.length !== 2) return false;
  const [salt, storedHex] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(storedHex, 'hex');
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

function signAdminToken(username: string): string {
  const payload = {
    username,
    role: 'admin',
    jti: crypto.randomBytes(12).toString('hex'),
    iat: Date.now(),
    exp: Date.now() + SESSION_TTL_MS,
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encodedPayload)
    .digest('base64url');
  return `${encodedPayload}.${sig}`;
}

function verifyAdminToken(token: string): { username: string } | null {
  if (!token || revokedTokens.has(token)) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encodedPayload, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encodedPayload)
    .digest('base64url');

  const sigBuf = Buffer.from(sig, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf8'));
    if (!parsed || parsed.role !== 'admin' || typeof parsed.exp !== 'number' || Date.now() > parsed.exp) {
      return null;
    }
    return { username: String(parsed.username || 'admin') };
  } catch {
    return null;
  }
}

function extractBearerToken(req: Request): string {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return '';
  return header.slice(7).trim();
}

function requireAdmin(req: Request, res: Response, next: NextFunction) {
  const token = extractBearerToken(req);
  const verified = verifyAdminToken(token);
  if (!verified) {
    return res.status(401).json({
      error: 'Admin ygtyýary talap edilýär. Ulgama täzeden giriň.',
    });
  }
  (req as any).adminUser = verified.username;
  return next();
}

function getAuthConfiguration() {
  const envPassword = process.env.ADMIN_PASSWORD?.trim() || '';
  const envUsername = (process.env.ADMIN_USERNAME || 'admin').trim();
  if (envPassword.length > 0) {
    return {
      configured: true,
      usesEnvCredentials: true,
      username: envUsername,
    };
  }
  const dbHash = getSettingValue('admin_password_hash');
  const dbUsername = getSettingValue('admin_username') || 'admin';
  return {
    configured: Boolean(dbHash),
    usesEnvCredentials: false,
    username: dbUsername,
  };
}

// Multer storage for uploaded static files
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).replace(/[^a-zA-Z0-9.]/g, '');
    const safeName = path.basename(file.originalname, path.extname(file.originalname)).replace(/[^a-zA-Z0-9_-]/g, '_');
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `${safeName}_${uniqueSuffix}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 50 * 1024 * 1024 },
});

const memoryUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 50 * 1024 * 1024 },
});

app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Static assets & uploaded files (404 JSON instead of SPA fallback for missing asset URLs)
app.use('/uploads', express.static(uploadsDir), (_req: Request, res: Response) => {
  res.status(404).json({ error: 'Ýüklenen faýl tapylmady' });
});
app.use('/assets', express.static(path.join(process.cwd(), 'public', 'assets')), (_req: Request, res: Response) => {
  res.status(404).json({ error: 'Statiki serişde tapylmady' });
});
app.use('/src/assets', express.static(path.join(process.cwd(), 'public', 'assets')), (_req: Request, res: Response) => {
  res.status(404).json({ error: 'Statiki serişde tapylmady' });
});
app.use(express.static(path.join(process.cwd(), 'public')));

// Initialize SQLite3 + Drizzle ORM schema and initial seed
initAndSeedDatabase();

// ==========================================
// AUTHENTICATION ROUTES
// ==========================================
app.get('/api/auth/status', (req: Request, res: Response) => {
  const cfg = getAuthConfiguration();
  const token = extractBearerToken(req);
  const verified = verifyAdminToken(token);
  return res.json({
    configured: cfg.configured,
    usesEnvCredentials: cfg.usesEnvCredentials,
    authenticated: Boolean(verified),
    username: verified ? verified.username : undefined,
  });
});

app.post('/api/auth/setup', (req: Request, res: Response) => {
  try {
    const cfg = getAuthConfiguration();
    if (cfg.configured) {
      return res.status(409).json({
        error: 'Admin giriş maglumatlary eýýäm gurlupdyr. Adaty giriş görnüşini ulanyň.',
      });
    }

    const username = String(req.body?.username || 'admin').trim();
    const password = String(req.body?.password || '');

    if (username.length < 3 || username.length > 50) {
      return res.status(400).json({ error: 'Ulanyjy ady azyndan 3 harpdan ybarat bolmaly.' });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'Admin paroly azyndan 6 nyşandan ybarat bolmaly.' });
    }

    const hashed = hashPassword(password);
    setSettingValue('admin_username', username);
    setSettingValue('admin_password_hash', hashed);

    const token = signAdminToken(username);
    return res.json({
      success: true,
      token,
      username,
    });
  } catch (err: any) {
    return res.status(500).json({ error: err?.message || 'Admin hasabyny gurnap bolmady' });
  }
});

app.post('/api/auth/login', (req: Request, res: Response) => {
  try {
    const cfg = getAuthConfiguration();
    if (!cfg.configured) {
      return res.status(409).json({
        error: 'Ilki bilen admin parolyny dörediň.',
        needsSetup: true,
      });
    }

    const username = String(req.body?.username || '').trim();
    const password = String(req.body?.password || '');

    if (!username || !password) {
      return res.status(400).json({ error: 'Ulanyjy adyny we paroly giriziň.' });
    }

    if (cfg.usesEnvCredentials) {
      const envPass = process.env.ADMIN_PASSWORD?.trim() || '';
      const userOk = sha256Equal(username.toLowerCase(), cfg.username.toLowerCase());
      const passOk = sha256Equal(password, envPass);
      if (!userOk || !passOk) {
        return res.status(401).json({ error: 'Ulanyjy ady ýa-da parol nädogry!' });
      }
      const token = signAdminToken(cfg.username);
      return res.json({ success: true, token, username: cfg.username });
    }

    const storedUser = getSettingValue('admin_username') || 'admin';
    const storedHash = getSettingValue('admin_password_hash') || '';
    const userOk = sha256Equal(username.toLowerCase(), storedUser.toLowerCase());
    const passOk = verifyScryptPassword(password, storedHash);

    if (!userOk || !passOk) {
      return res.status(401).json({ error: 'Ulanyjy ady ýa-da parol nädogry!' });
    }

    const token = signAdminToken(storedUser);
    return res.json({ success: true, token, username: storedUser });
  } catch (err: any) {
    return res.status(500).json({ error: err?.message || 'Giriş amalynda ýalňyşlyk' });
  }
});

app.post('/api/auth/logout', (req: Request, res: Response) => {
  const token = extractBearerToken(req);
  if (token) {
    revokedTokens.add(token);
  }
  return res.json({ success: true });
});

// ==========================================
// 1. STATIC FILES UPLOAD & METADATA (ADMIN)
// ==========================================
app.post('/api/upload', requireAdmin, upload.single('file'), (req: Request, res: Response) => {
  try {
    const file = req.file;
    if (!file) {
      return res.status(400).json({ error: 'Faýl saýlanmady' });
    }

    const category = String(req.body?.category || 'general');

    if (category === 'logo') {
      const resolvedPath = path.resolve(file.path);
      const isInsideUploads = resolvedPath.startsWith(uploadsDir + path.sep);
      let isValidPng = false;
      if (isInsideUploads && fs.existsSync(resolvedPath)) {
        const fd = fs.openSync(resolvedPath, 'r');
        try {
          const headerBuf = Buffer.alloc(8);
          fs.readSync(fd, headerBuf, 0, 8, 0);
          isValidPng =
            headerBuf[0] === 0x89 &&
            headerBuf[1] === 0x50 &&
            headerBuf[2] === 0x4e &&
            headerBuf[3] === 0x47 &&
            headerBuf[4] === 0x0d &&
            headerBuf[5] === 0x0a &&
            headerBuf[6] === 0x1a &&
            headerBuf[7] === 0x0a;
        } finally {
          fs.closeSync(fd);
        }
      }
      if (!isValidPng || (file.mimetype !== 'image/png' && !file.originalname.toLowerCase().endsWith('.png'))) {
        if (isInsideUploads && fs.existsSync(resolvedPath)) {
          fs.unlinkSync(resolvedPath);
        }
        return res.status(400).json({
          error: 'Ulgamyň logosy üçin diňe hakyky .png formatly surat faýlyny ýükläp bilersiňiz.',
        });
      }
    }

    const fileId = `file-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    const relativeUrl = `/uploads/${file.filename}`;
    const entityId = req.body?.entityId ? String(req.body.entityId) : null;

    const record = insertStaticFileRecord({
      id: fileId,
      originalName: file.originalname,
      filename: file.filename,
      filePath: relativeUrl,
      mimeType: file.mimetype,
      sizeBytes: file.size,
      category,
      entityId,
    });

    return res.json({
      success: true,
      url: relativeUrl,
      file: record,
    });
  } catch (err: any) {
    console.error('Faýl ýüklenende ýalňyşlyk:', err);
    return res.status(500).json({ error: err?.message || 'Faýl ýüklenmedi' });
  }
});

app.get('/api/static-files', requireAdmin, (_req: Request, res: Response) => {
  try {
    return res.json(getAllStaticFiles());
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

app.delete('/api/static-files/:id', requireAdmin, (req: Request, res: Response) => {
  try {
    deleteStaticFileById(req.params.id);
    return res.json({ success: true });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// ==========================================
// 2. PEOPLE CRUD
// ==========================================
app.get('/api/people', (_req: Request, res: Response) => {
  try {
    return res.json(getAllPeople());
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

app.post('/api/people', requireAdmin, (req: Request, res: Response) => {
  try {
    const p = req.body;
    const validTypes = new Set(['talyp', 'mugallym', 'gutaran', 'isgar']);
    if (!p?.id || !p?.type || !validTypes.has(String(p.type)) || !p?.firstName || !p?.lastName) {
      return res.status(400).json({ error: 'Şahs maglumatlary doly däl (id, görnüşi, ady, familiýasy hökmany).' });
    }
    upsertPerson(p);
    return res.json({ success: true, id: p.id });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

app.delete('/api/people/:id', requireAdmin, (req: Request, res: Response) => {
  try {
    deletePersonById(req.params.id);
    return res.json({ success: true });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// ==========================================
// 3. COMPETITIONS CRUD
// ==========================================
app.get('/api/competitions', (_req: Request, res: Response) => {
  try {
    return res.json(getAllCompetitions());
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

app.post('/api/competitions', requireAdmin, (req: Request, res: Response) => {
  try {
    const c = req.body;
    if (!c?.id || !c?.title || !c?.level || !c?.date || !c?.format || !c?.category) {
      return res.status(400).json({ error: 'Bäsleşik maglumatlary doly däl.' });
    }
    upsertCompetition(c);
    return res.json({ success: true, id: c.id });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

app.delete('/api/competitions/:id', requireAdmin, (req: Request, res: Response) => {
  try {
    deleteCompetitionById(req.params.id);
    return res.json({ success: true });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// ==========================================
// 3B. EXEMPLARY CONTESTS (GÖRELDELI TALYP & TOPAR)
// ==========================================
app.get('/api/exemplary-contests', (_req: Request, res: Response) => {
  try {
    return res.json(getAllExemplaryContests());
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

app.post('/api/exemplary-contests', requireAdmin, (req: Request, res: Response) => {
  try {
    const c = req.body;
    if (!c?.id || !c?.title || (c?.scope !== 'talyp' && c?.scope !== 'topar')) {
      return res.status(400).json({ error: 'Ýaryş maglumatlary doly däl (id, ady, görnüşi talyp/topar hökmany).' });
    }
    upsertExemplaryContest(c);
    return res.json({ success: true, id: c.id });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

app.delete('/api/exemplary-contests/:id', requireAdmin, (req: Request, res: Response) => {
  try {
    deleteExemplaryContestById(req.params.id);
    return res.json({ success: true });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

app.post('/api/exemplary-contests/:contestId/entries', requireAdmin, (req: Request, res: Response) => {
  try {
    const entry = req.body;
    if (!entry?.id || !entry?.name) {
      return res.status(400).json({ error: 'Gatnaşyjy talyp ýa-da topar ady hökmany.' });
    }
    upsertExemplaryEntry(req.params.contestId, entry);
    return res.json({ success: true, id: entry.id });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

app.put('/api/exemplary-contests/:contestId/scores', requireAdmin, (req: Request, res: Response) => {
  try {
    const updates = Array.isArray(req.body?.updates) ? req.body.updates : [];
    saveExemplaryContestScores(req.params.contestId, updates);
    return res.json({ success: true });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

app.delete('/api/exemplary-contests/:contestId/entries/:entryId', requireAdmin, (req: Request, res: Response) => {
  try {
    deleteExemplaryEntryById(req.params.contestId, req.params.entryId);
    return res.json({ success: true });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// ==========================================
// 3C. STUDENT WORKS (DIPLOM IŞLERI & ÝYLLYK IŞLERI)
// ==========================================
app.get('/api/student-works', (_req: Request, res: Response) => {
  try {
    return res.json(getAllStudentWorks());
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

app.post('/api/student-works', requireAdmin, (req: Request, res: Response) => {
  try {
    const w = req.body;
    if (
      !w?.id ||
      (w?.workType !== 'diplom' && w?.workType !== 'yyllyk') ||
      !String(w?.studentName || '').trim() ||
      !String(w?.supervisorName || '').trim() ||
      !String(w?.academicYear || '').trim() ||
      !String(w?.topic || '').trim() ||
      !String(w?.subject || '').trim() ||
      !String(w?.grade || '').trim() ||
      !String(w?.summary || '').trim()
    ) {
      return res.status(400).json({
        error:
          'Diplom/ýyllyk işiň ähli hökmany meýdanlaryny (görnüşi, taýýarlan, ýolbaşçysy, ýyly, temasy, sapagy, bahasy, mazmuny) dolduryň.',
      });
    }
    const rawFileUrl = String(w?.fileUrl || '').trim();
    if (rawFileUrl) {
      const lower = rawFileUrl.toLowerCase();
      if (lower.startsWith('javascript:') || lower.startsWith('data:') || lower.startsWith('vbscript:')) {
        return res.status(400).json({ error: 'Howpsuz däl faýl salgysy rugsat edilmeýär.' });
      }
    }
    upsertStudentWork(w);
    return res.json({ success: true, id: w.id });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

app.delete('/api/student-works/:id', requireAdmin, (req: Request, res: Response) => {
  try {
    deleteStudentWorkById(req.params.id);
    return res.json({ success: true });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// ==========================================
// 4. CATEGORIES & FACULTIES
// ==========================================
app.get('/api/categories', (_req: Request, res: Response) => {
  try {
    return res.json(getAllCategories());
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

app.post('/api/categories', requireAdmin, (req: Request, res: Response) => {
  try {
    const { id, name, description } = req.body;
    if (!id || !name) {
      return res.status(400).json({ error: 'Kategoriýa ady we ID hökmany.' });
    }
    upsertCategory({ id, name, description });
    return res.json({ success: true });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

app.delete('/api/categories/:id', requireAdmin, (req: Request, res: Response) => {
  try {
    deleteCategoryById(req.params.id);
    return res.json({ success: true });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

app.get('/api/faculties', (_req: Request, res: Response) => {
  try {
    return res.json(getAllFaculties());
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

app.post('/api/faculties', requireAdmin, (req: Request, res: Response) => {
  try {
    const { id, name, shortCode, description } = req.body;
    if (!id || !name) {
      return res.status(400).json({ error: 'Fakultetiň ady we ID hökmany.' });
    }
    upsertFaculty({ id, name, shortCode, description });
    return res.json({ success: true });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

app.delete('/api/faculties/:id', requireAdmin, (req: Request, res: Response) => {
  try {
    deleteFacultyById(req.params.id);
    return res.json({ success: true });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// ==========================================
// 5. SETTINGS
// ==========================================
app.get('/api/settings/:key', (req: Request, res: Response) => {
  try {
    const key = req.params.key;
    if (!isPublicSettingKey(key)) {
      return res.json({ value: null });
    }
    return res.json({ value: getSettingValue(key) });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

app.post('/api/settings', requireAdmin, (req: Request, res: Response) => {
  try {
    const key = String(req.body?.key || '').trim();
    const value = String(req.body?.value ?? '');
    if (!key || isProtectedAuthSettingKey(key)) {
      return res.status(403).json({ error: 'Bu sazlama açaryny üýtgetmek gadagan.' });
    }
    setSettingValue(key, value);
    return res.json({ success: true });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// ==========================================
// 6. NOTIFICATIONS
// ==========================================
app.get('/api/notifications', (_req: Request, res: Response) => {
  try {
    return res.json(getAllNotifications());
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

app.post('/api/notifications', requireAdmin, (req: Request, res: Response) => {
  try {
    const n = req.body;
    if (!n?.id || !n?.title || !n?.message) {
      return res.status(400).json({ error: 'Bildirişiň ady we mazmuny hökmany.' });
    }
    upsertNotification(n);
    return res.json({ success: true, id: n.id });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

app.put('/api/notifications/read-all', (_req: Request, res: Response) => {
  try {
    markAllNotificationsRead();
    return res.json({ success: true });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

app.put('/api/notifications/:id/read', (req: Request, res: Response) => {
  try {
    const isRead = req.body?.isRead !== undefined ? Boolean(req.body.isRead) : true;
    setNotificationReadState(req.params.id, isRead);
    return res.json({ success: true });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

app.delete('/api/notifications/:id', requireAdmin, (req: Request, res: Response) => {
  try {
    deleteNotificationById(req.params.id);
    return res.json({ success: true });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// ==========================================
// 7. DATABASE EXPORT / IMPORT / RESET (ADMIN)
// ==========================================
app.get('/api/database/export', requireAdmin, (_req: Request, res: Response) => {
  try {
    if (!fs.existsSync(dbPath)) {
      return res.status(404).send('Maglumat binýady tapylmady');
    }
    checkpointDatabase();
    res.download(dbPath, `goreldeli_database_${new Date().toISOString().split('T')[0]}.sqlite`);
  } catch (err: any) {
    return res.status(500).send(err.message);
  }
});

app.post('/api/database/import', requireAdmin, memoryUpload.single('file'), (req: Request, res: Response) => {
  const tempPath = path.join(dataDir, `restore_${Date.now()}.sqlite`);
  let tempDb: InstanceType<typeof Database> | null = null;
  try {
    const file = req.file;
    if (!file || !file.buffer || file.buffer.length < 100) {
      return res.status(400).json({ error: 'Dogry SQLite faýly saýlanmady' });
    }

    const header = file.buffer.subarray(0, 16).toString('utf8');
    if (!header.startsWith('SQLite format 3')) {
      return res.status(400).json({ error: 'Saýlanan faýl dogry SQLite3 maglumat binýady däl' });
    }

    fs.writeFileSync(tempPath, file.buffer);
    tempDb = new Database(tempPath, { readonly: true });

    const tables = tempDb
      .prepare("SELECT name FROM sqlite_master WHERE type='table'")
      .all()
      .map((r: any) => r.name);

    const requiredTables = ['people', 'competitions'];
    for (const t of requiredTables) {
      if (!tables.includes(t)) {
        return res.status(400).json({ error: `SQLite faýlynda hökmany «${t}» tablisasy tapylmady` });
      }
    }

    const restoreTables = [
      'categories',
      'faculties',
      'people',
      'competitions',
      'competition_participants',
      'exemplary_contests',
      'exemplary_conditions',
      'exemplary_entries',
      'student_works',
      'app_settings',
      'static_files',
      'notifications',
    ];

    const readRows: Record<string, any[]> = {};
    for (const tbl of restoreTables) {
      readRows[tbl] = tables.includes(tbl) ? tempDb.prepare(`SELECT * FROM ${tbl}`).all() : [];
    }

    tempDb.close();
    tempDb = null;

    restoreDatabaseFromRows(readRows);
    return res.json({ success: true, message: 'Maglumat binýady üstünlikli dikeldildi' });
  } catch (err: any) {
    console.error('SQLite restore error:', err);
    return res.status(500).json({ error: err?.message || 'SQLite faýlyny dikeldip bolmady' });
  } finally {
    if (tempDb) {
      try {
        tempDb.close();
      } catch {}
    }
    for (const cleanupPath of [tempPath, `${tempPath}-wal`, `${tempPath}-shm`]) {
      if (fs.existsSync(cleanupPath)) {
        try {
          fs.unlinkSync(cleanupPath);
        } catch {}
      }
    }
  }
});

app.post('/api/database/reset', requireAdmin, (_req: Request, res: Response) => {
  try {
    resetDatabaseToDefaults();
    return res.json({ success: true, message: 'Maglumat binýady asyl nusgasyna dikeldildi' });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// JSON error middleware for /api routes (handles multer file-size/limit errors cleanly)
app.use('/api', (err: any, _req: Request, res: Response, _next: express.NextFunction) => {
  if (err?.code === 'LIMIT_FILE_SIZE') {
    return res.status(413).json({ error: 'Faýlyň ölçegi rugsat berilýän çäkden (50 MB) uly.' });
  }
  const status = typeof err?.status === 'number' ? err.status : 400;
  return res.status(status).json({ error: err?.message || 'Serwerde ýalňyşlyk ýüze çykdy' });
});

// Health check endpoint for container and proxy readiness
app.get('/health', (_req: Request, res: Response) => {
  res.status(200).json({ status: 'ok', orm: 'drizzle', uptime: process.uptime() });
});

// ==========================================
// VITE DEV SERVER / STATIC PRODUCTION SERVE
// ==========================================
async function startServer() {
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);

    app.listen(PORT, HOST, () => {
      console.log(`\n  VITE v8.3.0  ready\n\n  ➜  Local:   http://localhost:${PORT}/\n  ➜  Network: http://${HOST}:${PORT}/\n`);
      console.log(`[Göreldeli Server] Drizzle ORM + SQLite running on http://${HOST}:${PORT} (${dbPath})`);
    });
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });

    app.listen(PORT, HOST, () => {
      console.log(`[Göreldeli Server] Production Drizzle ORM + SQLite running on http://${HOST}:${PORT} (${dbPath})`);
    });
  }
}

startServer();
