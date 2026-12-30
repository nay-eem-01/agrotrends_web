import { CheckCircle } from '@phosphor-icons/react'
import { useEffect, useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router-dom'
import { fetchMe, useResendVerification, useVerifyEmail } from '../../api/auth'
import { ApiError, errorMessage } from '../../api/errors'
import { guideQuestionAfterVerification } from '../../lib/guideQuestion'
import { isEmail } from '../../lib/auth'
import { useT } from '../../lib/i18n'
import { Button, ButtonLink } from '../../ui/Button'
import { AuthSkeleton } from '../../ui/LoadingSkeleton'
import { TextField } from '../../ui/TextField'
import { AuthPage, FormError } from './AuthPage'
import { ResendLink } from './confirmEmail'
import { useSession } from './session'

export function VerifyEmailPage() {
  const t = useT()
  const token = useSearchParams()[0].get('token') ?? ''
  const { status, user, updateUser } = useSession()
  const verify = useVerifyEmail()
  const { mutate } = verify

  useEffect(() => {
    if (token) mutate(token)
  }, [token, mutate])

  useEffect(() => {
    if (verify.isSuccess && status === 'signed-in') void fetchMe().then(updateUser, () => undefined)
  }, [verify.isSuccess, status, updateUser])

  if (verify.isError && !(verify.error instanceof ApiError && verify.error.status === 400)) {
    return (
      <AuthPage title={t('Could not confirm your e-mail')} intro={errorMessage(verify.error)}>
        <Button onClick={() => mutate(token)}>{t('Try again')}</Button>
      </AuthPage>
    )
  }

  if (!token || verify.isError) {
    return (
      <AuthPage title={t('This link is invalid or has expired')} intro={t('Links work once and only for a while. Ask for a new one below.')}>
        {user?.email ? <ResendLink email={user.email} /> : <ResendForm />}
      </AuthPage>
    )
  }

  if (!verify.isSuccess || status === 'restoring') {
    return <AuthSkeleton label={t('Confirming your e-mail')} fields={0} />
  }

  const draftPath = guideQuestionAfterVerification(user?.id)
  return (
    <AuthPage title={t('E-mail confirmed')} intro={status === 'signed-in' ? t('You can now ask, answer, vote and publish.') : t('Sign in to use your account.')}>
      <CheckCircle size={40} weight="fill" aria-hidden="true" className="mb-6 text-primary" />
      {draftPath ? <ButtonLink to={draftPath}>{t('Return to your question')}</ButtonLink>
        : <ButtonLink to={status === 'signed-in' ? '/questions' : '/sign-in'}>{status === 'signed-in' ? t('Go to questions') : t('Sign in')}</ButtonLink>}
    </AuthPage>
  )
}

function ResendForm() {
  const t = useT()
  const resend = useResendVerification()
  const [email, setEmail] = useState('')
  const [error, setError] = useState<string>()

  function submit(event: FormEvent) {
    event.preventDefault()
    if (!isEmail(email)) return setError(t('Enter your e-mail address.'))
    setError(undefined)
    resend.mutate(email.trim())
  }

  if (resend.isSuccess) {
    return <output className="text-sm text-muted-foreground">{t('If the address is registered, a new link is on its way.')}</output>
  }
  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4">
      <TextField label={t('E-mail')} type="email" autoComplete="email" required maxLength={254} value={email} onChange={(e) => {
        setEmail(e.target.value)
        setError(undefined)
      }} error={error} />
      <FormError message={resend.isError ? errorMessage(resend.error) : null} />
      <Button type="submit" loading={resend.isPending} pendingLabel={t('Sending link…')} className="self-start">
        {t('Send a new link')}
      </Button>
    </form>
  )
}
