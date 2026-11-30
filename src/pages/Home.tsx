import { Link } from 'react-router-dom'
import type { PdrData } from '../data'
import { categoryQuestions, categoryTopics } from '../data'
import { EXAM_MAX_ERRORS, EXAM_MINUTES, EXAM_SIZE, useStore } from '../store'

export function Home({ data }: { data: PdrData }) {
  const settings = useStore((s) => s.settings)
  const stats = useStore((s) => s.q)
  const exams = useStore((s) => s.exams)
  const current = useStore((s) => s.currentExam)
  const saved = useStore((s) => s.saved)

  const pool = categoryQuestions(data, settings.category)
  let seen = 0
  let right = 0
  let mistakes = 0
  for (const q of pool) {
    const st = stats[q.id]
    if (!st) continue
    seen++
    if (st.last) right++
    else mistakes++
  }
  const pctSeen = pool.length ? Math.round((seen / pool.length) * 100) : 0
  const accuracy = seen ? Math.round((right / seen) * 100) : 0
  const lastExams = exams.slice(0, 5)
  const passedRecent = lastExams.filter((e) => e.passed).length

  return (
    <div className="page">
      <div className="home-head">
        <div>
          <h1>Тести ПДР</h1>
          <div className="muted">{data.questions.length} питань у базі</div>
        </div>
        <Link to="/settings" className="chip">
          Категорія {settings.category}
        </Link>
      </div>

      <div className="progress-card">
        <div className="progress-row">
          <div>
            <div className="big-num">{pctSeen}%</div>
            <div className="muted small">
              вивчено {seen} з {pool.length}
            </div>
          </div>
          <div>
            <div className="big-num">{seen ? accuracy + '%' : '—'}</div>
            <div className="muted small">правильних</div>
          </div>
          <div>
            <div className="big-num">{lastExams.length ? `${passedRecent}/${lastExams.length}` : '—'}</div>
            <div className="muted small">іспитів складено</div>
          </div>
        </div>
        <div className="bar">
          <div className="bar-ok" style={{ width: `${pool.length ? (right / pool.length) * 100 : 0}%` }} />
          <div className="bar-bad" style={{ width: `${pool.length ? (mistakes / pool.length) * 100 : 0}%` }} />
        </div>
      </div>

      {current && (
        <Link to="/exam" className="banner">
          <span>⏳ У вас є незавершений іспит</span>
          <b>Продовжити →</b>
        </Link>
      )}

      <Link to="/exam" className="hero-tile">
        <div className="hero-icon">🎓</div>
        <div>
          <div className="hero-title">Іспит</div>
          <div className="hero-sub">
            {EXAM_SIZE} випадкових питань · {EXAM_MINUTES} хв · до {EXAM_MAX_ERRORS} помилок
          </div>
        </div>
      </Link>

      <div className="tiles">
        <Link to="/topics" className="tile">
          <span className="tile-icon">📚</span>
          <span className="tile-title">Теми</span>
          <span className="tile-sub">{categoryTopics(data, settings.category).length} тем</span>
        </Link>
        <Link to="/practice/mistakes" className="tile">
          <span className="tile-icon">🔁</span>
          <span className="tile-title">Мої помилки</span>
          <span className="tile-sub">{mistakes} питань</span>
        </Link>
        <Link to="/practice/random" className="tile">
          <span className="tile-icon">🎲</span>
          <span className="tile-title">20 випадкових</span>
          <span className="tile-sub">з поясненнями</span>
        </Link>
        <Link to="/practice/new" className="tile">
          <span className="tile-icon">🆕</span>
          <span className="tile-title">Нові питання</span>
          <span className="tile-sub">{pool.length - seen} ще не бачили</span>
        </Link>
        <Link to="/practice/saved" className="tile">
          <span className="tile-icon">⭐</span>
          <span className="tile-title">Обране</span>
          <span className="tile-sub">{saved.length} питань</span>
        </Link>
        <Link to="/search" className="tile">
          <span className="tile-icon">🔍</span>
          <span className="tile-title">Пошук</span>
          <span className="tile-sub">за текстом</span>
        </Link>
      </div>
    </div>
  )
}
