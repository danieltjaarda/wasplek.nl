import { Redis } from '@upstash/redis';

// Initialize Redis client
let redis: Redis | null = null;

function getRedis(): Redis | null {
  if (redis) return redis;
  
  // Support both Vercel KV naming convention and Upstash naming convention
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  
  if (url && token) {
    redis = new Redis({ url, token });
    console.log('✅ Connected to Upstash Redis');
    return redis;
  }
  
  console.log('⚠️ No Redis credentials found — using in-memory fallback');
  return null;
}

// ============================================================
// Voorvoegsel voor elke sleutel
// ------------------------------------------------------------
// Wasplek deelt zijn opslag met de Deskna-webshop (één Upstash-database). Elke
// sleutel van Wasplek begint daarom met `wasplek:`, zodat de twee winkels nooit
// elkaars bestellingen, producten, voorraad of kortingscodes lezen of
// overschrijven. De rest van de code merkt daar niets van: het voorvoegsel gaat
// er hier op en komt er hier weer af.
//
// Haal dit niet weg en maak het niet leeg zolang de opslag gedeeld wordt: zonder
// voorvoegsel schrijft Wasplek in de gegevens van Deskna.
// ============================================================
export const SLEUTEL_VOORVOEGSEL = 'wasplek:';

function metVoorvoegsel(key: string): string {
  return SLEUTEL_VOORVOEGSEL + key;
}

function zonderVoorvoegsel(key: string): string {
  return key.startsWith(SLEUTEL_VOORVOEGSEL) ? key.slice(SLEUTEL_VOORVOEGSEL.length) : key;
}

// ============================================================
// In-memory fallback for local development (no Redis needed)
// ============================================================
const memoryStore = new Map<string, string>();

async function kvGet<T>(key: string): Promise<T | null> {
  key = metVoorvoegsel(key);
  const client = getRedis();
  if (client) {
    const val = await client.get<string>(key);
    if (val === null || val === undefined) return null;
    // Upstash auto-deserializes JSON, so val might already be an object
    if (typeof val === 'object') return val as unknown as T;
    try {
      return JSON.parse(val) as T;
    } catch {
      return val as unknown as T;
    }
  }
  const val = memoryStore.get(key);
  return val ? JSON.parse(val) as T : null;
}

async function kvSet(key: string, value: unknown, options?: { ex?: number }): Promise<void> {
  key = metVoorvoegsel(key);
  const client = getRedis();
  if (client) {
    // Upstash handles serialization — pass the value directly
    if (options?.ex) {
      await client.set(key, value, { ex: options.ex });
    } else {
      await client.set(key, value);
    }
    return;
  }
  memoryStore.set(key, JSON.stringify(value));
}

async function kvDel(key: string): Promise<void> {
  key = metVoorvoegsel(key);
  const client = getRedis();
  if (client) {
    await client.del(key);
    return;
  }
  memoryStore.delete(key);
}

async function kvKeys(pattern: string): Promise<string[]> {
  pattern = metVoorvoegsel(pattern);
  const client = getRedis();
  if (client) {
    const keys: string[] = [];
    let cursor = 0;
    let iterations = 0;
    const MAX_ITERATIONS = 100; // Safety limit
    
    do {
      iterations++;
      const result = await client.scan(cursor, { match: pattern, count: 100 });
      // Upstash may return cursor as string or number — normalize
      cursor = Number(result[0]);
      keys.push(...result[1]);
      
      if (iterations >= MAX_ITERATIONS) {
        console.warn('⚠️ kvKeys: Max iterations reached, stopping scan');
        break;
      }
    } while (cursor !== 0);
    
    return keys.map(zonderVoorvoegsel);
  }
  // In-memory fallback with simple pattern matching
  const regex = new RegExp('^' + pattern.replace(/\*/g, '.*') + '$');
  return Array.from(memoryStore.keys()).filter(k => regex.test(k)).map(zonderVoorvoegsel);
}

// Batch set — saves multiple keys in fewer round-trips using pipeline
async function kvSetBatch(entries: { key: string; value: unknown }[]): Promise<void> {
  entries = entries.map(({ key, value }) => ({ key: metVoorvoegsel(key), value }));
  const client = getRedis();
  if (client) {
    const pipeline = client.pipeline();
    for (const { key, value } of entries) {
      pipeline.set(key, value);
    }
    await pipeline.exec();
    return;
  }
  // In-memory fallback
  for (const { key, value } of entries) {
    memoryStore.set(key, JSON.stringify(value));
  }
}

// Batch delete — deletes multiple keys in one round-trip
async function kvDelBatch(keys: string[]): Promise<void> {
  if (keys.length === 0) return;
  keys = keys.map(metVoorvoegsel);
  const client = getRedis();
  if (client) {
    const pipeline = client.pipeline();
    for (const key of keys) {
      pipeline.del(key);
    }
    await pipeline.exec();
    return;
  }
  for (const key of keys) {
    memoryStore.delete(key);
  }
}

async function kvIncr(key: string): Promise<number> {
  key = metVoorvoegsel(key);
  const client = getRedis();
  if (client) {
    return await client.incr(key);
  }
  const current = memoryStore.get(key);
  const next = (current ? parseInt(current, 10) : 0) + 1;
  memoryStore.set(key, String(next));
  return next;
}

// ============================================================
// Hash-helpers: één sleutel met meerdere velden. Elk veld wordt los geschreven,
// zodat twee gelijktijdige schrijvers elkaars veld niet overschrijven.
// ============================================================
const memoryHashes = new Map<string, Map<string, string>>();

async function kvHSet(key: string, field: string, value: unknown): Promise<void> {
  key = metVoorvoegsel(key);
  const client = getRedis();
  if (client) {
    await client.hset(key, { [field]: value });
    return;
  }
  if (!memoryHashes.has(key)) memoryHashes.set(key, new Map());
  memoryHashes.get(key)!.set(field, JSON.stringify(value));
}

/** Verwijdert een veld; geeft terug of het er stond. */
async function kvHDel(key: string, field: string): Promise<boolean> {
  key = metVoorvoegsel(key);
  const client = getRedis();
  if (client) {
    return (await client.hdel(key, field)) > 0;
  }
  return memoryHashes.get(key)?.delete(field) ?? false;
}

async function kvHGetAll<T>(key: string): Promise<Record<string, T>> {
  key = metVoorvoegsel(key);
  const client = getRedis();
  if (client) {
    const all = await client.hgetall<Record<string, unknown>>(key);
    const result: Record<string, T> = {};
    for (const [field, raw] of Object.entries(all || {})) {
      // Upstash zet JSON meestal al om naar een object; een tekst proberen we zelf.
      if (typeof raw === 'string') {
        try {
          result[field] = JSON.parse(raw) as T;
        } catch {
          result[field] = raw as unknown as T;
        }
      } else {
        result[field] = raw as T;
      }
    }
    return result;
  }
  const result: Record<string, T> = {};
  for (const [field, raw] of memoryHashes.get(key) || []) {
    result[field] = JSON.parse(raw) as T;
  }
  return result;
}

export { kvGet, kvSet, kvDel, kvKeys, kvSetBatch, kvDelBatch, kvIncr, kvHSet, kvHDel, kvHGetAll, getRedis };
