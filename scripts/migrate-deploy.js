#!/usr/bin/env node
/**
 * Applies pending Prisma migrations as the first step of `npm run build`, so a deploy updates the
 * database without a terminal. Safe to leave in place: with nothing pending it does nothing.
 *
 *  - Needs DB_URL (the production connection string) in the build environment; skipped when it is missing
 *    or when SKIP_MIGRATE=1, so local builds are unaffected.
 *  - If the database was created before migrations existed (Prisma error P3005), the baseline migration is
 *    marked as applied once and the deploy is retried. All later migrations are additive and idempotent.
 *  - Any other failure stops the build, so code that needs a new column is never deployed without it.
 */
const { spawnSync } = require('child_process');

const BASELINE = '20260101000000_baseline';

function prisma(args) {
  const r = spawnSync('npx', ['prisma', ...args], { encoding: 'utf8', env: process.env, shell: process.platform === 'win32' });
  const out = `${r.stdout || ''}${r.stderr || ''}`;
  process.stdout.write(out);
  return { ok: r.status === 0, out };
}

if (process.env.SKIP_MIGRATE === '1') {
  console.log('[migrate] SKIP_MIGRATE=1: skipping database migrations.');
  process.exit(0);
}
if (!process.env.DB_URL) {
  console.log('[migrate] DB_URL is not set in this environment: skipping database migrations.');
  process.exit(0);
}

console.log('[migrate] Applying pending database migrations...');
let res = prisma(['migrate', 'deploy']);

if (!res.ok && res.out.includes('P3005')) {
  console.log(`[migrate] Database has no migration history yet (P3005). Marking ${BASELINE} as applied, then retrying.`);
  const resolved = prisma(['migrate', 'resolve', '--applied', BASELINE]);
  if (!resolved.ok) process.exit(1);
  res = prisma(['migrate', 'deploy']);
}

if (!res.ok) {
  console.error('[migrate] Migration failed: stopping the build so the new code is not deployed without its database changes.');
  process.exit(1);
}
console.log('[migrate] Database is up to date.');
