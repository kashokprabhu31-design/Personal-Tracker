import React, { useState } from 'react'
import { useLocalStorage } from '../../hooks/useLocalStorage.js'
import TaskForm from './TaskForm.jsx'
import TaskItem from './TaskItem.jsx'

export default function TasksView() {
  const [tasks, setTasks] = useLocalStorage('kd-tasks', [])
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState(null)
  const [filter, setFilter] = useState('all')

  const save = (data) => {
    if (editing) {
      setTasks(t => t.map(x => x.id === editing.id ? { ...x, ...data } : x))
    } else {
      setTasks(t => [...t, { ...data, id: crypto.randomUUID(), done: false, createdAt: new Date().toISOString() }])
    }
    setShowForm(false)
    setEditing(null)
  }

  const toggle = (id) => setTasks(t => t.map(x => x.id === id ? { ...x, done: !x.done } : x))
  const remove = (id) => setTasks(t => t.filter(x => x.id !== id))
  const edit = (task) => { setEditing(task); setShowForm(true) }

  const filtered = tasks.filter(t => {
    if (filter === 'active') return !t.done
    if (filter === 'done') return t.done
    return true
  })

  const counts = { all: tasks.length, active: tasks.filter(t => !t.done).length, done: tasks.filter(t => t.done).length }

  return (
    <>
      <div className="page-header" style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
        <div>
          <h1>Tasks</h1>
          <p>{counts.active} remaining</p>
        </div>
        <button className="btn btn-primary" onClick={() => { setEditing(null); setShowForm(true) }}>
          <PlusIcon /> Add Task
        </button>
      </div>

      <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
        {['all', 'active', 'done'].map(f => (
          <button key={f} className={`btn btn-ghost btn-sm ${filter === f ? 'active-filter' : ''}`}
            style={filter === f ? { background: 'var(--accent-light)', color: 'var(--accent)', borderColor: 'var(--accent)' } : {}}
            onClick={() => setFilter(f)}>
            {f.charAt(0).toUpperCase() + f.slice(1)} ({counts[f]})
          </button>
        ))}
      </div>

      <div className="card" style={{ overflow: 'hidden' }}>
        {filtered.length === 0 ? (
          <div className="empty-state">
            <CheckIcon />
            <p>{filter === 'done' ? 'No completed tasks' : 'No tasks yet'}</p>
          </div>
        ) : (
          filtered.map((task, i) => (
            <TaskItem key={task.id} task={task} onToggle={toggle} onEdit={edit} onDelete={remove}
              style={i < filtered.length - 1 ? { borderBottom: '1px solid var(--border)' } : {}} />
          ))
        )}
      </div>

      {showForm && (
        <TaskForm initial={editing} onSave={save} onClose={() => { setShowForm(false); setEditing(null) }} />
      )}
    </>
  )
}

function PlusIcon() {
  return <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" style={{width:14,height:14}}><path d="M8 3v10M3 8h10"/></svg>
}
function CheckIcon() {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M9 12l2 2 4-4M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
}
