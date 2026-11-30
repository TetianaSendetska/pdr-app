import { useRef, useState } from 'react'
import type { PdrData } from '../data'
import { imageUrl } from '../data'
import { exportState, importState, resetProgress, updateSettings, useStore } from '../store'

export function Settings({ data }: { data: PdrData }) {
  const settings = useStore((s) => s.settings)
  const [dl, setDl] = useState<{ done: number; total: number } | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  async function downloadImages() {
    const imgs = data.questions.filter((q) => q.img).map((q) => imageUrl(q.img!))
    setDl({ done: 0, total: imgs.length })
    let done = 0
    let i = 0
    async function worker() {
      while (i < imgs.length) {
        const url = imgs[i++]
        try {
          await fetch(url)
        } catch {
          continue
        } finally {
          done++
          if (done % 10 === 0 || done === imgs.length) setDl({ done, total: imgs.length })
        }
      }
    }
    await Promise.all(Array.from({ length: 6 }, worker))
  }

  function exportFile() {
    const blob = new Blob([exportState()], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `pdr-progress-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(a.href)
  }

  function importFile(file: File) {
    file.text().then((t) => {
      try {
        importState(t)
        alert('Прогрес відновлено')
      } catch {
        alert('Не вдалося прочитати файл')
      }
    })
  }

  return (
    <div className="page">
      <h1>Налаштування</h1>

      <h2>Категорія</h2>
      <div className="cat-grid">
        {data.categories.map((c) => (
          <button
            key={c.name}
            className={'cat' + (c.name === settings.category ? ' cat-on' : '')}
            onClick={() => updateSettings({ category: c.name })}
          >
            {c.name}
          </button>
        ))}
      </div>
      <p className="muted small">Від категорії залежить набір тем для іспиту, випадкових та нових питань.</p>

      <h2>Тренування</h2>
      <div className="card">
        <label className="switch-row">
          <span>Пояснення одразу в режимі іспиту</span>
          <input
            type="checkbox"
            checked={settings.examFeedback}
            onChange={(e) => updateSettings({ examFeedback: e.target.checked })}
          />
        </label>
        <label className="switch-row">
          <span>
            Автоперехід після правильної відповіді
            <span className="muted small block">Після помилки пояснення лишається на екрані</span>
          </span>
          <input
            type="checkbox"
            checked={settings.autoNext}
            onChange={(e) => updateSettings({ autoNext: e.target.checked })}
          />
        </label>
        <div className="switch-row">
          <span>Тема оформлення</span>
          <select
            className="select"
            value={settings.theme}
            onChange={(e) => updateSettings({ theme: e.target.value as 'auto' | 'light' | 'dark' })}
          >
            <option value="auto">Як у системі</option>
            <option value="light">Світла</option>
            <option value="dark">Темна</option>
          </select>
        </div>
      </div>

      {!__NATIVE__ && (<>
      <h2>Офлайн</h2>
      <div className="card">
        <p className="small">
          Питання вже доступні без інтернету. Щоб і картинки працювали офлайн, завантажте їх (~21 МБ).
        </p>
        {dl ? (
          <>
            <div className="bar">
              <div className="bar-ok" style={{ width: `${(dl.done / dl.total) * 100}%` }} />
            </div>
            <p className="muted small">
              {dl.done === dl.total ? 'Готово ✓' : `Завантажено ${dl.done} з ${dl.total}`}
            </p>
          </>
        ) : (
          <button className="btn btn-secondary block" onClick={downloadImages}>
            Завантажити картинки
          </button>
        )}
      </div>
      </>)}

      <h2>Прогрес</h2>
      <div className="card">
        <p className="small muted">
          {__NATIVE__
            ? 'Відповіді та статистика зберігаються на цьому телефоні.'
            : 'Відповіді зберігаються на цьому пристрої. Можна зберегти копію у файл і перенести на інший.'}
        </p>
        {!__NATIVE__ && <div className="actions-row">
          <button className="btn btn-secondary grow" onClick={exportFile}>
            Експорт
          </button>
          <button className="btn btn-secondary grow" onClick={() => fileRef.current?.click()}>
            Імпорт
          </button>
        </div>}
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={(e) => e.target.files?.[0] && importFile(e.target.files[0])}
        />
        <button
          className="btn btn-danger block"
          onClick={() => {
            if (confirm('Видалити всю статистику та історію іспитів? Це не можна скасувати.')) resetProgress()
          }}
        >
          Скинути статистику
        </button>
      </div>
    </div>
  )
}
