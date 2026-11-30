import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import type { PdrData, Question } from '../data'
import { categoryQuestions, shuffle } from '../data'
import { Quiz } from '../Quiz'
import { Results } from '../Review'
import { getState } from '../store'

type Session = { key: number; questions: Question[]; start: number }

function Runner({
  title,
  build,
  emptyText,
  backTo,
}: {
  title: string
  build: () => { questions: Question[]; start: number }
  emptyText: string
  backTo: string
}) {
  const navigate = useNavigate()
  const [session, setSession] = useState<Session>(() => ({ key: 0, ...build() }))
  const [result, setResult] = useState<(number | null)[] | null>(null)

  if (session.questions.length === 0) {
    return (
      <div className="page">
        <h1>{title}</h1>
        <p className="empty">{emptyText}</p>
        <Link to={backTo} className="btn btn-primary block">
          Назад
        </Link>
      </div>
    )
  }

  if (result) {
    const wrong = session.questions.filter((q, i) => result[i] !== q.c)
    return (
      <Results
        title={title}
        questions={session.questions}
        answers={result}
        actions={
          <>
            {wrong.length > 0 && (
              <button
                className="btn btn-primary block"
                onClick={() => {
                  setSession({ key: session.key + 1, questions: wrong, start: 0 })
                  setResult(null)
                }}
              >
                Повторити помилки ({wrong.length})
              </button>
            )}
            <button
              className="btn btn-secondary block"
              onClick={() => {
                setSession({ key: session.key + 1, ...build(), start: 0 })
                setResult(null)
              }}
            >
              Пройти ще раз
            </button>
            <Link to={backTo} className="btn btn-ghost block">
              Назад
            </Link>
          </>
        }
      />
    )
  }

  return (
    <Quiz
      key={session.key}
      title={title}
      questions={session.questions}
      initialIndex={session.start}
      feedback
      onFinish={(answers) => setResult(answers)}
      onExit={() => navigate(backTo)}
    />
  )
}

export function TopicPractice({ data }: { data: PdrData }) {
  const { id } = useParams()
  const topic = data.topicById.get(Number(id))
  if (!topic) return <p className="empty">Тему не знайдено</p>
  return (
    <Runner
      key={topic.id}
      title={`${topic.num}. ${topic.name}`}
      backTo="/topics"
      emptyText="У темі немає питань"
      build={() => {
        const qs = data.byTopic.get(topic.id) ?? []
        const stats = getState().q
        const first = qs.findIndex((q) => !stats[q.id])
        return { questions: qs, start: first > 0 ? first : 0 }
      }}
    />
  )
}

const KINDS: Record<string, { title: string; empty: string }> = {
  mistakes: { title: 'Мої помилки', empty: 'Помилок поки немає. Розв’язуйте теми чи іспити — сюди потраплять питання, на які ви відповіли неправильно.' },
  random: { title: '20 випадкових', empty: 'Немає питань' },
  new: { title: 'Нові питання', empty: 'Ви вже бачили всі питання вашої категорії 💪' },
  saved: { title: 'Обране', empty: 'Тут поки порожньо. Натисніть ☆ у питанні, щоб зберегти його.' },
  hard: { title: 'Найскладніші для мене', empty: 'Поки немає статистики помилок.' },
}

export function Practice({ data }: { data: PdrData }) {
  const { kind = 'random' } = useParams()
  const meta = KINDS[kind] ?? KINDS.random
  return (
    <Runner
      key={kind}
      title={meta.title}
      backTo="/"
      emptyText={meta.empty}
      build={() => {
        const st = getState()
        const pool = categoryQuestions(data, st.settings.category)
        let qs: Question[]
        if (kind === 'mistakes') qs = shuffle(data.questions.filter((q) => st.q[q.id] && !st.q[q.id].last))
        else if (kind === 'new') qs = shuffle(pool.filter((q) => !st.q[q.id])).slice(0, 20)
        else if (kind === 'saved') qs = st.saved.map((id) => data.byId.get(id)).filter((q): q is Question => !!q)
        else if (kind === 'hard')
          qs = data.questions
            .filter((q) => (st.q[q.id]?.w ?? 0) > 0)
            .sort((a, b) => st.q[b.id].w / (st.q[b.id].r + st.q[b.id].w) - st.q[a.id].w / (st.q[a.id].r + st.q[a.id].w) || st.q[b.id].w - st.q[a.id].w)
            .slice(0, 20)
        else qs = shuffle(pool).slice(0, 20)
        return { questions: qs, start: 0 }
      }}
    />
  )
}
