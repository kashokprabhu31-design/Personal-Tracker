import React, { useState, useEffect } from 'react'
import { useLocalStorage } from '../../hooks/useLocalStorage.js'
import { useGoogleAuth } from '../../hooks/useGoogleAuth.js'
import { listUpcomingEvents } from '../../services/googleCalendar.js'
import { getAllAssignments } from '../../services/canvasAPI.js'
import dayjs from 'dayjs'

export default function HomeView({ setView }) {
  const [tasks] = useLocalStorage('kd-tasks', [])
  const [goals] = useLocalStorage('kd-goals', [])
  const { token, isAuthed } = useGoogleAuth()
  const [events, setEvents] = useState([])
  const [assignments, setAssignments] = useState([])

  useEffect(() => {
    if (isAuthed) {
      listUpcomingEvents(token, 'primary', 7).then(setEvents).catch(() => {})
    }
  }, [isAuthed, token])

  useEffect(() => {
    if (import.meta.env.VITE_CANVAS_URL && import.meta.env.VITE_CANVAS_TOKEN) {
      getAllAssignments().then(a => setAssignments(a.slice(0, 5))).catch(() => {})
    }
  }, [])

  const activeTasks = tasks.filter(t => !t.done)
  const dueTodayTasks = activeTasks.filter(t => t.dueDate && dayjs(t.dueDate).isSame(dayjs(), 'day'))
  const upcomingTasks = activeTasks.filter(t => t.dueDate && dayjs(t.dueDate).isAfter(dayjs(), 'day')).slice(0, 3)
  const nextEvents = events.slice(0, 3)
  const nextAssignments = assignments.slice(0, 3)
  const activeGoals = goals.filter(g => g.progress < 100)
  const avgProgress = activeGoals.length ? Math.round(activeGoals.reduce((s, g) => s + g.progress, 0) / activeGoals.length) : 0

  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'

  return (
    <>
      <div className="page-header">
        <h1>{greeting}</h1>
        <p>{dayjs().format('dddd, MMMM D')}</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, marginBottom: 24 }}>
        <StatCard label="Tasks remaining" value={activeTasks.length} color="var(--accent)" onClick={() => setView('tasks')} />
        <StatCard label="Due today" value={dueTodayTasks.length} color={dueTodayTasks.length > 0 ? 'var(--warning)' : 'var(--success)'} onClick={() => setView('tasks')} />
        <StatCard label="Active goals" value={activeGoals.length} color="#8b5cf6" onClick={() => setView('goals')} />
        <StatCard label="Upcoming events" value={nextEvents.length} color="var(--accent)" onClick={() => setView('calendar')} />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
        <Section title="Due Today & Soon" onMore={() => setView('tasks')} empty={dueTodayTasks.length + upcomingTasks.length === 0} emptyText="Nothing due soon">
          {[...dueTodayTasks, ...upcomingTasks].map(t => (
            <div key={t.id} style={{ display: 'flex', gap: 8, alignItems: 'flex-start', padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
              <span style={{ width: 6, height: 6, borderRadius: '50%', background: t.priority === 'high' ? 'var(--danger)' : t.priority === 'medium' ? 'var(--warning)' : 'var(--accent)', marginTop: 5, flexShrink: 0 }} />
              <div>
                <p style={{ fontSize: 13, fontWeight: 500 }}>{t.title}</p>
                {t.dueDate && <p style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{dayjs(t.dueDate).isSame(dayjs(), 'day') ? 'Today' : dayjs(t.dueDate).format('MMM D')}</p>}
              </div>
            </div>
          ))}
        </Section>

        <Section title="Next Up" onMore={() => setView('calendar')} empty={nextEvents.length === 0} emptyText={isAuthed ? 'No upcoming events' : 'Connect Google Calendar'}>
          {nextEvents.map(evt => (
            <div key={evt.id} style={{ padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
              <p style={{ fontSize: 13, fontWeight: 500 }}>{evt.summary || '(No title)'}</p>
              <p style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
                {dayjs(evt.start?.dateTime || evt.start?.date).format('MMM D · h:mm A')}
              </p>
            </div>
          ))}
        </Section>

        {activeGoals.length > 0 && (
          <Section title="Goals Progress" onMore={() => setView('goals')} empty={false}>
            {activeGoals.slice(0, 3).map(g => (
              <div key={g.id} style={{ padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                  <p style={{ fontSize: 13, fontWeight: 500 }}>{g.title}</p>
                  <span style={{ fontSize: 12, color: '#8b5cf6', fontWeight: 600 }}>{g.progress}%</span>
                </div>
                <div style={{ height: 4, background: 'var(--border)', borderRadius: 2 }}>
                  <div style={{ height: '100%', width: `${g.progress}%`, background: '#8b5cf6', borderRadius: 2 }} />
                </div>
              </div>
            ))}
          </Section>
        )}

        {nextAssignments.length > 0 && (
          <Section title="Assignments Due" onMore={() => setView('canvas')} empty={false} style={{ gridColumn: '1/-1' }}>
            {nextAssignments.map(a => (
              <div key={a.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: '1px solid var(--border)', gap: 12 }}>
                <div>
                  <p style={{ fontSize: 13, fontWeight: 500 }}>{a.name}</p>
                  <p style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{a.course_code} · {dayjs(a.due_at).format('MMM D')}</p>
                </div>
                <a href={a.html_url} target="_blank" rel="noreferrer" className="btn btn-ghost btn-sm" style={{ flexShrink: 0 }}>Open</a>
              </div>
            ))}
          </Section>
        )}
      </div>
    </>
  )
}

function StatCard({ label, value, color, onClick }) {
  return (
    <div className="card" onClick={onClick} style={{ padding: '16px 20px', cursor: 'pointer', transition: 'box-shadow 0.15s' }}
      onMouseEnter={e => e.currentTarget.style.boxShadow = 'var(--shadow-md)'}
      onMouseLeave={e => e.currentTarget.style.boxShadow = 'var(--shadow)'}>
      <p style={{ fontSize: 28, fontWeight: 700, color }}>{value}</p>
      <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>{label}</p>
    </div>
  )
}

function Section({ title, onMore, empty, emptyText, children, style }) {
  return (
    <div className="card" style={{ padding: '16px 20px', ...style }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
        <p className="section-title" style={{ marginBottom: 0 }}>{title}</p>
        <button className="btn-icon" style={{ fontSize: 11, color: 'var(--accent)' }} onClick={onMore}>See all →</button>
      </div>
      {empty ? (
        <p style={{ fontSize: 13, color: 'var(--text-secondary)', padding: '8px 0' }}>{emptyText}</p>
      ) : children}
    </div>
  )
}
