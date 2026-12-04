import type { FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ApiError, errorMessage } from '../../api/errors'
import { useGrowGuide, useSaveGrowPlan, type GuideDetail } from '../../api/growGuides'
import { signInPath } from '../../lib/auth'
import { useT } from '../../lib/i18n'
import { RowsSkeleton } from '../../ui/LoadingSkeleton'
import { Button, ButtonLink } from '../../ui/Button'
import { TextField } from '../../ui/TextField'
import { useSession } from '../auth/session'
import { GrowingConditions, GrowingSteps, GuideBack, GuideLoadError } from './GuideContent'

export function GrowGuidePage() {
  const t = useT()
  const { slug = '' } = useParams()
  const query = useGrowGuide(slug)
  const guide = query.data
  return (
    <div className="mx-auto max-w-3xl px-4 pt-7 sm:px-8 sm:pt-10">
      <GuideBack to="/guides" label={t('Grow guides')} />
      {query.isPending && <RowsSkeleton label={t('Loading grow guide')} count={3} />}
      {query.isError && !guide && (query.error instanceof ApiError && query.error.isNotFound
        ? <GuideLoadError message={t('This grow guide could not be found.')} />
        : <GuideLoadError message={t('Could not load the grow guide.')} retry={query.refetch} />)}
      {guide && (
        <>
          <header lang="en">
            <h1 className="font-serif text-4xl font-semibold tracking-tight sm:text-5xl">{guide.guide.title}</h1>
            <p className="mt-3 text-lg text-muted-foreground">{guide.guide.summary}</p>
            <p className="mt-4 leading-relaxed">{guide.content.overview}</p>
          </header>
          <GrowingConditions content={guide.content} />
          <SavePlanForm key={`${slug}:${guide.version}`} guide={guide} />
          <GrowingSteps steps={guide.content.steps} />
        </>
      )}
    </div>
  )
}

function SavePlanForm({ guide }: { guide: GuideDetail }) {
  const t = useT()
  const { status, user } = useSession()
  const save = useSaveGrowPlan(user?.id)
  const navigate = useNavigate()
  const slug = guide.guide.slug

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const name = String(new FormData(event.currentTarget).get('name') ?? '').trim()
    const requestKey = save.variables?.name === name ? save.variables.requestKey : crypto.randomUUID()
    save.mutate({ slug, version: guide.version, name, requestKey }, {
      onSuccess: (plan) => navigate(`/me/plans/${plan.id}`),
    })
  }

  if (status === 'restoring') return null
  return (
    <section className="mt-8 rounded-xl border border-border p-5">
      <h2 className="font-serif text-2xl font-semibold">{t('Save to my plans')}</h2>
      <p className="mt-1 text-sm text-muted-foreground">{t('Save this guide to check off steps as your plant grows.')}</p>
      {status === 'signed-in' ? (
        <form onSubmit={submit} className="mt-4">
          <div className="flex flex-wrap items-end gap-3">
            <TextField label={t('Plan name (optional)')} name="name" disabled={save.isPending} maxLength={120} placeholder={guide.guide.title} className="min-w-0 flex-1 basis-48" />
            <Button type="submit" loading={save.isPending}>{t('Save plan')}</Button>
          </div>
          {save.isError && <p role="alert" className="mt-2 text-sm text-destructive">{errorMessage(save.error)}</p>}
        </form>
      ) : (
        <ButtonLink className="mt-4" to={signInPath(`/guides/${slug}`)}>{t('Sign in to save')}</ButtonLink>
      )}
    </section>
  )
}
