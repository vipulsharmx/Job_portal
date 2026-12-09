import fs from 'node:fs';
import path from 'node:path';
import { buildSeed, DB_VERSION } from './seed';
import type { DB } from './types';

/**
 * Tiny persistence layer.
 *  - Local dev:      JSON file at server/data/db.json
 *  - Vercel:         Upstash Redis (REST) if KV_REST_API_URL / UPSTASH_REDIS_REST_URL is set,
 *                    otherwise /tmp (survives only while the function instance is warm).
 * All reads happen against an in-memory object so route handlers stay synchronous.
 */
const KEY = 'rozgar:db';
const REMOTE_URL = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const REMOTE_TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const FILE = process.env.VERCEL ? '/tmp/rozgar-db.json' : path.join(process.cwd(), 'server', 'data', 'db.json');

let mem: DB | null = null;
let lastRemoteSync = 0;

async function redis(cmd: unknown[]): Promise<any> {
  const res = await fetch(REMOTE_URL!, {
    method: 'POST',
    headers: { Authorization: `Bearer ${REMOTE_TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(cmd),
  });
  if (!res.ok) throw new Error(`Redis ${res.status}`);
  return (await res.json()).result;
}

function readFile(): DB | null {
  if (process.env.ROZGAR_EPHEMERAL) return null;
  try {
    return JSON.parse(fs.readFileSync(FILE, 'utf8')) as DB;
  } catch {
    return null;
  }
}

function writeFile(db: DB) {
  if (process.env.ROZGAR_EPHEMERAL) return;
  try {
    fs.mkdirSync(path.dirname(FILE), { recursive: true });
    fs.writeFileSync(FILE, JSON.stringify(db));
  } catch {
    /* read-only file systems are fine: data stays in memory */
  }
}

/** Make sure the in-memory database is loaded. Remote stores are re-read at most every 2 seconds. */
export async function loadDb(): Promise<void> {
  if (REMOTE_URL && REMOTE_TOKEN) {
    if (mem && Date.now() - lastRemoteSync < 2000) return;
    try {
      const raw = await redis(['GET', KEY]);
      mem = raw ? (JSON.parse(raw) as DB) : null;
      lastRemoteSync = Date.now();
    } catch (e) {
      console.error('Remote load failed, using memory', e);
    }
  } else if (!mem) {
    mem = readFile();
  }
  if (!mem || mem.version !== DB_VERSION) {
    mem = buildSeed();
    await save();
  }
}

export function D(): DB {
  if (!mem) throw new Error('Database not loaded');
  return mem;
}

export async function save(): Promise<void> {
  if (!mem) return;
  if (REMOTE_URL && REMOTE_TOKEN) {
    try {
      await redis(['SET', KEY, JSON.stringify(mem)]);
      lastRemoteSync = Date.now();
    } catch (e) {
      console.error('Remote save failed', e);
    }
  } else {
    writeFile(mem);
  }
}

/** Reset to the seed data (used by tests). */
export async function resetDb(): Promise<void> {
  mem = buildSeed();
  await save();
}

export const storageMode = REMOTE_URL && REMOTE_TOKEN ? 'upstash-redis' : process.env.VERCEL ? 'memory (/tmp)' : 'json-file';

export const uid = (prefix: string) => `${prefix}_${Math.random().toString(36).slice(2, 8)}${Date.now().toString(36).slice(-4)}`;
