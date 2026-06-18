import React from 'react'
import { useLocalStorage } from '../../hooks/useLocalStorage.js'
import dayjs from 'dayjs'

const HABITS = [
  { id: 'journal',  label: 'Morning Journal',      color: '#8b5cf6' },
  { id: 'prayer',   label: 'Prayer',                color: '#f59e0b' },
  { id: 'linkedin', label: '5 LinkedIn Outreaches', color: '#0ea5e9' },
  { id: 'gym',      label: 'Gym',                   color: '#10b981' },
]

// Returns Mon–Sun of the current week
function getWeek() {
  const today = dayjs()
  const dow = today.day() // 0 = Sun, 1 = Mon …
  const offset = dow === 0 ? 6 : dow - 1
  const monday = today.subtract(offset, 'day').startOf('day')
  return Array.from({ length: 7 }, (_, i) => monday.add(i, 'day'))
}

// Streak = consecutive completed days ending on the most recent completion.
// If today is already checked, count from today backwards.
// If today is not checked, count from yesterday backwards (day isn't over yet).
// If yesterday is also not checked, streak = 0 (broken).
function calcStreak(habitId, logs) {
  const today = dayjs().startOf('day')
  const todayDone = !!(logs[today.format('YYYY-MM-DD')]?.[habitId])
  let cursor = todayDone ? today : today.subtract(1, 'day')
  if (!logs[cursor.format('YYYY-MM-DD')]?.[habitId]) return 0
  let n = 0
  while (logs[cursor.format('YYYY-MM-DD')]?.[habitId]) {
    n++
    cursor = cursor.subtract(1, 'day')
  }
  return n
}

export default function GoalsView() {
  const [logs, setLogs] = useLocalStorage('kd-habits', {})
  const days = getWeek()
  const today = dayjs().startOf('day')

  const toggle = (dateStr, habitId) => {
    if (dayjs(dateStr).isAfter(today)) return
    setLogs(prev => ({
      ...prev,
      [dateStr]: { ...(prev[dateStr] || {}), [habitId]: !(prev[dateStr]?.[habitId]) }
    }))
  }

  // Weekly progress stats
  const elapsed = days.filter(d => !d.isAfter(today))
  const totalPossible = HABITS.length * elapsed.length
  const totalDone = HABITS.reduce((sum, h) =>
    sum + elapsed.filter(d => !!(logs[d.format('YYYY-MM-DD')]?.[h.id])).length, 0
  )
  const pct = totalPossible > 0 ? Math.round((totalDone / totalPossible) * 100) : 0

  return (
    <>
      <div className="page-header">
        <h1>Daily Habits</h1>
        <p>{days[0].format('MMM D')} – {days[6].format('MMM D, YYYY')}</p>
      </div>

      {/* Weekly summary bar */}
      <div className="card" style={{ padding: '14px 20px', marginBottom: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
          <span style={{ fontSize: 13, fontWeight: 600 }}>This week</span>
          <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
            {totalDone} / {totalPossible}&ensp;·&ensp;{pct}%
          </span>
        </div>
        <div style={{ height: 6, background: 'var(--border)', borderRadius: 3, overflow: 'hidden' }}>
          <div style={{
            height: '100%',
            width: `${pct}%`,
            background: pct === 100 ? 'var(--success)' : 'var(--accent)',
            borderRadius: 3,
            transition: 'width 0.3s ease'
          }} />
        </div>
      </div>

      {/* Habit grid */}
      <div className="card" style={{ overflow: 'auto' }}>
        {/* Column headers */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: '196px repeat(7, 1fr) 76px',
          borderBottom: '2px solid var(--border)',
          minWidth: 620
        }}>
          <div />
          {days.map(day => {
            const isToday = day.isSame(today, 'day')
            const isPast = day.isBefore(today)
            return (
              <div key={day.toString()} style={{
                padding: '10px 4px',
                textAlign: 'center',
                background: isToday ? 'var(--accent-light)' : 'transparent'
              }}>
                <div style={{
                  fontSize: 10, fontWeight: 700, letterSpacing: '0.6px', textTransform: 'uppercase',
                  color: isToday ? 'var(--accent)' : 'var(--text-secondary)'
                }}>
                  {day.format('ddd')}
                </div>
                <div style={{
                  fontSize: 14, fontWeight: isToday ? 700 : 400, marginTop: 2,
                  color: isToday ? 'var(--accent)' : isPast ? 'var(--text-primary)' : 'var(--text-secondary)'
                }}>
                  {day.format('D')}
                </div>
              </div>
            )
          })}
          <div style={{ padding: '10px 0', textAlign: 'center' }}>
            <div style={{
              fontSize: 10, fontWeight: 700, letterSpacing: '0.6px',
              textTransform: 'uppercase', color: 'var(--text-secondary)'
            }}>
              Streak
            </div>
          </div>
        </div>

        {/* One row per habit */}
        {HABITS.map((habit, hi) => {
          const streak = calcStreak(habit.id, logs)
          const weekDone = elapsed.filter(d => !!(logs[d.format('YYYY-MM-DD')]?.[habit.id])).length

          return (
            <div
              key={habit.id}
              style={{
                display: 'grid',
                gridTemplateColumns: '196px repeat(7, 1fr) 76px',
                borderBottom: hi < HABITS.length - 1 ? '1px solid var(--border)' : 'none',
                minWidth: 620
              }}
            >
              {/* Habit name */}
              <div style={{ padding: '0 16px', display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{
                  width: 10, height: 10, borderRadius: '50%',
                  background: habit.color, flexShrink: 0
                }} />
                <div>
                  <div style={{ fontSize: 13, fontWeight: 500, lineHeight: 1.3 }}>{habit.label}</div>
                  <div style={{ fontSize: 11, color: 'var(--text-secondary)', marginTop: 1 }}>
                    {weekDone}/{elapsed.length} this week
                  </div>
                </div>
              </div>

              {/* Day checkboxes */}
              {days.map(day => {
                const dateStr = day.format('YYYY-MM-DD')
                const isToday = day.isSame(today, 'day')
                const isFuture = day.isAfter(today)
                const done = !!(logs[dateStr]?.[habit.id])

                return (
                  <div key={dateStr} style={{
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    padding: '14px 0',
                    background: isToday ? 'var(--accent-light)' : 'transparent'
                  }}>
                    <button
                      onClick={() => toggle(dateStr, habit.id)}
                      disabled={isFuture}
                      title={isFuture ? '' : done ? 'Mark incomplete' : 'Mark complete'}
                      style={{
                        width: 26, height: 26, borderRadius: '50%', padding: 0,
                        border: `2px solid ${done ? habit.color : isFuture ? 'var(--border)' : '#d1d5db'}`,
                        background: done ? habit.color : 'transparent',
                        cursor: isFuture ? 'default' : 'pointer',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        transition: 'border-color 0.15s, background 0.15s',
                        flexShrink: 0
                      }}
                      onMouseEnter={e => {
                        if (isFuture || done) return
                        e.currentTarget.style.borderColor = habit.color
                      }}
                      onMouseLeave={e => {
                        if (isFuture || done) return
                        e.currentTarget.style.borderColor = '#d1d5db'
                      }}
                    >
                      {done && (
                        <svg viewBox="0 0 10 8" fill="none" stroke="white" strokeWidth="2.2"
                          strokeLinecap="round" strokeLinejoin="round" style={{ width: 10, height: 10 }}>
                          <path d="M1 4L3.5 6.5L9 1" />
                        </svg>
                      )}
                    </button>
                  </div>
                )
              })}

              {/* Streak counter */}
              <div style={{
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4
              }}>
                <span style={{
                  fontSize: 20, fontWeight: 700, lineHeight: 1,
                  color: streak > 0 ? habit.color : 'var(--border)'
                }}>
                  {streak}
                </span>
                {streak >= 3 && (
                  <span style={{ fontSize: 16, lineHeight: 1 }}>🔥</span>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </>
  )
}
