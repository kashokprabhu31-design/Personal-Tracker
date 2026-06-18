const CACHE_KEY = 'kd-canvas-cache-v2'
const CACHE_TTL = 6 * 60 * 60 * 1000

function readCache() {
  try {
    const raw = localStorage.getItem(CACHE_KEY)
    if (!raw) return null
    const { data, ts } = JSON.parse(raw)
    if (Date.now() - ts > CACHE_TTL) return null
    return data
  } catch {
    return null
  }
}

function writeCache(data) {
  try {
    // Clear old cache key from previous version
    localStorage.removeItem('kd-canvas-cache')
    localStorage.setItem(CACHE_KEY, JSON.stringify({ data, ts: Date.now() }))
  } catch {}
}

async function get(path) {
  const res = await fetch(`/canvas-api${path}`)
  if (res.status === 401) throw new Error('Invalid Canvas token. Regenerate your token at Canvas → Account → Settings → New Access Token and update VITE_CANVAS_TOKEN in .env.local.')
  if (res.status === 403) throw new Error('Canvas token lacks permission to read this data.')
  if (!res.ok) throw new Error(`Canvas API error ${res.status}`)
  return res.json()
}

export async function getCourses() {
  return get('/courses?enrollment_state=active&per_page=50')
}

export async function getAssignments(courseId) {
  return get(`/courses/${courseId}/assignments?per_page=100&order_by=due_at`)
}

const TWO_WEEKS_AGO = () => new Date(Date.now() - 14 * 24 * 60 * 60 * 1000)

export async function getAllAssignments({ force = false } = {}) {
  if (!force) {
    const cached = readCache()
    if (cached) return cached
  }

  const courses = await getCourses()
  const results = await Promise.allSettled(
    courses.map(c =>
      getAssignments(c.id).then(a =>
        a.map(x => ({ ...x, course_name: c.name, course_code: c.course_code }))
      )
    )
  )

  const cutoff = TWO_WEEKS_AGO()
  const data = results
    .filter(r => r.status === 'fulfilled')
    .flatMap(r => r.value)
    // keep assignments with a due date in the last 2 weeks or future, plus undated ones
    .filter(a => !a.due_at || new Date(a.due_at) >= cutoff)
    .sort((a, b) => {
      if (!a.due_at && !b.due_at) return 0
      if (!a.due_at) return 1   // undated sink to the bottom
      if (!b.due_at) return -1
      return new Date(a.due_at) - new Date(b.due_at)
    })

  writeCache(data)
  return data
}
