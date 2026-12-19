import { useState } from 'react';
import {
  ArrowDown,
  ArrowRight,
  Check,
  CheckCircle2,
  Clipboard,
  Clock3,
  FileText,
  ListTodo,
  LoaderCircle,
  RotateCcw,
  Sparkles,
  Users,
  WandSparkles,
} from 'lucide-react';

type Task = {
  description: string;
  assignee: string | null;
  deadline: string | null;
};
type MeetingResult = { summary: string; tasks: Task[] };

const SAMPLE =
  'Договорились выпустить первую версию в пятницу. Аня подготовит макет, Борис проверит форму. Ещё нужно согласовать тексты уведомлений, но кто этим займётся, пока не решили.';

const API_URL = import.meta.env.VITE_API_URL || '';

export default function App() {
  const [transcript, setTranscript] = useState('');
  const [result, setResult] = useState<MeetingResult | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);


  async function handleSummarize() {
    if (!transcript.trim()) {
      setError('Добавьте текст встречи — и я подготовлю итоги.');
      setResult(null);
      return;
    }

    if (transcript.length > 30_000) {
      setError('Текст слишком длинный. Максимальный размер — 30 000 символов.');
      return;
    }

    setLoading(true);
    setError('');
    setResult(null);
    setCopied(false);

    try {
      const response = await fetch(
        `${API_URL.replace(/\/$/, '')}/api/summarize`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ transcript }),
        },
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          data.error || 'Не удалось обработать встречу. Попробуйте ещё раз.',
        );
      }

      if (typeof data.summary !== 'string' || !Array.isArray(data.tasks)) {
        throw new Error('Получен ответ в неожиданном формате. Попробуйте ещё раз.');
      }

      setResult(data as MeetingResult);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Похоже, соединение прервалось. Проверьте интернет и повторите попытку.',
      );
    } finally {
      setLoading(false);
    }
  }

  async function copyResult() {
    if (!result) return;

    const tasks = result.tasks.length
      ? result.tasks
          .map(
            (task) =>
              `• ${task.assignee ? `${task.assignee} — ` : ''}${task.description}${task.deadline ? ` (срок: ${task.deadline})` : ''}`,
          )
          .join('\n')
      : 'Задачи на встрече не обсуждались.';

    const text = `РЕЗЮМЕ ВСТРЕЧИ\n${result.summary}\n\nЗАДАЧИ\n${tasks}`;

    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setError('Не удалось скопировать результат. Выделите текст вручную.');
    }
  }

  function loadExample() {
    setTranscript(SAMPLE);
    setError('');
    setResult(null);
  }

  function reset() {
    setTranscript('');
    setResult(null);
    setError('');
    setCopied(false);
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="#top" aria-label="Briefly — на главную">
          <span className="brand-mark">
            <Sparkles size={17} strokeWidth={2.3} />
          </span>
          <span>
            briefly<span className="brand-period">.</span>
          </span>
        </a>
        <div className="topbar-note">
          <span className="status-dot" /> AI-помощник для встреч
        </div>
      </header>

      <main id="top" className="main-content">
        <section className="hero">
          <div className="eyebrow">
            <span className="eyebrow-line" /> МЕНЬШЕ РУТИНЫ — БОЛЬШЕ ДЕЛА
          </div>
          <h1>
            Встреча закончилась.
            <br />
            <span>Ясность осталась.</span>
          </h1>
          <p className="hero-copy">
            Превратите длинную расшифровку в короткое резюме
            <br className="desktop-break" /> и понятный список следующих шагов.
          </p>
          <div className="hero-points">
            <span>
              <Check size={14} /> Только важное
            </span>
            <span>
              <Check size={14} /> Никаких выдуманных сроков
            </span>
            <span>
              <Check size={14} /> Результат за минуту
            </span>
          </div>
        </section>

        <section className="workspace" aria-label="Обработка встречи">
          <div className="workspace-heading">
            <div>
              <div className="section-kicker">ВАШЕ РАБОЧЕЕ ПРОСТРАНСТВО</div>
              <h2>Разберём вашу встречу</h2>
            </div>
            <div className="step-indicator">
              <span>01</span>
              <i />
              02
            </div>
          </div>

          <div className="input-card">
            <div className="card-topline">
              <label htmlFor="transcript">Текст встречи</label>
              <button
                className="example-button"
                type="button"
                onClick={loadExample}
              >
                <WandSparkles size={14} /> Вставить пример
              </button>
            </div>

            <textarea
              id="transcript"
              className="transcript-input"
              placeholder="Вставьте сюда расшифровку вашей встречи..."
              value={transcript}
              onChange={(event) => {
                setTranscript(event.target.value);
                setError('');
                setResult(null);
              }}
              maxLength={30000}
              disabled={loading}
              rows={9}
            />

            <div className="input-footer">
              <span>{transcript.length.toLocaleString('ru-RU')} / 30 000 символов</span>
            </div>

            {error && (
              <div className="error-message" role="alert">
                {error}
              </div>
            )}

            <div className="submit-row">

              <div className="privacy-note">
                <span className="privacy-icon">
                  <CheckCircle2 size={15} />
                </span>
                Никаких догадок — только то, что обсудили
              </div>
              <button
                className="primary-button"
                type="button"
                onClick={handleSummarize}
                disabled={loading}
              >
                {loading ? (
                  <>
                    <LoaderCircle className="spin" size={17} /> Анализирую…
                  </>
                ) : (
                  <>
                    Составить итоги <ArrowRight size={17} />
                  </>
                )}
              </button>
            </div>
          </div>

          {loading && (
            <div className="loading-card" role="status" aria-live="polite">
              <div className="loading-orbit">
                <Sparkles size={20} />
              </div>
              <div>
                <strong>Вникаю в детали встречи</strong>
                <span>
                  Выделяю решения, задачи и подтверждённые сроки…
                </span>
              </div>
              <div className="loading-bars">
                <i />
                <i />
                <i />
              </div>
            </div>
          )}

          {result && !loading && (
            <section className="results" aria-live="polite">
              <div className="results-heading">
                <div>
                  <div className="section-kicker">ГОТОВО К РАБОТЕ</div>
                  <h2>Итоги вашей встречи</h2>
                </div>
                <button
                  className="copy-button"
                  onClick={copyResult}
                  type="button"
                >
                  <Clipboard size={15} />{' '}
                  {copied ? 'Скопировано' : 'Копировать'}
                </button>
              </div>

              <article className="result-card summary-card">
                <div className="result-card-title">
                  <span className="result-icon purple">
                    <FileText size={17} />
                  </span>
                  <div>
                    <span className="result-overline">ГЛАВНОЕ</span>
                    <h3>Краткое резюме</h3>
                  </div>
                </div>
                <p className="summary-text">{result.summary}</p>
              </article>

              <article className="result-card tasks-card">
                <div className="result-card-title">
                  <span className="result-icon green">
                    <ListTodo size={18} />
                  </span>
                  <div>
                    <span className="result-overline">ЧТО ДАЛЬШЕ</span>
                    <h3>
                      Список задач <span className="task-count">{result.tasks.length}</span>
                    </h3>
                  </div>
                </div>

                {result.tasks.length > 0 ? (
                  <div className="task-list">
                    {result.tasks.map((task, index) => (
                      <div
                        className="task-item"
                        key={`${index}-${task.description}`}
                      >
                        <span className="task-number">
                          {String(index + 1).padStart(2, '0')}
                        </span>
                        <div className="task-main">
                          <p>{task.description}</p>
                          <div className="task-meta">
                            {task.assignee && (
                              <span>
                                <Users size={13} /> {task.assignee}
                              </span>
                            )}
                            {task.deadline && (
                              <span>
                                <Clock3 size={13} /> {task.deadline}
                              </span>
                            )}
                            {!task.assignee && !task.deadline && (
                              <span className="not-specified">
                                Ответственный и срок не указаны
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="empty-tasks">
                    <span className="empty-check">
                      <Check size={18} />
                    </span>
                    <div>
                      <strong>Задач не обнаружено</strong>
                      <p>
                        На этой встрече конкретные задачи не обсуждались.
                      </p>
                    </div>
                  </div>
                )}
              </article>

              <div className="result-footer">
                <span>
                  <CheckCircle2 size={14} /> Анализ завершён
                </span>
                <button type="button" onClick={reset}>
                  <RotateCcw size={14} /> Новая встреча
                </button>
              </div>
            </section>
          )}
        </section>

        {!result && !loading && (
          <div className="how-it-works">
            <div className="how-icon">
              <ArrowDown size={16} />
            </div>
            <div>
              <strong>Как это работает</strong>
              <span>
                Вставьте текст → ИИ выделит главное → Получите готовые итоги
              </span>
            </div>
            <div className="how-decoration">
              <span />
              <span />
              <span />
            </div>
          </div>
        )}
      </main>

      <footer className="footer">
        <span>
          briefly<span className="brand-period">.</span>
        </span>
        <span>Ваше время — для важных решений.</span>
        <span className="footer-version">Сделано с вниманием к деталям</span>
      </footer>
    </div>
  );
}