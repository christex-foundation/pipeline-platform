import { DelayedError, type Job } from 'bullmq';
import type { Redis } from 'ioredis';
import pino from 'pino';
import { expect, it, vi } from 'vitest';
import { wrapProcessor, type JobData } from '../src/jobs/run-job';

// In-memory stand-in for the two Redis calls the lock uses: SET NX and the compare-and-delete script.
const fakeRedis = () => {
  const keys = new Map<string, string>();
  return {
    set: async (k: string, v: string, ..._opts: unknown[]) => (keys.has(k) ? null : (keys.set(k, v), 'OK')),
    eval: async (_script: string, _n: number, k: string, v: string) =>
      keys.get(k) === v ? (keys.delete(k), 1) : 0,
  } as unknown as Redis;
};
const job = (id: string, aggregateId: string) =>
  ({
    id,
    name: 'task.publish_issue',
    data: { aggregateId, payload: {} },
    attemptsMade: 0,
    opts: { attempts: 3 },
    moveToDelayed: vi.fn(async () => {}),
  }) as unknown as Job<JobData> & { moveToDelayed: ReturnType<typeof vi.fn> };

it('jobs sharing a concurrency key never run at the same time; other keys are not held up', async () => {
  let release!: () => void;
  const running: string[] = [];
  const handler = wrapProcessor(
    {
      concurrencyKey: (j) => `task-issue:${j.data.aggregateId}`,
      run: async (j) => {
        running.push(j.id!);
        if (j.id === 'a') await new Promise<void>((r) => (release = r));
      },
    },
    { redis: fakeRedis(), log: pino({ level: 'silent' }) },
  );

  const first = handler(job('a', 'task-1'));
  await vi.waitFor(() => expect(running).toEqual(['a']));

  const second = job('b', 'task-1');
  await expect(handler(second)).rejects.toBeInstanceOf(DelayedError);
  expect(second.moveToDelayed).toHaveBeenCalled();
  await handler(job('c', 'task-2'));
  expect(running).toEqual(['a', 'c']);

  release();
  await first;
  await handler(job('b', 'task-1'));
  expect(running).toEqual(['a', 'c', 'b']);
});
