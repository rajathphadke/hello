import { promises as fs } from "fs";
import path from "path";

const FILE = process.env.VERCEL
  ? "/tmp/study-planner-db.json"
  : path.join(process.cwd(), "data", "db.json");

const EMPTY = { subjects: [], sessions: [], tasks: [] };

// Serialize DB writes across concurrent API requests in the same Node process
function withDbLock(task) {
  const prev = globalThis.__studyPlannerDbQueue || Promise.resolve();
  const next = prev.then(task, task);
  globalThis.__studyPlannerDbQueue = next.catch(() => {});
  return next;
}

async function readDbRaw() {
  try {
    const parsed = JSON.parse(await fs.readFile(FILE, "utf8"));
    return {
      ...structuredClone(EMPTY),
      ...parsed,
      subjects: Array.isArray(parsed?.subjects) ? parsed.subjects : [],
      sessions: Array.isArray(parsed?.sessions) ? parsed.sessions : [],
    };
  } catch {
    return structuredClone(EMPTY);
  }
}

async function writeDbRaw(db) {
  await fs.mkdir(path.dirname(FILE), { recursive: true });
  const payload = JSON.stringify(db, null, 2);
  const tmpFile = `${FILE}.${process.pid}.${Date.now()}.tmp`;
  try {
    await fs.writeFile(tmpFile, payload, "utf8");
    await fs.rename(tmpFile, FILE);
  } catch {
    await fs.unlink(tmpFile).catch(() => {});
    await fs.writeFile(FILE, payload, "utf8");
  }
}

export async function readDb() {
  return withDbLock(() => readDbRaw());
}

export async function writeDb(db) {
  return withDbLock(() => writeDbRaw(db));
}

export async function updateDb(mutator) {
  return withDbLock(async () => {
    const db = await readDbRaw();
    const result = await mutator(db);
    await writeDbRaw(db);
    return { db, result };
  });
}
