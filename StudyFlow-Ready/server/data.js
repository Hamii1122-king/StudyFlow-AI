import path from 'node:path';
import { mkdir } from 'node:fs/promises';
import { DatabaseSync } from 'node:sqlite';

const collections = ['tasks', 'notes', 'schedule', 'exams', 'chat', 'subjects'];
const definitions = {
  tasks: `id TEXT PRIMARY KEY, title TEXT NOT NULL, subject TEXT, due TEXT, priority TEXT, done INTEGER NOT NULL DEFAULT 0`,
  notes: `id TEXT PRIMARY KEY, title TEXT NOT NULL, body TEXT, tag TEXT`,
  schedule: `id TEXT PRIMARY KEY, day TEXT, time TEXT, title TEXT NOT NULL, detail TEXT, color TEXT, length TEXT`,
  exams: `id TEXT PRIMARY KEY, subject TEXT NOT NULL, date TEXT NOT NULL, color TEXT`,
  chat: `id INTEGER PRIMARY KEY AUTOINCREMENT, role TEXT NOT NULL, text TEXT NOT NULL`,
  subjects: `id TEXT PRIMARY KEY, name TEXT NOT NULL, color TEXT`,
};
const emptyData = { initialized: false, tasks: [], notes: [], schedule: [], exams: [], chat: [], subjects: [] };

export async function openStudyDatabase(filePath) {
  await mkdir(path.dirname(filePath), { recursive: true });
  const db = new DatabaseSync(filePath);
  db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  for (const [name, columns] of Object.entries(definitions)) {
    db.exec(`CREATE TABLE IF NOT EXISTS ${name} (${columns}, data_json TEXT NOT NULL)`);
  }
  db.exec(`CREATE TABLE IF NOT EXISTS app_meta (key TEXT PRIMARY KEY, value TEXT NOT NULL)`);
  return db;
}

export function createDataHandler({ filePath }) {
  let dbPromise = openStudyDatabase(filePath);
  let writes = Promise.resolve();

  async function readData() {
    const db = await dbPromise;
    const initialized = Boolean(db.prepare("SELECT value FROM app_meta WHERE key = 'initialized'").get());
    const data = { initialized };
    for (const name of collections) {
      data[name] = db.prepare(`SELECT data_json FROM ${name} ORDER BY rowid`).all().map(row => JSON.parse(row.data_json));
    }
    return data;
  }

  return async function handleData(req, res) {
    const send = (status, body) => {
      res.statusCode = status;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Cache-Control', 'no-store');
      res.end(JSON.stringify(body));
    };

    if (req.method === 'GET') {
      try { send(200, await readData()); }
      catch { send(500, { error: 'Could not read the StudyFlow database.' }); }
      return;
    }
    if (req.method !== 'PUT') {
      res.setHeader('Allow', 'GET, PUT');
      send(405, { error: 'Use PUT to save planner data.' });
      return;
    }

    try {
      let raw = '';
      for await (const chunk of req) {
        raw += chunk.toString();
        if (raw.length > 2_000_000) return send(413, { error: 'Planner data is too large to save.' });
      }
      const body = JSON.parse(raw || '{}');
      const data = {};
      for (const name of collections) {
        if (!Array.isArray(body[name]) || body[name].length > 2000) {
          return send(400, { error: `Expected ${name} to be a list with at most 2000 items.` });
        }
        if (!body[name].every(item => item && typeof item === 'object' && !Array.isArray(item))) {
          return send(400, { error: `Every ${name} item must be an object.` });
        }
        data[name] = body[name];
      }

      writes = writes.catch(() => {}).then(async () => {
        const db = await dbPromise;
        db.exec('BEGIN IMMEDIATE');
        try {
          for (const name of collections) {
            db.exec(`DELETE FROM ${name}`);
            const fields = Object.keys(definitions[name].split(',').reduce((o, part) => {
              const key = part.trim().split(/\s+/)[0]; o[key] = true; return o;
            }, {})).filter(key => key !== 'data_json');
            const insert = db.prepare(`INSERT INTO ${name} (${[...fields, 'data_json'].join(',')}) VALUES (${[...fields, 'data_json'].map(() => '?').join(',')})`);
            for (const item of data[name]) {
              const id = item.id ?? (name === 'chat' ? undefined : `${name}-${Date.now()}-${Math.random().toString(36).slice(2,8)}`);
              const normalized = { ...item, ...(id === undefined ? {} : { id }) };
              const values = fields.map(field => {
                const value = normalized[field];
                if (field === 'done') return value ? 1 : 0;
                return value == null ? null : String(value);
              });
              insert.run(...values, JSON.stringify(normalized));
            }
          }
          db.prepare("INSERT INTO app_meta(key,value) VALUES('initialized','true') ON CONFLICT(key) DO UPDATE SET value='true'").run();
          db.prepare("INSERT INTO app_meta(key,value) VALUES('updated_at',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").run(new Date().toISOString());
          db.exec('COMMIT');
        } catch (error) { db.exec('ROLLBACK'); throw error; }
      });
      await writes;
      send(200, { saved: true, database: 'SQLite' });
    } catch (error) {
      send(error instanceof SyntaxError ? 400 : 500, { error: error instanceof SyntaxError ? 'Planner data must be valid JSON.' : 'Could not save the StudyFlow database.' });
    }
  };
}
