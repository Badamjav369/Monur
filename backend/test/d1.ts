import { DatabaseSync } from 'node:sqlite';
import type { D1, D1Statement } from '../src/db.ts';

/** Тестэд: Cloudflare D1-тэй ижил интерфэйстэй санах ойн SQLite (Node-ийн node:sqlite) */
export function sqliteD1(): D1 {
  const db = new DatabaseSync(':memory:');
  db.exec('PRAGMA foreign_keys = ON');
  const norm = (v: unknown) => (v === undefined ? null : typeof v === 'boolean' ? Number(v) : v) as never;
  const plain = (r: unknown) => (r ? { ...(r as object) } : null);
  const make = (sql: string, params: unknown[] = []): D1Statement & { exec(): void } => ({
    bind: (...v: unknown[]) => make(sql, v),
    first: async <T>() => plain(db.prepare(sql).get(...params.map(norm))) as T | null,
    all: async <T>() => ({ results: db.prepare(sql).all(...params.map(norm)).map(plain) as T[] }),
    run: async () => db.prepare(sql).run(...params.map(norm)),
    exec: () => { db.prepare(sql).run(...params.map(norm)); },
  });
  return {
    prepare: (sql) => make(sql),
    batch: async (list) => {
      db.exec('BEGIN');
      try { for (const st of list) (st as ReturnType<typeof make>).exec(); db.exec('COMMIT'); } catch (e) { db.exec('ROLLBACK'); throw e; }
      return [];
    },
  };
}
