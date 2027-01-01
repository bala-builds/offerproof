import fs from 'node:fs/promises';
import path from 'node:path';

/* Two modes. 'file' (default) keeps cases in data/cases.json for local runs.
   'browser' is for the deployed Worker: nothing is written to disk, the client keeps
   its own cases and the samples ship in the bundle. Same rules, same report. */
export const STORE_MODE = process.env.NEXT_PUBLIC_STORE === 'browser' ? 'browser' : 'file';
export const isBrowserStore = STORE_MODE === 'browser';

const DATA_DIR = path.join(process.cwd(), 'data');
const CASES_FILE = path.join(DATA_DIR, 'cases.json');
const SEEDS_FILE = path.join(DATA_DIR, 'seeds.json');

let cache = null;
let writeChain = Promise.resolve();

async function readJson(file, fallback) {
  try {
    return JSON.parse(await fs.readFile(file, 'utf8'));
  } catch {
    return fallback;
  }
}

export async function loadAll() {
  if (cache) return cache;
  const [cases, seeds] = await Promise.all([readJson(CASES_FILE, []), readJson(SEEDS_FILE, [])]);
  cache = [...cases, ...seeds];
  return cache;
}

export async function listCases() {
  const all = await loadAll();
  return [...all].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

export async function getCase(id) {
  const all = await loadAll();
  return all.find((c) => c.id === id) || null;
}

export async function saveCase(record) {
  if (isBrowserStore) return record; // the visitor's browser keeps it
  const all = await loadAll();
  cache = [record, ...all];
  writeChain = writeChain.then(async () => {
    const cases = cache.filter((c) => !c.isSample);
    await fs.mkdir(DATA_DIR, { recursive: true });
    const tmp = `${CASES_FILE}.tmp`;
    await fs.writeFile(tmp, JSON.stringify(cases, null, 2));
    await fs.rename(tmp, CASES_FILE);
  });
  await writeChain;
  return record;
}

export function newCaseId() {
  const t = Date.now().toString(36).slice(-6).toUpperCase();
  const r = Math.random().toString(36).slice(2, 5).toUpperCase();
  return `OP-${t}${r}`;
}
