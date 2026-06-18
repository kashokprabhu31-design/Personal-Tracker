import React, { useState, useEffect, lazy, Suspense } from 'react'
import HomeView from './components/Home/HomeView.jsx'
import TasksView from './components/Tasks/TasksView.jsx'
import ContactsView from './components/Contacts/ContactsView.jsx'
import GoalsView from './components/Goals/GoalsView.jsx'

const CalendarView = lazy(() => import('./components/Calendar/CalendarView.jsx'))
const CanvasView = lazy(() => import('./components/Canvas/CanvasView.jsx'))

const VIEWS = [
  { id: 'home', label: 'Home', icon: HomeIcon },
  { id: 'tasks', label: 'Tasks', icon: CheckIcon },
  { id: 'goals', label: 'Habits', icon: TargetIcon },
  { id: 'contacts', label: 'Network', icon: PersonIcon },
  { id: 'calendar', label: 'Calendar', icon: CalendarIcon },
  { id: 'canvas', label: 'Assignments', icon: BookIcon }
]

function TabSkeleton() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="skeleton" style={{ height: 28, width: 160, marginBottom: 8 }} />
      {[1, 2, 3].map(i => (
        <div key={i} className="card" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div className="skeleton" style={{ height: 14, width: '55%' }} />
          <div className="skeleton" style={{ height: 11, width: '35%' }} />
        </div>
      ))}
    </div>
  )
}

export default function App() {
  const [view, setView] = useState('home')

  useEffect(() => {
    if (import.meta.env.VITE_CANVAS_URL && import.meta.env.VITE_CANVAS_TOKEN) {
      import('./services/canvasAPI.js').then(({ getAllAssignments }) => getAllAssignments())
    }
  }, [])

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar-brand">K<span>.</span></div>
        <nav className="sidebar-nav">
          {VIEWS.map(({ id, label, icon: Icon }) => (
            <button key={id} className={`nav-item ${view === id ? 'active' : ''}`} onClick={() => setView(id)}>
              <Icon /><span>{label}</span>
            </button>
          ))}
        </nav>
      </aside>
      <main className="main-content">
        {view === 'home' && <HomeView setView={setView} />}
        {view === 'tasks' && <TasksView />}
        {view === 'contacts' && <ContactsView />}
        {view === 'goals' && <GoalsView />}
        <Suspense fallback={<TabSkeleton />}>
          {view === 'calendar' && <CalendarView />}
          {view === 'canvas' && <CanvasView />}
        </Suspense>
      </main>
    </div>
  )
}

function HomeIcon() {
  return <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M2 6l6-4 6 4v8H2V6z"/><path d="M6 14V9h4v5"/></svg>
}
function CheckIcon() {
  return <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M13 4l-7 7-3-3"/></svg>
}
function PersonIcon() {
  return <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="8" cy="5" r="3"/><path d="M2 14c0-3.3 2.7-6 6-6s6 2.7 6 6"/></svg>
}
function CalendarIcon() {
  return <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><rect x="1" y="3" width="14" height="12" rx="1.5"/><path d="M1 7h14M5 1v4M11 1v4"/></svg>
}
function BookIcon() {
  return <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M3 13.5A1.5 1.5 0 014.5 12H13"/><path d="M4.5 1H13v14H4.5A1.5 1.5 0 013 13.5v-11A1.5 1.5 0 014.5 1z"/></svg>
}
function TargetIcon() {
  return <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="8" cy="8" r="7"/><circle cx="8" cy="8" r="4"/><circle cx="8" cy="8" r="1" fill="currentColor" stroke="none"/></svg>
}
