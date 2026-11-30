import { useDeferredValue, useState } from 'react'
import type { PdrData } from '../data'
import { ReviewItem } from '../Review'

export function Search({ data }: { data: PdrData }) {
  const [query, setQuery] = useState('')
  const deferred = useDeferredValue(query.trim().toLowerCase())
  const results =
    deferred.length < 3
      ? []
      : data.questions
          .filter((q) => q.q.toLowerCase().includes(deferred) || q.a.some((a) => a.toLowerCase().includes(deferred)))
          .slice(0, 50)

  return (
    <div className="page">
      <h1>Пошук питань</h1>
      <input
        className="input"
        autoFocus
        placeholder="Наприклад: обгін, трамвай, 2.1…"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      {deferred.length >= 3 && <p className="muted small">Знайдено: {results.length === 50 ? '50+' : results.length}</p>}
      {results.map((q) => (
        <ReviewItem key={q.id} q={q} n={data.topicById.get(q.t)?.num ?? ''} />
      ))}
    </div>
  )
}
