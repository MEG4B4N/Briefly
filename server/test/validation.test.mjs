import test from 'node:test';
import assert from 'node:assert/strict';

import {
  requestSchema,
  meetingResultSchema,
} from '../dist/schemas.js';

test('rejects empty and whitespace-only transcripts', () => {
  assert.equal(requestSchema.safeParse({ transcript: '' }).success, false);
  assert.equal(requestSchema.safeParse({ transcript: '   \n  ' }).success, false);
});

test('trims transcript and accepts a valid request', () => {
  const result = requestSchema.parse({
    transcript: '  Обсудили запуск.  ',
  });

  assert.equal(result.transcript, 'Обсудили запуск.');
});

test('rejects transcript over 30,000 characters', () => {
  assert.equal(
    requestSchema.safeParse({
      transcript: 'x'.repeat(30_001),
    }).success,
    false,
  );
});

test('accepts tasks without assignees or deadlines', () => {
  const result = meetingResultSchema.parse({
    summary: 'Команда обсудила запуск.',
    tasks: [{
      description: 'Подготовить макет.',
      assignee: null,
      deadline: null,
    }],
  });

  assert.equal(result.tasks[0].assignee, null);
  assert.equal(result.tasks[0].deadline, null);
});

test('accepts a meeting with no tasks', () => {
  const result = meetingResultSchema.parse({
    summary: 'Обсудили планы.',
    tasks: [],
  });

  assert.deepEqual(result.tasks, []);
});

test('rejects malformed model output', () => {
  assert.equal(
    meetingResultSchema.safeParse({
      summary: '',
      tasks: [],
    }).success,
    false,
  );

  assert.equal(
    meetingResultSchema.safeParse({
      summary: 'Обсудили планы.',
      tasks: [{
        description: 'Подготовить макет.',
        assignee: null,
        deadline: null,
        extra: true,
      }],
    }).success,
    false,
  );
});