import { useState } from 'react'
import { Link } from 'react-router-dom'
import type { PdrData } from '../data'
import { categoryTopics } from '../data'
import { useStore } from '../store'

export function Topics({ data }: { data: PdrData }) {
  const category = useStore((s) => s.settings.category)
  const stats = useStore((s) => s.q)
  const [all, setAll] = useState(false)
  const [query, setQuery] = useState('')

  const list = (all ? data.topics : categoryTopics(data, category)).filter(
    (t) => !query || t.name.toLowerCase().includes(query.toLowerCase()) || t.num.startsWith(query),
  )

  return (
    <div className="page">
      <h1>Теми</h1>
      <input
        className="input"
        placeholder="Пошук теми…"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      <div className="seg">
        <button className={!all ? 'seg-on' : ''} onClick={() => setAll(false)}>
          Категорія {category}
        </button>
        <button className={all ? 'seg-on' : ''} onClick={() => setAll(true)}>
          Усі теми
        </button>
      </div>
      <div className="topic-list">
        {list.map((t) => {
          const qs = data.byTopic.get(t.id) ?? []
          let ok = 0
          let bad = 0
          for (const q of qs) {
            const st = stats[q.id]
            if (!st) continue
            if (st.last) ok++
            else bad++
          }
          const done = ok + bad
          return (
            <Link key={t.id} to={`/topic/${t.id}`} className="topic">
              <span className="topic-num">{t.num}</span>
              <span className="topic-main">
                <span className="topic-name">{t.name}</span>
                <span className="bar bar-thin">
                  <span className="bar-ok" style={{ width: `${(ok / t.count) * 100}%` }} />
                  <span className="bar-bad" style={{ width: `${(bad / t.count) * 100}%` }} />
                </span>
                <span className="topic-meta">
                  {done}/{t.count}
                  {bad > 0 && <span className="bad-text"> · {bad} помил.</span>}
                  {done === t.count && bad === 0 && <span className="ok-text"> · пройдено ✓</span>}
                </span>
              </span>
            </Link>
          )
        })}
        {list.length === 0 && <p className="empty">Нічого не знайдено</p>}
      </div>
    </div>
  )
}
