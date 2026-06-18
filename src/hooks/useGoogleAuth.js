import { useState, useEffect, useRef } from 'react'

const SCOPES = 'https://www.googleapis.com/auth/calendar'
const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID
const STORAGE_KEY = 'kd-gcal-token'
const EXPIRY_BUFFER = 5 * 60 * 1000 // refresh 5 min before expiry

function readToken() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const { token, expiresAt } = JSON.parse(raw)
    return Date.now() < expiresAt - EXPIRY_BUFFER ? token : null
  } catch { return null }
}

function writeToken(token, expiresIn) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      token,
      expiresAt: Date.now() + (expiresIn || 3600) * 1000
    }))
  } catch {}
}

function clearToken() {
  try { localStorage.removeItem(STORAGE_KEY) } catch {}
}

export function useGoogleAuth() {
  const [token, setToken] = useState(() => readToken())
  const clientRef = useRef(null)
  const silentTriedRef = useRef(false)

  useEffect(() => {
    if (!CLIENT_ID) return
    const iv = setInterval(() => {
      if (!window.google?.accounts?.oauth2) return
      clearInterval(iv)

      clientRef.current = window.google.accounts.oauth2.initTokenClient({
        client_id: CLIENT_ID,
        scope: SCOPES,
        callback: (resp) => {
          if (resp.error) {
            // interaction_required / consent_required = soft failure (needs user click)
            // anything else = hard failure (revoked/invalid) → clear storage
            const soft = resp.error === 'interaction_required' || resp.error === 'consent_required'
            if (!soft) { clearToken(); setToken(null) }
            return
          }
          writeToken(resp.access_token, resp.expires_in)
          setToken(resp.access_token)
        }
      })

      // No valid token in storage → try a silent refresh (prompt:none = no popup ever shown)
      if (!readToken() && !silentTriedRef.current) {
        silentTriedRef.current = true
        try { clientRef.current.requestAccessToken({ prompt: 'none' }) } catch {}
      }
    }, 200)
    return () => clearInterval(iv)
  }, [])

  // Schedule a silent refresh just before the stored token expires
  useEffect(() => {
    if (!token) return
    try {
      const { expiresAt } = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}')
      const delay = expiresAt - Date.now() - EXPIRY_BUFFER
      if (delay <= 0) return
      const tid = setTimeout(() => {
        clientRef.current?.requestAccessToken({ prompt: 'none' })
      }, delay)
      return () => clearTimeout(tid)
    } catch {}
  }, [token])

  const signIn = () => clientRef.current?.requestAccessToken()
  const signOut = () => {
    if (token) window.google?.accounts?.oauth2?.revoke(token, () => {})
    clearToken()
    setToken(null)
  }

  return { token, signIn, signOut, isAuthed: !!token, hasClientId: !!CLIENT_ID }
}
