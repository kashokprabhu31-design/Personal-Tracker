import React, { useState, useEffect, useMemo, useCallback } from 'react'
import { useGoogleAuth } from '../../hooks/useGoogleAuth.js'
import { listAllCalendarsEvents, listCalendars, createEvent, updateEvent, deleteEvent } from '../../services/googleCalendar.js'
import { getAllAssignments } from '../../services/canvasAPI.js'
import dayjs from 'dayjs'

const GCAL_COLORS = {
  '1': '#7986cb', '2': '#33b679', '3': '#8e24aa', '4': '#e67c73',
  '5': '#f6bf26', '6': '#f4511e', '7': '#039be5', '8': '#616161',
  '9': '#3f51b5', '10': '#0b8043', '11': '#d50000'
}
const DEF_COLOR = '#4f7df0'
const CANVAS_COLOR = '#f59e0b'
const DAY_LABELS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT']

function calColor(event, calMap) {
  if (event.colorId) return GCAL_COLORS[event.colorId] || DEF_COLOR
  return calMap[event.calendarId]?.backgroundColor || DEF_COLOR
}

function rangeForView(date, view) {
  if (view === 'month') {
    return [
      date.startOf('month').startOf('week').toDate(),
      date.endOf('month').endOf('week').add(1, 'day').toDate()
    ]
  }
  if (view === 'week') {
    return [date.startOf('week').toDate(), date.endOf('week').add(1, 'day').toDate()]
  }
  return [date.startOf('day').toDate(), date.add(1, 'day').startOf('day').toDate()]
}

function fetchKey(dateStr, view) {
  const d = dayjs(dateStr)
  if (view === 'month') return `month-${d.format('YYYY-MM')}`
  if (view === 'week') return `week-${d.startOf('week').format('YYYY-MM-DD')}`
  return `day-${dateStr}`
}

export default function CalendarView() {
  const { token, signIn, signOut, isAuthed, hasClientId } = useGoogleAuth()
  const [curStr, setCurStr] = useState(dayjs().format('YYYY-MM-DD'))
  const cur = useMemo(() => dayjs(curStr), [curStr])
  const [view, setView] = useState('month')
  const [events, setEvents] = useState([])
  const [assignments, setAssignments] = useState([])
  const [calendars, setCalendars] = useState([])
  const [enabledCals, setEnabledCals] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [refreshTick, setRefreshTick] = useState(0)
  const [eventModal, setEventModal] = useState(null)

  const calMap = useMemo(() => {
    const m = {}
    calendars.forEach(c => { m[c.id] = c })
    return m
  }, [calendars])

  useEffect(() => {
    getAllAssignments().then(setAssignments).catch(() => {})
  }, [])

  useEffect(() => {
    if (!isAuthed) return
    const id = setInterval(() => setRefreshTick(t => t + 1), 30 * 60 * 1000)
    return () => clearInterval(id)
  }, [isAuthed])

  const key = fetchKey(curStr, view)
  useEffect(() => {
    if (!isAuthed) return
    let cancelled = false
    const [start, end] = rangeForView(cur, view)
    setLoading(true)
    setError(null)
    listCalendars(token)
      .then(cals => {
        if (cancelled) return null
        setCalendars(cals)
        return listAllCalendarsEvents(token, cals.map(c => c.id), start, end)
      })
      .then(evts => {
        if (cancelled || evts === null) return
        setEvents(evts)
      })
      .catch(e => { if (!cancelled) setError(e.message) })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [isAuthed, token, key, refreshTick])

  const toggleCal = useCallback((calId) => {
    setEnabledCals(prev => {
      const base = prev ?? new Set(calendars.map(c => c.id))
      const next = new Set(base)
      if (next.has(calId)) next.delete(calId)
      else next.add(calId)
      return next
    })
  }, [calendars])

  const isCalEnabled = useCallback((calId) => !enabledCals || enabledCals.has(calId), [enabledCals])

  const allItems = useMemo(() => {
    const gcal = events
      .filter(e => isCalEnabled(e.calendarId))
      .map(e => ({
        id: `g-${e.id}-${e.calendarId}`,
        title: e.summary || '(No title)',
        dateStr: (e.start?.dateTime || e.start?.date || '').slice(0, 10),
        time: e.start?.dateTime ? dayjs(e.start.dateTime).format('h:mm') : null,
        allDay: !e.start?.dateTime,
        color: calColor(e, calMap),
        calendarId: e.calendarId,
        type: 'event',
        _raw: e
      }))
    const canvas = assignments
      .filter(a => a.due_at)
      .map(a => ({
        id: `c-${a.id}`,
        title: a.name,
        dateStr: a.due_at.slice(0, 10),
        time: dayjs(a.due_at).format('h:mm'),
        allDay: false,
        color: CANVAS_COLOR,
        type: 'assignment',
        course: a.course_code || a.course_name,
        url: a.html_url
      }))
    return [...gcal, ...canvas]
  }, [events, assignments, isCalEnabled, calMap])

  function itemsForDay(day) {
    const ds = day.format('YYYY-MM-DD')
    return allItems
      .filter(i => i.dateStr === ds)
      .sort((a, b) => {
        if (a.allDay !== b.allDay) return a.allDay ? -1 : 1
        return (a.time || '').localeCompare(b.time || '')
      })
  }

  const upcomingItems = useMemo(() => {
    const today = dayjs().format('YYYY-MM-DD')
    const cutoff = dayjs().add(14, 'day').format('YYYY-MM-DD')
    return allItems
      .filter(i => i.dateStr >= today && i.dateStr <= cutoff)
      .sort((a, b) => a.dateStr.localeCompare(b.dateStr) || (a.time || '').localeCompare(b.time || ''))
      .slice(0, 20)
  }, [allItems])

  const handleEventClick = useCallback((item) => {
    if (item.type === 'assignment') {
      if (item.url) window.open(item.url, '_blank')
      return
    }
    setEventModal({ rawEvent: item._raw })
  }, [])

  const handleNewEvent = useCallback((dateStr) => {
    const defaultCalId = calendars.find(c => c.primary)?.id || calendars[0]?.id || 'primary'
    setEventModal({ rawEvent: null, date: dateStr, defaultCalId })
  }, [calendars])

  const handleEventSaved = useCallback(() => {
    setEventModal(null)
    setRefreshTick(t => t + 1)
  }, [])

  const goToday = () => setCurStr(dayjs().format('YYYY-MM-DD'))
  const goNav = dir => setCurStr(
    cur.add(dir, view === 'month' ? 'month' : view === 'week' ? 'week' : 'day').format('YYYY-MM-DD')
  )

  const viewTitle = view === 'month'
    ? cur.format('MMMM YYYY')
    : view === 'week'
    ? `${cur.startOf('week').format('MMM D')} – ${cur.endOf('week').format('MMM D, YYYY')}`
    : cur.format('dddd, MMMM D, YYYY')

  if (!hasClientId) return <SetupCard />

  return (
    <div style={{ margin: '-32px', height: '100vh', display: 'flex', overflow: 'hidden', background: '#fff' }}>
      <CalSidebar
        cur={cur}
        curStr={curStr}
        setCurStr={setCurStr}
        setView={setView}
        upcomingItems={upcomingItems}
        allItems={allItems}
        calendars={calendars}
        enabledCals={enabledCals}
        toggleCal={toggleCal}
        isCalEnabled={isCalEnabled}
        isAuthed={isAuthed}
        signIn={signIn}
        signOut={signOut}
        onEventClick={handleEventClick}
      />
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        <TopBar
          title={viewTitle}
          view={view}
          setView={setView}
          goNav={goNav}
          goToday={goToday}
          loading={loading}
          isAuthed={isAuthed}
          onNewEvent={() => handleNewEvent(curStr)}
        />
        {error && (
          <div style={{ padding: '6px 20px', fontSize: 12, color: '#ef4444', background: '#fef2f2', borderBottom: '1px solid #fecaca' }}>
            {error}
          </div>
        )}
        <div style={{ flex: 1, overflow: 'hidden' }}>
          {view === 'month' && (
            <MonthView
              cur={cur}
              itemsForDay={itemsForDay}
              onDayClick={d => { setCurStr(d.format('YYYY-MM-DD')); setView('day') }}
              onNewEvent={handleNewEvent}
              onEventClick={handleEventClick}
            />
          )}
          {view === 'week' && (
            <WeekView
              cur={cur}
              itemsForDay={itemsForDay}
              onDayClick={d => { setCurStr(d.format('YYYY-MM-DD')); setView('day') }}
              onNewEvent={handleNewEvent}
              onEventClick={handleEventClick}
            />
          )}
          {view === 'day' && (
            <DayView
              cur={cur}
              items={itemsForDay(cur)}
              onNewEvent={handleNewEvent}
              onEventClick={handleEventClick}
            />
          )}
        </div>
      </div>
      {eventModal !== null && (
        <EventModal
          rawEvent={eventModal.rawEvent}
          defaultDate={eventModal.date || curStr}
          defaultCalId={eventModal.defaultCalId}
          calendars={calendars}
          calMap={calMap}
          token={token}
          onSaved={handleEventSaved}
          onClose={() => setEventModal(null)}
        />
      )}
    </div>
  )
}

function TopBar({ title, view, setView, goNav, goToday, loading, isAuthed, onNewEvent }) {
  return (
    <div style={{
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      padding: '10px 20px', borderBottom: '1px solid #e5e7eb', flexShrink: 0,
      background: '#fff'
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <IconBtn onClick={() => goNav(-1)}>
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" style={{ width: 14, height: 14 }}><path d="M10 4L6 8l4 4" /></svg>
        </IconBtn>
        <IconBtn onClick={() => goNav(1)}>
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" style={{ width: 14, height: 14 }}><path d="M6 4l4 4-4 4" /></svg>
        </IconBtn>
        <button
          onClick={goToday}
          style={{
            padding: '5px 14px', fontSize: 13, fontWeight: 500,
            border: '1px solid #e5e7eb', borderRadius: 6,
            background: '#fff', color: '#374151', cursor: 'pointer',
            fontFamily: 'inherit'
          }}
        >
          Today
        </button>
        <h1 style={{ fontSize: 20, fontWeight: 400, color: '#202124', marginLeft: 4, letterSpacing: '-0.2px' }}>
          {title}
        </h1>
        {loading && (
          <div style={{
            width: 14, height: 14, borderRadius: '50%',
            border: '2px solid #e5e7eb', borderTopColor: DEF_COLOR,
            animation: 'spin 0.7s linear infinite', marginLeft: 4
          }} />
        )}
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        {isAuthed && (
          <button
            onClick={onNewEvent}
            style={{
              display: 'flex', alignItems: 'center', gap: 6,
              padding: '7px 14px', fontSize: 13, fontWeight: 600,
              background: DEF_COLOR, color: '#fff', border: 'none',
              borderRadius: 8, cursor: 'pointer', fontFamily: 'inherit'
            }}
          >
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.5" style={{ width: 13, height: 13 }}>
              <path d="M8 3v10M3 8h10" strokeLinecap="round" />
            </svg>
            New Event
          </button>
        )}
        <div style={{ display: 'flex', background: '#f1f3f4', borderRadius: 8, padding: 2, gap: 1 }}>
          {['month', 'week', 'day'].map(v => (
            <button
              key={v}
              onClick={() => setView(v)}
              style={{
                padding: '5px 14px', fontSize: 13, fontWeight: 500,
                border: 'none', borderRadius: 6, cursor: 'pointer',
                fontFamily: 'inherit', transition: 'background 0.15s, color 0.15s',
                background: view === v ? '#fff' : 'transparent',
                color: view === v ? '#1a73e8' : '#5f6368',
                boxShadow: view === v ? '0 1px 3px rgba(0,0,0,0.12)' : 'none'
              }}
            >
              {v.charAt(0).toUpperCase() + v.slice(1)}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

function CalSidebar({ cur, curStr, setCurStr, setView, upcomingItems, allItems, calendars, enabledCals, toggleCal, isCalEnabled, isAuthed, signIn, signOut, onEventClick }) {
  return (
    <div style={{
      width: 256, minWidth: 256, borderRight: '1px solid #e5e7eb',
      display: 'flex', flexDirection: 'column', overflow: 'hidden', background: '#fff'
    }}>
      {!isAuthed && (
        <div style={{ padding: '20px 16px 0' }}>
          <button
            onClick={signIn}
            style={{
              width: '100%', padding: '9px 12px', fontSize: 13, fontWeight: 600,
              background: DEF_COLOR, color: '#fff', border: 'none', borderRadius: 8,
              cursor: 'pointer', fontFamily: 'inherit', display: 'flex',
              alignItems: 'center', justifyContent: 'center', gap: 6
            }}
          >
            <GoogleCalIcon />
            Connect Google Calendar
          </button>
        </div>
      )}
      <div style={{ padding: '20px 12px 8px', flexShrink: 0 }}>
        <MiniCalendar
          curStr={curStr}
          setCurStr={d => { setCurStr(d); setView('month') }}
          allItems={allItems}
        />
      </div>
      {calendars.length > 0 && (
        <div style={{ padding: '0 16px 12px', flexShrink: 0, borderBottom: '1px solid #f1f3f4' }}>
          <div style={{
            fontSize: 11, fontWeight: 700, letterSpacing: '0.8px',
            textTransform: 'uppercase', color: '#80868b', marginBottom: 8
          }}>
            My Calendars
          </div>
          <div style={{ maxHeight: 180, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 1 }}>
            {calendars.map(cal => {
              const color = cal.backgroundColor || DEF_COLOR
              const enabled = isCalEnabled(cal.id)
              return (
                <div
                  key={cal.id}
                  onClick={() => toggleCal(cal.id)}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 8,
                    padding: '4px 4px', cursor: 'pointer', borderRadius: 4,
                    transition: 'background 0.1s'
                  }}
                  onMouseEnter={e => { e.currentTarget.style.background = '#f1f3f4' }}
                  onMouseLeave={e => { e.currentTarget.style.background = 'transparent' }}
                >
                  <div style={{
                    width: 14, height: 14, borderRadius: 3, flexShrink: 0,
                    background: enabled ? color : 'transparent',
                    border: `2px solid ${color}`,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    transition: 'background 0.1s'
                  }}>
                    {enabled && (
                      <svg viewBox="0 0 10 8" fill="none" stroke="white" strokeWidth="2"
                        strokeLinecap="round" strokeLinejoin="round" style={{ width: 8, height: 8 }}>
                        <path d="M1 4L3.5 6.5L9 1" />
                      </svg>
                    )}
                  </div>
                  <span style={{
                    fontSize: 12, color: '#3c4043', overflow: 'hidden',
                    whiteSpace: 'nowrap', textOverflow: 'ellipsis', flex: 1,
                    userSelect: 'none', opacity: enabled ? 1 : 0.45
                  }}>
                    {cal.summary}
                  </span>
                </div>
              )
            })}
          </div>
        </div>
      )}
      <div style={{ flex: 1, overflowY: 'auto', padding: '12px 16px' }}>
        <div style={{
          fontSize: 11, fontWeight: 700, letterSpacing: '0.8px',
          textTransform: 'uppercase', color: '#80868b', marginBottom: 10
        }}>
          Upcoming
        </div>
        {upcomingItems.length === 0 ? (
          <p style={{ fontSize: 13, color: '#9aa0a6' }}>No upcoming events</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            {upcomingItems.map(item => (
              <UpcomingItem key={item.id} item={item} onEventClick={onEventClick} />
            ))}
          </div>
        )}
      </div>
      {isAuthed && (
        <div style={{ padding: '12px 16px', borderTop: '1px solid #e5e7eb' }}>
          <button
            onClick={signOut}
            style={{
              width: '100%', padding: '6px 12px', fontSize: 12, fontWeight: 500,
              background: 'none', color: '#5f6368', border: '1px solid #e5e7eb',
              borderRadius: 6, cursor: 'pointer', fontFamily: 'inherit'
            }}
          >
            Disconnect Calendar
          </button>
        </div>
      )}
    </div>
  )
}

function MiniCalendar({ curStr, setCurStr, allItems }) {
  const [miniMonth, setMiniMonth] = useState(dayjs(curStr).format('YYYY-MM'))
  const miniDate = useMemo(() => dayjs(miniMonth + '-01'), [miniMonth])
  const today = dayjs()

  const daysWithItems = useMemo(() => {
    const s = new Set()
    allItems.forEach(i => { if (i.dateStr) s.add(i.dateStr) })
    return s
  }, [allItems])

  const firstCell = miniDate.startOf('month').startOf('week')
  const cells = Array.from({ length: 42 }, (_, i) => firstCell.add(i, 'day'))

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
        <button
          onClick={() => setMiniMonth(dayjs(miniMonth + '-01').subtract(1, 'month').format('YYYY-MM'))}
          style={miniNavBtnStyle}
        >
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" style={{ width: 11, height: 11 }}><path d="M10 4L6 8l4 4" /></svg>
        </button>
        <span style={{ fontSize: 12, fontWeight: 600, color: '#3c4043' }}>
          {miniDate.format('MMMM YYYY')}
        </span>
        <button
          onClick={() => setMiniMonth(dayjs(miniMonth + '-01').add(1, 'month').format('YYYY-MM'))}
          style={miniNavBtnStyle}
        >
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" style={{ width: 11, height: 11 }}><path d="M6 4l4 4-4 4" /></svg>
        </button>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)' }}>
        {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
          <div key={i} style={{ textAlign: 'center', fontSize: 10, fontWeight: 600, color: '#9aa0a6', padding: '3px 0' }}>{d}</div>
        ))}
        {cells.map((day, i) => {
          const ds = day.format('YYYY-MM-DD')
          const isToday = day.isSame(today, 'day')
          const isSel = ds === curStr
          const inMonth = day.month() === miniDate.month()
          const hasDot = daysWithItems.has(ds) && !isToday

          return (
            <div
              key={i}
              onClick={() => setCurStr(ds)}
              style={{ textAlign: 'center', padding: '1px 0', cursor: 'pointer', position: 'relative' }}
            >
              <span style={{
                display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                width: 22, height: 22, borderRadius: '50%', fontSize: 11,
                fontWeight: isToday ? 600 : 400,
                color: isToday ? '#fff' : isSel ? '#1a73e8' : inMonth ? '#3c4043' : '#c5c6c8',
                background: isToday ? '#1a73e8' : isSel && !isToday ? '#e8f0fe' : 'transparent'
              }}>
                {day.date()}
              </span>
              {hasDot && (
                <div style={{
                  position: 'absolute', bottom: 0, left: '50%', transform: 'translateX(-50%)',
                  width: 4, height: 4, borderRadius: '50%', background: DEF_COLOR
                }} />
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

const miniNavBtnStyle = {
  background: 'none', border: 'none', cursor: 'pointer', padding: 4,
  borderRadius: '50%', color: '#5f6368', display: 'flex',
  alignItems: 'center', justifyContent: 'center'
}

function UpcomingItem({ item, onEventClick }) {
  const today = dayjs()
  const d = dayjs(item.dateStr)
  const label = d.isSame(today, 'day') ? 'Today'
    : d.isSame(today.add(1, 'day'), 'day') ? 'Tomorrow'
    : d.format('MMM D')

  return (
    <div
      onClick={() => onEventClick(item)}
      style={{
        display: 'flex', gap: 8, padding: '6px 0', borderBottom: '1px solid #f1f3f4',
        alignItems: 'flex-start', cursor: item.type === 'event' ? 'pointer' : 'default'
      }}
    >
      <div style={{ width: 3, borderRadius: 2, background: item.color, flexShrink: 0, marginTop: 3, height: 32 }} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 12, fontWeight: 500, color: '#202124', overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis' }}>
          {item.title}
        </div>
        <div style={{ fontSize: 11, color: '#9aa0a6', marginTop: 1 }}>
          {label}{item.time && !item.allDay ? ` · ${item.time}` : ''}
          {item.type === 'assignment' && item.course ? ` · ${item.course}` : ''}
        </div>
      </div>
    </div>
  )
}

function MonthView({ cur, itemsForDay, onDayClick, onNewEvent, onEventClick }) {
  const today = dayjs()
  const firstCell = cur.startOf('month').startOf('week')
  const cells = Array.from({ length: 42 }, (_, i) => firstCell.add(i, 'day'))

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <div style={{
        display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)',
        borderBottom: '1px solid #e5e7eb', flexShrink: 0, background: '#fff'
      }}>
        {DAY_LABELS.map(d => (
          <div key={d} style={{
            padding: '8px 0', textAlign: 'center',
            fontSize: 11, fontWeight: 600, color: '#70757a', letterSpacing: '0.5px'
          }}>
            {d}
          </div>
        ))}
      </div>
      <div style={{
        flex: 1,
        display: 'grid',
        gridTemplateColumns: 'repeat(7, 1fr)',
        gridTemplateRows: 'repeat(6, 1fr)',
        overflow: 'hidden'
      }}>
        {cells.map((day, i) => {
          const isToday = day.isSame(today, 'day')
          const inMonth = day.month() === cur.month()
          const items = itemsForDay(day)
          const MAX = 3
          const overflow = Math.max(0, items.length - MAX)
          const shown = items.slice(0, MAX)
          const ds = day.format('YYYY-MM-DD')

          return (
            <div
              key={i}
              style={{
                borderRight: (i + 1) % 7 === 0 ? 'none' : '1px solid #e5e7eb',
                borderBottom: i < 35 ? '1px solid #e5e7eb' : 'none',
                padding: '4px 4px 2px',
                overflow: 'hidden',
                background: isToday ? '#f8f9ff' : inMonth ? '#fff' : '#fafafa',
                transition: 'background 0.1s',
                position: 'relative'
              }}
              onMouseEnter={e => {
                e.currentTarget.style.background = '#f1f3f4'
                e.currentTarget.querySelector('.day-add-btn').style.opacity = '1'
              }}
              onMouseLeave={e => {
                e.currentTarget.style.background = isToday ? '#f8f9ff' : inMonth ? '#fff' : '#fafafa'
                e.currentTarget.querySelector('.day-add-btn').style.opacity = '0'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 2 }}>
                <span
                  onClick={() => onDayClick(day)}
                  style={{
                    width: 26, height: 26, cursor: 'pointer',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    borderRadius: '50%', fontSize: 12,
                    fontWeight: isToday ? 700 : 400,
                    color: isToday ? '#fff' : inMonth ? '#3c4043' : '#c5c6c8',
                    background: isToday ? '#1a73e8' : 'transparent'
                  }}
                >
                  {day.date()}
                </span>
                <button
                  className="day-add-btn"
                  onClick={e => { e.stopPropagation(); onNewEvent(ds) }}
                  style={{
                    opacity: 0, transition: 'opacity 0.1s',
                    width: 18, height: 18, borderRadius: '50%',
                    border: 'none', background: '#e8f0fe', color: '#1a73e8',
                    cursor: 'pointer', display: 'flex', alignItems: 'center',
                    justifyContent: 'center', fontSize: 16, lineHeight: 1,
                    flexShrink: 0
                  }}
                >
                  +
                </button>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                {shown.map(item => (
                  <MonthPill key={item.id} item={item} onEventClick={onEventClick} />
                ))}
                {overflow > 0 && (
                  <div
                    onClick={() => onDayClick(day)}
                    style={{ fontSize: 10, color: '#70757a', paddingLeft: 4, fontWeight: 500, lineHeight: '16px', cursor: 'pointer' }}
                  >
                    +{overflow} more
                  </div>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function MonthPill({ item, onEventClick }) {
  return (
    <div
      onClick={e => { e.stopPropagation(); onEventClick(item) }}
      style={{
        background: item.type === 'assignment' ? CANVAS_COLOR + '22' : item.color,
        color: item.type === 'assignment' ? CANVAS_COLOR : '#fff',
        borderLeft: item.type === 'assignment' ? `3px solid ${CANVAS_COLOR}` : 'none',
        fontSize: 10, fontWeight: 500,
        borderRadius: item.type === 'assignment' ? '0 3px 3px 0' : 3,
        padding: '1px 4px',
        overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis',
        minHeight: 16, lineHeight: '14px', display: 'flex', alignItems: 'center', gap: 2,
        cursor: 'pointer'
      }}
    >
      {!item.allDay && item.time && (
        <span style={{ opacity: 0.85, flexShrink: 0, fontSize: 9 }}>{item.time}</span>
      )}
      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
        {item.title}
      </span>
    </div>
  )
}

function WeekView({ cur, itemsForDay, onDayClick, onNewEvent, onEventClick }) {
  const today = dayjs()
  const weekStart = cur.startOf('week')
  const days = Array.from({ length: 7 }, (_, i) => weekStart.add(i, 'day'))

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <div style={{
        display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)',
        borderBottom: '1px solid #e5e7eb', flexShrink: 0
      }}>
        {days.map(day => {
          const isToday = day.isSame(today, 'day')
          return (
            <div
              key={day.toString()}
              onClick={() => onDayClick(day)}
              style={{ padding: '12px 8px', textAlign: 'center', borderRight: '1px solid #f1f3f4', cursor: 'pointer' }}
            >
              <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: '0.5px', color: isToday ? '#1a73e8' : '#70757a', textTransform: 'uppercase' }}>
                {day.format('ddd')}
              </div>
              <div style={{
                width: 40, height: 40, margin: '4px auto 0',
                borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 22, fontWeight: isToday ? 700 : 300,
                background: isToday ? '#1a73e8' : 'transparent',
                color: isToday ? '#fff' : '#3c4043'
              }}>
                {day.date()}
              </div>
            </div>
          )
        })}
      </div>
      <div style={{ flex: 1, overflow: 'auto' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', minHeight: '100%' }}>
          {days.map((day, i) => {
            const items = itemsForDay(day)
            const isToday = day.isSame(today, 'day')
            const ds = day.format('YYYY-MM-DD')
            return (
              <div
                key={day.toString()}
                onClick={() => onNewEvent(ds)}
                style={{
                  borderRight: i < 6 ? '1px solid #e5e7eb' : 'none',
                  padding: 8, background: isToday ? '#f8f9ff' : '#fff',
                  minHeight: 120, cursor: 'pointer'
                }}
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                  {items.map(item => (
                    <div
                      key={item.id}
                      onClick={e => { e.stopPropagation(); onEventClick(item) }}
                      style={{
                        background: item.color + '18',
                        borderLeft: `3px solid ${item.color}`,
                        padding: '4px 6px', borderRadius: '0 4px 4px 0',
                        overflow: 'hidden', cursor: 'pointer'
                      }}
                    >
                      <div style={{ fontSize: 11, fontWeight: 600, color: item.color, overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis' }}>
                        {item.title}
                      </div>
                      {!item.allDay && item.time && (
                        <div style={{ fontSize: 10, color: '#9aa0a6', marginTop: 1 }}>{item.time}</div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

function DayView({ cur, items, onNewEvent, onEventClick }) {
  const isToday = cur.isSame(dayjs(), 'day')
  const gcal = items.filter(i => i.type === 'event')
  const canvas = items.filter(i => i.type === 'assignment')
  const ds = cur.format('YYYY-MM-DD')

  return (
    <div style={{ padding: '20px 28px', overflowY: 'auto', height: '100%' }}>
      <div style={{ maxWidth: 640, display: 'flex', flexDirection: 'column', gap: 16 }}>
        <button
          onClick={() => onNewEvent(ds)}
          style={{
            display: 'flex', alignItems: 'center', gap: 6, alignSelf: 'flex-start',
            padding: '7px 14px', fontSize: 13, fontWeight: 500,
            background: 'none', border: '1px dashed #dadce0', borderRadius: 8,
            color: '#5f6368', cursor: 'pointer', fontFamily: 'inherit',
            transition: 'border-color 0.15s, color 0.15s'
          }}
          onMouseEnter={e => { e.currentTarget.style.borderColor = DEF_COLOR; e.currentTarget.style.color = DEF_COLOR }}
          onMouseLeave={e => { e.currentTarget.style.borderColor = '#dadce0'; e.currentTarget.style.color = '#5f6368' }}
        >
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" style={{ width: 13, height: 13 }}>
            <path d="M8 3v10M3 8h10" strokeLinecap="round" />
          </svg>
          Add event {isToday ? 'today' : `on ${cur.format('MMM D')}`}
        </button>

        {items.length === 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '48px 0', gap: 8 }}>
            <svg viewBox="0 0 24 24" fill="none" stroke="#dadce0" strokeWidth="1.5" style={{ width: 56, height: 56 }}>
              <rect x="3" y="4" width="18" height="18" rx="2" /><path d="M16 2v4M8 2v4M3 10h18" />
            </svg>
            <p style={{ fontSize: 15, color: '#80868b' }}>
              No events {isToday ? 'today' : `on ${cur.format('MMMM D')}`}
            </p>
          </div>
        )}

        {gcal.length > 0 && (
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.8px', textTransform: 'uppercase', color: '#80868b', marginBottom: 8 }}>
              Events
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {gcal.map(item => (
                <DayCard key={item.id} item={item} onClick={() => onEventClick(item)} />
              ))}
            </div>
          </div>
        )}
        {canvas.length > 0 && (
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.8px', textTransform: 'uppercase', color: '#80868b', marginBottom: 8 }}>
              Canvas Due
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {canvas.map(item => <DayCard key={item.id} item={item} />)}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

function DayCard({ item, onClick }) {
  const inner = (
    <div
      onClick={item.type === 'event' ? onClick : undefined}
      style={{
        display: 'flex',
        background: '#fff', border: '1px solid #e5e7eb',
        borderLeft: `4px solid ${item.color}`,
        borderRadius: '0 8px 8px 0',
        overflow: 'hidden',
        boxShadow: '0 1px 2px rgba(0,0,0,0.04)',
        transition: 'box-shadow 0.15s',
        cursor: item.type === 'event' ? 'pointer' : 'default'
      }}
      onMouseEnter={e => { if (item.type === 'event') e.currentTarget.style.boxShadow = '0 2px 8px rgba(0,0,0,0.1)' }}
      onMouseLeave={e => { e.currentTarget.style.boxShadow = '0 1px 2px rgba(0,0,0,0.04)' }}
    >
      <div style={{ padding: '12px 16px', flex: 1 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: 14, fontWeight: 600, color: '#202124' }}>{item.title}</span>
          {item.type === 'assignment' && (
            <span style={{
              fontSize: 10, fontWeight: 700, background: CANVAS_COLOR + '22',
              color: CANVAS_COLOR, padding: '2px 7px', borderRadius: 10
            }}>
              Canvas
            </span>
          )}
        </div>
        <div style={{ fontSize: 12, color: '#80868b', marginTop: 3 }}>
          {item.allDay ? 'All day' : item.time}
          {item.course ? ` · ${item.course}` : ''}
        </div>
      </div>
      {item.type === 'event' && (
        <div style={{ padding: '12px 14px', display: 'flex', alignItems: 'center', color: '#9aa0a6' }}>
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" style={{ width: 14, height: 14 }}>
            <path d="M11 2H5a1 1 0 00-1 1v10a1 1 0 001 1h6a1 1 0 001-1V3a1 1 0 00-1-1z" />
            <path d="M8 6v4M6 8h4" strokeLinecap="round" />
          </svg>
        </div>
      )}
    </div>
  )

  if (item.url) {
    return (
      <a href={item.url} target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'none', display: 'block' }}>
        {inner}
      </a>
    )
  }
  return inner
}

function EventModal({ rawEvent, defaultDate, defaultCalId, calendars, calMap, token, onSaved, onClose }) {
  const isNew = !rawEvent
  const [title, setTitle] = useState(rawEvent?.summary || '')
  const [calendarId, setCalendarId] = useState(
    rawEvent?.calendarId || defaultCalId || calendars[0]?.id || 'primary'
  )
  const [allDay, setAllDay] = useState(rawEvent ? !rawEvent.start?.dateTime : false)
  const [date, setDate] = useState(() => {
    if (rawEvent) return (rawEvent.start?.dateTime || rawEvent.start?.date || '').slice(0, 10)
    return defaultDate || dayjs().format('YYYY-MM-DD')
  })
  const [startTime, setStartTime] = useState(() =>
    rawEvent?.start?.dateTime ? dayjs(rawEvent.start.dateTime).format('HH:mm') : '09:00'
  )
  const [endTime, setEndTime] = useState(() =>
    rawEvent?.end?.dateTime ? dayjs(rawEvent.end.dateTime).format('HH:mm') : '10:00'
  )
  const [description, setDescription] = useState(rawEvent?.description || '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)
  const [confirmDelete, setConfirmDelete] = useState(false)

  const handleSave = async () => {
    if (!title.trim()) return
    setSaving(true)
    setError(null)
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone
      const body = { summary: title.trim() }
      if (description.trim()) body.description = description.trim()
      if (allDay) {
        body.start = { date }
        body.end = { date: dayjs(date).add(1, 'day').format('YYYY-MM-DD') }
      } else {
        body.start = { dateTime: `${date}T${startTime}:00`, timeZone: tz }
        body.end = { dateTime: `${date}T${endTime}:00`, timeZone: tz }
      }
      if (isNew) {
        await createEvent(token, calendarId, body)
      } else {
        await updateEvent(token, rawEvent.calendarId, rawEvent.id, body)
      }
      onSaved()
    } catch (e) {
      setError(e.message)
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    setSaving(true)
    try {
      await deleteEvent(token, rawEvent.calendarId, rawEvent.id)
      onSaved()
    } catch (e) {
      setError(e.message)
      setSaving(false)
    }
  }

  const editingCal = !isNew ? calMap[rawEvent.calendarId] : null
  const editingCalColor = editingCal?.backgroundColor || DEF_COLOR

  return (
    <div
      style={{
        position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.35)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        zIndex: 200
      }}
      onClick={onClose}
    >
      <div
        onClick={e => e.stopPropagation()}
        style={{
          background: '#fff', borderRadius: 12, width: '100%', maxWidth: 440,
          boxShadow: '0 8px 32px rgba(0,0,0,0.12)', display: 'flex', flexDirection: 'column',
          overflow: 'hidden'
        }}
      >
        <div style={{
          padding: '16px 20px 12px',
          borderBottom: `3px solid ${isNew ? DEF_COLOR : editingCalColor}`,
          display: 'flex', alignItems: 'center', justifyContent: 'space-between'
        }}>
          <span style={{ fontSize: 15, fontWeight: 700, color: '#202124' }}>
            {isNew ? 'New Event' : 'Edit Event'}
          </span>
          <button onClick={onClose} style={{ ...miniNavBtnStyle }}>
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" style={{ width: 14, height: 14 }}>
              <path d="M3 3l10 10M13 3L3 13" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: 14 }}>
          <input
            autoFocus
            value={title}
            onChange={e => setTitle(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') handleSave() }}
            placeholder="Event title"
            style={{
              fontSize: 16, fontWeight: 500, border: 'none', borderBottom: '2px solid #e5e7eb',
              borderRadius: 0, padding: '4px 0', outline: 'none', width: '100%',
              fontFamily: 'inherit', color: '#202124', background: 'transparent',
              transition: 'border-color 0.15s'
            }}
            onFocus={e => { e.target.style.borderBottomColor = DEF_COLOR }}
            onBlur={e => { e.target.style.borderBottomColor = '#e5e7eb' }}
          />

          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <label style={{
              display: 'flex', alignItems: 'center', gap: 6,
              fontSize: 13, color: '#5f6368', cursor: 'pointer', userSelect: 'none',
              margin: 0, fontWeight: 400
            }}>
              <div
                onClick={() => setAllDay(v => !v)}
                style={{
                  width: 32, height: 18, borderRadius: 9,
                  background: allDay ? DEF_COLOR : '#dadce0',
                  position: 'relative', cursor: 'pointer', transition: 'background 0.2s', flexShrink: 0
                }}
              >
                <div style={{
                  position: 'absolute', top: 2, left: allDay ? 16 : 2,
                  width: 14, height: 14, borderRadius: '50%', background: '#fff',
                  transition: 'left 0.2s', boxShadow: '0 1px 3px rgba(0,0,0,0.2)'
                }} />
              </div>
              All day
            </label>
          </div>

          <div style={{ display: 'flex', gap: 10 }}>
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 4 }}>
              <label style={{ fontSize: 11, fontWeight: 600, color: '#80868b', margin: 0 }}>
                {allDay ? 'Date' : 'Date'}
              </label>
              <input
                type="date"
                value={date}
                onChange={e => setDate(e.target.value)}
                style={{ fontSize: 13 }}
              />
            </div>
            {!allDay && (
              <>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <label style={{ fontSize: 11, fontWeight: 600, color: '#80868b', margin: 0 }}>Start</label>
                  <input
                    type="time"
                    value={startTime}
                    onChange={e => setStartTime(e.target.value)}
                    style={{ fontSize: 13, width: 110 }}
                  />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <label style={{ fontSize: 11, fontWeight: 600, color: '#80868b', margin: 0 }}>End</label>
                  <input
                    type="time"
                    value={endTime}
                    onChange={e => setEndTime(e.target.value)}
                    style={{ fontSize: 13, width: 110 }}
                  />
                </div>
              </>
            )}
          </div>

          {isNew && calendars.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <label style={{ fontSize: 11, fontWeight: 600, color: '#80868b', margin: 0 }}>Calendar</label>
              <div style={{ position: 'relative' }}>
                <div style={{
                  position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)',
                  width: 10, height: 10, borderRadius: '50%', flexShrink: 0,
                  background: calMap[calendarId]?.backgroundColor || DEF_COLOR,
                  pointerEvents: 'none'
                }} />
                <select
                  value={calendarId}
                  onChange={e => setCalendarId(e.target.value)}
                  style={{ fontSize: 13, paddingLeft: 28 }}
                >
                  {calendars.map(c => (
                    <option key={c.id} value={c.id}>{c.summary}</option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {!isNew && editingCal && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <div style={{ width: 10, height: 10, borderRadius: '50%', background: editingCalColor, flexShrink: 0 }} />
              <span style={{ fontSize: 13, color: '#5f6368' }}>{editingCal.summary}</span>
            </div>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <label style={{ fontSize: 11, fontWeight: 600, color: '#80868b', margin: 0 }}>Description</label>
            <textarea
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="Add description…"
              style={{ fontSize: 13, minHeight: 64, resize: 'vertical' }}
            />
          </div>

          {error && (
            <p style={{ fontSize: 12, color: '#ef4444', margin: 0 }}>{error}</p>
          )}
        </div>

        <div style={{
          padding: '12px 20px 16px',
          borderTop: '1px solid #f1f3f4',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between'
        }}>
          <div>
            {!isNew && !confirmDelete && (
              <button
                onClick={() => setConfirmDelete(true)}
                disabled={saving}
                style={{
                  padding: '7px 14px', fontSize: 13, fontWeight: 500,
                  background: 'none', color: '#ef4444', border: '1px solid #fecaca',
                  borderRadius: 6, cursor: 'pointer', fontFamily: 'inherit'
                }}
              >
                Delete
              </button>
            )}
            {confirmDelete && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontSize: 12, color: '#ef4444' }}>Delete this event?</span>
                <button
                  onClick={handleDelete}
                  disabled={saving}
                  style={{
                    padding: '5px 10px', fontSize: 12, fontWeight: 600,
                    background: '#ef4444', color: '#fff', border: 'none',
                    borderRadius: 6, cursor: 'pointer', fontFamily: 'inherit'
                  }}
                >
                  {saving ? '…' : 'Yes, delete'}
                </button>
                <button
                  onClick={() => setConfirmDelete(false)}
                  style={{
                    padding: '5px 10px', fontSize: 12, fontWeight: 500,
                    background: 'none', color: '#5f6368', border: '1px solid #e5e7eb',
                    borderRadius: 6, cursor: 'pointer', fontFamily: 'inherit'
                  }}
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              onClick={onClose}
              style={{
                padding: '7px 14px', fontSize: 13, fontWeight: 500,
                background: 'none', color: '#5f6368', border: '1px solid #e5e7eb',
                borderRadius: 6, cursor: 'pointer', fontFamily: 'inherit'
              }}
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              disabled={saving || !title.trim()}
              style={{
                padding: '7px 18px', fontSize: 13, fontWeight: 600,
                background: saving || !title.trim() ? '#c5d8fd' : DEF_COLOR,
                color: '#fff', border: 'none', borderRadius: 6,
                cursor: saving || !title.trim() ? 'not-allowed' : 'pointer',
                fontFamily: 'inherit', transition: 'background 0.15s'
              }}
            >
              {saving ? 'Saving…' : isNew ? 'Create' : 'Save'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

function IconBtn({ onClick, children }) {
  return (
    <button
      onClick={onClick}
      style={{
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        width: 28, height: 28, border: 'none', borderRadius: '50%',
        background: 'none', cursor: 'pointer', color: '#5f6368',
        transition: 'background 0.15s'
      }}
      onMouseEnter={e => { e.currentTarget.style.background = '#f1f3f4' }}
      onMouseLeave={e => { e.currentTarget.style.background = 'none' }}
    >
      {children}
    </button>
  )
}

function GoogleCalIcon() {
  return (
    <svg viewBox="0 0 18 18" style={{ width: 16, height: 16 }}>
      <rect x="2" y="2" width="14" height="14" rx="2" fill="#fff" opacity="0.9" />
      <path d="M9 6v3l2 1" stroke="#1a73e8" strokeWidth="1.5" strokeLinecap="round" fill="none" />
    </svg>
  )
}

function SetupCard() {
  return (
    <>
      <div className="page-header"><h1>Calendar</h1></div>
      <div className="card" style={{ padding: 24 }}>
        <p className="section-title">Setup Required</p>
        <p style={{ fontSize: 14, color: 'var(--text-secondary)', marginBottom: 12 }}>
          Add your Google Client ID to{' '}
          <code style={{ background: 'var(--bg-main)', padding: '1px 4px', borderRadius: 3 }}>.env.local</code>{' '}
          to enable calendar sync.
        </p>
        <pre style={{ background: 'var(--bg-main)', padding: 12, borderRadius: 'var(--radius-sm)', fontSize: 12, overflowX: 'auto' }}>
{`VITE_GOOGLE_CLIENT_ID=your-client-id.apps.googleusercontent.com`}
        </pre>
        <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 8 }}>
          Get a Client ID at console.cloud.google.com → APIs & Services → Credentials.
        </p>
      </div>
    </>
  )
}
