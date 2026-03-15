/**
 * Simple SQL migration runner: runs *.sql in migrations/ in order.
 * Usage: npx tsx migrate.ts [up|down]
 * Default: up. Down removes tables in reverse order (job_runs first, then jobs).
 */
import { readdir, readFile } from 'fs/promises';
import { join } from 'path';
import pg from 'pg';
const MIGRATIONS_DIR = join(process.cwd(), 'migrations');
async function getPool() {
    const url = process.env.DATABASE_URL;
    if (!url)
        throw new Error('DATABASE_URL is required');
    return new pg.Pool({ connectionString: url, max: 1 });
}
async function ensureMigrationsTable(client) {
    await client.query(`
    CREATE TABLE IF NOT EXISTS _migrations (
      name VARCHAR(255) PRIMARY KEY,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )
  `);
}
async function getAppliedMigrations(client) {
    const r = await client.query('SELECT name FROM _migrations ORDER BY name');
    return new Set(r.rows.map((row) => row.name));
}
async function up(pool) {
    const files = (await readdir(MIGRATIONS_DIR))
        .filter((f) => f.endsWith('.sql'))
        .sort();
    const client = await pool.connect();
    try {
        await ensureMigrationsTable(client);
        const applied = await getAppliedMigrations(client);
        for (const file of files) {
            const name = file.replace(/\.sql$/, '');
            if (applied.has(name))
                continue;
            const path = join(MIGRATIONS_DIR, file);
            const sql = await readFile(path, 'utf-8');
            await client.query(sql);
            await client.query('INSERT INTO _migrations (name) VALUES ($1)', [name]);
            console.log('Applied:', file);
        }
    }
    finally {
        client.release();
    }
}
async function down(pool) {
    const client = await pool.connect();
    try {
        await client.query('DROP TABLE IF EXISTS job_runs');
        await client.query('DROP TABLE IF EXISTS jobs');
        await client.query('DROP TABLE IF EXISTS _migrations');
        console.log('Down: dropped job_runs, jobs, _migrations');
    }
    finally {
        client.release();
    }
}
async function main() {
    const cmd = process.argv[2] || 'up';
    const pool = await getPool();
    try {
        if (cmd === 'down')
            await down(pool);
        else
            await up(pool);
    }
    finally {
        await pool.end();
    }
}
main().catch((err) => {
    console.error(err);
    process.exit(1);
});
//# sourceMappingURL=migrate.js.map