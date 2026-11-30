import { useSyncExternalStore } from 'react'

export type QStat = { r: number; w: number; last: 0 | 1; ts: number }

export type ExamRecord = {
  id: string
  date: number
  category: string
  total: number
  correct: number
  wrong: number
  passed: boolean
  durationSec: number
  timeout: boolean
  items: { id: number; chosen: number | null }[]
}

export type CurrentExam = {
  ids: number[]
  answers: (number | null)[]
  startedAt: number
  category: string
}

export type Settings = {
  category: string
  examFeedback: boolean
  autoNext: boolean
  theme: 'auto' | 'light' | 'dark'
}

export type State = {
  q: Record<number, QStat>
  exams: ExamRecord[]
  daily: Record<string, { r: number; w: number }>
  settings: Settings
  currentExam: CurrentExam | null
  saved: number[]
}

export const EXAM_SIZE = 20
export const EXAM_MINUTES = 20
export const EXAM_MAX_ERRORS = 2

const KEY = 'pdr-state-v1'

const defaults: State = {
  q: {},
  exams: [],
  daily: {},
  settings: { category: 'B', examFeedback: true, autoNext: false, theme: 'auto' },
  currentExam: null,
  saved: [],
}

function load(): State {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return defaults
    const parsed = JSON.parse(raw)
    return { ...defaults, ...parsed, settings: { ...defaults.settings, ...parsed.settings } }
  } catch {
    return defaults
  }
}

let state: State = load()
const listeners = new Set<() => void>()

function persist() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    return
  }
}

function set(next: State) {
  state = next
  persist()
  listeners.forEach((l) => l())
}

function subscribe(l: () => void) {
  listeners.add(l)
  return () => listeners.delete(l)
}

export function getState() {
  return state
}

export function useStore<T>(selector: (s: State) => T): T {
  return useSyncExternalStore(subscribe, () => selector(state))
}

export function dayKey(ts = Date.now()) {
  const d = new Date(ts)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export function recordAnswer(id: number, correct: boolean) {
  const prev = state.q[id] ?? { r: 0, w: 0, last: 0, ts: 0 }
  const key = dayKey()
  const day = state.daily[key] ?? { r: 0, w: 0 }
  set({
    ...state,
    q: {
      ...state.q,
      [id]: {
        r: prev.r + (correct ? 1 : 0),
        w: prev.w + (correct ? 0 : 1),
        last: correct ? 1 : 0,
        ts: Date.now(),
      },
    },
    daily: { ...state.daily, [key]: { r: day.r + (correct ? 1 : 0), w: day.w + (correct ? 0 : 1) } },
  })
}

export function updateSettings(patch: Partial<Settings>) {
  set({ ...state, settings: { ...state.settings, ...patch } })
}

export function setCurrentExam(exam: CurrentExam | null) {
  set({ ...state, currentExam: exam })
}

export function addExam(rec: ExamRecord) {
  set({ ...state, exams: [rec, ...state.exams].slice(0, 200), currentExam: null })
}

export function toggleSaved(id: number) {
  const has = state.saved.includes(id)
  set({ ...state, saved: has ? state.saved.filter((x) => x !== id) : [id, ...state.saved] })
}

export function resetProgress() {
  set({ ...defaults, settings: state.settings })
}

export function exportState() {
  return JSON.stringify(state)
}

export function importState(json: string) {
  const parsed = JSON.parse(json)
  if (typeof parsed !== 'object' || !parsed || typeof parsed.q !== 'object') throw new Error('bad file')
  set({ ...defaults, ...parsed, settings: { ...defaults.settings, ...parsed.settings } })
}
