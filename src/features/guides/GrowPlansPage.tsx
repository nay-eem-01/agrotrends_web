import { useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { ApiError, errorMessage } from '../../api/errors'
import { useCompleteGrowStep, useGrowPlan, useGrowPlans, useGuestGuideAvailability, useImportGrowPlan } from '../../api/growGuides'
import { signInPath } from '../../lib/auth'
import { useT } from '../../lib/i18n'
import { Button, ButtonLink } from '../../ui/Button'
import { RowsSkeleton } from '../../ui/LoadingSkeleton'
import { useSession } from '../auth/session'
import { GrowingSteps, GuideBack, GuideLoadError, PlanProgress } from './GuideContent'
import { guideHtmlLang } from './guideLabels'
import { guestPlanPath, removeImportedGuestPlan, updateGuestStep, useGuestPlans } from './guestPlans'

const localNotice = 'Saved in this browser. Sign in to sync across devices.'

export function GrowPlansPage() {
  const t = useT('bn')
  const { status, user } = useSession()
  const owned = useGrowPlans(user?.id)
  const local = useGuestPlans()
  const plans = owned.data?.pages.flatMap(({ content }) => content) ?? []
  return (
    <div className="mx-auto max-w-3xl px-4 pt-7 sm:px-8 sm:pt-10">
      <title>{`${t('My plans')} – AgroTrends`}</title>
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-serif text-4xl font-semibold tracking-tight">{t('My plans')}</h1>
        <ButtonLink to="/guides" variant="secondary">{t('Browse grow guides')}</ButtonLink>
      </header>
      {local.unavailable && <GuideLoadError message={t('This browser could not open your saved checklists.')} />}
      {status !== 'restoring' && (
        <div className="mt-6 space-y-6">
          {local.plans.length > 0 && (
            <section>
              <h2 className="mb-2 font-serif text-2xl font-semibold">{t('On this browser')}</h2>
              <p className="mb-3 text-sm text-muted-foreground">{t(status === 'signed-in' ? 'Saved in this browser.' : localNotice)}</p>
              <ul className="space-y-2">
                {local.plans.map((plan) => (
                  <li key={plan.id}>
                    <PlanLink to={guestPlanPath(plan.id)} name={plan.title} lang={guideHtmlLang(plan.language)}
                      completed={plan.completedStepIds.length} count={plan.steps.length} />
                  </li>
                ))}
              </ul>
            </section>
          )}
          {status === 'signed-in' && (
            <section>
              <h2 className="mb-2 font-serif text-2xl font-semibold">{t('In your account')}</h2>
              {owned.isPending && <RowsSkeleton label={t('Loading plans')} count={3} />}
              {owned.isError && !owned.data && <GuideLoadError message={t('Could not load your plans.')} retry={owned.refetch} />}
              <ul className="space-y-2">
                {plans.map((plan) => (
                  <li key={plan.id}>
                    <PlanLink to={`/me/plans/${plan.id}`} name={plan.available ? plan.name : t('Unavailable guide')}
                      completed={plan.completedCount} count={plan.stepCount} available={plan.available} />
                  </li>
                ))}
              </ul>
              {owned.isFetchNextPageError && <GuideLoadError message={t('Could not load more plans.')} retry={owned.fetchNextPage} />}
              {owned.hasNextPage && !owned.isFetchNextPageError && (
                <Button className="mt-6" variant="secondary" loading={owned.isFetchingNextPage} onClick={() => void owned.fetchNextPage()}>
                  {t('Load more')}
                </Button>
              )}
            </section>
          )}
          {!local.unavailable && !local.plans.length && (status === 'anonymous' || (owned.isSuccess && !plans.length)) && (
            <p className="rounded-xl bg-surface p-5 text-muted-foreground">{t('Save a grow guide to start tracking your progress.')}</p>
          )}
        </div>
      )}
    </div>
  )
}

function PlanLink({ to, name, lang, completed, count, available = true }: {
  to: string; name: string; lang?: string; completed: number; count: number; available?: boolean
}) {
  return (
    <Link to={to} className="block rounded-xl border border-border p-5 hover:border-primary hover:bg-surface">
      <span lang={lang} className="break-words font-serif text-xl font-semibold">{name}</span>
      {available && <div className="mt-3"><PlanProgress completed={completed} total={count} /></div>}
    </Link>
  )
}

export function GrowPlanPage() {
  const { id = '' } = useParams()
  return id.startsWith('local-') ? <GuestPlanPage key={id} id={id.slice(6)} /> : <AccountPlanPage id={id} />
}

function AccountPlanPage({ id }: { id: string }) {
  const t = useT('bn')
  const { status, user, endNotice } = useSession()
  const query = useGrowPlan(user?.id, id)
  const update = useCompleteGrowStep(user?.id, id)
  const plan = query.data
  const missing = !/^\d+$/.test(id) || (query.error instanceof ApiError && query.error.isNotFound)
  const unavailable = query.error instanceof ApiError && query.error.status === 410

  if (status === 'anonymous') return <Navigate to={signInPath(`/me/plans/${id}`)} replace state={endNotice ? { notice: endNotice } : undefined} />
  return (
    <div className="mx-auto max-w-3xl px-4 pt-7 sm:px-8 sm:pt-10">
      <GuideBack to="/me/plans" label={t('My plans')} />
      {missing && <GuideLoadError message={t('This plan could not be found.')} />}
      {unavailable && <GuideLoadError message={t('This guide revision is no longer available.')} />}
      {!missing && (query.isPending || (query.isFetching && !query.isFetchedAfterMount)) && <RowsSkeleton label={t('Loading plan')} count={3} />}
      {!missing && !unavailable && query.isError && !plan && (
        <GuideLoadError message={t('Could not load this plan.')} retry={query.refetch} />
      )}
      {plan && query.isFetchedAfterMount && !unavailable && !missing && (
        <>
          <h1 className="break-words font-serif text-4xl font-semibold tracking-tight">{plan.name}</h1>
          <Link to={`/guides/${plan.guide.guide.slug}`} lang={guideHtmlLang(plan.guide.guide.language)}
            className="mt-2 inline-block text-sm font-semibold text-primary hover:underline">
            {plan.guide.guide.title}
          </Link>
          <div className="mt-5 max-w-md"><PlanProgress completed={plan.completedSteps.length} total={plan.guide.steps.length} /></div>
          {update.isError && <GuideLoadError message={errorMessage(update.error)} />}
          <GrowingSteps steps={plan.guide.steps} slug={plan.guide.guide.slug} lang={guideHtmlLang(plan.guide.guide.language)}
            progress={{ completed: plan.completedSteps, saving: update.isPending, onChange: (step, completed) => update.mutate({ step, completed }) }} />
        </>
      )}
    </div>
  )
}

function GuestPlanPage({ id }: { id: string }) {
  const t = useT('bn')
  const { status, user } = useSession()
  const local = useGuestPlans()
  const plan = local.plans.find((item) => item.id === id)
  const available = useGuestGuideAvailability(plan?.slug, plan?.revisionId)
  const importPlan = useImportGrowPlan(user?.id)
  const navigate = useNavigate()
  const [declined, setDeclined] = useState(false)
  const [saveError, setSaveError] = useState(false)
  const [importedId, setImportedId] = useState<number>()

  return (
    <div className="mx-auto max-w-3xl px-4 pt-7 sm:px-8 sm:pt-10">
      <GuideBack to="/me/plans" label={t('My plans')} />
      {local.unavailable && <GuideLoadError message={t('This browser could not open your saved checklists.')} />}
      {!local.unavailable && !plan && <GuideLoadError message={t('This plan could not be found.')} />}
      {plan && available.isFetching && !available.data && <RowsSkeleton label={t('Loading plan')} count={3} />}
      {plan && available.isError && <GuideLoadError message={t('Could not check guide availability.')} retry={available.refetch} />}
      {plan && available.data?.available === false && <GuideLoadError message={t('This guide revision is no longer available.')} />}
      {plan && available.isSuccess && available.isFetchedAfterMount && available.data.available && (
        <>
          <h1 lang={guideHtmlLang(plan.language)} className="font-serif text-4xl font-semibold tracking-tight">{plan.title}</h1>
          <section className="mt-4 rounded-xl border border-border p-4">
            <p className="text-sm">{t(status === 'signed-in' ? 'Saved in this browser.' : localNotice)}</p>
            {status === 'anonymous' && <ButtonLink className="mt-3" to={signInPath(guestPlanPath(id))}>{t('Sign in')}</ButtonLink>}
            {status === 'signed-in' && !declined && importedId == null && (
              <div className="mt-3 flex flex-wrap gap-2">
                <Button loading={importPlan.isPending} onClick={() =>
                  importPlan.mutate({ guestPlanId: plan.id, guideId: plan.guideId, revisionId: plan.revisionId,
                    completedStepIds: plan.completedStepIds }, {
                    onSuccess: ({ planId }) => {
                      try {
                        if (removeImportedGuestPlan(plan)) {
                          navigate(`/me/plans/${planId}`, { replace: true })
                          return
                        }
                      } catch {
                        // The account copy exists. Keep the browser copy accessible when cleanup fails.
                      }
                      setImportedId(planId)
                    },
                  })
                }>{t('Add to My plans')}</Button>
                <Button variant="secondary" disabled={importPlan.isPending} onClick={() => setDeclined(true)}>{t('Keep in this browser')}</Button>
              </div>
            )}
            {importPlan.isError && <p role="alert" className="mt-2 text-sm text-destructive">{errorMessage(importPlan.error)}</p>}
            {importedId != null && (
              <div className="mt-3">
                <output className="block">{t('The plan was added to your account. A copy is still saved in this browser.')}</output>
                <ButtonLink to={`/me/plans/${importedId}`} variant="secondary">{t('Open account plan')}</ButtonLink>
              </div>
            )}
          </section>
          {saveError && <GuideLoadError message={t('This browser could not save your checklist. Check your storage settings and try again.')} />}
          <div className="mt-5 max-w-md"><PlanProgress completed={plan.completedStepIds.length} total={plan.steps.length} /></div>
          <GrowingSteps steps={plan.steps} slug={plan.slug} lang={guideHtmlLang(plan.language)} progress={{
            completed: plan.completedStepIds,
            saving: importPlan.isPending,
            onChange: (step, checked) => {
              try {
                updateGuestStep(id, step, checked)
                setSaveError(false)
              } catch {
                setSaveError(true)
              }
            },
          }} />
        </>
      )}
    </div>
  )
}
