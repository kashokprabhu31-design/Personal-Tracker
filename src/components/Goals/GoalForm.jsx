import React, { useState } from 'react'

export default function GoalForm({ initial, onSave, onClose }) {
  const [form, setForm] = useState({
    title: initial?.title || '',
    description: initial?.description || '',
    category: initial?.category || 'personal',
    targetDate: initial?.targetDate || '',
    progress: initial?.progress ?? 0,
    milestones: initial?.milestones || []
  })
  const [milestoneInput, setMilestoneInput] = useState({ title: '', date: '' })

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  const addMilestone = () => {
    if (!milestoneInput.title.trim()) return
    set('milestones', [...form.milestones, { id: crypto.randomUUID(), title: milestoneInput.title.trim(), date: milestoneInput.date, done: false }])
    setMilestoneInput({ title: '', date: '' })
  }

  const removeMilestone = (id) => set('milestones', form.milestones.filter(m => m.id !== id))

  const submit = (e) => {
    e.preventDefault()
    if (!form.title.trim()) return
    onSave(form)
  }

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal" style={{ maxWidth: 520, maxHeight: '90vh', overflowY: 'auto' }}>
        <div className="modal-header">
          <h2>{initial ? 'Edit Goal' : 'New Goal'}</h2>
          <button className="btn-icon" onClick={onClose}><CloseIcon /></button>
        </div>
        <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div className="form-group">
            <label>Title *</label>
            <input autoFocus value={form.title} onChange={e => set('title', e.target.value)} required />
          </div>
          <div className="form-group">
            <label>Description</label>
            <textarea value={form.description} onChange={e => set('description', e.target.value)} style={{ minHeight: 60 }} />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div className="form-group">
              <label>Category</label>
              <select value={form.category} onChange={e => set('category', e.target.value)}>
                {['personal', 'career', 'health', 'learning', 'finance', 'other'].map(c => (
                  <option key={c} value={c}>{c.charAt(0).toUpperCase() + c.slice(1)}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label>Target Date</label>
              <input type="date" value={form.targetDate} onChange={e => set('targetDate', e.target.value)} />
            </div>
          </div>
          <div className="form-group">
            <label>Progress ({form.progress}%)</label>
            <input type="range" min="0" max="100" value={form.progress} onChange={e => set('progress', parseInt(e.target.value))}
              style={{ padding: 0, border: 'none', background: 'none', accentColor: 'var(--accent)' }} />
          </div>

          <div>
            <label style={{ marginBottom: 8, display: 'block' }}>Milestones</label>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 8 }}>
              {form.milestones.map(m => (
                <div key={m.id} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '6px 10px', background: 'var(--bg-main)', borderRadius: 'var(--radius-sm)' }}>
                  <span style={{ flex: 1, fontSize: 13 }}>{m.title}</span>
                  {m.date && <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{m.date}</span>}
                  <button type="button" className="btn-icon" style={{ color: 'var(--danger)', padding: 2 }} onClick={() => removeMilestone(m.id)}><CloseIcon /></button>
                </div>
              ))}
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <input value={milestoneInput.title} onChange={e => setMilestoneInput(x => ({ ...x, title: e.target.value }))}
                placeholder="Milestone title" onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addMilestone())} />
              <input type="date" value={milestoneInput.date} onChange={e => setMilestoneInput(x => ({ ...x, date: e.target.value }))}
                style={{ width: 140 }} />
              <button type="button" className="btn btn-ghost btn-sm" style={{ flexShrink: 0 }} onClick={addMilestone}>Add</button>
            </div>
          </div>

          <div className="modal-actions">
            <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary">Save</button>
          </div>
        </form>
      </div>
    </div>
  )
}

function CloseIcon() {
  return <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" style={{width:14,height:14}}><path d="M4 4l8 8M12 4l-8 8"/></svg>
}
