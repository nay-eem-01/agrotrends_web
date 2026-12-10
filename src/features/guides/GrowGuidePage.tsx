import { useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ApiError, errorMessage } from '../../api/errors'
import { useGrowGuide, useSaveGrowPlan, type GuideDetail } from '../../api/growGuides'
import { guideStepPath } from '../../lib/guideQuestion'
import { useLang, useT } from '../../lib/i18n'
import { RowsSkeleton } from '../../ui/LoadingSkeleton'
import { Button, ButtonLink } from '../../ui/Button'
import { TextField } from '../../ui/TextField'
import { useSession } from '../auth/session'
import { GuideBack, GuideContent, GuideLoadError } from './GuideContent'
import { guestPlanPath, startGuestPlan } from './guestPlans'

export function GrowGuidePage() {
  const t = useT('bn')
  const interfaceLang = useLang('bn')
  const { slug = '' } = useParams()
  const [params] = useSearchParams()
  const requestedStep = Number(params.get('stepId'))
  const stepId = Number.isSafeInteger(requestedStep) && requestedStep > 0 ? requestedStep : undefined
  const query = useGrowGuide(slug, stepId)
  const guide = query.data
  return (
    <div lang={interfaceLang} className="mx-auto max-w-3xl px-4 pt-7 sm:px-8 sm:pt-10">
      <GuideBack to="/guides" label={t('Grow guides')} />
      {(query.isPending || (query.isFetching && !query.isFetchedAfterMount)) && <RowsSkeleton label={t('Loading grow guide')} count={3} />}
      {query.isError && (query.error instanceof ApiError && query.error.isNotFound
        ? <GuideLoadError message={t('This grow guide could not be found.')} />
        : <GuideLoadError message={t('Could not load the grow guide.')} retry={query.refetch} />)}
      {guide && query.isFetchedAfterMount && !query.isError && (
        <>
          <title>{`${guide.content.title} – AgroTrends`}</title>
          <GuideContent content={guide.content} steps={guide.steps} slug={slug}
            action={guide.steps.some(({ id }) => id === stepId) ? (
              <LinkToCurrentGuide slug={slug} />
            ) : <UseGuide key={guide.revisionId} guide={guide} />} />
        </>
      )}
    </div>
  )
}

function LinkToCurrentGuide({ slug }: { slug: string }) {
  const t = useT('bn')
  return <ButtonLink to={guideStepPath(slug)} variant="secondary" className="mt-4">{t('Open current guide')}</ButtonLink>
}

function UseGuide({ guide }: { guide: GuideDetail }) {
  const t = useT('bn')
  const { status, user } = useSession()
  const save = useSaveGrowPlan(user?.id)
  const navigate = useNavigate()
  const [storageError, setStorageError] = useState(false)

  function startLocal() {
    try {
      navigate(guestPlanPath(startGuestPlan(guide).id))
    } catch {
      setStorageError(true)
    }
  }

  return (
    <section className="mt-5 rounded-xl border border-border p-4">
      {status === 'signed-in' ? (
        <form onSubmit={(event) => {
          event.preventDefault()
          const name = String(new FormData(event.currentTarget).get('name') ?? '').trim()
          const requestKey = save.variables?.name === name ? save.variables.requestKey : crypto.randomUUID()
          save.mutate({ slug: guide.guide.slug, version: guide.version, name, requestKey }, {
            onSuccess: (plan) => navigate(`/me/plans/${plan.id}`),
          })
        }}>
          <div className="flex flex-wrap items-end gap-3">
            <TextField label={t('Plan name (optional)')} name="name" disabled={save.isPending} maxLength={120}
              placeholder={guide.guide.title} className="min-w-0 flex-1 basis-40" />
            <Button type="submit" loading={save.isPending}>{t('Use this guide')}</Button>
          </div>
          {save.isError && <p role="alert" className="mt-2 text-sm text-destructive">{errorMessage(save.error)}</p>}
        </form>
      ) : (
        <Button disabled={status === 'restoring'} onClick={startLocal}>{t('Use this guide')}</Button>
      )}
      {storageError && <p role="alert" className="mt-2 text-sm text-destructive">{t('This browser could not save your checklist. Check your storage settings and try again.')}</p>}
    </section>
  )
}
