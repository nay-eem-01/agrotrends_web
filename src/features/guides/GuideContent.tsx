import { ArrowLeft, CalendarBlank, Drop, PottedPlant, Sun } from '@phosphor-icons/react'
import { Link } from 'react-router-dom'
import type { GuideDetail } from '../../api/growGuides'
import { useLang, useT } from '../../lib/i18n'
import { Button } from '../../ui/Button'

export function GuideBack({ to, label }: { to: string; label: string }) {
  return (
    <Link to={to} className="mb-5 inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-primary hover:underline">
      <ArrowLeft size={16} aria-hidden="true" />
      {label}
    </Link>
  )
}

export function GuideLoadError({ message, retry }: { message: string; retry?: () => unknown }) {
  const t = useT()
  return (
    <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl bg-surface p-4">
      <p role="alert" className="text-sm">{message}</p>
      {retry && <Button size="sm" variant="secondary" onClick={() => void retry()}>{t('Retry')}</Button>}
    </div>
  )
}

export function GrowingConditions({ content }: { content: GuideDetail['content'] }) {
  const t = useT()
  const conditions = [
    { icon: Sun, label: t('Sunlight'), value: content.sunlight },
    { icon: PottedPlant, label: t('Container'), value: content.container },
    { icon: Drop, label: t('Watering'), value: content.watering },
    { icon: CalendarBlank, label: t('Growing season'), value: content.season },
  ]
  return (
    <section className="mt-8">
      <h2 className="mb-3 font-serif text-2xl font-semibold">{t('Growing conditions')}</h2>
      <dl className="grid gap-4 rounded-xl bg-surface p-5 sm:grid-cols-2">
        {conditions.map(({ icon: Icon, label, value }) => (
          <div key={label} className="flex gap-3">
            <Icon size={22} aria-hidden="true" className="shrink-0 text-primary" />
            <div>
              <dt className="text-sm font-semibold">{label}</dt>
              <dd lang="en" className="mt-0.5 text-sm text-muted-foreground">{value}</dd>
            </div>
          </div>
        ))}
      </dl>
    </section>
  )
}

interface Progress {
  completed: number[]
  saving: boolean
  onChange: (step: number, completed: boolean) => void
}

export function GrowingSteps({ steps, progress }: { steps: GuideDetail['content']['steps']; progress?: Progress }) {
  const t = useT()
  return (
    <section className="mt-8">
      <h2 className="mb-3 font-serif text-2xl font-semibold">{t('Growing checklist')}</h2>
      <ol className="space-y-2">
        {steps.map(({ title, body }, index) => {
          const step = index + 1
          return (
            <li key={step} className="flex min-w-0 items-start gap-3 rounded-xl border border-border p-3">
              {progress && (
                <label className="grid min-h-10 min-w-10 shrink-0 cursor-pointer place-items-center rounded-full bg-surface">
                  <input
                    type="checkbox"
                    aria-label={title}
                    lang="en"
                    checked={progress.completed.includes(step)}
                    disabled={progress.saving}
                    onChange={(event) => progress.onChange(step, event.target.checked)}
                    className="size-5 accent-primary"
                  />
                </label>
              )}
              <details className="min-w-0 flex-1">
                <summary className="min-h-10 cursor-pointer rounded-md py-2 font-medium">
                  <span lang="en">{title}</span>
                </summary>
                <p lang="en" className="pb-2 text-sm leading-relaxed text-muted-foreground">{body}</p>
              </details>
            </li>
          )
        })}
      </ol>
    </section>
  )
}

export function PlanProgress({ completed, total }: { completed: number; total: number }) {
  const lang = useLang()
  const format = new Intl.NumberFormat(lang === 'bn' ? 'bn-BD' : 'en')
  const label = lang === 'bn'
    ? `${format.format(total)} ধাপের মধ্যে ${format.format(completed)}টি সম্পন্ন`
    : `${completed} of ${total} steps complete`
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
