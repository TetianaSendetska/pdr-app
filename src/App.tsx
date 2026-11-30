import { useEffect } from 'react'
import { HashRouter, NavLink, Route, Routes, useLocation } from 'react-router-dom'
import { useData } from './data'
import { Exam, ExamReview } from './pages/Exam'
import { Home } from './pages/Home'
import { Practice, TopicPractice } from './pages/Practice'
import { Search } from './pages/Search'
import { Settings } from './pages/Settings'
import { Stats } from './pages/Stats'
import { Topics } from './pages/Topics'
import { useStore } from './store'

function ScrollTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}

function Nav() {
  const items = [
    { to: '/', label: 'Головна', icon: '🏠' },
    { to: '/topics', label: 'Теми', icon: '📚' },
    { to: '/exam', label: 'Іспит', icon: '🎓' },
    { to: '/stats', label: 'Статистика', icon: '📊' },
    { to: '/settings', label: 'Ще', icon: '⚙️' },
  ]
  return (
    <nav className="nav">
      {items.map((it) => (
        <NavLink key={it.to} to={it.to} end={it.to === '/'} className={({ isActive }) => 'nav-item' + (isActive ? ' nav-on' : '')}>
          <span className="nav-icon">{it.icon}</span>
          <span>{it.label}</span>
        </NavLink>
      ))}
    </nav>
  )
}

export default function App() {
  const { data, error } = useData()
  const theme = useStore((s) => s.settings.theme)

  useEffect(() => {
    if (theme === 'auto') document.documentElement.removeAttribute('data-theme')
    else document.documentElement.setAttribute('data-theme', theme)
  }, [theme])

  if (error) {
    return (
      <div className="page center">
        <p>Не вдалося завантажити питання.</p>
        <button className="btn btn-primary" onClick={() => location.reload()}>
          Спробувати ще
        </button>
      </div>
    )
  }
  if (!data) {
    return (
      <div className="loading">
        <div className="spinner" />
        <p className="muted">Завантаження питань…</p>
      </div>
    )
  }

  return (
    <HashRouter>
      <ScrollTop />
      <main className="app">
        <Routes>
          <Route path="/" element={<Home data={data} />} />
          <Route path="/topics" element={<Topics data={data} />} />
          <Route path="/topic/:id" element={<TopicPractice data={data} />} />
          <Route path="/practice/:kind" element={<Practice data={data} />} />
          <Route path="/exam" element={<Exam data={data} />} />
          <Route path="/exam/history/:id" element={<ExamReview data={data} />} />
          <Route path="/stats" element={<Stats data={data} />} />
          <Route path="/settings" element={<Settings data={data} />} />
          <Route path="/search" element={<Search data={data} />} />
          <Route path="*" element={<Home data={data} />} />
        </Routes>
      </main>
      <Nav />
    </HashRouter>
  )
}
