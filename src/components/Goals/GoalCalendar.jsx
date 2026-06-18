import React, { useState } from 'react'
import dayjs from 'dayjs'
import { useLocalStorage } from '../../hooks/useLocalStorage.js'

export default function GoalCalendar({ goals }) {
  const [tasks] = useLocalStorage('kd-tasks', [])
  const [current, setCurrent] = useState(dayjs().startOf('month'))
  const [selected, setSelected] = useState(null)

  const prev = () => setCurrent(c => c.subtract(1, 'month'))
  const next = () => setCurrent(c => c.add(1, 'month'))

  const startDay = current.startOf('month').day()
  const daysInMonth = current.daysInMonth()

  const getItems = (date) => {
    const d = date.format('YYYY-MM-DD')
    const items = []

    tasks.filter(t => t.dueDate === d && !t.done).forEach(t =>
      items.push({ type: 'task', label: t.title, color: t.priority === 'high' ? 'var(--danger)' : t.priority === 'medium' ? 'var(--warning)' : 'var(--accent)' })
    )

    goals.forEach(g => {
      if (g.targetDate === d) items.push({ type: 'goal', label: g.title, color: '#8b5cf6' })
      g.milestones?.filter(m => m.date === d).forEach(m =>
        items.push({ type: 'milestone', label: m.title, color: '#10b981' })
      )
    })

    return items
  }

  const selectedItems = selected ? getItems(selected) : []

  const cells = []
  for (let i = 0; i < startDay; i++) cells.push(null)
  for (let i = 1; i <= daysInMonth; i++) cells.push(current.date(i))

  const today = dayjs()

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 280px', gap: 16, alignItems: 'start' }}>
      <div className="card" style={{ padding: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <button className="btn-icon" onClick={prev}><ChevronLeft /></button>
          <span style={{ fontWeight: 700, fontSize: 15 }}>{current.format('MMMM YYYY')}</span>
          <button className="btn-icon" onClick={next}><ChevronRight /></button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 2, marginBottom: 4 }}>
          {['Su','Mo','Tu','We','Th','Fr','Sa'].map(d => (
            <div key={d} style={{ textAlign: 'center', fontSize: 11, fontWeight: 700, color: 'var(--text-secondary)', padding: '4px 0' }}>{d}</div>
          ))}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 2 }}>
          {cells.map((day, i) => {
            if (!day) return <div key={`e${i}`} />
            const items = getItems(day)
            const isToday = day.isSame(today, 'day')
            const isSelected = selected && day.isSame(selected, 'day')
            return (
              <div key={day.format()} onClick={() => setSelected(day)}
                style={{
                  aspectRatio: '1',
                  borderRadius: 'var(--radius-sm)',
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'flex-start',
                  padding: '4px 2px',
                  background: isSelected ? 'var(--accent)' : isToday ? 'var(--accent-light)' : 'transparent',
                  transition: 'background 0.1s'
                }}
                onMouseEnter={e => { if (!isSelected) e.currentTarget.style.background = 'var(--bg-main)' }}
                onMouseLeave={e => { if (!isSelected) e.currentTarget.style.background = isToday ? 'var(--accent-light)' : 'transparent' }}>
                <span style={{ fontSize: 12, fontWeight: isToday || isSelected ? 700 : 400, color: isSelected ? '#fff' : isToday ? 'var(--accent)' : 'var(--text-primary)' }}>
                  {day.date()}
                </span>
                {items.length > 0 && (
                  <div style={{ display: 'flex', gap: 2, flexWrap: 'wrap', justifyContent: 'center', marginTop: 2 }}>
                    {items.slice(0, 3).map((item, j) => (
                      <div key={j} style={{ width: 5, height: 5, borderRadius: '50%', background: isSelected ? 'rgba(255,255,255,0.7)' : item.color }} />
                    ))}
                  </div>
                )}
              </div>
            )
          })}
        </div>

        <div style={{ display: 'flex', gap: 12, marginTop: 12, flexWrap: 'wrap' }}>
          {[['var(--accent)', 'Task'], ['#8b5cf6', 'Goal'], ['#10b981', 'Milestone']].map(([color, label]) => (
            <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <div style={{ width: 8, height: 8, borderRadius: '50%', background: color }} />
              <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{label}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="card" style={{ padding: 16 }}>
        <p className="section-title" style={{ marginBottom: 12 }}>
          {selected ? selected.format('MMMM D, YYYY') : 'Select a date'}
        </p>
        {!selected && <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>Click a day to see what's scheduled.</p>}
        {selected && selectedItems.length === 0 && <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>Nothing scheduled.</p>}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {selectedItems.map((item, i) => (
            <div key={i} style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
              <div style={{ width: 8, height: 8, borderRadius: '50%', background: item.color, marginTop: 4, flexShrink: 0 }} />
              <div>
                <p style={{ fontSize: 13 }}>{item.label}</p>
                <p style={{ fontSize: 11, color: 'var(--text-secondary)', textTransform: 'capitalize' }}>{item.type}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function ChevronLeft() {
  return <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" style={{width:16,height:16}}><path d="M10 4L6 8l4 4"/></svg>
}
function ChevronRight() {
  return <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" style={{width:16,height:16}}><path d="M6 4l4 4-4 4"/></svg>
}
