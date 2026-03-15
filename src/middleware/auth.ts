import type { FastifyRequest, FastifyReply } from 'fastify';

const API_KEY_HEADER = 'x-api-key';

export function requireApiKey(apiKey: string) {
  return function authMiddleware(
    request: FastifyRequest,
    reply: FastifyReply,
    done: (err?: Error) => void
  ): void {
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
