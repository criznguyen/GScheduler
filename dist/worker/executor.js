const EXECUTION_TIMEOUT_MS = 30_000;
export async function executeJob(job) {
    const config = job.handler_config;
    if (job.handler_type !== 'http' || !config?.url) {
        return { success: false, errorMessage: 'Invalid handler config' };
    }
    const url = config.url;
    const method = (config.method || 'POST').toUpperCase();
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), EXECUTION_TIMEOUT_MS);
    try {
        const res = await fetch(url, {
            method,
            signal: controller.signal,
            headers: { 'Content-Type': 'application/json' },
            body: method !== 'GET' ? undefined : undefined,
        });
        clearTimeout(timeout);
        if (res.ok)
            return { success: true, statusCode: res.status };
        const text = await res.text();
        return {
            success: false,
            statusCode: res.status,
            errorMessage: `HTTP ${res.status}: ${text.slice(0, 500)}`,
        };
    }
    catch (err) {
        clearTimeout(timeout);
        const message = err instanceof Error ? err.message : String(err);
        return { success: false, errorMessage: message };
    }
}
//# sourceMappingURL=executor.js.map