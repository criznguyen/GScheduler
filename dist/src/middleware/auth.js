const API_KEY_HEADER = 'x-api-key';
export function requireApiKey(apiKey) {
    return function authMiddleware(request, reply, done) {
        const key = request.headers[API_KEY_HEADER];
        if (!key || typeof key !== 'string' || key !== apiKey) {
            reply.status(401).send({
                error: { code: 'UNAUTHORIZED', message: 'Missing or invalid X-API-Key' },
            });
            return done();
        }
        done();
    };
}
//# sourceMappingURL=auth.js.map