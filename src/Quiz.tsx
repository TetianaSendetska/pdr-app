import { useEffect, useMemo, useRef, useState } from 'react'
import type { Question } from './data'
import { imageUrl } from './data'
import { Markdown } from './Markdown'
import { recordAnswer, toggleSaved, useStore } from './store'

type Props = {
  title: string
  questions: Question[]
  initialAnswers?: (number | null)[]
  initialIndex?: number
  feedback: boolean
  deadline?: number
  onAnswersChange?: (answers: (number | null)[]) => void
  onFinish: (answers: (number | null)[], timeout: boolean) => void
  onExit: () => void
  finishLabel?: string
  maxErrors?: number
}

function formatTime(ms: number) {
  const s = Math.max(0, Math.ceil(ms / 1000))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

export function Quiz({
  title,
  questions,
  initialAnswers,
  initialIndex,
  feedback,
  deadline,
  onAnswersChange,
  onFinish,
  onExit,
  finishLabel = 'Завершити',
  maxErrors,
}: Props) {
  const [answers, setAnswers] = useState<(number | null)[]>(
    () => initialAnswers ?? questions.map(() => null),
  )
  const [index, setIndex] = useState(initialIndex ?? 0)
  const [now, setNow] = useState(Date.now())
  const [zoom, setZoom] = useState(false)
  const saved = useStore((s) => s.saved)
  const autoNext = useStore((s) => s.settings.autoNext)
  const stripRef = useRef<HTMLDivElement>(null)
  const topRef = useRef<HTMLDivElement>(null)
  const finishedRef = useRef(false)

  const q = questions[index]
  const chosen = answers[index]
  const answered = chosen !== null
  const reveal = answered && feedback

  const wrongCount = useMemo(
    () => answers.reduce<number>((n, a, i) => (a !== null && a !== questions[i].c ? n + 1 : n), 0),
    [answers, questions],
  )
  const answeredCount = answers.filter((a) => a !== null).length
  const allAnswered = answeredCount === questions.length

  useEffect(() => {
    document.body.classList.add('in-quiz')
    return () => document.body.classList.remove('in-quiz')
  }, [])

  useEffect(() => {
    if (!deadline) return
    const t = setInterval(() => setNow(Date.now()), 500)
    return () => clearInterval(t)
  }, [deadline])

  useEffect(() => {
    if (deadline && now >= deadline && !finishedRef.current) {
      finishedRef.current = true
      onFinish(answers, true)
    }
  }, [now, deadline, answers, onFinish])

  useEffect(() => {
    const strip = stripRef.current
    const el = strip?.children[index] as HTMLElement | undefined
    if (strip && el) {
      strip.scrollTo({ left: el.offsetLeft - strip.clientWidth / 2 + el.clientWidth / 2, behavior: 'smooth' })
    }
    topRef.current?.scrollIntoView({ block: 'start' })
    setZoom(false)
  }, [index])

  function nextUnanswered(from: number, list: (number | null)[]) {
    for (let k = 1; k <= list.length; k++) {
      const j = (from + k) % list.length
      if (list[j] === null) return j
    }
    return -1
  }

  function choose(i: number) {
    if (answered) return
    const next = answers.slice()
    next[index] = i
    setAnswers(next)
    onAnswersChange?.(next)
    const correct = i === q.c
    recordAnswer(q.id, correct)
    if (navigator.vibrate && feedback && !correct) navigator.vibrate(60)
    if (!feedback || (autoNext && correct)) {
      const j = nextUnanswered(index, next)
      if (j >= 0) setTimeout(() => setIndex(j), feedback ? 650 : 250)
    }
  }

  function goNext() {
    if (index < questions.length - 1) setIndex(index + 1)
    else {
      const j = nextUnanswered(index, answers)
      if (j >= 0) setIndex(j)
    }
  }

  function finish() {
    if (finishedRef.current) return
    if (!allAnswered && !confirm(`Без відповіді ще ${questions.length - answeredCount} питань. Завершити?`)) return
    finishedRef.current = true
    onFinish(answers, false)
  }

  const remaining = deadline ? deadline - now : 0
  const isSaved = saved.includes(q.id)
  const failedEarly = maxErrors !== undefined && feedback && wrongCount > maxErrors

  return (
    <div className="quiz">
      <header className="quiz-bar">
        <button className="icon-btn" onClick={onExit} aria-label="Вийти">
          ✕
        </button>
        <div className="quiz-title">
          <div className="quiz-title-main">{title}</div>
          <div className="quiz-title-sub">
            Питання {index + 1} з {questions.length}
            {feedback && answeredCount > 0 && (
              <>
                {' · '}
                <span className="ok-text">{answeredCount - wrongCount} ✓</span>{' '}
                <span className="bad-text">{wrongCount} ✗</span>
              </>
            )}
          </div>
        </div>
        {deadline ? (
          <div className={'timer' + (remaining < 60000 ? ' timer-low' : '')}>⏱ {formatTime(remaining)}</div>
        ) : null}
        <button
          className={'icon-btn star' + (isSaved ? ' star-on' : '')}
          onClick={() => toggleSaved(q.id)}
          aria-label={isSaved ? 'Прибрати з обраного' : 'Додати в обране'}
        >
          {isSaved ? '★' : '☆'}
        </button>
      </header>

      <div className="strip" ref={stripRef}>
        {questions.map((qq, i) => {
          const a = answers[i]
          let cls = 'pill'
          if (a !== null) cls += feedback ? (a === qq.c ? ' pill-ok' : ' pill-bad') : ' pill-done'
          if (i === index) cls += ' pill-current'
          return (
            <button key={qq.id} className={cls} onClick={() => setIndex(i)}>
              {i + 1}
            </button>
          )
        })}
      </div>

      <div className="quiz-body" ref={topRef}>
        {failedEarly && (
          <div className="notice notice-bad">
            Вже {wrongCount} помилки — на справжньому іспиті це «не склав». Можна дорішати для тренування.
          </div>
        )}
        {q.img && (
          <button className={'q-img' + (zoom ? ' q-img-zoom' : '')} onClick={() => setZoom(!zoom)}>
            <img src={imageUrl(q.img)} alt="Ілюстрація до питання" />
          </button>
        )}
        <h2 className="q-text">{q.q}</h2>

        <div className="answers">
          {q.a.map((text, i) => {
            let cls = 'answer'
            if (reveal) {
              if (i === q.c) cls += ' answer-ok'
              else if (i === chosen) cls += ' answer-bad'
              else cls += ' answer-dim'
            } else if (answered && i === chosen) cls += ' answer-picked'
            return (
              <button key={i} className={cls} onClick={() => choose(i)} disabled={answered}>
                <span className="answer-num">{i + 1}</span>
                <span className="answer-text">{text}</span>
                {reveal && i === q.c && <span className="answer-mark">✓</span>}
                {reveal && i === chosen && i !== q.c && <span className="answer-mark">✗</span>}
              </button>
            )
          })}
        </div>

        {reveal && (
          <div className={'explain ' + (chosen === q.c ? 'explain-ok' : 'explain-bad')}>
            <div className="explain-head">
              {chosen === q.c ? '✓ Правильно!' : `✗ Неправильно. Правильна відповідь — №${q.c + 1}`}
            </div>
            {q.e ? <Markdown text={q.e} /> : <p className="muted">Пояснення відсутнє.</p>}
          </div>
        )}
      </div>

      <footer className="quiz-foot">
        <button className="btn btn-ghost" onClick={() => setIndex(Math.max(0, index - 1))} disabled={index === 0}>
          ←
        </button>
        {allAnswered ? (
          <button className="btn btn-primary grow" onClick={finish}>
            {finishLabel}
          </button>
        ) : (
          <button className="btn btn-primary grow" onClick={goNext}>
            {answered ? 'Далі' : 'Пропустити'} →
          </button>
        )}
        {!allAnswered && (
          <button className="btn btn-ghost" onClick={finish}>
            ⏹
          </button>
        )}
      </footer>
    </div>
  )
}
