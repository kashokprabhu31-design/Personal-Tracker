import React from 'react'
import dayjs from 'dayjs'

export default function ContactCard({ contact, onEdit, onDelete }) {
  const initials = contact.name.split(' ').map(n => n[0]).slice(0, 2).join('').toUpperCase()
  const colors = ['#4f7df0', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899']
  const color = colors[contact.name.charCodeAt(0) % colors.length]

  return (
    <div className="card" style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
        <div style={{ width: 40, height: 40, borderRadius: '50%', background: color, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 700, fontSize: 14, flexShrink: 0 }}>
          {initials}
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontWeight: 600, fontSize: 14 }}>{contact.name}</div>
          {contact.company && <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{contact.company}</div>}
        </div>
        <div style={{ display: 'flex', gap: 2 }}>
          <button className="btn-icon" onClick={() => onEdit(contact)} title="Edit"><EditIcon /></button>
          <button className="btn-icon" onClick={() => onDelete(contact.id)} style={{ color: 'var(--danger)' }} title="Delete"><TrashIcon /></button>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        {contact.email && <a href={`mailto:${contact.email}`} style={{ fontSize: 12, color: 'var(--accent)', textDecoration: 'none' }}>{contact.email}</a>}
        {contact.phone && <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{contact.phone}</span>}
        {contact.linkedin && <a href={contact.linkedin} target="_blank" rel="noreferrer" style={{ fontSize: 12, color: 'var(--accent)', textDecoration: 'none' }}>LinkedIn</a>}
      </div>

      {contact.tags?.length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
          {contact.tags.map(t => <span key={t} className="tag">{t}</span>)}
        </div>
      )}

      {contact.notes && <p style={{ fontSize: 12, color: 'var(--text-secondary)', borderTop: '1px solid var(--border)', paddingTop: 8 }}>{contact.notes}</p>}

      {contact.lastContacted && (
        <p style={{ fontSize: 11, color: 'var(--text-secondary)' }}>Last contact: {dayjs(contact.lastContacted).format('MMM D, YYYY')}</p>
      )}
    </div>
  )
}

function EditIcon() {
  return <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" style={{width:14,height:14}}><path d="M11.5 2.5l2 2L6 12H4v-2l7.5-7.5z"/></svg>
}
function TrashIcon() {
  return <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" style={{width:14,height:14}}><path d="M3 4h10M6 4V3h4v1M5 4v9h6V4H5z"/></svg>
}
