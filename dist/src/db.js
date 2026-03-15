import pg from 'pg';
let pool = null;
export function getPool() {
    if (!pool) {
        const url = process.env.DATABASE_URL;
        if (!url)
            throw new Error('DATABASE_URL is required');
        pool = new pg.Pool({
            connectionString: url,
            max: 20,
            idleTimeoutMillis: 30000,
            connectionTimeoutMillis: 5000,
        });
    }
    return pool;
}
export async function closePool() {
    if (pool) {
        await pool.end();
        pool = null;
    }
}
//# sourceMappingURL=db.js.map