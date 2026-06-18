import React, { useState } from 'react'
import dayjs from 'dayjs'

const CATEGORY_COLORS = {
  personal: '#8b5cf6',
  career: '#4f7df0',
  health: '#10b981',
  learning: '#f59e0b',
  finance: '#ef4444',
  other: '#6b7280'
}

export default function GoalCard({ goal, onEdit, onDelete, onToggleMilestone, onUpdateProgress }) {
  const [expanded, setExpanded] = useState(false)
  const color = CATEGORY_COLORS[goal.category] || CATEGORY_COLORS.other
  const daysLeft = goal.targetDate ? dayjs(goal.targetDate).diff(dayjs(), 'day') : null
  const doneMilestones = goal.milestones?.filter(m => m.done).length || 0
  const totalMilestones = goal.milestones?.length || 0

  return (
    <div className="card" style={{ overflow: 'hidden' }}>
      <div style={{ display: 'flex', gap: 0 }}>
        <div style={{ width: 4, background: color, flexShrink: 0 }} />
        <div style={{ flex: 1, padding: '14px 16px' }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 }}>
            <div style={{ flex: 1 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <span style={{ fontSize: 15, fontWeight: 600 }}>{goal.title}</span>
                {goal.category && (
                  <span style={{ fontSize: 11, fontWeight: 600, padding: '2px 8px', borderRadius: 20, background: color + '18', color }}>{goal.category}</span>
                )}
                {goal.progress >= 100 && <span className="badge badge-low">Done</span>}
              </div>
              {goal.description && <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 3 }}>{goal.description}</p>}
            </div>
            <div style={{ display: 'flex', gap: 2, flexShrink: 0 }}>
              <button className="btn-icon" onClick={() => onEdit(goal)}><EditIcon /></button>
              <button className="btn-icon" style={{ color: 'var(--danger)' }} onClick={() => onDelete(goal.id)}><TrashIcon /></button>
            </div>
          </div>

          <div style={{ marginTop: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
              <div style={{ display: 'flex', gap: 12 }}>
                {goal.targetDate && (
                  <span style={{ fontSize: 12, color: daysLeft < 0 ? 'var(--danger)' : daysLeft < 7 ? 'var(--warning)' : 'var(--text-secondary)', fontWeight: daysLeft != null && daysLeft < 7 ? 600 : 400 }}>
                    {daysLeft == null ? '' : daysLeft < 0 ? `${Math.abs(daysLeft)}d overdue` : daysLeft === 0 ? 'Due today' : `${daysLeft}d left`} · {dayjs(goal.targetDate).format('MMM D, YYYY')}
                  </span>
                )}
                {totalMilestones > 0 && (
                  <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{doneMilestones}/{totalMilestones} milestones</span>
                )}
              </div>
              <span style={{ fontSize: 12, fontWeight: 600, color }}>{goal.progress}%</span>
            </div>
            <div style={{ height: 6, background: 'var(--border)', borderRadius: 3, overflow: 'hidden' }}>
              <div style={{ height: '100%', width: `${goal.progress}%`, background: color, borderRadius: 3, transition: 'width 0.3s' }} />
            </div>
            <input type="range" min="0" max="100" value={goal.progress}
              onChange={e => onUpdateProgress(goal.id, parseInt(e.target.value))}
              style={{ width: '100%', marginTop: 6, accentColor: color, cursor: 'pointer' }} />
          </div>

          {totalMilestones > 0 && (
            <button className="btn-icon" style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 4, padding: '2px 0' }}
              onClick={() => setExpanded(x => !x)}>
              {expanded ? '▲ Hide' : '▼ Show'} milestones
            </button>
          )}

          {expanded && totalMilestones > 0 && (
            <div style={{ marginTop: 8, display: 'flex', flexDirection: 'column', gap: 6 }}>
              {goal.milestones.map(m => (
                <div key={m.id} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <button className="btn-icon" style={{ padding: 0, flexShrink: 0 }} onClick={() => onToggleMilestone(goal.id, m.id)}>
                    <MilestoneCheck done={m.done} />
                  </button>
                  <span style={{ fontSize: 13, textDecoration: m.done ? 'line-through' : 'none', color: m.done ? 'var(--text-secondary)' : 'var(--text-primary)', flex: 1 }}>{m.title}</span>
                  {m.date && <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{dayjs(m.date).format('MMM D')}</span>}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function MilestoneCheck({ done }) {
  return done ? (
    <svg viewBox="0 0 16 16" fill="var(--success)" style={{width:16,height:16}}><path fillRule="evenodd" d="M8 15A7 7 0 108 1a7 7 0 000 14zm3.5-9.5a.75.75 0 00-1.06-1.06L7 7.88 5.56 6.44A.75.75 0 004.5 7.5l2 2a.75.75 0 001.06 0l4-4z"/></svg>
  ) : (
    <svg viewBox="0 0 16 16" fill="none" stroke="var(--border)" strokeWidth="1.5" style={{width:16,height:16}}><circle cx="8" cy="8" r="6"/></svg>
  )
}
function EditIcon() {
  return <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" style={{width:14,height:14}}><path d="M11.5 2.5l2 2L6 12H4v-2l7.5-7.5z"/></svg>
}
function TrashIcon() {
  return <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" style={{width:14,height:14}}><path d="M3 4h10M6 4V3h4v1M5 4v9h6V4H5z"/></svg>
}
