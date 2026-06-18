import React, { useState, useEffect } from 'react'
import { useLocalStorage } from '../../hooks/useLocalStorage.js'
import ContactCard from './ContactCard.jsx'
import ContactForm from './ContactForm.jsx'

export default function ContactsView() {
  const [contacts, setContacts] = useLocalStorage('kd-contacts', [])
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState(null)
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')

  useEffect(() => {
    const t = setTimeout(() => setSearch(searchInput), 200)
    return () => clearTimeout(t)
  }, [searchInput])

  const save = (data) => {
    if (editing) {
      setContacts(c => c.map(x => x.id === editing.id ? { ...x, ...data } : x))
    } else {
      setContacts(c => [...c, { ...data, id: crypto.randomUUID(), createdAt: new Date().toISOString() }])
    }
    setShowForm(false)
    setEditing(null)
  }

  const remove = (id) => setContacts(c => c.filter(x => x.id !== id))
  const edit = (c) => { setEditing(c); setShowForm(true) }

  const filtered = contacts.filter(c => {
    const q = search.toLowerCase()
    return !q || c.name.toLowerCase().includes(q) || c.email?.toLowerCase().includes(q) || c.company?.toLowerCase().includes(q) || c.tags?.some(t => t.toLowerCase().includes(q))
  })

  return (
    <>
      <div className="page-header" style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
        <div>
          <h1>Network</h1>
          <p>{contacts.length} contacts</p>
        </div>
        <button className="btn btn-primary" onClick={() => { setEditing(null); setShowForm(true) }}>
          <PlusIcon /> Add Contact
        </button>
      </div>

      <div style={{ marginBottom: 20 }}>
        <div className="search-bar">
          <SearchIcon />
          <input value={searchInput} onChange={e => setSearchInput(e.target.value)} placeholder="Search by name, company, tag…" />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="card"><div className="empty-state"><PersonIcon /><p>{search ? 'No contacts match your search' : 'No contacts yet'}</p></div></div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 12 }}>
          {filtered.map(c => <ContactCard key={c.id} contact={c} onEdit={edit} onDelete={remove} />)}
        </div>
      )}

      {showForm && <ContactForm initial={editing} onSave={save} onClose={() => { setShowForm(false); setEditing(null) }} />}
    </>
  )
}

function PlusIcon() {
  return <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" style={{width:14,height:14}}><path d="M8 3v10M3 8h10"/></svg>
}
function SearchIcon() {
  return <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="7" cy="7" r="4"/><path d="M10 10l3 3"/></svg>
}
function PersonIcon() {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
}
