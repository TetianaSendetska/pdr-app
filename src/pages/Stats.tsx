import { useState } from 'react'
import { Link } from 'react-router-dom'
import type { PdrData } from '../data'
import { categoryQuestions } from '../data'
import { dayKey, useStore } from '../store'

export function Stats({ data }: { data: PdrData }) {
  const stats = useStore((s) => s.q)
  const exams = useStore((s) => s.exams)
  const daily = useStore((s) => s.daily)
  const category = useStore((s) => s.settings.category)
  const [allTopics, setAllTopics] = useState(false)

  const pool = categoryQuestions(data, category)
  let seen = 0
  let lastRight = 0
  for (const q of pool) {
    const st = stats[q.id]
    if (st) {
      seen++
      if (st.last) lastRight++
    }
  }
  let totalR = 0
  let totalW = 0
  for (const st of Object.values(stats)) {
    totalR += st.r
    totalW += st.w
  }
  const total = totalR + totalW

  const topicRows = data.topics
    .map((t) => {
      let r = 0
      let w = 0
      let mistakesNow = 0
      let seenT = 0
      for (const q of data.byTopic.get(t.id) ?? []) {
        const st = stats[q.id]
        if (!st) continue
        r += st.r
        w += st.w
        seenT++
        if (!st.last) mistakesNow++
      }
      return { t, r, w, rate: r + w ? w / (r + w) : 0, mistakesNow, seenT }
    })
    .filter((x) => x.r + x.w > 0)
    .sort((a, b) => b.w * b.rate - a.w * a.rate || b.rate - a.rate)

  const shownTopics = allTopics ? topicRows : topicRows.slice(0, 8)

  const days: { key: string; label: string; r: number; w: number }[] = []
  for (let i = 13; i >= 0; i--) {
    const d = new Date()
    d.setDate(d.getDate() - i)
    const key = dayKey(d.getTime())
    days.push({ key, label: String(d.getDate()), ...(daily[key] ?? { r: 0, w: 0 }) })
  }
  const maxDay = Math.max(1, ...days.map((d) => d.r + d.w))

  const passed = exams.filter((e) => e.passed).length
  const lastTen = exams.slice(0, 10)

  if (total === 0) {
    return (
      <div className="page">
        <h1>Статистика</h1>
        <div className="card center">
          <div className="huge">📊</div>
          <p>Тут з’явиться ваша статистика: точність, найважчі теми, історія іспитів.</p>
          <Link to="/topics" className="btn btn-primary block">
            Почати з тем
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="page">
      <h1>Статистика</h1>

      <div className="stat-grid">
        <div className="stat">
          <div className="big-num">{Math.round((totalR / total) * 100)}%</div>
          <div className="muted small">точність усіх відповідей</div>
        </div>
        <div className="stat">
          <div className="big-num">
            {seen}
            <span className="muted small">/{pool.length}</span>
          </div>
          <div className="muted small">питань категорії {category} розв’язано</div>
        </div>
        <div className="stat">
          <div className="big-num">{total}</div>
          <div className="muted small">усього відповідей</div>
        </div>
        <div className="stat">
          <div className="big-num">{seen ? Math.round((lastRight / seen) * 100) + '%' : '—'}</div>
          <div className="muted small">знаєте зараз (остання відповідь вірна)</div>
        </div>
      </div>

      <h2>Активність за 2 тижні</h2>
      <div className="card">
        <div className="chart">
          {days.map((d) => (
            <div key={d.key} className="chart-col" title={`${d.key}: ✓${d.r} ✗${d.w}`}>
              <div className="chart-stack" style={{ height: `${((d.r + d.w) / maxDay) * 100}%` }}>
                <div className="chart-bad" style={{ flex: d.w }} />
                <div className="chart-ok" style={{ flex: d.r }} />
              </div>
              <div className="chart-label">{d.label}</div>
            </div>
          ))}
        </div>
        <div className="legend">
          <span>
            <i className="dot dot-ok" /> правильно
          </span>
          <span>
            <i className="dot dot-bad" /> помилки
          </span>
        </div>
      </div>

      <h2>Теми з найбільшою кількістю помилок</h2>
      <div className="card list-card">
        {shownTopics.map(({ t, r, w, rate, mistakesNow }) => (
          <Link key={t.id} to={`/topic/${t.id}`} className="weak-row">
            <div className="weak-top">
              <span className="weak-name">
                {t.num}. {t.name}
              </span>
              <span className={rate > 0.3 ? 'bad-text' : rate > 0.1 ? 'warn-text' : 'ok-text'}>
                {Math.round(rate * 100)}%
              </span>
            </div>
            <div className="bar bar-thin">
              <div className="bar-bad" style={{ width: `${rate * 100}%` }} />
            </div>
            <div className="muted small">
              помилок {w} з {r + w} відповідей
              {mistakesNow > 0 && ` · ще не виправлено: ${mistakesNow}`}
            </div>
          </Link>
        ))}
        {topicRows.length > 8 && (
          <button className="btn btn-ghost block" onClick={() => setAllTopics(!allTopics)}>
            {allTopics ? 'Згорнути' : `Показати всі (${topicRows.length})`}
          </button>
        )}
      </div>
      <div className="actions-row">
        <Link to="/practice/mistakes" className="btn btn-primary grow">
          Робота над помилками
        </Link>
        <Link to="/practice/hard" className="btn btn-secondary grow">
          Найважчі питання
        </Link>
      </div>

      <h2>Іспити</h2>
      {exams.length === 0 ? (
        <div className="card">
          <p className="muted">Ще не було жодного іспиту.</p>
          <Link to="/exam" className="btn btn-primary block">
            Скласти пробний іспит
          </Link>
        </div>
      ) : (
        <>
          <div className="muted small pad-b">
            Складено {passed} з {exams.length} ({Math.round((passed / exams.length) * 100)}%)
          </div>
          <div className="exam-dots">
            {lastTen
              .slice()
              .reverse()
              .map((e) => (
                <span key={e.id} className={'exam-dot ' + (e.passed ? 'dot-ok' : 'dot-bad')}>
                  {e.correct}
                </span>
              ))}
          </div>
          <div className="card list-card">
            {exams.map((e) => (
              <Link key={e.id} to={`/exam/history/${e.id}`} className="exam-row">
                <span className={'exam-badge ' + (e.passed ? 'badge-ok' : 'badge-bad')}>
                  {e.passed ? 'Склав' : 'Не склав'}
                </span>
                <span className="grow">
                  {e.correct}/{e.total} · кат. {e.category}
                  <span className="muted small block">
                    {new Date(e.date).toLocaleString('uk-UA', { dateStyle: 'medium', timeStyle: 'short' })}
                    {e.timeout && ' · час вичерпано'}
                  </span>
                </span>
                <span className="muted">›</span>
              </Link>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
