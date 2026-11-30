import { useCallback, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import type { PdrData, Question } from '../data'
import { categoryQuestions, shuffle } from '../data'
import { Quiz } from '../Quiz'
import { Results } from '../Review'
import type { ExamRecord } from '../store'
import {
  EXAM_MAX_ERRORS,
  EXAM_MINUTES,
  EXAM_SIZE,
  addExam,
  getState,
  setCurrentExam,
  updateSettings,
  useStore,
} from '../store'

function pickExam(pool: Question[]): Question[] {
  const picked: Question[] = []
  const perTopic = new Map<number, number>()
  for (const q of shuffle(pool)) {
    const n = perTopic.get(q.t) ?? 0
    if (n >= 2) continue
    perTopic.set(q.t, n + 1)
    picked.push(q)
    if (picked.length === EXAM_SIZE) break
  }
  return picked
}

function formatDuration(sec: number) {
  return `${Math.floor(sec / 60)} хв ${sec % 60} с`
}

export function Exam({ data }: { data: PdrData }) {
  const navigate = useNavigate()
  const current = useStore((s) => s.currentExam)
  const settings = useStore((s) => s.settings)
  const [finished, setFinished] = useState<ExamRecord | null>(null)

  const questions = current
    ? current.ids.map((id) => data.byId.get(id)).filter((q): q is Question => !!q)
    : []

  const onFinish = useCallback(
    (answers: (number | null)[], timeout: boolean) => {
      const ex = getState().currentExam
      if (!ex) return
      const qs = ex.ids.map((id) => data.byId.get(id)!)
      const correct = answers.filter((a, i) => a === qs[i].c).length
      const rec: ExamRecord = {
        id: String(Date.now()),
        date: Date.now(),
        category: ex.category,
        total: qs.length,
        correct,
        wrong: qs.length - correct,
        passed: qs.length - correct <= EXAM_MAX_ERRORS,
        durationSec: Math.min(EXAM_MINUTES * 60, Math.round((Date.now() - ex.startedAt) / 1000)),
        timeout,
        items: qs.map((q, i) => ({ id: q.id, chosen: answers[i] })),
      }
      addExam(rec)
      setFinished(rec)
    },
    [data],
  )

  function start() {
    const qs = pickExam(categoryQuestions(data, settings.category))
    setFinished(null)
    setCurrentExam({
      ids: qs.map((q) => q.id),
      answers: qs.map(() => null),
      startedAt: Date.now(),
      category: settings.category,
    })
  }

  if (finished) {
    const qs = finished.items.map((it) => data.byId.get(it.id)!)
    return (
      <Results
        title={`Іспит · категорія ${finished.category}`}
        questions={qs}
        answers={finished.items.map((it) => it.chosen)}
        passed={finished.passed}
        subtitle={finished.timeout ? 'Час вичерпано' : `Час: ${formatDuration(finished.durationSec)}`}
        actions={
          <>
            <button className="btn btn-primary block" onClick={start}>
              Новий іспит
            </button>
            <Link to="/stats" className="btn btn-secondary block">
              Моя статистика
            </Link>
            <Link to="/" className="btn btn-ghost block">
              На головну
            </Link>
          </>
        }
      />
    )
  }

  if (current && questions.length) {
    const firstEmpty = current.answers.findIndex((a) => a === null)
    return (
      <Quiz
        key={current.startedAt}
        title={`Іспит · ${current.category}`}
        questions={questions}
        initialAnswers={current.answers}
        initialIndex={firstEmpty >= 0 ? firstEmpty : 0}
        feedback={settings.examFeedback}
        deadline={current.startedAt + EXAM_MINUTES * 60 * 1000}
        maxErrors={EXAM_MAX_ERRORS}
        finishLabel="Завершити іспит"
        onAnswersChange={(answers) => {
          const ex = getState().currentExam
          if (ex) setCurrentExam({ ...ex, answers })
        }}
        onFinish={onFinish}
        onExit={() => {
          if (confirm('Вийти з іспиту? Його можна буде продовжити, поки не скінчиться час.')) navigate('/')
        }}
      />
    )
  }

  return (
    <div className="page">
      <h1>Іспит</h1>
      <div className="card">
        <ul className="rules">
          <li>
            <b>{EXAM_SIZE}</b> випадкових питань з усіх тем категорії <b>{settings.category}</b>
          </li>
          <li>
            <b>{EXAM_MINUTES} хвилин</b> на все
          </li>
          <li>
            Іспит складено, якщо помилок <b>не більше {EXAM_MAX_ERRORS}</b>
          </li>
        </ul>
        <label className="switch-row">
          <span>
            Показувати правильну відповідь і пояснення одразу
            <span className="muted small block">На справжньому іспиті пояснень немає</span>
          </span>
          <input
            type="checkbox"
            checked={settings.examFeedback}
            onChange={(e) => updateSettings({ examFeedback: e.target.checked })}
          />
        </label>
      </div>
      <button className="btn btn-primary block big" onClick={start}>
        Почати іспит
      </button>
      <Link to="/settings" className="btn btn-ghost block">
        Змінити категорію
      </Link>
    </div>
  )
}

export function ExamReview({ data }: { data: PdrData }) {
  const { id } = useParams()
  const rec = useStore((s) => s.exams.find((e) => e.id === id))
  if (!rec) return <p className="empty">Іспит не знайдено</p>
  const qs = rec.items.map((it) => data.byId.get(it.id)).filter((q): q is Question => !!q)
  return (
    <Results
      title={`Іспит від ${new Date(rec.date).toLocaleString('uk-UA', { dateStyle: 'medium', timeStyle: 'short' })}`}
      questions={qs}
      answers={rec.items.map((it) => it.chosen)}
      passed={rec.passed}
      subtitle={`Категорія ${rec.category} · ${rec.timeout ? 'час вичерпано' : formatDuration(rec.durationSec)}`}
      actions={
        <Link to="/stats" className="btn btn-ghost block">
          ← До статистики
        </Link>
      }
    />
  )
}
