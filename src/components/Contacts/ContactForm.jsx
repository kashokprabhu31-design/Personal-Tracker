import React, { useState } from 'react'

export default function ContactForm({ initial, onSave, onClose }) {
  const [form, setForm] = useState({
    name: initial?.name || '',
    email: initial?.email || '',
    phone: initial?.phone || '',
    company: initial?.company || '',
    linkedin: initial?.linkedin || '',
    notes: initial?.notes || '',
    lastContacted: initial?.lastContacted || '',
    tags: initial?.tags || []
  })
  const [tagInput, setTagInput] = useState('')

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  const addTag = (e) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault()
      const t = tagInput.trim().replace(/,$/, '')
      if (t && !form.tags.includes(t)) set('tags', [...form.tags, t])
      setTagInput('')
    }
  }

  const removeTag = (t) => set('tags', form.tags.filter(x => x !== t))

  const submit = (e) => {
    e.preventDefault()
    if (!form.name.trim()) return
    onSave(form)
  }

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal" style={{ maxWidth: 520 }}>
        <div className="modal-header">
          <h2>{initial ? 'Edit Contact' : 'New Contact'}</h2>
          <button className="btn-icon" onClick={onClose}><CloseIcon /></button>
        </div>
        <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div className="form-group" style={{ gridColumn: '1/-1' }}>
              <label>Name *</label>
              <input autoFocus value={form.name} onChange={e => set('name', e.target.value)} required />
            </div>
            <div className="form-group">
              <label>Email</label>
              <input type="email" value={form.email} onChange={e => set('email', e.target.value)} />
            </div>
            <div className="form-group">
              <label>Phone</label>
              <input value={form.phone} onChange={e => set('phone', e.target.value)} />
            </div>
            <div className="form-group">
              <label>Company</label>
              <input value={form.company} onChange={e => set('company', e.target.value)} />
            </div>
            <div className="form-group">
              <label>Last Contacted</label>
              <input type="date" value={form.lastContacted} onChange={e => set('lastContacted', e.target.value)} />
            </div>
            <div className="form-group" style={{ gridColumn: '1/-1' }}>
              <label>LinkedIn URL</label>
              <input type="url" value={form.linkedin} onChange={e => set('linkedin', e.target.value)} placeholder="https://linkedin.com/in/..." />
            </div>
          </div>

          <div className="form-group">
            <label>Tags (press Enter or comma to add)</label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, padding: '6px 8px', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', background: 'var(--bg-card)' }}>
              {form.tags.map(t => (
                <span key={t} className="tag">{t} <span className="tag-remove" onClick={() => removeTag(t)}>×</span></span>
              ))}
              <input value={tagInput} onChange={e => setTagInput(e.target.value)} onKeyDown={addTag}
                placeholder="e.g. mentor, recruiter…"
                style={{ border: 'none', outline: 'none', flex: 1, minWidth: 120, padding: '2px 0', fontSize: 13 }} />
            </div>
          </div>

          <div className="form-group">
            <label>Notes</label>
            <textarea value={form.notes} onChange={e => set('notes', e.target.value)} />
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
  return <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" style={{width:16,height:16}}><path d="M4 4l8 8M12 4l-8 8"/></svg>
}
