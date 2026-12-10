import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  useDeleteGrowGuide, useGuideEditorialAction, useLoadEditorRevision, useStaffGrowGuide, useStaffGrowGuides,
  type GuideDraft, type GuideFields, type GuideKind, type StaffGuide,
} from '../../api/growGuides'
import {
  AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter,
  AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { errorMessage } from '../../api/errors'
import { useT } from '../../lib/i18n'
import { Button, ButtonLink, buttonClass } from '../../ui/Button'
import { RowsSkeleton } from '../../ui/LoadingSkeleton'
import { TextArea } from '../../ui/TextArea'
import { TextField } from '../../ui/TextField'
import { AdminPage } from '../admin/AdminPage'
import { GuideContent, GuideLoadError } from './GuideContent'
import { groupLabels, groupsByKind, kindLabels, setupLabels } from './guideLabels'

const blank: GuideDraft = {
  fields: { language: 'BN', kind: 'PLANT', group: 'VEGETABLE', title: '', summary: '',
    aliases: [], setups: [], materials: [], care: [], links: [], sources: [] },
  steps: [{ title: '', body: '' }],
}

const guideInput = 'mt-1 block min-h-11 w-full rounded-xl border border-border bg-background px-3'

export function AdminGrowGuidesPage() {
  const { id } = useParams()
  return (
    <AdminPage title="Grow guides" back={id ? { to: '/admin/grow-guides', label: 'Grow guides' } : undefined}>
      {id ? <EditorialPage id={id} /> : <EditorialList />}
    </AdminPage>
  )
}

function EditorialList() {
  const t = useT('bn')
  const query = useStaffGrowGuides()
  return (
    <div className="mt-5 space-y-3">
      {query.isPending && <RowsSkeleton label={t('Loading grow guides')} />}
      {query.isError && <GuideLoadError message={errorMessage(query.error)} retry={query.refetch} />}
      {query.data && <ButtonLink to="/admin/grow-guides/new">{t('New guide')}</ButtonLink>}
      <ul className="space-y-2">
        {query.data?.pages.flatMap(({ content }) => content).map((guide) => (
          <li key={guide.id}>
            <Link to={`/admin/grow-guides/${guide.id}`} className="block rounded-xl border border-border p-4 hover:bg-surface">
              <span className="block font-medium">{guide.title}</span>
              <span className="text-sm text-muted-foreground">{guide.publishedRevisionId ? t('Published') : t('Unpublished')}
                {guide.hasDraft && ` · ${t('Draft')}`}</span>
            </Link>
          </li>
        ))}
      </ul>
      {query.hasNextPage && <Button loading={query.isFetchingNextPage} onClick={() => void query.fetchNextPage()}>{t('Load more')}</Button>}
    </div>
  )
}

function EditorialPage({ id }: { id: string }) {
  const t = useT('bn')
  const query = useStaffGrowGuide(id)
  if (id === 'new') return <Editor key={id} />
  if (query.isError) return <GuideLoadError message={errorMessage(query.error)} retry={query.refetch} />
  if (!query.data) return <RowsSkeleton label={t('Loading grow guide')} />
  const guide = query.data
  return <Editor key={`${guide.id}:${guide.draftVersion}:${guide.publishedRevisionId}`} guide={guide} />
}

function DeleteGuide({ id, disabled }: { id: string; disabled: boolean }) {
  const t = useT('bn')
  const navigate = useNavigate()
  const remove = useDeleteGrowGuide(id)
  const [open, setOpen] = useState(false)

  return (
    <AlertDialog open={open} onOpenChange={(next) => {
      if (!remove.isPending) {
        setOpen(next)
        if (!next) remove.reset()
      }
    }}>
      <AlertDialogTrigger className={buttonClass('danger')} disabled={disabled}>
        {t('Delete guide')}
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t('Delete this guide?')}</AlertDialogTitle>
          <AlertDialogDescription>
            {t('The guide will disappear from the catalog and dashboard. Readers can still open their saved checklists.')}
          </AlertDialogDescription>
        </AlertDialogHeader>
        {remove.isError && <GuideLoadError message={errorMessage(remove.error)} />}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={remove.isPending}>{t('Cancel')}</AlertDialogCancel>
          <Button variant="danger" loading={remove.isPending} onClick={() => remove.mutate(undefined, {
            onSuccess: () => navigate('/admin/grow-guides', { replace: true }),
          })}>{t('Delete guide')}</Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

function Editor({ guide }: { guide?: StaffGuide }) {
  const t = useT('bn')
  const navigate = useNavigate()
  const action = useGuideEditorialAction(String(guide?.id ?? ''))
  const load = useLoadEditorRevision(String(guide?.id ?? ''))
  const [draft, setDraft] = useState(guide?.draft ?? blank)
  const [slug, setSlug] = useState(guide?.slug ?? '')
  const [preview, setPreview] = useState(false)
  const [dirty, setDirty] = useState(false)
  const [safetyAction, setSafetyAction] = useState<'unpublish' | number>()
  const [message, setMessage] = useState('')
  const fields = draft.fields
  const publishedRevisionId = guide?.publishedRevisionId

  function edit(next: GuideDraft) {
    setDraft(next)
    setDirty(true)
    setMessage('')
  }

  function update(change: Partial<GuideFields>) {
    edit({ ...draft, fields: { ...fields, ...change } })
  }

  function updateStep(index: number, change: Partial<GuideDraft['steps'][number]>) {
    edit({ ...draft, steps: draft.steps.map((step, i) => i === index ? { ...step, ...change } : step) })
  }

  function save() {
    const clean = {
      ...draft,
      steps: draft.steps.map(({ details, ...step }) => ({
        ...step,
        details: details && {
          image: details.image && { ...details.image, creditUrl: details.image.creditUrl?.trim() || undefined },
          questionTitle: details.questionTitle?.trim() || undefined,
          questionPrompts: details.questionPrompts && cleanLines(details.questionPrompts),
        },
      })),
      fields: { ...fields, title: fields.title.trim(), summary: fields.summary.trim(),
        aliases: cleanLines(fields.aliases), materials: cleanLines(fields.materials), care: cleanLines(fields.care),
        links: fields.links.filter(({ label, url }) => label || url),
        sources: fields.sources.filter(({ label, url }) => label || url) },
    }
    action.mutate(guide ? { kind: 'save', draft: clean, draftVersion: guide.draftVersion } : { kind: 'create', slug, draft: clean }, {
      onSuccess: (saved) => {
        if (!guide) navigate(`/admin/grow-guides/${saved.id}`, { replace: true })
        setMessage(t('Guide draft saved.'))
      },
    })
  }

  function move(index: number, direction: -1 | 1) {
    const steps = [...draft.steps]
    const neighbor = index + direction
    const step = steps[index]
    steps[index] = steps[neighbor]
    steps[neighbor] = step
    edit({ ...draft, steps })
  }

  const optionalFields = [
    { key: 'light', label: 'Sunlight' }, { key: 'season', label: 'Growing season' },
    { key: 'experience', label: 'Experience' }, { key: 'harvest', label: 'Harvest' },
    { key: 'flowering', label: 'Flowering' }, { key: 'reviewNote', label: 'Review note (only if reviewed)' },
  ] as const

  return (
    <div className="mt-5 max-w-3xl space-y-5">
      {guide && (
        <div className="space-y-2 rounded-xl border border-border p-4">
          <p>{guide.publishedRevisionId ? t('Published') : t('Unpublished')}{guide.draft && ` · ${t('Draft')}`}</p>
          <div className="flex flex-wrap gap-2">
            {publishedRevisionId != null && <>
              <ButtonLink to={`/guides/${guide.slug}`} variant="secondary">{t('Open public guide')}</ButtonLink>
              {!guide.draft && <Button variant="secondary" disabled={load.isPending || dirty || action.isPending}
                onClick={() => load.mutate(publishedRevisionId, { onSuccess: edit })}>{t('Edit published guide')}</Button>}
              <Button variant="secondary" disabled={action.isPending} onClick={() => setSafetyAction('unpublish')}>{t('Unpublish')}</Button>
            </>}
            <DeleteGuide id={String(guide.id)} disabled={action.isPending} />
          </div>
          {guide.revisions.length > 0 && (
            <details>
              <summary className="min-h-11 cursor-pointer py-2 font-medium">{t('Revision history')}</summary>
              <ul className="space-y-2">
                {guide.revisions.map((revision) => (
                  <li key={revision.id} className="flex flex-wrap items-center gap-2 border-t border-border pt-2">
                    <span className="flex-1">{t('Version {version}', { version: revision.version })} · {revision.title}
                      {revision.withdrawn && ` · ${t('Withdrawn')}`}</span>
                    <Button variant="secondary" disabled={load.isPending || dirty || Boolean(guide.draft)}
                      onClick={() => load.mutate(revision.id, { onSuccess: edit })}>{t('Use as new draft')}</Button>
                    {!revision.withdrawn && <Button variant="secondary" disabled={action.isPending}
                      onClick={() => setSafetyAction(revision.id)}>{t('Withdraw revision')}</Button>}
                  </li>
                ))}
              </ul>
            </details>
          )}
          {safetyAction != null && (
            <div className="rounded-xl bg-surface p-3">
              <p>{safetyAction === 'unpublish' ? t('Remove this guide from public browsing?') : t('Block this revision in both guest and account plans?')}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <Button variant="danger" loading={action.isPending} onClick={() => {
                  action.mutate(safetyAction === 'unpublish' ? { kind: 'unpublish' } : { kind: 'withdraw', revisionId: safetyAction },
                    { onSuccess: () => setSafetyAction(undefined) })
                }}>{t('Confirm')}</Button>
                <Button variant="secondary" onClick={() => setSafetyAction(undefined)}>{t('Cancel')}</Button>
              </div>
            </div>
          )}
        </div>
      )}

      {action.isError && <GuideLoadError message={errorMessage(action.error)} />}
      {load.isError && <GuideLoadError message={errorMessage(load.error)} />}
      {message && <output>{message}</output>}
      <Button variant="secondary" onClick={() => setPreview(!preview)}>{preview ? t('Edit draft') : t('Preview draft')}</Button>

      {preview ? (
        <section aria-label={t('Draft preview')}>
          <p className="mb-3 text-sm text-muted-foreground">{t('Draft preview')}</p>
          <GuideContent content={fields} steps={draft.steps.map((step, index) => ({ ...step, id: index + 1 }))} />
          {guide?.draft && !dirty && (
            <Button className="mt-5" loading={action.isPending}
              onClick={() => action.mutate({ kind: 'publish', draftVersion: guide.draftVersion })}>{t('Publish guide')}</Button>
          )}
        </section>
      ) : (
        <form className="space-y-4" onSubmit={(event) => { event.preventDefault(); save() }}>
          <fieldset disabled={action.isPending} className="space-y-4">
            <TextField label={t('Public slug')} value={slug} required maxLength={100} readOnly={Boolean(guide)}
              pattern="[a-z0-9]+(-[a-z0-9]+)*" onChange={(event) => setSlug(event.target.value)} />
            <TextField label={t('Guide title')} required maxLength={120} value={fields.title}
              onChange={(event) => update({ title: event.target.value })} />
            <TextArea label={t('Short summary')} required maxLength={500} value={fields.summary}
              onChange={(event) => update({ summary: event.target.value })} />
            <div className="grid gap-3 sm:grid-cols-3">
              <label>{t('Language')}
                <select className={guideInput} value={fields.language} onChange={(event) => update({ language: event.target.value as GuideFields['language'] })}>
                  <option value="BN">বাংলা</option><option value="EN">English</option>
                </select>
              </label>
              <label>{t('Guide type')}
                <select className={guideInput} value={fields.kind} onChange={(event) => {
                  const kind = event.target.value as GuideKind
                  update({ kind, group: groupsByKind[kind][0] })
                }}>
                  {Object.entries(kindLabels).map(([kind, label]) => <option key={kind} value={kind}>{t(label)}</option>)}
                </select>
              </label>
              <label>{t('Guide group')}
                <select className={guideInput} value={fields.group}
                  onChange={(event) => update({ group: event.target.value as GuideFields['group'] })}>
                  {groupsByKind[fields.kind].map((group) => <option key={group} value={group}>{t(groupLabels[group])}</option>)}
                </select>
              </label>
            </div>
            <fieldset className="space-y-1">
              <legend className="font-medium">{t('Suitable spaces')}</legend>
              {Object.entries(setupLabels).map(([value, label]) => {
                const setup = value as GuideFields['setups'][number]
                return <label className="flex min-h-11 items-center gap-2" key={setup}>
                  <input type="checkbox" checked={fields.setups.includes(setup)} onChange={(event) =>
                    update({ setups: event.target.checked ? [...fields.setups, setup] : fields.setups.filter((item) => item !== setup) })} />
                  {t(label)}
                </label>
              })}
            </fieldset>
            <TextArea label={t('Name aliases, one per line')} value={fields.aliases.join('\n')}
              onChange={(event) => update({ aliases: event.target.value.split('\n') })} />
            <TextArea label={t('Overview')} maxLength={3000} value={fields.overview ?? ''}
              onChange={(event) => update({ overview: event.target.value })} />
            <TextArea label={t('Materials, one per line')} value={fields.materials.join('\n')}
              onChange={(event) => update({ materials: event.target.value.split('\n') })} />
            <TextArea label={t('Care notes, one per line')} value={fields.care.join('\n')}
              onChange={(event) => update({ care: event.target.value.split('\n') })} />
            <details className="rounded-xl border border-border p-4">
              <summary className="min-h-11 cursor-pointer py-2 font-medium">{t('Optional guide details')}</summary>
              <div className="space-y-3">
                {optionalFields.map(({ key, label }) => (
                  <TextField key={key} label={t(label)} maxLength={key === 'reviewNote' ? 500 : key === 'harvest' || key === 'flowering' ? 300 : 200}
                    value={fields[key] ?? ''} onChange={(event) => update({ [key]: event.target.value })} />
                ))}
                <LinkFields title={t('Related links')} links={fields.links} change={(links) => update({ links })} />
                <LinkFields title={t('Sources')} links={fields.sources} change={(sources) => update({ sources })} />
              </div>
            </details>
            <fieldset className="space-y-3">
              <legend className="mb-2 font-medium">{t('Growing checklist')}</legend>
              {draft.steps.map((step, index) => (
                <fieldset key={index} className="space-y-2 rounded-xl border border-border p-3">
                  <legend>{t('Step {number}', { number: index + 1 })}</legend>
                  <TextField label={t('Step title')} value={step.title} required maxLength={180}
                    onChange={(event) => updateStep(index, { title: event.target.value })} />
                  <TextArea label={t('Step instructions')} value={step.body} required maxLength={3000}
                    onChange={(event) => updateStep(index, { body: event.target.value })} />
                  <StepDetails value={step.details} onChange={(details) => updateStep(index, { details })} />
                  <div className="flex flex-wrap gap-2">
                    <Button variant="secondary" disabled={index === 0} onClick={() => move(index, -1)}>{t('Move up')}</Button>
                    <Button variant="secondary" disabled={index === draft.steps.length - 1} onClick={() => move(index, 1)}>{t('Move down')}</Button>
                    <Button variant="secondary" disabled={draft.steps.length === 1}
                      onClick={() => edit({ ...draft, steps: draft.steps.filter((_, i) => i !== index) })}>{t('Remove step')}</Button>
                  </div>
                </fieldset>
              ))}
              <Button variant="secondary" disabled={draft.steps.length >= 50}
                onClick={() => edit({ ...draft, steps: [...draft.steps, { title: '', body: '' }] })}>{t('Add step')}</Button>
            </fieldset>
          </fieldset>
          <Button type="submit" loading={action.isPending}>{t('Save draft')}</Button>
        </form>
      )}
    </div>
  )
}

type Details = NonNullable<GuideDraft['steps'][number]['details']>

function StepDetails({ value, onChange }: { value?: Details; onChange: (details: Details) => void }) {
  const t = useT('bn')
  const image = value?.image ?? { src: '', alt: '', caption: '', credit: '', creditUrl: '' }
  const properties = [
    { key: 'src', label: 'Step image URL', max: 1000 },
    { key: 'alt', label: 'Step image alternative text', max: 250 },
    { key: 'caption', label: 'Step image caption', max: 300 },
    { key: 'credit', label: 'Step image credit', max: 200 },
    { key: 'creditUrl', label: 'Step image credit URL', max: 1000 },
  ] as const

  return (
    <details className="rounded-lg bg-surface px-3 pb-2">
      <summary className="min-h-11 cursor-pointer py-2 font-medium">{t('Step image and community prompts')}</summary>
      <div className="space-y-3">
        {properties.map(({ key, label, max }) => (
          <TextField label={t(label)} key={key} value={image[key] ?? ''} maxLength={max}
            onChange={(event) => {
              const next = { ...image, [key]: event.target.value }
              onChange({ ...value, image: Object.values(next).some(Boolean) ? next : undefined })
            }} />
        ))}
        <TextField label={t('Suggested question title')} value={value?.questionTitle ?? ''} maxLength={200}
          onChange={(event) => onChange({ ...value, questionTitle: event.target.value })} />
        <TextArea label={t('Question prompts, one per line')} value={value?.questionPrompts?.join('\n') ?? ''}
          rows={3} onChange={(event) => onChange({ ...value, questionPrompts: event.target.value.split('\n') })} />
      </div>
    </details>
  )
}

function cleanLines(lines: string[]) {
  return lines.map((line) => line.trim()).filter(Boolean)
}

function LinkFields({ title, links, change }: {
  title: string; links: GuideFields['links']; change: (links: GuideFields['links']) => void
}) {
  const t = useT('bn')
  return (
    <fieldset className="space-y-2">
      <legend className="font-medium">{title}</legend>
      {links.map((link, index) => (
        <div key={index} className="space-y-1">
          <TextField label={t('Link label')} maxLength={200} value={link.label}
            onChange={(event) => change(links.map((item, i) => i === index ? { ...item, label: event.target.value } : item))} />
          <TextField label={t('Link URL')} type="url" maxLength={1000} value={link.url}
            onChange={(event) => change(links.map((item, i) => i === index ? { ...item, url: event.target.value } : item))} />
          <Button variant="secondary" onClick={() => change(links.filter((_, i) => i !== index))}>{t('Remove link')}</Button>
        </div>
      ))}
      <Button variant="secondary" disabled={links.length >= 12} onClick={() => change([...links, { label: '', url: '' }])}>{t('Add link')}</Button>
    </fieldset>
  )
}
