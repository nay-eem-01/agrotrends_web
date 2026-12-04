import { ArrowUpRight, Check, Flower, Leaf, Plant, PottedPlant, Carrot } from '@phosphor-icons/react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useGrowGuides, type GuideCategory } from '../../api/growGuides'
import { useSession } from '../auth/session'
import { useT } from '../../lib/i18n'
import { Button, ButtonLink } from '../../ui/Button'
import { cn } from 'cn'
import { RowsSkeleton } from '../../ui/LoadingSkeleton'
import { GuideLoadError } from './GuideContent'

const categories = [
  { value: 'VEGETABLE', label: 'Vegetables', icon: Carrot },
  { value: 'HERB', label: 'Herbs', icon: Leaf },
  { value: 'FLOWER', label: 'Flowers', icon: Flower },
  { value: 'FRUIT', label: 'Fruits', icon: Plant },
] as const

export function GrowGuidesPage() {
  const t = useT()
  const [category, setCategory] = useState<GuideCategory | null>(null)
  const { status } = useSession()
  const query = useGrowGuides(category)
  const guides = query.data?.pages.flatMap(({ content }) => content) ?? []

  return (
    <div className="mx-auto max-w-5xl px-4 pt-7 sm:px-8 sm:pt-10">
      <header className="flex flex-wrap items-end justify-between gap-5 rounded-2xl bg-surface px-5 py-7 sm:px-8 sm:py-10">
        <div className="max-w-xl">
          <PottedPlant size={34} aria-hidden="true" className="mb-4 text-primary" />
          <h1 className="font-serif text-4xl font-semibold tracking-tight sm:text-5xl">{t('Grow guides')}</h1>
          <p className="mt-3 text-muted-foreground">{t('Find step-by-step guides for pots, balconies and other small spaces.')}</p>
        </div>
        {status === 'signed-in' && <ButtonLink to="/me/plans" variant="secondary">{t('My plans')}</ButtonLink>}
      </header>

      <fieldset className="my-6">
        <legend className="sr-only">{t('Filter guides by plant type')}</legend>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={filterClass(category === null)} aria-pressed={category === null} onClick={() => setCategory(null)}>
            {category === null && <Check size={14} aria-hidden="true" />}
            {t('All plants')}
          </button>
          {categories.map(({ value, label }) => (
            <button type="button" key={value} className={filterClass(category === value)} aria-pressed={category === value} onClick={() => setCategory(value)}>
              {category === value && <Check size={14} aria-hidden="true" />}
              {t(label)}
            </button>
          ))}
        </div>
      </fieldset>

      {query.isPending && <RowsSkeleton label={t('Loading grow guides')} count={3} />}
      {query.isError && !query.data && <GuideLoadError message={t('Could not load the grow guides.')} retry={query.refetch} />}
      {query.isSuccess && guides.length === 0 && <p className="rounded-xl bg-surface p-5 text-muted-foreground">{t('No guides in this category yet.')}</p>}

      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {guides.map((guide) => {
          const group = categories.find(({ value }) => value === guide.category)
          const Icon = group?.icon ?? Plant
          return (
            <li key={guide.slug}>
              <Link
                to={`/guides/${guide.slug}`}
                className="group flex h-full flex-col rounded-xl border border-border p-5 transition-colors hover:border-primary hover:bg-surface"
              >
                <div className="mb-5 flex items-center justify-between">
                  <span className="grid size-11 place-items-center rounded-full bg-secondary text-primary"><Icon size={24} aria-hidden="true" /></span>
                  <ArrowUpRight size={18} aria-hidden="true" className="text-primary" />
                </div>
                {group && <p className="text-sm font-medium text-muted-foreground">{t(group.label)}</p>}
                <h2 className="mt-1 font-serif text-2xl font-semibold">{guide.title}</h2>
                <p className="mt-2 text-sm text-muted-foreground">{guide.summary}</p>
              </Link>
            </li>
          )
        })}
      </ul>

      {query.isFetchNextPageError && <GuideLoadError message={t('Could not load more guides.')} retry={query.fetchNextPage} />}
      {query.hasNextPage && !query.isFetchNextPageError && (
        <Button className="mt-6" variant="secondary" loading={query.isFetchingNextPage} onClick={() => void query.fetchNextPage()}>
          {t('Load more')}
        </Button>
      )}
    </div>
  )
}

function filterClass(selected: boolean) {
  return cn('inline-flex min-h-10 items-center gap-1.5 rounded-full px-3 text-sm font-medium', selected
    ? 'bg-primary text-primary-foreground'
    : 'bg-secondary text-secondary-foreground hover:bg-surface')
}
