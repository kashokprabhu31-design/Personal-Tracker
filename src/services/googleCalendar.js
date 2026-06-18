const BASE = 'https://www.googleapis.com/calendar/v3'

async function apiFetch(url, token) {
  const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } })
  if (!res.ok) throw new Error(`Calendar API ${res.status}`)
  return res.json()
}

export async function listCalendars(token) {
  const data = await apiFetch(`${BASE}/users/me/calendarList`, token)
  return data.items || []
}

export async function listUpcomingEvents(token, calendarId = 'primary', days = 14) {
  const now = new Date()
  const end = new Date(now)
  end.setDate(end.getDate() + days)
  const params = new URLSearchParams({
    timeMin: now.toISOString(),
    timeMax: end.toISOString(),
    singleEvents: 'true',
    orderBy: 'startTime',
    maxResults: '50'
  })
  const data = await apiFetch(`${BASE}/calendars/${encodeURIComponent(calendarId)}/events?${params}`, token)
  return data.items || []
}

export async function listEventsInRange(token, calendarId, startDate, endDate) {
  const params = new URLSearchParams({
    timeMin: startDate.toISOString(),
    timeMax: endDate.toISOString(),
    singleEvents: 'true',
    orderBy: 'startTime',
    maxResults: '250'
  })
  const data = await apiFetch(`${BASE}/calendars/${encodeURIComponent(calendarId)}/events?${params}`, token)
  return (data.items || []).map(e => ({ ...e, calendarId }))
}

export async function listAllCalendarsEvents(token, calendarIds, startDate, endDate) {
  const results = await Promise.allSettled(
    calendarIds.map(id => listEventsInRange(token, id, startDate, endDate))
  )
  return results
    .filter(r => r.status === 'fulfilled')
    .flatMap(r => r.value)
}

export async function createEvent(token, calendarId, body) {
  const res = await fetch(
    `${BASE}/calendars/${encodeURIComponent(calendarId)}/events`,
    {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    }
  )
  if (!res.ok) throw new Error(`Calendar API ${res.status}`)
  return res.json()
}

export async function updateEvent(token, calendarId, eventId, body) {
  const res = await fetch(
    `${BASE}/calendars/${encodeURIComponent(calendarId)}/events/${encodeURIComponent(eventId)}`,
    {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    }
  )
  if (!res.ok) throw new Error(`Calendar API ${res.status}`)
  return res.json()
}

export async function deleteEvent(token, calendarId, eventId) {
  const res = await fetch(
    `${BASE}/calendars/${encodeURIComponent(calendarId)}/events/${encodeURIComponent(eventId)}`,
    { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } }
  )
  if (!res.ok) throw new Error(`Calendar API ${res.status}`)
}
