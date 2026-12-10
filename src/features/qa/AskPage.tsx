import { CheckCircle, PaperPlaneTilt, Sparkle } from '@phosphor-icons/react'
import { useT } from '../../lib/i18n'
import { cn } from 'cn'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useGrowGuide } from '../../api/growGuides'
import { ApiError, errorMessage } from '../../api/errors'
import { useCategories } from '../../api/categories'
import { useQuestion, useQuestionWrite, type Question } from '../../api/questions'
import { useAppBack } from '../../layout/AppBack'
import { includeSelectedTopic, TopicCatalogStatus, topicSelectionError } from '../topics/TopicCatalogStatus'
import { needsConfirmation } from '../../lib/auth'
import { askFromGuidePath, guideQuestionSeed, guideStepPath, readGuideQuestion, rememberGuideQuestionVerification } from '../../lib/guideQuestion'
import type { Schemas } from '../../api/types'
import { readQuestionDraft, splitAskDraft, writeQuestionDraft } from '../../lib/askDraft'
import { htmlToText, textToHtml } from '../../lib/html'
import { MAX_ADVISOR_QUESTION } from '../../api/ai'
import { useUserProfile } from '../../api/users'
import { FormError, useFormValidation } from '../../ui/FormValidation'
import { Button } from '../../ui/Button'
import { TextField } from '../../ui/TextField'
import { FormSkeleton } from '../../ui/LoadingSkeleton'
import { useSession } from '../auth/session'
import { NotFoundPage } from '../errors/NotFoundPage'
import { TagInput } from '../topics/TagInput'
import { GuideQuestionSource } from './GuideQuestionSource'
import { PhotoPicker } from './PhotoPicker'
import { QuestionEditor } from './QuestionEditor'
import { SimilarQuestions } from './SimilarQuestions'
import { TopicPicker } from './TopicPicker'
import { AskingWell } from './QuestionsPage'

/** `/questions/ask`, and `/questions/:questionId/edit` for the asker. */
export function AskPage() {
  const { questionId } = useParams()
  const [params] = useSearchParams()
  const guide = readGuideQuestion(params)
  return questionId ? <EditQuestion key={questionId} questionId={Number(questionId)} />
    : guide ? <GuideAsk key={`${guide.slug}/${guide.stepId}`} {...guide} /> : <QuestionForm />
}

interface GuidePrefill {
  slug: string
  stepId: number
  available: boolean
  seed?: ReturnType<typeof guideQuestionSeed>
  source?: Schemas['QuestionGuideSource']
}

function GuideAsk({ slug, stepId }: { slug: string; stepId: number }) {
  const t = useT()
  const query = useGrowGuide(slug, stepId)
  const guide = query.data
  if (!guide && query.isPending) {
    return <FormSkeleton label={t('Loading grow guide')} className="mx-auto max-w-(--container-feed) px-4 py-8 sm:px-6" />
  }
  if (!guide && query.isError && !(query.error instanceof ApiError && query.error.isNotFound)) {
    return (
      <div className="mx-auto max-w-(--container-feed) space-y-3 px-4 py-8 sm:px-6">
        <p role="alert">{t('Could not load the grow guide.')}</p>
        <Button variant="secondary" onClick={() => void query.refetch()}>{t('Retry')}</Button>
      </div>
    )
  }
  const step = guide?.steps.find((entry) => entry.id === stepId)
  const prefill: GuidePrefill = { slug, stepId, available: guide != null }
  if (guide && step) {
    prefill.seed = guideQuestionSeed(guide, step)
    prefill.source = { guideTitle: guide.guide.title, stepTitle: step.title, language: guide.guide.language, guideSlug: slug, stepId }
  }
  return <QuestionForm guide={prefill} />
}

function EditQuestion({ questionId }: { questionId: number }) {
  const t = useT()
  const { user } = useSession()
  const question = useQuestion(questionId)
  if (!Number.isFinite(questionId)) return <NotFoundPage />
  if (question.isPending) {
    return <FormSkeleton label={t('Loading question')} className="mx-auto max-w-(--container-feed) px-4 py-8 sm:px-6" />
  }
  if (question.isError && !(question.error instanceof ApiError && question.error.isNotFound)) {
    return (
      <p role="alert" className="mx-auto max-w-(--container-feed) px-4 py-24 text-muted-foreground sm:px-6">
        {errorMessage(question.error)}
      </p>
    )
  }
  // Someone else's question is "not found" here, as the backend would refuse the edit anyway.
  if (question.isError || question.data.userId !== user?.id) return <NotFoundPage />
  return <QuestionForm question={question.data} />
}

function QuestionForm({ question, guide }: { question?: Question; guide?: GuidePrefill }) {
  const t = useT()
  const navigate = useNavigate()
  const write = useQuestionWrite()
  const goBack = useAppBack()
  const { user } = useSession()
  const categories = useCategories()
  const draftKey = `agrotrends.question-draft.${user?.id ?? 'local'}.${guide ? `guide.${guide.slug}.${guide.stepId}` : (question?.questionId ?? 'new')}`
  const [params] = useSearchParams()
  const source = question || guide ? undefined : (params.get('q') || undefined)
  const [initial] = useState(() => {
    const seed = question ? null : guide?.seed ?? splitAskDraft(source ?? '')
    return {
      title: question?.title ?? seed?.title ?? '',
      details: textToHtml(question ? question.content : seed?.details),
      categoryId: question?.category?.id,
      categoryName: question?.category?.categoryName,
      tags: question?.tags ?? [],
      imageUrls: question?.imageUrls ?? [],
      place: question ? (question.agri?.region ?? '') : null,
      audience: 'public' as const,
      source,
    }
  })
  const [restored] = useState(() => {
    const draft = readQuestionDraft(draftKey)
    return draft && (!source || draft.source === source) ? draft : initial
  })
  const [categoryId, setCategoryId] = useState(restored.categoryId)
  const [categoryName, setCategoryName] = useState(restored.categoryName)
  const [tags, setTags] = useState(restored.tags)
  const [imageUrls, setImageUrls] = useState(restored.imageUrls)
  const [title, setTitle] = useState(restored.title)
  const [details, setDetails] = useState(restored.details)
  const { errors, setErrors, reportErrors, fieldId, summary } = useFormValidation<'title' | 'details' | 'topic'>()
  const profileLocation = useUserProfile(question ? 0 : (user?.id ?? 0)).data?.location ?? ''
  const [typedPlace, setPlace] = useState(restored.place)
  const place = typedPlace ?? profileLocation
  const [audience, setAudience] = useState<'public' | 'private'>(restored.audience)
  const topicOptions = includeSelectedTopic(categories, categoryId == null ? undefined : {
    id: categoryId, categoryName: categoryName || t('Selected topic'),
  })
  const saved = useRef(false)
  const previousDraft = useRef(restored)

  useEffect(() => {
    if (saved.current) return
    const draft = { title, details, categoryId, categoryName, tags, imageUrls, place: typedPlace, audience, source: restored.source }
    if (JSON.stringify(previousDraft.current) === JSON.stringify(draft)) return
    previousDraft.current = draft
    const remove = question && JSON.stringify(draft) === JSON.stringify(initial)
    writeQuestionDraft(draftKey, remove ? undefined : draft)
  }, [draftKey, initial, question, title, details, categoryId, categoryName, tags, imageUrls, typedPlace, audience, restored.source])

  const isPrivate = !question && audience === 'private'
  const guideSource = guide?.source ?? question?.guideSource
  const verificationPath = guide && askFromGuidePath(guide.slug, guide.stepId)
  const awaitingConfirmation = user && needsConfirmation(user)
  useEffect(() => {
    if (verificationPath && user?.id != null && awaitingConfirmation) {
      rememberGuideQuestionVerification(user.id, verificationPath)
    }
  }, [verificationPath, user?.id, awaitingConfirmation])
  const detailText = htmlToText(details)
  const hasDetails = Boolean(detailText) && (!guide?.seed || detailText !== htmlToText(textToHtml(guide.seed.details)))

  const form = useRef<HTMLFormElement>(null)
  // Ctrl/⌘+Enter posts from anywhere in the form, as answers do; never while a Bangla input method composes.
  useEffect(() => {
    const element = form.current
    if (!element) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Enter' && (event.ctrlKey || event.metaKey) && !event.isComposing) {
        event.preventDefault()
        element.requestSubmit()
      }
    }
    element.addEventListener('keydown', onKeyDown)
    return () => element.removeEventListener('keydown', onKeyDown)
  }, [])

  // What still stands between the asker and Post, in their words. The advisor needs only the question.
  const missing = (isPrivate ? [!title.trim() && !htmlToText(details) && t('your question')] : [!title.trim() && t('a title'), !hasDetails && t('details'), categoryId == null && t('a topic')]).filter(
    (item): item is string => Boolean(item),
  )

  function submit(event: FormEvent) {
    event.preventDefault()
    if (write.isPending) return
    if (isPrivate) {
      const text = [title.trim(), htmlToText(details).trim()].filter(Boolean).join('\n\n')
      if (!text) {
        reportErrors({ title: t('Write your question in a line.') })
        return
      }
      // The advisor opens with the question in its box; nothing is posted.
      navigate(`/advisor?q=${encodeURIComponent(text.slice(0, MAX_ADVISOR_QUESTION))}`)
      return
    }
    const topicError = topicSelectionError(categories, categoryId)
    const found = {
      title: title.trim() ? undefined : t('Write your question in a line.'),
      details: hasDetails ? undefined : t('Add what you have seen and tried.'),
      topic: topicError ? t(topicError) : undefined,
    }
    if (reportErrors(found) || categoryId == null) return
    // Only the place is asked; an edit keeps the question's other farming details by sending them back as they were.
    const region = place.trim()
    const agri = question
      ? region !== (question.agri?.region ?? '')
        ? { ...question.agri, region: region || undefined }
        : undefined
      : region
        ? { region }
        : undefined
    const fields = { title: title.trim(), content: details, categoryId, ...(agri ? { agri } : {}) }
    // On an edit, tags and photos left as they were are omitted: the backend keeps the old ones.
    const same = (a: string[], b: string[] = []) => a.length === b.length && a.every((value, i) => value === b[i])
    const extras = question
      ? { tags: same(tags, question.tags) ? undefined : tags, imageUrls: same(imageUrls, question.imageUrls) ? undefined : imageUrls }
      : { tags: tags.length ? tags : undefined, imageUrls: imageUrls.length ? imageUrls : undefined,
        guideStepId: guide?.source?.stepId ?? undefined }
    const request = { ...fields, ...extras }
    write.mutate(question ? { kind: 'update', request: { questionId: question.questionId ?? 0, ...request } } : { kind: 'create', request }, {
      // A new question gets an AI answer in the background; the question page waits for it (askedAt).
      onSuccess: (posted) => {
        saved.current = true
        writeQuestionDraft(draftKey)
        if (guide && user?.id != null) rememberGuideQuestionVerification(user.id)
        navigate(`/questions/${posted?.questionId ?? question?.questionId}`, { replace: true, state: question ? undefined : { askedAt: Date.now() } })
      },
    })
  }

  return (
    <section className="mx-auto max-w-(--container-page) px-4 pt-6 pb-8 sm:px-8 sm:pt-10 sm:pb-20">
      <title>{question ? t('Edit question – AgroTrends') : t('Ask a question – AgroTrends')}</title>
      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_18rem] lg:gap-14">
        <div className="max-w-(--container-feed) min-w-0">
          <h1 className="text-xl sm:text-2xl">{question ? t('Edit your question') : t('Ask a question')}</h1>
          <p className="mt-1.5 text-sm text-muted-foreground sm:text-base">{t('Say what you are working with, where, and what you have already tried. Specific questions get useful answers.')}</p>
          <form
            ref={form}
            onSubmit={submit}
            noValidate
            className="mt-8 flex flex-col gap-5"
          >
            {summary}
            {!question && <AudienceChoice value={audience} onChange={(next) => {
              setAudience(next)
              setErrors({})
              write.reset()
            }} />}
            {!isPrivate && (guideSource ? <GuideQuestionSource source={guideSource} /> : guide && (
              <output className="block rounded-lg bg-surface p-3 text-sm">
                {t('This guide step is no longer available.')} {' '}
                {guide.available && <Link to={guideStepPath(guide.slug)} className="font-medium text-primary underline">{t('Open current guide')}</Link>}
              </output>
            ))}
            <QuestionEditor
              detailsHint={guide?.seed ? t('Use these prompts to describe what happened. You can edit or replace them.') : undefined}
              titleId={fieldId('title')}
              detailsId={fieldId('details')}
              title={title}
              html={details}
              titleError={errors.title}
              detailsError={errors.details}
              onTitleChange={(value) => {
                setTitle(value)
                if (value.trim()) setErrors((current) => ({ ...current, title: undefined }))
              }}
              onHtmlChange={(value) => {
                setDetails(value)
                if (htmlToText(value)) setErrors((current) => ({ ...current, details: undefined, ...(isPrivate ? { title: undefined } : {}) }))
              }}
            />
            {!isPrivate && <PhotoPicker urls={imageUrls} onChange={setImageUrls} />}
            {!question && <SimilarQuestions title={title} />}
            <div hidden={isPrivate} className="flex flex-col gap-7 border-t border-border pt-7">
              <TopicPicker categories={topicOptions} loading={categories.isPending && topicOptions.length === 0} id={fieldId('topic')} value={categoryId} error={errors.topic} onChange={(value) => {
                setCategoryId(value)
                setCategoryName(topicOptions.find((topic) => topic.id === value)?.categoryName)
                setErrors((current) => ({ ...current, topic: undefined }))
              }} />
              <TopicCatalogStatus catalog={categories} />
              <TextField
                label={t('Where are you? (optional)')}
                hint={t('A district or upazila. Answers that fit your soil and weather depend on it.')}
                placeholder={t('Mymensingh')}
                autoComplete="address-level2"
                maxLength={60}
                value={place}
                onChange={(event) => setPlace(event.target.value)}
                className="max-w-sm"
              />
              <TagInput popular tags={tags} onChange={setTags} />
            </div>
            {/* The action and any server failure stay visible as the question grows. */}
            <div className="sticky bottom-0 z-10 -mx-4 mt-2 flex flex-col gap-3 border-t border-border bg-background/95 px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] backdrop-blur-sm sm:mx-0 sm:px-0">
              <FormError message={!isPrivate && write.isError ? errorMessage(write.error) : null} />
              <div className="flex items-center gap-3">
                <p className="mr-auto hidden min-w-0 text-sm text-muted-foreground sm:block" aria-live="polite">
                  {missing.length > 0 ? (
                    t('Still needed: {list}', { list: missing.join(', ') })
                  ) : (
                    <span className="inline-flex items-center gap-1.5 text-foreground">
                      <CheckCircle size={16} weight="fill" className="text-primary" aria-hidden="true" />
                      {question ? t('Ready to save') : isPrivate ? t('Ready to ask') : t('Ready to post')}
                      <kbd className="ml-1 rounded-md border border-border-strong px-1.5 font-sans text-xs text-muted-foreground">{t('Ctrl + Enter')}</kbd>
                    </span>
                  )}
                </p>
                <Button variant="quiet" className="ml-auto sm:ml-0" onClick={() => goBack()}>
                  {t('Cancel')}
                </Button>
                <Button type="submit" loading={write.isPending} pendingLabel={question ? t('Saving question…') : isPrivate ? t('Sending question…') : t('Posting question…')} className="min-w-36 flex-1 sm:flex-none">
                  {isPrivate ? <Sparkle size={18} weight="fill" aria-hidden="true" /> : <PaperPlaneTilt size={18} weight="fill" aria-hidden="true" />}
                  {question ? t('Save question') : isPrivate ? t('Ask the AI privately') : t('Post question')}
                </Button>
              </div>
            </div>
          </form>
        </div>
        <aside className="hidden pt-2 lg:block">
          <div className="sticky top-24 rounded-xl bg-surface p-5">
            <AskingWell className="" />
          </div>
        </aside>
      </div>
    </section>
  )
}

/** Who answers, chosen before writing: two radio cards saying what each way means, so nothing private goes public. */
function AudienceChoice({ value, onChange }: { value: 'public' | 'private'; onChange: (value: 'public' | 'private') => void }) {
  const t = useT()
  const options = [
    { value: 'public' as const, title: t('Everyone, in public'), text: t('The AI answers in seconds, then farmers and agronomists. A verified expert checks the AI answer.') },
    { value: 'private' as const, title: t('Only the AI, privately'), text: t('Only you see it. An answer in seconds with sources; no expert checks it.') },
  ]
  return (
    <fieldset className="min-w-0">
      <legend className="mb-2 text-sm font-semibold">{t('Who should answer?')}</legend>
      <div className="grid gap-2 sm:grid-cols-2">
        {options.map((option) => (
          <div
            key={option.value}
            className={cn(
              'relative flex items-start gap-3 rounded-xl border p-4 transition-colors duration-150 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary',
              value === option.value ? 'border-primary bg-secondary' : 'border-border hover:border-border-strong',
            )}
          >
            <input
              id={`audience-${option.value}`}
              type="radio"
              name="audience"
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
              aria-describedby={`audience-${option.value}-text`}
              className="mt-1 size-4 shrink-0 accent-(--color-primary) focus-visible:outline-none"
            />
            <div>
              {/* The label covers the card, so the whole card picks the option. */}
              <label htmlFor={`audience-${option.value}`} className="block cursor-pointer text-sm font-semibold after:absolute after:inset-0 after:rounded-xl">
                {option.title}
              </label>
              <p id={`audience-${option.value}-text`} className="mt-0.5 text-sm text-muted-foreground">
                {option.text}
              </p>
            </div>
          </div>
        ))}
      </div>
    </fieldset>
  )
}
