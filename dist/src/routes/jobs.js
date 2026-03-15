import { createJobSchema, updateJobSchema, listJobsQuerySchema, listRunsQuerySchema, jobIdParamSchema, } from '../schemas/job.js';
import { JobRepository } from '../repositories/job-repository.js';
import { jobRecordToResponse, jobRunRecordToResponse } from '../types.js';
export default async function jobsRoutes(app) {
    const repo = new JobRepository();
    app.post('/', async (request, reply) => {
        const parsed = createJobSchema.safeParse(request.body);
        if (!parsed.success) {
            return reply.status(400).send({
                error: { code: 'VALIDATION_ERROR', message: parsed.error.message },
            });
        }
        const job = await repo.create(parsed.data);
        return reply.status(201).send(jobRecordToResponse(job));
    });
    app.get('/', async (request, reply) => {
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
    app.get('/:id', async (request, reply) => {
        const parsed = jobIdParamSchema.safeParse(request.params);
        if (!parsed.success) {
            return reply.status(400).send({
                error: { code: 'VALIDATION_ERROR', message: 'Invalid job id' },
            });
        }
        const job = await repo.getById(parsed.data.id);
        if (!job)
            return reply.status(404).send({ error: { code: 'NOT_FOUND', message: 'Job not found' } });
        return reply.send(jobRecordToResponse(job));
    });
    app.put('/:id', async (request, reply) => {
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
        if (!job)
            return reply.status(404).send({ error: { code: 'NOT_FOUND', message: 'Job not found' } });
        return reply.send(jobRecordToResponse(job));
    });
    app.delete('/:id', async (request, reply) => {
        const parsed = jobIdParamSchema.safeParse(request.params);
        if (!parsed.success) {
            return reply.status(400).send({
                error: { code: 'VALIDATION_ERROR', message: 'Invalid job id' },
            });
        }
        const deleted = await repo.delete(parsed.data.id);
        if (!deleted)
            return reply.status(404).send({ error: { code: 'NOT_FOUND', message: 'Job not found' } });
        return reply.status(204).send();
    });
    app.get('/:id/runs', async (request, reply) => {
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
        if (!result)
            return reply.status(404).send({ error: { code: 'NOT_FOUND', message: 'Job not found' } });
        return reply.send({
            items: result.items.map(jobRunRecordToResponse),
            total: result.total,
            page: result.page,
            limit: result.limit,
        });
    });
}
//# sourceMappingURL=jobs.js.map