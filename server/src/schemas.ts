import { z } from 'zod';

export const requestSchema = z.object({
  transcript: z.string()
    .trim()
    .min(1, 'Введите текст встречи.')
    .max(30_000, 'Текст слишком длинный. Максимум — 30 000 символов.'),
});

export const meetingResultSchema = z.object({
  summary: z.string().trim().min(1).max(4_000),
  tasks: z.array(z.object({
    description: z.string().trim().min(1).max(500),
    assignee: z.string().trim().min(1).max(120).nullable(),
    deadline: z.string().trim().min(1).max(120).nullable(),
  }).strict()).max(50),
}).strict();

export type MeetingResult = z.infer<typeof meetingResultSchema>;