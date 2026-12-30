import { useEffect, useRef } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useGoogleSignIn } from '../../api/auth'
import { errorMessage } from '../../api/errors'
import { signInPath } from '../../lib/auth'
import { useLang, useT } from '../../lib/i18n'
import { AuthPage, FormError } from './AuthPage'
import { useSession } from './session'

/** Google Identity Services, loaded only when a client id is configured (`VITE_GOOGLE_CLIENT_ID`). */
interface GoogleIdentity {
  initialize(options: { client_id: string; callback: (response: { credential: string }) => void }): void
  renderButton(parent: HTMLElement, options: Record<string, string | number>): void
}

declare global {
  interface Window {
    google?: { accounts: { id: GoogleIdentity } }
  }
}

const SCRIPT = 'https://accounts.google.com/gsi/client'

function loadGoogle(): Promise<GoogleIdentity> {
  if (window.google) return Promise.resolve(window.google.accounts.id)
  return new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = SCRIPT
    script.async = true
    script.onload = () => (window.google ? resolve(window.google.accounts.id) : reject(new Error('Google sign-in did not load')))
    script.onerror = () => reject(new Error('Google sign-in did not load'))
    document.head.append(script)
  })
}

export function GoogleSignIn({ next, linking = false }: { next: string; linking?: boolean }) {
  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined
  if (!clientId) return null
  return <GoogleButton clientId={clientId} next={next} linking={linking} />
}

function GoogleButton({ clientId, next, linking }: { clientId: string; next: string; linking: boolean }) {
  const t = useT()
  const lang = useLang()
  const slot = useRef<HTMLDivElement>(null)
  const session = useSession()
  const navigate = useNavigate()
  const google = useGoogleSignIn(linking)
  const latest = useRef({ mutate: google.mutate, session, navigate, next })
  useEffect(() => {
    latest.current = { mutate: google.mutate, session, navigate, next }
  })

  useEffect(() => {
    let active = true
    loadGoogle()
      .then((identity) => {
        if (!active || !slot.current) return
        identity.initialize({
          client_id: clientId,
          callback: ({ credential }) => {
            const { mutate, session, navigate, next } = latest.current
            mutate(credential, {
              onSuccess: (tokens) => {
                session.signedIn(tokens, true)
                navigate(next, { replace: true })
              },
            })
          },
        })
        // In the page's language, not the browser's; redrawn when the reader switches.
        slot.current.replaceChildren()
        identity.renderButton(slot.current, { theme: 'outline', size: 'large', shape: 'pill', text: 'continue_with', width: 320, locale: lang })
      })
      .catch(() => {
        // No Google button (blocked or offline); e-mail sign-in still works.
      })
    return () => {
      active = false
    }
  }, [clientId, lang])

  return (
    <div className="mb-6 flex flex-col gap-4">
      <div ref={slot} className="flex min-h-11 justify-center" />
      <FormError message={google.isError ? errorMessage(google.error) : null} />
      {!linking && google.error?.message === 'Verify your e-mail and sign in with your AgroTrends account before linking Google.' && (
        <Link className="text-sm font-medium text-primary underline" to={signInPath('/link-google')}>
          {t('Sign in with e-mail to link Google')}
        </Link>
      )}
      {!linking && (
        <p className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 text-sm text-muted-foreground before:h-px before:bg-border after:h-px after:bg-border">{t('or')}</p>
      )}
    </div>
  )
}

export function LinkGooglePage() {
  const t = useT()
  const { user } = useSession()
  return (
    <AuthPage title={t('Link your Google account')} intro={t('Choose the Google account that uses your verified e-mail address.')}>
      {user?.emailVerified && import.meta.env.VITE_GOOGLE_CLIENT_ID
        ? <GoogleSignIn next="/" linking />
        : <p className="text-sm text-muted-foreground">{t('Google linking is unavailable for this account.')}</p>}
    </AuthPage>
  )
}
