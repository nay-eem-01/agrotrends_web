import { Link, useParams } from 'react-router-dom'
import { ApiError, errorMessage } from '../../api/errors'
import { useCompleteGrowStep, useGrowPlan, useGrowPlans } from '../../api/growGuides'
import { useT } from '../../lib/i18n'
import { Button, ButtonLink } from '../../ui/Button'
import { RowsSkeleton } from '../../ui/LoadingSkeleton'
import { useSession } from '../auth/session'
import { GrowingConditions, GrowingSteps, GuideBack, GuideLoadError, PlanProgress } from './GuideContent'

export function GrowPlansPage() {
  const t = useT()
  const { user } = useSession()
  const query = useGrowPlans(user?.id)
  const plans = query.data?.pages.flatMap(({ content }) => content) ?? []
  return (
    <div className="mx-auto max-w-3xl px-4 pt-7 sm:px-8 sm:pt-10">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-serif text-4xl font-semibold tracking-tight">{t('My plans')}</h1>
        <ButtonLink to="/guides" variant="secondary">{t('Browse grow guides')}</ButtonLink>
      </header>
      <div className="mt-6">
        {query.isPending && <RowsSkeleton label={t('Loading plans')} count={3} />}
        {query.isError && !query.data && <GuideLoadError message={t('Could not load your plans.')} retry={query.refetch} />}
        {query.isSuccess && plans.length === 0 && <p className="rounded-xl bg-surface p-5 text-muted-foreground">{t('Save a grow guide to start tracking your progress.')}</p>}
        <ul className="space-y-3">
          {plans.map((plan) => (
            <li key={plan.id}>
              <Link to={`/me/plans/${plan.id}`} className="block rounded-xl border border-border p-5 hover:border-primary hover:bg-surface">
                <h2 className="break-words font-serif text-xl font-semibold">{plan.name}</h2>
                {plan.name !== plan.guideTitle && <p lang="en" className="mt-1 text-sm text-muted-foreground">{plan.guideTitle}</p>}
                <div className="mt-4"><PlanProgress completed={plan.completedCount} total={plan.stepCount} /></div>
              </Link>
            </li>
          ))}
        </ul>
        {query.isFetchNextPageError && <GuideLoadError message={t('Could not load more plans.')} retry={query.fetchNextPage} />}
        {query.hasNextPage && !query.isFetchNextPageError && (
          <Button className="mt-6" variant="secondary" loading={query.isFetchingNextPage} onClick={() => void query.fetchNextPage()}>
            {t('Load more')}
          </Button>
        )}
      </div>
    </div>
  )
}

export function GrowPlanPage() {
  const t = useT()
  const { id = '' } = useParams()
  const { user } = useSession()
  const query = useGrowPlan(user?.id, id)
  const update = useCompleteGrowStep(user?.id, id)
  const plan = query.data
  const missing = !/^\d+$/.test(id) || (query.error instanceof ApiError && query.error.isNotFound)

  return (
    <div className="mx-auto max-w-3xl px-4 pt-7 sm:px-8 sm:pt-10">
      <GuideBack to="/me/plans" label={t('My plans')} />
      {missing && <GuideLoadError message={t('This plan could not be found.')} />}
      {!missing && query.isPending && <RowsSkeleton label={t('Loading plan')} count={3} />}
      {!missing && query.isError && !plan && <GuideLoadError message={t('Could not load this plan.')} retry={query.refetch} />}
      {plan && (
        <>
          <h1 className="break-words font-serif text-4xl font-semibold tracking-tight">{plan.name}</h1>
          <Link to={`/guides/${plan.guide.guide.slug}`} lang="en" className="mt-2 inline-block text-sm font-semibold text-primary hover:underline">
            {plan.guide.guide.title}
          </Link>
          <div className="mt-5 max-w-md">
            <PlanProgress completed={plan.completedSteps.length} total={plan.guide.content.steps.length} />
          </div>
          {update.isError && <GuideLoadError message={errorMessage(update.error)} />}
          <GrowingSteps
            steps={plan.guide.content.steps}
            progress={{
              completed: plan.completedSteps,
              saving: update.isPending,
              onChange: (step, completed) => update.mutate({ step, completed }),
            }}
          />
          <GrowingConditions content={plan.guide.content} />
        </>
      )}
    </div>
  )
}
