import { useEffect, useState } from 'react'

export type Question = {
  id: number
  t: number
  q: string
  a: string[]
  c: number
  e: string
  img?: string
}

export type Topic = {
  id: number
  num: string
  name: string
  count: number
}

export type Category = {
  name: string
  topics: number[]
}

export type PdrData = {
  topics: Topic[]
  categories: Category[]
  questions: Question[]
  byId: Map<number, Question>
  byTopic: Map<number, Question[]>
  topicById: Map<number, Topic>
}

let cache: PdrData | null = null
let pending: Promise<PdrData> | null = null

export function loadData(): Promise<PdrData> {
  if (cache) return Promise.resolve(cache)
  if (!pending) {
    pending = fetch('./data/pdr.json')
      .then((r) => {
        if (!r.ok) throw new Error('HTTP ' + r.status)
        return r.json()
      })
      .then((raw: Omit<PdrData, 'byId' | 'byTopic' | 'topicById'>) => {
        const byId = new Map<number, Question>()
        const byTopic = new Map<number, Question[]>()
        for (const q of raw.questions) {
          byId.set(q.id, q)
          const list = byTopic.get(q.t)
          if (list) list.push(q)
          else byTopic.set(q.t, [q])
        }
        const topicById = new Map(raw.topics.map((t) => [t.id, t]))
        cache = { ...raw, byId, byTopic, topicById }
        return cache
      })
      .catch((err) => {
        pending = null
        throw err
      })
  }
  return pending
}

export function useData() {
  const [data, setData] = useState<PdrData | null>(cache)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    if (data) return
    loadData().then(setData, (e) => setError(String(e)))
  }, [data])
  return { data, error }
}

export function imageUrl(name: string) {
  return './img/' + name
}

export function shuffle<T>(arr: T[]): T[] {
  const a = arr.slice()
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

export function categoryQuestions(data: PdrData, category: string): Question[] {
  const cat = data.categories.find((c) => c.name === category) ?? data.categories[0]
  return cat.topics.flatMap((t) => data.byTopic.get(t) ?? [])
}

export function categoryTopics(data: PdrData, category: string): Topic[] {
  const cat = data.categories.find((c) => c.name === category) ?? data.categories[0]
  const set = new Set(cat.topics)
  return data.topics.filter((t) => set.has(t.id))
}
