import { useT } from '../../lib/i18n'
import { useState, type FormEvent } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router-dom'
import { useSignUp } from '../../api/auth'
import { errorMessage } from '../../api/errors'
import { isEmail, passwordProblem, safeNext, signInPath } from '../../lib/auth'
import { guideQuestionReturnPath, rememberGuideQuestionVerification } from '../../lib/guideQuestion'
import { useFormValidation } from '../../ui/FormValidation'
import { Button } from '../../ui/Button'
import { PasswordField } from '../../ui/PasswordField'
import { TextField } from '../../ui/TextField'
import { AuthPage, FormError } from './AuthPage'
import { ResendLink } from './confirmEmail'
import { useSession } from './session'

interface Form {
  name: string
  email: string
  password: string
}

const EMPTY: Form = { name: '', email: '', password: '' }

export function SignUpPage() {
  const t = useT()
  const [params] = useSearchParams()
  const next = safeNext(params.get('next'))
  const session = useSession()
  const signUp = useSignUp()
  const [form, setForm] = useState<Form>(EMPTY)
  const [registeredEmail, setRegisteredEmail] = useState<string>()
  const { errors, setErrors, reportErrors, fieldId, summary } = useFormValidation<keyof Form>()
  const signInLink = signInPath(next)

  if (session.status === 'signed-in') return <Navigate to={next} replace />

  if (registeredEmail) {
    return (
      <AuthPage title={t('Check your e-mail')} intro={t('Open the confirmation link we sent to {email}. It expires in 24 hours.', { email: registeredEmail })}>
        <ResendLink email={registeredEmail} />
      </AuthPage>
    )
  }

  function set(key: keyof Form, value: string) {
    setForm((current) => ({ ...current, [key]: value }))
    setErrors((current) => ({ ...current, [key]: undefined }))
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    if (signUp.isPending) return

    const name = form.name.trim()
    const email = form.email.trim()
    const invalidPassword = passwordProblem(form.password)
    if (reportErrors({
      name: name ? undefined : t('Enter your name.'),
      email: isEmail(email) ? undefined : t('Enter a valid e-mail address.'),
      password: invalidPassword ? t(invalidPassword) : undefined,
    })) return

    signUp.mutate({ name, email, password: form.password }, {
      onSuccess: (account) => {
        const guidedQuestion = guideQuestionReturnPath(next)
        if (guidedQuestion && account.id != null) {
          rememberGuideQuestionVerification(account.id, guidedQuestion)
        }
        setRegisteredEmail(account.email ?? email)
        setForm(EMPTY)
        signUp.reset()
      },
    })
  }

  return (
    <AuthPage title={t('Create your account')} intro={t('Join farmers, agronomists and students sharing what works in the field.')}>
      <form onSubmit={submit} noValidate className="flex flex-col gap-5">
        {summary}
        <TextField
          label={t('Full name')} autoComplete="name" required maxLength={120}
          value={form.name} onChange={(e) => set('name', e.target.value)} id={fieldId('name')} error={errors.name}
        />
        <TextField
          label={t('E-mail')} type="email" autoComplete="email" required maxLength={254}
          hint={t("We'll e-mail a link to check it.")}
          value={form.email} onChange={(e) => set('email', e.target.value)} id={fieldId('email')} error={errors.email}
        />
        <PasswordField
          label={t('Password')}
          autoComplete="new-password"
          meter
          required
          hint={t('8 to 16 characters, with a capital letter, a number and a symbol.')}
          value={form.password}
          onChange={(e) => set('password', e.target.value)}
          id={fieldId('password')} error={errors.password}
        />

        <FormError message={signUp.isError ? errorMessage(signUp.error) : null} />
        <Button type="submit" loading={signUp.isPending} pendingLabel={t('Creating account…')} className="mt-1">
          {t('Create account')}
        </Button>
        <p className="text-xs text-muted-foreground">
          {t('By creating an account you agree to the {terms} and the {privacy}.')
            .split(/(\{\w+\})/)
            .map((part) =>
              part === '{terms}' ? (
                <Link key={part} to="/terms" className="underline underline-offset-2 hover:text-foreground">{t('Terms of use')}</Link>
              ) : part === '{privacy}' ? (
                <Link key={part} to="/privacy" className="underline underline-offset-2 hover:text-foreground">{t('Privacy policy')}</Link>
              ) : (
                part
              ),
            )}
        </p>
      </form>
      <p className="mt-8 text-sm text-muted-foreground">
        {t('Already have an account?')}{' '}
        <Link to={signInLink} className="font-medium text-primary underline-offset-4 hover:underline">
          {t('Sign in')}
        </Link>
      </p>
    </AuthPage>
  )
}
