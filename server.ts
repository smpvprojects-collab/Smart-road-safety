import 'dotenv/config';
import express, { type Request, type Response, type NextFunction } from 'express';
import path from 'node:path';
import fs from 'node:fs';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import multer from 'multer';
import { createServer as createViteServer } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const AUTH_SECRET = process.env.AUTH_SECRET || crypto.randomBytes(32).toString('hex');
const DEFAULT_TEAM_EMAIL = 'team@alphagen.edu';
const TEAM_DISPLAY_NAME = 'Team Alpha Gen (Maintenance)';

const DATA_DIR = path.resolve(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'database.json');
const UPLOADS_DIR = path.resolve(__dirname, 'uploads');

for (const dir of [DATA_DIR, UPLOADS_DIR]) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

interface StoredAdminAuth {
  email: string;
  salt: string;
  hash: string;
  claimedAt: string;
}

interface DatabaseSchema {
  hazards: Array<{
    id: string;
    roadName: string;
    lat: number;
    lng: number;
    severity: 'high' | 'medium' | 'low';
    aiConfidence: number;
    status: 'open' | 'verified' | 'repaired';
    notes: string;
    photoUrl: string;
    reportedBy: string;
    createdAt: string;
    updatedAt: string;
  }>;
  validations: Array<{
    id: string;
    testLocation: string;
    aiMatchedManual: boolean;
    gpsErrorMeters: number;
    uploadSynced: boolean;
    voiceClarityRating: number;
    riderFeedback: string;
    createdAt: string;
  }>;
  queries: Array<{
    id: string;
    name: string;
    email: string;
    message: string;
    createdAt: string;
  }>;
  adminAuth?: StoredAdminAuth;
}

const DEFAULT_DB: DatabaseSchema = {
  hazards: [
    {
      id: 'haz-101',
      roadName: 'AV Appa Rao Road, Rajahmundry',
      lat: 17.0005,
      lng: 81.804,
      severity: 'high',
      aiConfidence: 0.94,
      status: 'verified',
      notes: 'Deep waterlogged pothole near left lane; hard to spot after dusk rainfall.',
      photoUrl: '/src/assets/images/hazard_waterlogged_pothole_1798540447357.jpg',
      reportedBy: 'Prototype Unit 1',
      createdAt: '2026-12-28T09:15:00.000Z',
      updatedAt: '2026-12-28T09:30:00.000Z',
    },
    {
      id: 'haz-102',
      roadName: 'Danavaipeta Main Junction',
      lat: 17.0062,
      lng: 81.7894,
      severity: 'medium',
      aiConfidence: 0.87,
      status: 'open',
      notes: 'Cluster of weathered edge cracks and shallow surface depression near the curb.',
      photoUrl: '/src/assets/images/hazard_surface_cracks_1798540446922.jpg',
      reportedBy: 'Prototype Unit 1',
      createdAt: '2026-12-28T11:40:00.000Z',
      updatedAt: '2026-12-28T11:40:00.000Z',
    },
    {
      id: 'haz-103',
      roadName: 'NH-16 Service Lane (GIET Approach)',
      lat: 17.0189,
      lng: 81.8152,
      severity: 'low',
      aiConfidence: 0.81,
      status: 'repaired',
      notes: 'Patched with fresh blacktop by municipal maintenance crew after photo review.',
      photoUrl: '/src/assets/images/hazard_repaired_asphalt_1798540448049.jpg',
      reportedBy: 'Field Test Rider',
      createdAt: '2026-12-27T15:20:00.000Z',
      updatedAt: '2026-12-29T08:00:00.000Z',
    },
  ],
  validations: [
    {
      id: 'val-201',
      testLocation: 'AV Appa Rao Road Test Strip',
      aiMatchedManual: true,
      gpsErrorMeters: 3.2,
      uploadSynced: true,
      voiceClarityRating: 5,
      riderFeedback: 'Voice warning triggered around 120m ahead; clear and non-distracting in traffic.',
      createdAt: '2026-12-28T10:05:00.000Z',
    },
    {
      id: 'val-202',
      testLocation: 'Danavaipeta Evening Low-Light Run',
      aiMatchedManual: true,
      gpsErrorMeters: 4.8,
      uploadSynced: true,
      voiceClarityRating: 4,
      riderFeedback: 'Report cached locally during weak cellular signal and synced cleanly on reconnect.',
      createdAt: '2026-12-28T18:45:00.000Z',
    },
  ],
  queries: [],
};

function readDb(): DatabaseSchema {
  if (!fs.existsSync(DB_FILE)) {
    fs.writeFileSync(DB_FILE, JSON.stringify(DEFAULT_DB, null, 2), 'utf-8');
    return structuredClone(DEFAULT_DB);
  }
  const raw = fs.readFileSync(DB_FILE, 'utf-8');
  return JSON.parse(raw) as DatabaseSchema;
}

function writeDb(data: DatabaseSchema): void {
  const tempFile = `${DB_FILE}.tmp`;
  fs.writeFileSync(tempFile, JSON.stringify(data, null, 2), 'utf-8');
  fs.renameSync(tempFile, DB_FILE);
}

function hashPassword(password: string, salt?: string): { salt: string; hash: string } {
  const effectiveSalt = salt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, effectiveSalt, 64).toString('hex');
  return { salt: effectiveSalt, hash: derived };
}

function verifyPasswordConstantTime(candidate: string, expected: string): boolean {
  const a = Buffer.from(candidate, 'utf-8');
  const b = Buffer.from(expected, 'utf-8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function verifyScryptPassword(candidate: string, record: StoredAdminAuth): boolean {
  const derived = crypto.scryptSync(candidate, record.salt, 64);
  const stored = Buffer.from(record.hash, 'hex');
  if (derived.length !== stored.length) return false;
  return crypto.timingSafeEqual(derived, stored);
}

interface TokenPayload {
  email: string;
  teamName: string;
  role: string;
  exp: number;
}

function signToken(payload: TokenPayload): string {
  const data = Buffer.from(JSON.stringify(payload), 'utf-8').toString('base64url');
  const sig = crypto.createHmac('sha256', AUTH_SECRET).update(data).digest('base64url');
  return `${data}.${sig}`;
}

function verifyToken(token: string | null): TokenPayload | null {
  if (!token || !token.includes('.')) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [data, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', AUTH_SECRET).update(data).digest('base64url');
  const sigBuf = Buffer.from(sig, 'utf-8');
  const expectedBuf = Buffer.from(expectedSig, 'utf-8');
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }
  try {
    const payload = JSON.parse(Buffer.from(data, 'base64url').toString('utf-8')) as TokenPayload;
    if (!payload.exp || Date.now() > payload.exp) return null;
    return payload;
  } catch {
    return null;
  }
}

interface AuthenticatedRequest extends Request {
  user?: TokenPayload;
}

function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : null;
  const user = verifyToken(token);
  if (!user) {
    res.status(401).json({ error: 'Sign in as the authorized maintenance team to perform this action.' });
    return;
  }
  req.user = user;
  next();
}

const allowedMimeToExt: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOADS_DIR),
  filename: (_req, file, cb) => {
    const mappedExt = allowedMimeToExt[file.mimetype] || '.jpg';
    cb(null, `hazard-${Date.now()}-${crypto.randomBytes(8).toString('hex')}${mappedExt}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype in allowedMimeToExt) {
      cb(null, true);
    } else {
      cb(new Error('Only JPEG, PNG, and WebP road images are accepted.'));
    }
  },
});

function isValidCoordinate(lat: number, lng: number): boolean {
  return Number.isFinite(lat) && Number.isFinite(lng) && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180;
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 120;
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '1mb' }));

  app.use(
    '/uploads',
    express.static(UPLOADS_DIR, {
      dotfiles: 'ignore',
      index: false,
      setHeaders: (res) => {
        res.setHeader('X-Content-Type-Options', 'nosniff');
        res.setHeader('Content-Disposition', 'inline');
      },
    }),
  );

  // Health summary
  app.get('/api/health', (_req, res) => {
    const db = readDb();
    res.json({
      status: 'ok',
      project: 'Smart Road Safety System',
      team: 'Team Alpha Gen',
      institution: 'GIET Polytechnic, Rajahmundry',
      counts: {
        hazards: db.hazards.length,
        openOrVerified: db.hazards.filter((h) => h.status !== 'repaired').length,
        repaired: db.hazards.filter((h) => h.status === 'repaired').length,
        validations: db.validations.length,
        queries: db.queries.length,
      },
    });
  });

  // Auth status (never exposes secrets or hashes)
  app.get('/api/auth/status', (_req, res) => {
    const envPass = (process.env.TEAM_ADMIN_PASSWORD || '').trim();
    const db = readDb();
    if (envPass) {
      res.json({ configured: true, source: 'env', teamEmail: DEFAULT_TEAM_EMAIL });
      return;
    }
    if (db.adminAuth) {
      res.json({ configured: true, source: 'claimed', teamEmail: db.adminAuth.email });
      return;
    }
    res.json({ configured: false, source: 'unconfigured', teamEmail: DEFAULT_TEAM_EMAIL });
  });

  // One-time first-run setup when TEAM_ADMIN_PASSWORD env var is unset
  app.post('/api/auth/setup', (req, res) => {
    const envPass = (process.env.TEAM_ADMIN_PASSWORD || '').trim();
    const db = readDb();
    if (envPass || db.adminAuth) {
      res.status(409).json({ error: 'Team password is already configured. Please sign in.' });
      return;
    }

    const email = String(req.body?.email || DEFAULT_TEAM_EMAIL).trim().toLowerCase();
    const password = String(req.body?.password || '');

    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Enter a valid team email address.' });
      return;
    }
    if (password.length < 8) {
      res.status(400).json({ error: 'Choose a password with at least 8 characters.' });
      return;
    }

    const { salt, hash } = hashPassword(password);
    db.adminAuth = {
      email,
      salt,
      hash,
      claimedAt: new Date().toISOString(),
    };
    writeDb(db);

    const token = signToken({
      email,
      teamName: TEAM_DISPLAY_NAME,
      role: 'admin',
      exp: Date.now() + 1000 * 60 * 60 * 12,
    });

    res.status(201).json({
      token,
      user: { email, teamName: TEAM_DISPLAY_NAME, role: 'admin' },
    });
  });

  // Team login
  app.post('/api/auth/login', (req, res) => {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');

    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }

    const envPass = (process.env.TEAM_ADMIN_PASSWORD || '').trim();
    const db = readDb();

    if (envPass) {
      const emailOk = verifyPasswordConstantTime(email, DEFAULT_TEAM_EMAIL);
      const passOk = verifyPasswordConstantTime(password, envPass);
      if (emailOk && passOk) {
        const token = signToken({
          email: DEFAULT_TEAM_EMAIL,
          teamName: TEAM_DISPLAY_NAME,
          role: 'admin',
          exp: Date.now() + 1000 * 60 * 60 * 12,
        });
        res.json({
          token,
          user: { email: DEFAULT_TEAM_EMAIL, teamName: TEAM_DISPLAY_NAME, role: 'admin' },
        });
        return;
      }
      res.status(401).json({ error: 'Invalid team email or password.' });
      return;
    }

    if (!db.adminAuth) {
      res.status(409).json({ error: 'No team password configured yet. Set up the team password first.' });
      return;
    }

    const emailOk = verifyPasswordConstantTime(email, db.adminAuth.email.toLowerCase());
    const passOk = verifyScryptPassword(password, db.adminAuth);
    if (emailOk && passOk) {
      const token = signToken({
        email: db.adminAuth.email,
        teamName: TEAM_DISPLAY_NAME,
        role: 'admin',
        exp: Date.now() + 1000 * 60 * 60 * 12,
      });
      res.json({
        token,
        user: { email: db.adminAuth.email, teamName: TEAM_DISPLAY_NAME, role: 'admin' },
      });
      return;
    }

    res.status(401).json({ error: 'Invalid team email or password.' });
  });

  // Hazards list with filters
  app.get('/api/hazards', (req, res) => {
    const db = readDb();
    let items = [...db.hazards];

    const status = String(req.query.status || 'all');
    const severity = String(req.query.severity || 'all');
    const search = String(req.query.search || '').trim().toLowerCase();

    if (['open', 'verified', 'repaired'].includes(status)) {
      items = items.filter((h) => h.status === status);
    }
    if (['high', 'medium', 'low'].includes(severity)) {
      items = items.filter((h) => h.severity === severity);
    }
    if (search) {
      items = items.filter(
        (h) =>
          h.roadName.toLowerCase().includes(search) ||
          h.notes.toLowerCase().includes(search) ||
          h.reportedBy.toLowerCase().includes(search),
      );
    }

    items.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    res.json(items);
  });

  // Create hazard report with optional photo upload
  app.post('/api/hazards', upload.single('photo'), (req, res) => {
    const roadName = String(req.body?.roadName || '').trim().slice(0, 120);
    const lat = Number(req.body?.lat);
    const lng = Number(req.body?.lng);
    const severityRaw = String(req.body?.severity || 'medium');
    const aiConfidenceRaw = Number(req.body?.aiConfidence);
    const notes = String(req.body?.notes || 'Detected via road-surface camera scan.').trim().slice(0, 300);
    const reportedBy = String(req.body?.reportedBy || 'Field Prototype').trim().slice(0, 60);

    if (!roadName) {
      res.status(400).json({ error: 'Road or street name is required.' });
      return;
    }
    if (!isValidCoordinate(lat, lng)) {
      res.status(400).json({ error: 'Provide valid GPS coordinates (latitude -90..90, longitude -180..180).' });
      return;
    }

    const severity: 'high' | 'medium' | 'low' =
      severityRaw === 'high' || severityRaw === 'low' ? severityRaw : 'medium';
    const aiConfidence = Number.isFinite(aiConfidenceRaw)
      ? Math.min(0.99, Math.max(0.5, Number(aiConfidenceRaw.toFixed(2))))
      : 0.88;

    const db = readDb();
    const now = new Date().toISOString();
    const record = {
      id: `haz-${Date.now().toString(36)}-${crypto.randomBytes(2).toString('hex')}`,
      roadName,
      lat: Number(lat.toFixed(6)),
      lng: Number(lng.toFixed(6)),
      severity,
      aiConfidence,
      status: 'open' as const,
      notes: notes || 'Detected via road-surface camera scan.',
      photoUrl: req.file
        ? `/uploads/${req.file.filename}`
        : severity === 'high'
          ? '/src/assets/images/hazard_waterlogged_pothole_1798540447357.jpg'
          : '/src/assets/images/hazard_surface_cracks_1798540446922.jpg',
      reportedBy: reportedBy || 'Field Prototype',
      createdAt: now,
      updatedAt: now,
    };

    db.hazards.unshift(record);
    writeDb(db);
    res.status(201).json(record);
  });

  // Batch sync offline cached reports
  app.post('/api/hazards/sync', (req, res) => {
    const items = Array.isArray(req.body?.items) ? req.body.items : [];
    if (items.length === 0) {
      res.status(400).json({ error: 'No cached reports provided for sync.' });
      return;
    }

    const db = readDb();
    const synced: DatabaseSchema['hazards'] = [];
    const now = new Date().toISOString();

    for (const item of items.slice(0, 25)) {
      const roadName = String(item?.roadName || '').trim().slice(0, 120);
      const lat = Number(item?.lat);
      const lng = Number(item?.lng);
      if (!roadName || !isValidCoordinate(lat, lng)) continue;

      const severityRaw = String(item?.severity || 'medium');
      const severity: 'high' | 'medium' | 'low' =
        severityRaw === 'high' || severityRaw === 'low' ? severityRaw : 'medium';
      const aiConf = Number(item?.aiConfidence);

      const record = {
        id: `haz-${Date.now().toString(36)}-${crypto.randomBytes(3).toString('hex')}`,
        roadName,
        lat: Number(lat.toFixed(6)),
        lng: Number(lng.toFixed(6)),
        severity,
        aiConfidence: Number.isFinite(aiConf) ? Math.min(0.99, Math.max(0.5, Number(aiConf.toFixed(2)))) : 0.86,
        status: 'open' as const,
        notes: `${String(item?.notes || 'Offline cached detection').trim()} (Synced after reconnect)`.slice(0, 300),
        photoUrl:
          severity === 'high'
            ? '/src/assets/images/hazard_waterlogged_pothole_1798540447357.jpg'
            : '/src/assets/images/hazard_surface_cracks_1798540446922.jpg',
        reportedBy: 'Offline Cache Sync',
        createdAt: typeof item?.createdAt === 'string' ? item.createdAt : now,
        updatedAt: now,
      };
      db.hazards.unshift(record);
      synced.push(record);
    }

    if (synced.length === 0) {
      res.status(400).json({ error: 'None of the cached reports contained valid data.' });
      return;
    }

    writeDb(db);
    res.status(201).json({ syncedCount: synced.length, items: synced });
  });

  // Protected: update hazard status / severity / notes
  app.patch('/api/hazards/:id', requireAuth, (req, res) => {
    const db = readDb();
    const hazard = db.hazards.find((h) => h.id === req.params.id);
    if (!hazard) {
      res.status(404).json({ error: 'Hazard record not found.' });
      return;
    }

    const { status, severity, notes } = req.body || {};
    if (status === 'open' || status === 'verified' || status === 'repaired') {
      hazard.status = status;
      if (status === 'repaired' && hazard.photoUrl.includes('hazard_surface_cracks')) {
        hazard.photoUrl = '/src/assets/images/hazard_repaired_asphalt_1798540448049.jpg';
      }
    }
    if (severity === 'high' || severity === 'medium' || severity === 'low') {
      hazard.severity = severity;
    }
    if (typeof notes === 'string' && notes.trim()) {
      hazard.notes = notes.trim().slice(0, 300);
    }
    hazard.updatedAt = new Date().toISOString();

    writeDb(db);
    res.json(hazard);
  });

  // Protected: delete false detection
  app.delete('/api/hazards/:id', requireAuth, (req, res) => {
    const db = readDb();
    const idx = db.hazards.findIndex((h) => h.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Hazard record not found.' });
      return;
    }

    const [removed] = db.hazards.splice(idx, 1);
    writeDb(db);

    if (removed.photoUrl.startsWith('/uploads/')) {
      const filename = path.basename(removed.photoUrl);
      const resolved = path.resolve(UPLOADS_DIR, filename);
      if (resolved.startsWith(UPLOADS_DIR + path.sep) && fs.existsSync(resolved)) {
        try {
          fs.unlinkSync(resolved);
        } catch {
          // Non-fatal cleanup error
        }
      }
    }

    res.json({ deleted: true, id: removed.id });
  });

  // Field validation evidence
  app.get('/api/validation', (_req, res) => {
    const db = readDb();
    res.json(db.validations);
  });

  app.post('/api/validation', (req, res) => {
    const testLocation = String(req.body?.testLocation || '').trim().slice(0, 120);
    const gpsErrorMeters = Number(req.body?.gpsErrorMeters);
    const voiceClarityRating = Number(req.body?.voiceClarityRating);
    const aiMatchedManual = Boolean(req.body?.aiMatchedManual);
    const uploadSynced = Boolean(req.body?.uploadSynced);
    const riderFeedback = String(req.body?.riderFeedback || 'No additional remarks.').trim().slice(0, 260);

    if (!testLocation || !Number.isFinite(gpsErrorMeters) || gpsErrorMeters < 0) {
      res.status(400).json({ error: 'Provide a test location and valid non-negative GPS error.' });
      return;
    }

    const db = readDb();
    const entry = {
      id: `val-${Date.now().toString(36)}-${crypto.randomBytes(2).toString('hex')}`,
      testLocation,
      aiMatchedManual,
      gpsErrorMeters: Number(gpsErrorMeters.toFixed(1)),
      uploadSynced,
      voiceClarityRating: Number.isFinite(voiceClarityRating)
        ? Math.min(5, Math.max(1, Math.round(voiceClarityRating)))
        : 5,
      riderFeedback: riderFeedback || 'No additional remarks.',
      createdAt: new Date().toISOString(),
    };

    db.validations.unshift(entry);
    writeDb(db);
    res.status(201).json(entry);
  });

  // Visitor queries
  app.get('/api/queries', requireAuth, (_req, res) => {
    const db = readDb();
    res.json(db.queries);
  });

  app.post('/api/queries', (req, res) => {
    const name = String(req.body?.name || '').trim().slice(0, 80);
    const email = String(req.body?.email || '').trim().slice(0, 120);
    const message = String(req.body?.message || '').trim().slice(0, 500);

    if (!name || !isValidEmail(email) || !message) {
      res.status(400).json({ error: 'Enter your name, a valid email address, and your question.' });
      return;
    }

    const db = readDb();
    const query = {
      id: `qry-${Date.now().toString(36)}-${crypto.randomBytes(2).toString('hex')}`,
      name,
      email,
      message,
      createdAt: new Date().toISOString(),
    };
    db.queries.unshift(query);
    writeDb(db);
    res.status(201).json({ saved: true, id: query.id });
  });

  // Error handler for Multer / JSON parsing errors
  app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
    res.status(400).json({ error: err.message || 'Invalid request payload.' });
  });

  // Mount Vite middleware in dev or serve built assets in production
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Smart Road Safety System server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
