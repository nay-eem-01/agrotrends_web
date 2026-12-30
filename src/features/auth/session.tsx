import { useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { signOut as signOutRequest } from '../../api/auth'
import { SESSION_KEY, clearSession, forgetAccessToken, getAccessToken, hasStoredSession, restoreSession, setSessionLostHandler, startSession } from '../../api/client'
import type { BrowserSession, UserResponse } from '../../api/types'

import { errorMessage } from '../../api/errors'

type Status = 'restoring' | 'anonymous' | 'signed-in'

interface Session {
  status: Status
  user: UserResponse | null
  /** Why the last session ended, for sign-in to show (e.g. after a password change); null otherwise. */
  endNotice: string | null
  signedIn: (tokens: BrowserSession, established?: boolean) => void
  /**
   * Ends the session. `remote: false` skips the server call when the backend has already revoked it; `notice` is
   * shown on sign-in (RequireAuth carries it there).
   */
  signOut: (options?: { remote?: boolean; notice?: string }) => Promise<void>
  /** Reflect an edit of the signed-in account without a round trip. */
  updateUser: (changes: Partial<UserResponse>) => void
}

const SessionContext = createContext<Session | null>(null)

export function SessionProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const [status, setStatus] = useState<Status>(() => (hasStoredSession() ? 'restoring' : 'anonymous'))
  const [user, setUser] = useState<UserResponse | null>(null)
  const [endNotice, setEndNotice] = useState<string | null>(null)
  const revision = useRef(0)

  const becomeAnonymous = useCallback(() => {
    revision.current++
    setUser(null)
    setStatus('anonymous')
    // Cached reads were made as the old reader ("followed by me", drafts); drop them.
    queryClient.clear()
  }, [queryClient])

  useEffect(() => {
    // Ends once, without retrying; a suspended account's message is shown on public pages too (as a toast) and on
    // sign-in when a guarded page sends the reader there.
    setSessionLostHandler((notice) => {
      if (notice) {
        setEndNotice(notice)
        toast.error(notice)
      }
      becomeAnonymous()
    })
    return () => setSessionLostHandler(() => {})
  }, [becomeAnonymous])

  useEffect(() => {
    let disposed = false

    async function restore() {
      const attempt = ++revision.current
      const tokens = await restoreSession()
      if (disposed || revision.current !== attempt) return
      setUser(tokens?.user ?? null)
      setStatus(tokens?.user ? 'signed-in' : 'anonymous')
    }

    function sessionChanged(event: StorageEvent) {
      if (event.storageArea !== localStorage || (event.key !== SESSION_KEY && event.key !== null)) return
      forgetAccessToken()
      becomeAnonymous()
      setEndNotice(null)
      if (hasStoredSession()) {
        setStatus('restoring')
        void restore()
      }
    }

    if (hasStoredSession()) void restore()
    window.addEventListener('storage', sessionChanged)
    return () => {
      disposed = true
      window.removeEventListener('storage', sessionChanged)
    }
  }, [becomeAnonymous])

  const signedIn = useCallback(
    (tokens: BrowserSession, established = false) => {
      if (established && getAccessToken() !== tokens.accessToken) return
      if (!established) startSession(tokens)
      revision.current++
      queryClient.clear()
      setEndNotice(null)
      setUser(tokens.user ?? null)
      setStatus('signed-in')
    },
    [queryClient],
  )

  const signOut = useCallback(async ({ remote = true, notice }: { remote?: boolean; notice?: string } = {}) => {
    if (remote) {
      try {
        if (!(await signOutRequest())) return
      } catch (error) {
        if (getAccessToken() || hasStoredSession()) toast.error(errorMessage(error))
        return
      }
    } else {
      clearSession()
    }
    setEndNotice(notice ?? null)
    becomeAnonymous()
  }, [becomeAnonymous])

  const updateUser = useCallback((changes: Partial<UserResponse>) => {
    setUser((current) => (current ? { ...current, ...changes } : current))
  }, [])

  const value = useMemo(
    () => ({ status, user, endNotice, signedIn, signOut, updateUser }),
    [status, user, endNotice, signedIn, signOut, updateUser],
  )
  return <SessionContext value={value}>{children}</SessionContext>
}

export function useSession(): Session {
  const session = useContext(SessionContext)
  if (!session) throw new Error('useSession must be used inside SessionProvider')
  return session
}
