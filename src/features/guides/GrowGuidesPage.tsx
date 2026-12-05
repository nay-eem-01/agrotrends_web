import { ArrowUpRight, FirstAidKit, PottedPlant, Sun } from '@phosphor-icons/react'
import { Link, useSearchParams } from 'react-router-dom'
import { useGrowGuideGroups, useGrowGuides, type GuideGroup, type GuideKind, type GuideSetup } from '../../api/growGuides'
import { useLang, useT } from '../../lib/i18n'
import { Button, ButtonLink } from '../../ui/Button'
import { RowsSkeleton } from '../../ui/LoadingSkeleton'
import { GuideLoadError } from './GuideContent'
import { groupLabels, guideHtmlLang, kindLabels, setupLabels } from './guideLabels'

const entries = [
  { kind: 'PLANT', icon: PottedPlant },
  { kind: 'SETUP', icon: Sun },
  { kind: 'PROBLEM', icon: FirstAidKit },
] as const

export function GrowGuidesPage() {
  const t = useT('bn')
  const interfaceLang = useLang('bn')
  const [params, setParams] = useSearchParams()
  const kind = entries.find((entry) => entry.kind === params.get('kind'))?.kind
  const groups = useGrowGuideGroups()
  const availableGroups = groups.data?.groups.filter((entry) => !kind || kind === entry.kind) ?? []
  const group = availableGroups.find((entry) => entry.group === params.get('group'))?.group
  const setup = (Object.keys(setupLabels) as GuideSetup[]).find((entry) => entry === params.get('setup'))
  const search = params.get('q')?.trim().slice(0, 120)
  const query = useGrowGuides({ kind, group, setup, q: search })
  const guides = query.data?.pages.flatMap(({ content }) => content) ?? []

  function select(next: { kind?: GuideKind; group?: GuideGroup; setup?: GuideSetup; q?: string }) {
    setParams(Object.fromEntries(Object.entries(next).filter(([, value]) => value != null && value !== '')))
  }

  return (
    <div lang={interfaceLang} className="mx-auto max-w-5xl px-4 pt-7 sm:px-8 sm:pt-10">
      <title>{`${t('Grow guides')} – AgroTrends`}</title>
      <header className="flex flex-wrap items-end justify-between gap-5 rounded-2xl bg-surface px-5 py-7 sm:px-8">
        <div className="max-w-xl">
          <h1 className="font-serif text-4xl font-semibold tracking-tight sm:text-5xl">{t('Grow guides')}</h1>
          <p className="mt-3 text-muted-foreground">{t('Find step-by-step guides for pots, balconies and other small spaces.')}</p>
        </div>
        <ButtonLink to="/me/plans" variant="secondary">{t('My plans')}</ButtonLink>
      </header>

      <div className="mt-5 grid gap-2 sm:grid-cols-3" aria-label={t('Browse by guide type')}>
        {entries.map(({ kind: value, icon: Icon }) => (
          <Button key={value} variant={kind === value ? 'primary' : 'secondary'} aria-pressed={kind === value}
            onClick={() => select({ kind: kind === value ? undefined : value, setup, q: search })}>
            <Icon size={18} aria-hidden="true" />
            {t(kindLabels[value])}
          </Button>
        ))}
      </div>

      <search>
      <form key={search ?? ''} className="mt-6 flex flex-wrap items-end gap-2"
        onSubmit={(event) => {
          event.preventDefault()
          const q = String(new FormData(event.currentTarget).get('q') ?? '').trim()
          select({ kind, group, setup, q })
        }}>
        <label className="min-w-0 flex-1 basis-44 text-sm font-medium">
          {t('Search grow guides')}
          <input type="search" name="q" maxLength={120} defaultValue={search}
            className="mt-1 block min-h-11 w-full rounded-xl border border-border bg-background px-3" />
        </label>
        <Button type="submit">{t('Search')}</Button>
        {search && <Button variant="secondary" onClick={() => select({ kind, group, setup })}>{t('Clear search')}</Button>}
      </form>
      </search>

      <div className="my-5 flex flex-wrap gap-3">
        <label className="min-w-0 flex-1 basis-40 text-sm font-medium">
          {t('Guide group')}
          <select value={group ?? ''} onChange={(event) => select({ kind, group: event.target.value as GuideGroup, setup, q: search })}
            className="mt-1 block min-h-11 w-full rounded-xl border border-border bg-background px-3">
            <option value="">{t('All groups')}</option>
            {availableGroups.map((entry) => <option key={entry.group} value={entry.group}>{t(groupLabels[entry.group])}</option>)}
          </select>
        </label>
        <label className="min-w-0 flex-1 basis-40 text-sm font-medium">
          {t('Suitable spaces')}
          <select value={setup ?? ''} onChange={(event) => select({ kind, group, setup: event.target.value as GuideSetup, q: search })}
            className="mt-1 block min-h-11 w-full rounded-xl border border-border bg-background px-3">
            <option value="">{t('All spaces')}</option>
            {(Object.keys(setupLabels) as GuideSetup[]).map((entry) => <option key={entry} value={entry}>{t(setupLabels[entry])}</option>)}
          </select>
        </label>
      </div>

      {groups.isError && <GuideLoadError message={t('Could not load guide groups.')} retry={groups.refetch} />}
      {query.isPending && <RowsSkeleton label={t('Loading grow guides')} count={3} />}
      {query.isError && !query.data && <GuideLoadError message={t('Could not load the grow guides.')} retry={query.refetch} />}
      {query.isSuccess && !guides.length && <p className="rounded-xl bg-surface p-5 text-muted-foreground">{t('No guides match your search.')}</p>}

      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {guides.map((guide) => (
          <li key={guide.id}>
            <Link to={`/guides/${guide.slug}`} className="flex h-full flex-col rounded-xl border border-border p-5 hover:border-primary hover:bg-surface">
              <div className="flex items-center justify-between gap-2 text-sm font-medium text-muted-foreground">
                <span>{t(groupLabels[guide.group])}</span>
                <ArrowUpRight size={18} aria-hidden="true" className="shrink-0 text-primary" />
              </div>
              <h2 lang={guideHtmlLang(guide.language)} className="mt-2 font-serif text-2xl font-semibold">{guide.title}</h2>
              <p lang={guideHtmlLang(guide.language)} className="mt-2 text-sm text-muted-foreground">{guide.summary}</p>
            </Link>
          </li>
        ))}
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
