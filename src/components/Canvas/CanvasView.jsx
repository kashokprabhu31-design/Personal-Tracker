import React, { useState, useEffect } from 'react'
import { getAllAssignments } from '../../services/canvasAPI.js'
import dayjs from 'dayjs'

const HAS_CONFIG = !!(import.meta.env.VITE_CANVAS_URL && import.meta.env.VITE_CANVAS_TOKEN)

export default function CanvasView() {
  const [assignments, setAssignments] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (!HAS_CONFIG) return
    setLoading(true)
    getAllAssignments()
      .then(setAssignments)
      .catch(e => setError(e.message))
      .finally(() => setLoading(false))
  }, [])

  if (!HAS_CONFIG) {
    return (
      <>
        <div className="page-header"><h1>Assignments</h1></div>
        <div className="card" style={{ padding: 24 }}>
          <p className="section-title">Setup Required</p>
          <p style={{ fontSize: 14, color: 'var(--text-secondary)', marginBottom: 12 }}>
            Add your Canvas credentials to <code style={{ background: 'var(--bg-main)', padding: '1px 4px', borderRadius: 3 }}>.env.local</code> then restart the dev server.
          </p>
          <pre style={{ background: 'var(--bg-main)', padding: 12, borderRadius: 'var(--radius-sm)', fontSize: 12, overflowX: 'auto' }}>
{`VITE_CANVAS_URL=https://your-school.instructure.com
VITE_CANVAS_TOKEN=your-access-token`}
          </pre>
          <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 8 }}>
            Generate a token at Canvas → Account → Settings → Approved Integrations → New Access Token.
          </p>
        </div>
      </>
    )
  }

  if (loading) {
    return (
      <>
        <div className="page-header"><h1>Assignments</h1></div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {[1, 2, 3].map(i => (
            <div key={i}>
              <div className="skeleton" style={{ height: 11, width: 80, marginBottom: 12 }} />
              <div className="card" style={{ overflow: 'hidden' }}>
                {[1, 2, 3].map(j => (
                  <div key={j} style={{ padding: '12px 16px', borderBottom: j < 3 ? '1px solid var(--border)' : 'none' }}>
                    <div className="skeleton" style={{ height: 14, width: '60%', marginBottom: 6 }} />
                    <div className="skeleton" style={{ height: 11, width: '35%' }} />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </>
    )
  }

  if (error) {
    const isAuthError = error.includes('Invalid Canvas token') || error.includes('401') || error.includes('403')
    return (
      <>
        <div className="page-header"><h1>Assignments</h1></div>
        <div className="card" style={{ padding: 24, borderLeft: '4px solid var(--danger)', borderRadius: '0 var(--radius) var(--radius) 0' }}>
          <p style={{ fontSize: 14, fontWeight: 600, color: 'var(--danger)', marginBottom: 8 }}>
            {isAuthError ? 'Canvas Authentication Failed' : 'Could not load assignments'}
          </p>
          <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: isAuthError ? 12 : 0 }}>
            {error}
          </p>
          {isAuthError && (
            <p style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
              After updating the token, restart the dev server for the change to take effect.
            </p>
          )}
        </div>
      </>
    )
  }

  const grouped = groupByCourse(assignments)

  return (
    <>
      <div className="page-header">
        <h1>Assignments</h1>
        <p>{assignments.length} assignment{assignments.length !== 1 ? 's' : ''} across {grouped.length} course{grouped.length !== 1 ? 's' : ''}</p>
      </div>

      {assignments.length === 0 && (
        <div className="card">
          <div className="empty-state">
            <BookIcon />
            <p>No upcoming assignments</p>
          </div>
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {grouped.map(({ course, course_code, items }) => (
          <div key={course}>
            <p className="section-title">{course_code || course}</p>
            <div className="card" style={{ overflow: 'hidden' }}>
              {items.map((a, i) => {
                const due = a.due_at ? dayjs(a.due_at) : null
                const now = dayjs()
                const overdue = due && due.isBefore(now)
                const soon = due && !overdue && due.diff(now, 'hour') < 48
                const dueLabel = due
                  ? (overdue ? 'Overdue · ' : soon ? 'Due soon · ' : '') + due.format('MMM D [at] h:mm A')
                  : 'No due date'
                const dueColor = overdue ? 'var(--danger)' : soon ? 'var(--warning)' : 'var(--text-secondary)'

                return (
                  <div
                    key={a.id}
                    style={{
                      padding: '12px 16px',
                      display: 'flex', gap: 12, alignItems: 'flex-start',
                      borderBottom: i < items.length - 1 ? '1px solid var(--border)' : 'none',
                      borderLeft: overdue ? '3px solid var(--danger)' : soon ? '3px solid var(--warning)' : '3px solid transparent'
                    }}
                  >
                    <div style={{ flex: 1 }}>
                      <p style={{ fontSize: 14, fontWeight: 500 }}>{a.name}</p>
                      <p style={{
                        fontSize: 12, marginTop: 2,
                        color: due ? dueColor : 'var(--text-secondary)',
                        fontWeight: overdue || soon ? 600 : 400
                      }}>
                        {dueLabel}
                        {a.points_possible != null && ` · ${a.points_possible} pts`}
                      </p>
                    </div>
                    <a
                      href={a.html_url}
                      target="_blank"
                      rel="noreferrer"
                      className="btn btn-ghost btn-sm"
                      style={{ flexShrink: 0 }}
                    >
                      Open
                    </a>
                  </div>
                )
              })}
            </div>
          </div>
        ))}
      </div>
    </>
  )
}

function groupByCourse(assignments) {
  const map = {}
  for (const a of assignments) {
    const key = a.course_name
    if (!map[key]) map[key] = { course: key, course_code: a.course_code, items: [] }
    map[key].items.push(a)
  }
  return Object.values(map)
}

function BookIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" style={{ width: 40, height: 40, opacity: 0.3 }}>
      <path d="M4 19.5A2.5 2.5 0 016.5 17H20" /><path d="M6.5 2H20v20H6.5A2.5 2.5 0 014 19.5v-15A2.5 2.5 0 016.5 2z" />
    </svg>
  )
}
