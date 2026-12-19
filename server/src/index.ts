import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { ZodError } from 'zod';
import { requestSchema } from './schemas.js';
import { summarizeMeeting, ProviderError } from './ai.js';

const app = express();
const port = Number(process.env.PORT) || 3001;

const allowedOrigins = process.env.CORS_ORIGIN
  ?.split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(cors({
  origin(origin, callback) {
    if (!origin || !allowedOrigins || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    return callback(new Error('Origin is not allowed by CORS'));
  },
}));

app.use(express.json({ limit: '100kb' }));

app.get('/api/health', (_req, res) => {
  return res.json({ status: 'ok' });
});

app.post('/api/summarize', async (req, res) => {
  const input = requestSchema.safeParse(req.body);

  if (!input.success) {
    const message = input.error.issues[0]?.message || 'Проверьте введённый текст.';
    return res.status(400).json({ error: message });
  }

  const { transcript } = input.data;

  try {
    const result = await summarizeMeeting(transcript);
    return res.json(result);
  } catch (error) {
    console.error('[summarize:gemini]', error);

    if (error instanceof Error && error.message.includes('GEMINI_API_KEY')) {
      return res.status(503).json({
        error: 'Не настроен API-ключ Gemini. Проверьте настройки сервера.',
      });
    }

    if (error instanceof ProviderError) {
      if (error.status === 401 || error.status === 403) {
        return res.status(503).json({
          error: 'Не удалось авторизоваться в Gemini. Проверьте API-ключ и доступ.',
        });
      }

      if (error.status === 429) {
        return res.status(429).json({
          error: 'У Gemini временно недоступен запрос или исчерпан лимит. Попробуйте позже.',
        });
      }

      if (error.status === 404) {
        return res.status(502).json({
          error: 'Модель Gemini не найдена или недоступна. Проверьте GEMINI_MODEL.',
        });
      }

      if (error.status >= 500) {
        return res.status(502).json({
          error: 'Gemini временно недоступен. Попробуйте ещё раз.',
        });
      }

      return res.status(502).json({
        error: 'Не удалось обработать встречу через Gemini. Проверьте настройки и попробуйте ещё раз.',
      });
    }

    if (error instanceof Error && error.name === 'TimeoutError') {
      return res.status(504).json({
        error: 'Gemini не ответил вовремя. Попробуйте ещё раз.',
      });
    }

    return res.status(502).json({
      error: 'Не удалось обработать встречу. Проверьте соединение и попробуйте ещё раз.',
    });
  }
});

app.use((_req, res) => {
  return res.status(404).json({ error: 'Страница не найдена.' });
});

app.use((
  error: unknown,
  _req: express.Request,
  res: express.Response,
  _next: express.NextFunction,
) => {
  if (error instanceof SyntaxError) {
    return res.status(400).json({ error: 'Некорректный формат запроса.' });
  }

  if (
    typeof error === 'object' &&
    error !== null &&
    'status' in error &&
    typeof error.status === 'number' &&
    error.status === 413
  ) {
    return res.status(413).json({ error: 'Запрос слишком большой.' });
  }

  if (error instanceof ZodError) {
    return res.status(400).json({ error: 'Проверьте введённые данные.' });
  }

  console.error('[server]', error);
  return res.status(500).json({ error: 'Внутренняя ошибка сервера.' });
});

app.listen(port, () => {
  console.log(`Meeting Brief API is running on port ${port}`);
});