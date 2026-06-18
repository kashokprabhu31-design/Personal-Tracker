import React from 'react'
import dayjs from 'dayjs'

export default function TaskItem({ task, onToggle, onEdit, onDelete, style }) {
  const overdue = task.dueDate && !task.done && dayjs(task.dueDate).isBefore(dayjs(), 'day')
  const dueToday = task.dueDate && !task.done && dayjs(task.dueDate).isSame(dayjs(), 'day')

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '14px 16px', ...style }}>
      <button className="btn-icon" style={{ flexShrink: 0, padding: 0 }} onClick={() => onToggle(task.id)}>
        <CheckBox checked={task.done} />
      </button>

      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <span style={{ fontSize: 14, fontWeight: 500, textDecoration: task.done ? 'line-through' : 'none', color: task.done ? 'var(--text-secondary)' : 'var(--text-primary)' }}>
            {task.title}
          </span>
          {task.priority && task.priority !== 'none' && (
            <span className={`badge badge-${task.priority}`}>{task.priority}</span>
          )}
        </div>
        {task.notes && <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>{task.notes}</p>}
        {task.dueDate && (
          <p style={{ fontSize: 11, marginTop: 2, color: overdue ? 'var(--danger)' : dueToday ? 'var(--warning)' : 'var(--text-secondary)', fontWeight: overdue || dueToday ? 600 : 400 }}>
            {overdue ? 'Overdue · ' : dueToday ? 'Today · ' : ''}{dayjs(task.dueDate).format('MMM D')}
          </p>
        )}
      </div>

      <div style={{ display: 'flex', gap: 4, flexShrink: 0 }}>
        <button className="btn-icon" onClick={() => onEdit(task)} title="Edit">
          <EditIcon />
        </button>
        <button className="btn-icon" onClick={() => onDelete(task.id)} style={{ color: 'var(--danger)' }} title="Delete">
          <TrashIcon />
        </button>
      </div>
    </div>
  )
}

function CheckBox({ checked }) {
  return checked ? (
    <svg viewBox="0 0 20 20" fill="var(--accent)" style={{width:20,height:20}}>
      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"/>
    </svg>
  ) : (
    <svg viewBox="0 0 20 20" fill="none" stroke="var(--border)" strokeWidth="1.5" style={{width:20,height:20}}>
      <circle cx="10" cy="10" r="8"/>
    </svg>
  )
}

function EditIcon() {
  return <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" style={{width:14,height:14}}><path d="M11.5 2.5l2 2L6 12H4v-2l7.5-7.5z"/></svg>
}

function TrashIcon() {
  return <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" style={{width:14,height:14}}><path d="M3 4h10M6 4V3h4v1M5 4v9h6V4H5z"/></svg>
}
