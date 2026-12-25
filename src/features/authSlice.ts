import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import type { AuthUser, Profile } from '../api/types'

export type AuthStatus = 'loading' | 'authed' | 'guest'

type StoredSession = {
  apiKey: string
  email: string
}

type AuthState = {
  status: AuthStatus
  apiKey: string | null
  email: string
  profile: Profile | null
}

const SESSION_KEY = 'fb-alert-session'

function readSession(): StoredSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<StoredSession>
    if (typeof parsed.apiKey !== 'string' || typeof parsed.email !== 'string') {
      return null
    }
    return { apiKey: parsed.apiKey, email: parsed.email }
  } catch {
    return null
  }
}

function writeSession(session: StoredSession) {
  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify(session))
  } catch {
    // Stockage indisponible : la session reste en mémoire.
  }
}

function clearSession() {
  try {
    localStorage.removeItem(SESSION_KEY)
  } catch {
    // ignore
  }
}

function fallbackProfile(email: string): Profile {
  return {
    id: '',
    email,
    role: 'USER',
    subscriptionStatus: 'TRIAL',
    subscriptionExpiresAt: null,
    pushToken: null,
    aiEnabled: true,
    createdAt: '',
    _count: { monitors: 0, notifications: 0 },
  }
}

const session = readSession()

const initialState: AuthState = {
  status: session ? 'loading' : 'guest',
  apiKey: session?.apiKey ?? null,
  email: session?.email ?? '',
  profile: null,
}

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setSession(state, action: PayloadAction<AuthUser>) {
      writeSession({
        apiKey: action.payload.apiKey,
        email: action.payload.email,
      })
      state.apiKey = action.payload.apiKey
      state.email = action.payload.email
      state.profile = null
      state.status = 'loading'
    },
    setProfile(state, action: PayloadAction<Profile>) {
      state.profile = action.payload
      state.email = action.payload.email
      state.status = 'authed'
    },
    setFallbackProfile(state, action: PayloadAction<string>) {
      state.profile = fallbackProfile(action.payload || state.email)
      state.status = 'authed'
    },
    logout(state) {
      clearSession()
      state.apiKey = null
      state.email = ''
      state.profile = null
      state.status = 'guest'
    },
  },
})

export const { setSession, setProfile, setFallbackProfile, logout } =
  authSlice.actions

export default authSlice.reducer
