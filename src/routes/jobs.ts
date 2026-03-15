import type { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import {
  createJobSchema,
  updateJobSchema,
  listJobsQuerySchema,
  listRunsQuerySchema,
  jobIdParamSchema,
  type CreateJobBody,
  type UpdateJobBody,
  type ListJobsQuery,
  type ListRunsQuery,
} from '../schemas/job.js';
import { JobRepository } from '../repositories/job-repository.js';
import { jobRecordToResponse, jobRunRecordToResponse } from '../types.js';

export default async function jobsRoutes(app: FastifyInstance): Promise<void> {
  const repo = new JobRepository();

  app.post<{
    Body: CreateJobBody;
  }>('/', async (request: FastifyRequest<{ Body: CreateJobBody }>, reply: FastifyReply) => {
    const parsed = createJobSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({
        error: { code: 'VALIDATION_ERROR', message: parsed.error.message },
      });
    }
    const job = await repo.create(parsed.data);
    return reply.status(201).send(jobRecordToResponse(job));
  });

  app.get<{
    Querystring: ListJobsQuery;
  }>('/', async (request: FastifyRequest<{ Querystring: ListJobsQuery }>, reply: FastifyReply) => {
    const parsed = listJobsQuerySchema.safeParse(request.query);
    if (!parsed.success) {
      return reply.status(400).send({
        error: { code: 'VALIDATION_ERROR', message: parsed.error.message },
      });
    }
    const result = await repo.list(parsed.data);
    return reply.send({
      items: result.items.map(jobRecordToResponse),
      total: result.total,
      page: result.page,
      limit: result.limit,
    });
  });

  app.get<{
    Params: { id: string };
  }>('/:id', async (request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) => {
    const parsed = jobIdParamSchema.safeParse(request.params);
    if (!parsed.success) {
      return reply.status(400).send({
        error: { code: 'VALIDATION_ERROR', message: 'Invalid job id' },
      });
    }
    const job = await repo.getById(parsed.data.id);
    if (!job) return reply.status(404).send({ error: { code: 'NOT_FOUND', message: 'Job not found' } });
    return reply.send(jobRecordToResponse(job));
  });

  app.put<{
    Params: { id: string };
    Body: UpdateJobBody;
  }>('/:id', async (request: FastifyRequest<{ Params: { id: string }; Body: UpdateJobBody }>, reply: FastifyReply) => {
    const paramParsed = jobIdParamSchema.safeParse(request.params);
    if (!paramParsed.success) {
      return reply.status(400).send({
        error: { code: 'VALIDATION_ERROR', message: 'Invalid job id' },
      });
    }
    const bodyParsed = updateJobSchema.safeParse(request.body);
    if (!bodyParsed.success) {
      return reply.status(400).send({
        error: { code: 'VALIDATION_ERROR', message: bodyParsed.error.message },
      });
    }
    const job = await repo.update(paramParsed.data.id, bodyParsed.data);
    if (!job) return reply.status(404).send({ error: { code: 'NOT_FOUND', message: 'Job not found' } });
    return reply.send(jobRecordToResponse(job));
  });

  app.delete<{
    Params: { id: string };
  }>('/:id', async (request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) => {
    const parsed = jobIdParamSchema.safeParse(request.params);
    if (!parsed.success) {
      return reply.status(400).send({
        error: { code: 'VALIDATION_ERROR', message: 'Invalid job id' },
      });
    }
    const deleted = await repo.delete(parsed.data.id);
    if (!deleted) return reply.status(404).send({ error: { code: 'NOT_FOUND', message: 'Job not found' } });
    return reply.status(204).send();
  });

  app.get<{
    Params: { id: string };
    Querystring: ListRunsQuery;
  }>(
    '/:id/runs',
    async (
      request: FastifyRequest<{ Params: { id: string }; Querystring: ListRunsQuery }>,
      reply: FastifyReply
    ) => {
      const paramParsed = jobIdParamSchema.safeParse(request.params);
      if (!paramParsed.success) {
        return reply.status(400).send({
          error: { code: 'VALIDATION_ERROR', message: 'Invalid job id' },
        });
      }
      const queryParsed = listRunsQuerySchema.safeParse(request.query);
      if (!queryParsed.success) {
        return reply.status(400).send({
          error: { code: 'VALIDATION_ERROR', message: queryParsed.error.message },
        });
      }
      const result = await repo.getRuns(paramParsed.data.id, queryParsed.data);
      if (!result) return reply.status(404).send({ error: { code: 'NOT_FOUND', message: 'Job not found' } });
      return reply.send({
        items: result.items.map(jobRunRecordToResponse),
        total: result.total,
        page: result.page,
        limit: result.limit,
      });
    }
  );
}
