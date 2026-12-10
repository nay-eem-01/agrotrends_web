import { ArrowUpRight, FirstAidKit, PottedPlant, Sun, X } from '@phosphor-icons/react'
import { useEffect, useId, useRef } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useGrowGuideGroups, useGrowGuides, type GuideGroup, type GuideKind, type GuideSetup } from '../../api/growGuides'
import { useLang, useT } from '../../lib/i18n'
import { Button, ButtonLink } from '../../ui/Button'
import { RowsSkeleton } from '../../ui/LoadingSkeleton'
import { Select } from '../farming/FarmingFields'
import { GuideLoadError } from './GuideContent'
import { groupLabels, groupsByKind, guideHtmlLang, kindLabels, setupLabels } from './guideLabels'

const entries = [
  { kind: 'PLANT', icon: PottedPlant },
  { kind: 'SETUP', icon: Sun },
  { kind: 'PROBLEM', icon: FirstAidKit },
] as const

export function GrowGuidesPage() {
  const t = useT('bn')
  const interfaceLang = useLang('bn')
  const [params, setParams] = useSearchParams()
  const searchId = useId()
  const searchInput = useRef<HTMLInputElement>(null)
  const kind = entries.find((entry) => entry.kind === params.get('kind'))?.kind
  const groups = useGrowGuideGroups()
  const group = (kind ? groupsByKind[kind] : Object.keys(groupLabels) as GuideGroup[]).find((value) => value === params.get('group'))
  const availableGroups = groups.data?.groups.filter((entry) => !kind || kind === entry.kind).map((entry) => entry.group) ?? []
  if (group && !availableGroups.includes(group)) availableGroups.push(group)
  const setup = (Object.keys(setupLabels) as GuideSetup[]).find((entry) => entry === params.get('setup'))
  const search = params.get('q')?.trim().slice(0, 120)
  const query = useGrowGuides({ kind, group, setup, q: search })
  const guides = query.data?.pages.flatMap(({ content }) => content) ?? []

  useEffect(() => {
    if (searchInput.current) searchInput.current.value = search ?? ''
  }, [search])

  function select(next: { kind?: GuideKind; group?: GuideGroup; setup?: GuideSetup; q?: string }) {
    setParams(Object.fromEntries(Object.entries(next).filter(([, value]) => value != null && value !== '')))
  }

  return (
    <div lang={interfaceLang} className="mx-auto max-w-5xl px-4 pt-7 sm:px-8 sm:pt-10">
      <title>{`${t('Grow guides')} – AgroTrends`}</title>
      <header className="flex flex-wrap items-end justify-between gap-4 rounded-2xl bg-surface p-5 sm:px-6">
        <div className="max-w-xl">
          <h1 className="font-serif text-[1.5rem] leading-tight font-semibold tracking-tight sm:text-[2rem]">{t('Grow guides')}</h1>
          <p className="mt-2 text-muted-foreground">{t('Find step-by-step guides for pots, balconies and other small spaces.')}</p>
        </div>
        <ButtonLink to="/me/plans" variant="secondary">{t('My plans')}</ButtonLink>
      </header>

      <fieldset className="mt-5 grid min-w-0 gap-2 sm:grid-cols-3">
        <legend className="sr-only">{t('Browse by guide type')}</legend>
        {entries.map(({ kind: value, icon: Icon }) => (
          <Button key={value} variant={kind === value ? 'primary' : 'secondary'} aria-pressed={kind === value}
            onClick={() => select({ kind: kind === value ? undefined : value, setup, q: search })}>
            <Icon size={18} aria-hidden="true" />
            {t(kindLabels[value])}
          </Button>
        ))}
      </fieldset>

      <search>
        <form className="mt-5"
          onSubmit={(event) => {
            event.preventDefault()
            const q = String(new FormData(event.currentTarget).get('q') ?? '').trim()
            select({ kind, group, setup, q })
          }}>
          <label htmlFor={searchId} className="block text-sm font-medium">{t('Search grow guides')}</label>
          <div className="mt-1 flex items-center gap-2">
            <div className="relative min-w-0 flex-1">
              <input ref={searchInput} id={searchId} type="search" name="q" maxLength={120} defaultValue={search}
                className="block min-h-11 w-full rounded-full border border-input bg-background ps-3 pe-11 text-base [&::-webkit-search-cancel-button]:hidden" />
              {search && (
                <button type="button" aria-label={t('Clear search')} title={t('Clear search')}
                  className="absolute inset-y-0 end-0 grid w-11 place-items-center rounded-full text-muted-foreground hover:text-foreground"
                  onClick={() => {
                    select({ kind, group, setup })
                    searchInput.current?.focus()
                  }}>
                  <X size={16} aria-hidden="true" />
                </button>
              )}
            </div>
            <Button type="submit">{t('Search')}</Button>
          </div>
        </form>
      </search>

      <div className="my-5 grid grid-cols-2 gap-3">
        <Select label={t('Guide group')} value={group ?? ''} placeholder={t('All groups')}
          options={availableGroups.map((value) => ({ value, label: t(groupLabels[value]) }))}
          onChange={(value) => select({ kind, group: value as GuideGroup, setup, q: search })} />
        <Select label={t('Suitable spaces')} value={setup ?? ''} placeholder={t('All spaces')}
          options={(Object.keys(setupLabels) as GuideSetup[]).map((value) => ({ value, label: t(setupLabels[value]) }))}
          onChange={(value) => select({ kind, group, setup: value as GuideSetup, q: search })} />
      </div>

      {groups.isError && <GuideLoadError message={t('Could not load guide groups.')} retry={groups.refetch} />}
      {query.isPending && <RowsSkeleton label={t('Loading grow guides')} count={3} />}
      {query.isError && !query.data && <GuideLoadError message={t('Could not load the grow guides.')} retry={query.refetch} />}
      {query.isSuccess && !guides.length && (
        <div className="rounded-xl bg-surface p-5">
          <output className="block text-muted-foreground">{t('No guides match your search.')}</output>
          {(kind || group || setup) && (
            <Button variant="quiet" className="mt-2" onClick={() => select({})}>{t('Clear filters')}</Button>
          )}
        </div>
      )}

      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {guides.map((guide) => (
          <li key={guide.id}>
            <Link to={`/guides/${guide.slug}`} className="flex h-full flex-col rounded-xl border border-border p-4 wrap-anywhere hover:border-primary hover:bg-surface">
              <div className="flex items-center justify-between gap-2 text-sm font-medium text-muted-foreground">
                <span>{t(groupLabels[guide.group])}</span>
                <ArrowUpRight size={18} aria-hidden="true" className="shrink-0 text-primary" />
              </div>
              <h2 lang={guideHtmlLang(guide.language)} className="mt-2 font-serif text-xl font-semibold">{guide.title}</h2>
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
