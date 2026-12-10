import { ArrowLeft } from '@phosphor-icons/react'
import { useEffect, type ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'
import type { GuideFields, GuideStep } from '../../api/growGuides'
import { askFromGuidePath } from '../../lib/guideQuestion'
import { formatNumber, useLang, useT } from '../../lib/i18n'
import { Button, ButtonLink } from '../../ui/Button'
import { guideHtmlLang, setupLabels } from './guideLabels'

export function GuideBack({ to, label }: { to: string; label: string }) {
  return (
    <Link to={to} className="mb-5 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-primary hover:underline">
      <ArrowLeft size={16} aria-hidden="true" />
      {label}
    </Link>
  )
}

export function GuideLoadError({ message, retry }: { message: string; retry?: () => unknown }) {
  const t = useT('bn')
  return (
    <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl bg-surface p-4">
      <p role="alert" className="text-sm">{message}</p>
      {retry && <Button size="sm" variant="secondary" onClick={() => void retry()}>{t('Retry')}</Button>}
    </div>
  )
}

export function GuideContent({ content, steps, action, slug }: {
  content: GuideFields; steps: GuideStep[]; action?: ReactNode; slug?: string
}) {
  const t = useT('bn')
  const lang = guideHtmlLang(content.language)
  const conditions = [
    { label: t('Suitable spaces'), value: content.setups.map((setup) => t(setupLabels[setup])).join(', '), localized: true },
    { label: t('Sunlight'), value: content.light },
    { label: t('Growing season'), value: content.season },
    { label: t('Experience'), value: content.experience },
    { label: t('Harvest'), value: content.harvest },
    { label: t('Flowering'), value: content.flowering },
  ].filter(({ value }) => value)
  return (
    <>
      <header lang={lang}>
        <h1 className="font-serif text-4xl font-semibold tracking-tight sm:text-5xl">{content.title}</h1>
        <p className="mt-3 text-lg text-muted-foreground">{content.summary}</p>
      </header>
      {action}
      {content.overview && <p lang={lang} className="mt-5 leading-relaxed">{content.overview}</p>}
      {conditions.length > 0 && (
        <section className="mt-7">
          <h2 className="font-serif text-2xl font-semibold">{t('Growing conditions')}</h2>
          <dl className="mt-3 grid gap-4 rounded-xl bg-surface p-5 sm:grid-cols-2">
            {conditions.map(({ label, value, localized }) => (
              <div key={label}>
                <dt className="text-sm font-semibold">{label}</dt>
                <dd lang={localized ? undefined : lang} className="mt-0.5 text-sm text-muted-foreground">{value}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}
      <GuideNotes title={t('What you need')} items={content.materials} lang={lang} />
      <GrowingSteps steps={steps} lang={lang} slug={slug} />
      <GuideNotes title={t('Care notes')} items={content.care} lang={lang} />
      <GuideLinks title={t('Related links')} items={content.links} lang={lang} />
      <GuideLinks title={t('Sources')} items={content.sources} lang={lang} />
      {content.reviewNote && <p lang={lang} className="mt-7 rounded-xl bg-surface p-4 text-sm">{content.reviewNote}</p>}
    </>
  )
}

function GuideNotes({ title, items, lang }: { title: string; items: string[]; lang: string }) {
  if (!items.length) return null
  return (
    <section className="mt-7">
      <h2 className="font-serif text-2xl font-semibold">{title}</h2>
      <ul lang={lang} className="mt-2 list-disc space-y-1 pl-5">
        {items.map((item, index) => <li key={index}>{item}</li>)}
      </ul>
    </section>
  )
}

function GuideLinks({ title, items, lang }: { title: string; items: GuideFields['links']; lang: string }) {
  const links = items.filter(({ url }) => /^https?:\/\//i.test(url))
  if (!links.length) return null
  return (
    <section className="mt-7">
      <h2 className="font-serif text-2xl font-semibold">{title}</h2>
      <ul lang={lang} className="mt-2 list-disc space-y-1 pl-5">
        {links.map(({ label, url }, index) => <li key={index}><a href={url} className="text-primary underline">{label}</a></li>)}
      </ul>
    </section>
  )
}

interface Progress {
  completed: number[]
  saving: boolean
  onChange: (step: number, completed: boolean) => void
}

export function GrowingSteps({ steps, progress, lang, slug }: {
  steps: GuideStep[]; progress?: Progress; lang: string; slug?: string
}) {
  const t = useT('bn')
  const { hash } = useLocation()
  const selected = steps.find(({ id }) => hash === `#guide-step-${id}`)?.id
  const next = progress && steps.find((step) => !progress.completed.includes(step.id))
  const openStep = selected ?? (progress ? next?.id : steps[0]?.id)

  useEffect(() => {
    if (!selected) return
    const target = document.getElementById(`guide-step-${selected}`)
    const details = target?.querySelector('details')
    if (details) {
      details.open = true
      details.querySelector('summary')?.focus({ preventScroll: true })
    }
    target?.scrollIntoView?.({ block: 'start' })
  }, [selected])

  return (
    <section className="mt-7">
      <h2 className="mb-3 font-serif text-2xl font-semibold">{t(progress ? 'Growing checklist' : 'Growing steps')}</h2>
      {progress && (
        <p className="mb-3 rounded-xl bg-surface p-3 text-sm">
          {next ? (
            <a href={`#guide-step-${next.id}`} className="font-medium text-primary underline">
              {t('Next step')} · <span lang={lang}>{next.title}</span>
            </a>
          ) : t('All steps complete')}
        </p>
      )}
      <ol className="space-y-2">
        {steps.map(({ id, title, body, details }) => (
          <li key={id} id={`guide-step-${id}`} className="flex min-w-0 scroll-mt-24 items-start gap-3 rounded-xl border border-border p-3">
            {progress && (
              <label className="grid min-h-11 min-w-11 shrink-0 cursor-pointer place-items-center rounded-full bg-surface">
                <input
                  type="checkbox"
                  aria-label={title}
                  lang={lang}
                  checked={progress.completed.includes(id)}
                  disabled={progress.saving}
                  onChange={(event) => progress.onChange(id, event.target.checked)}
                  className="size-5 accent-primary"
                />
              </label>
            )}
            <details className="min-w-0 flex-1" open={id === openStep || undefined}>
              <summary className="min-h-11 cursor-pointer rounded-md py-2 font-medium">
                <span lang={lang}>{title}</span>
              </summary>
              <div lang={lang} className="space-y-3 pb-2 text-sm leading-relaxed text-muted-foreground">
                {details?.image && <StepImage image={details.image} />}
                {body.split(/\n\s*\n/).map((paragraph, index) => (
                  <p key={index} className="whitespace-pre-line">{paragraph}</p>
                ))}
              </div>
              {slug && <ButtonLink to={askFromGuidePath(slug, id)} size="sm" variant="secondary" className="mb-2 mt-2">
                {t('Ask the community')}
              </ButtonLink>}
            </details>
          </li>
        ))}
      </ol>
    </section>
  )
}

function StepImage({ image }: { image: NonNullable<NonNullable<GuideStep['details']>['image']> }) {
  if (!/^https:\/\/[^\s]+$/i.test(image.src) && !/^\/guide-media\/[a-z0-9/-]+\.(webp|png|jpg)$/i.test(image.src)) return null
  return (
    <figure className="overflow-hidden rounded-lg bg-surface">
      <img src={image.src} alt={image.alt} loading="lazy" decoding="async" referrerPolicy="no-referrer"
        className="aspect-video w-full object-contain" />
      <figcaption className="px-3 py-2 text-sm">
        {image.caption}{' · '}
        {image.creditUrl && /^https:\/\/[^\s]+$/i.test(image.creditUrl)
          ? <a href={image.creditUrl} className="text-primary underline">{image.credit}</a> : image.credit}
      </figcaption>
    </figure>
  )
}

export function PlanProgress({ completed, total }: { completed: number; total: number }) {
  const t = useT('bn')
  const numberLang = useLang('bn')
  const label = t('{completed} of {total} steps complete', {
    completed: formatNumber(completed, numberLang), total: formatNumber(total, numberLang),
  })
  return (
    <div className="space-y-2">
      <p className="text-sm font-medium text-muted-foreground">{label}</p>
      <progress
        className="block h-2 w-full overflow-hidden rounded-full bg-secondary [&::-moz-progress-bar]:bg-primary [&::-webkit-progress-bar]:bg-secondary [&::-webkit-progress-value]:bg-primary"
        aria-label={label}
        max={total || 1}
        value={completed}
      />
    </div>
  )
}
