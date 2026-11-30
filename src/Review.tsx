import { useState } from 'react'
import type { Question } from './data'
import { imageUrl } from './data'
import { Markdown } from './Markdown'

export function ReviewItem({ q, chosen, n }: { q: Question; chosen?: number | null; n: number | string }) {
  const [open, setOpen] = useState(false)
  const status = chosen === undefined ? 'plain' : chosen === null ? 'skip' : chosen === q.c ? 'ok' : 'bad'
  return (
    <div className={'review review-' + status}>
      <button className="review-head" onClick={() => setOpen(!open)}>
        <span className="review-n">{n}</span>
        <span className="review-q">{q.q}</span>
        <span className="review-chev">{open ? '▴' : '▾'}</span>
      </button>
      {open && (
        <div className="review-body">
          {q.img && <img className="review-img" src={imageUrl(q.img)} alt="" />}
          <ol className="review-answers">
            {q.a.map((a, i) => (
              <li
                key={i}
                className={i === q.c ? 'ra-ok' : i === chosen ? 'ra-bad' : ''}
              >
                {a}
                {i === q.c && ' ✓'}
                {chosen !== undefined && i === chosen && i !== q.c && ' ✗ (ваша відповідь)'}
              </li>
            ))}
          </ol>
          {chosen === null && <p className="muted">Ви не відповіли на це питання.</p>}
          {q.e && (
            <div className="explain explain-neutral">
              <Markdown text={q.e} />
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export function Results({
  title,
  questions,
  answers,
  passed,
  subtitle,
  actions,
}: {
  title: string
  questions: Question[]
  answers: (number | null)[]
  passed?: boolean
  subtitle?: string
  actions: React.ReactNode
}) {
  const correct = answers.filter((a, i) => a === questions[i].c).length
  const pct = questions.length ? Math.round((correct / questions.length) * 100) : 0
  const [filter, setFilter] = useState<'all' | 'bad'>('bad')
  const wrongIdx = questions.map((_, i) => i).filter((i) => answers[i] !== questions[i].c)
  const shown = filter === 'all' ? questions.map((_, i) => i) : wrongIdx
  return (
    <div className="page">
      <div className={'result-card' + (passed === undefined ? '' : passed ? ' result-pass' : ' result-fail')}>
        <div className="result-title">{title}</div>
        {passed !== undefined && <div className="result-verdict">{passed ? 'Іспит складено 🎉' : 'Іспит не складено'}</div>}
        <div className="ring" style={{ ['--p' as string]: pct }}>
          <span>{pct}%</span>
        </div>
        <div className="result-nums">
          <span className="ok-text">✓ {correct}</span>
          <span className="bad-text">✗ {questions.length - correct}</span>
          <span>із {questions.length}</span>
        </div>
        {subtitle && <div className="muted">{subtitle}</div>}
      </div>
      <div className="actions-col">{actions}</div>
      <div className="seg">
        <button className={filter === 'bad' ? 'seg-on' : ''} onClick={() => setFilter('bad')}>
          Помилки ({wrongIdx.length})
        </button>
        <button className={filter === 'all' ? 'seg-on' : ''} onClick={() => setFilter('all')}>
          Усі питання
        </button>
      </div>
      {shown.length === 0 && <p className="empty">Жодної помилки — чудово!</p>}
      {shown.map((i) => (
        <ReviewItem key={questions[i].id} q={questions[i]} chosen={answers[i]} n={i + 1} />
      ))}
    </div>
  )
}
