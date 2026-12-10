import { formatNumber, useT } from '../../lib/i18n'
import { useState } from 'react'
import { ArrowLeft, ChatCircleText, CheckCircle, Sparkle } from '@phosphor-icons/react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { ApiError, errorMessage } from '../../api/errors'
import { useAiAnswer } from '../../api/aiAnswer'
import { useAnswers } from '../../api/answers'
import { useQuestion, useQuestionWrite, type Question } from '../../api/questions'
import { filterPath, SEASON_LABELS, SOIL_LABELS } from '../../lib/agri'
import { storyDate } from '../../lib/dates'
import { Button, buttonClass } from '../../ui/Button'
import { Chip } from '../../ui/Chip'
import { ImageViewer } from '../../ui/ImageViewer'
import { GuideQuestionSource } from './GuideQuestionSource'
import { TagList } from '../../ui/TagList'
import { SafeHtml } from '../../ui/SafeHtml'
import { useSession } from '../auth/session'
import { NotFoundPage } from '../errors/NotFoundPage'
import { useMyVotes } from '../../api/votes'
import { useUserSettings } from '../../api/settings'
import { Answers } from './Answers'
import { QuestionSkeleton, questionLayout } from './QuestionSkeleton'
import { PostMenu } from '../threads/PostMenu'
import { AiAnswerCard } from './AiAnswerCard'
import { AuthorLine } from './AuthorLine'
import { VoteControl } from './VoteControl'
import { ShareButton } from '../share/ShareButton'

export function QuestionPage() {
  const t = useT()
  const questionId = Number(useParams().questionId)
  const question = useQuestion(questionId)
  // The answers, the AI answer and the reader's votes need only the id, so they load beside the question instead of
  // after it; the views below read the same cache entries.
  const valid = Number.isFinite(questionId)
  const { status } = useSession()
  const askedAt = (useLocation().state as { askedAt?: number } | null)?.askedAt
  useAnswers(questionId, valid)
  useAiAnswer(questionId, askedAt, valid)
  useMyVotes(questionId, valid && status === 'signed-in')

  if (!valid) return <NotFoundPage />
  if (question.isPending) {
    return <QuestionSkeleton label={t('Loading question')} />
  }
  if (question.isError) {
    if (question.error instanceof ApiError && question.error.isNotFound) return <NotFoundPage />
    return (
      <p role="alert" className="mx-auto max-w-(--container-feed) px-4 py-24 text-muted-foreground sm:px-6">
        {errorMessage(question.error)}
      </p>
    )
  }
  return <QuestionView question={question.data} />
}

function QuestionView({ question }: { question: Question }) {
  const t = useT()
  const { user } = useSession()
  const { status } = useSession()
  const own = user?.id != null && user.id === question.userId
  const id = question.questionId ?? 0
  const myVotes = useMyVotes(id, status === 'signed-in')
  const askedAt = (useLocation().state as { askedAt?: number } | null)?.askedAt
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const agri = question.agri ?? {}
  const chips = [
    agri.crop && { name: t('Crop'), label: agri.crop, to: filterPath({ crop: agri.crop }, '/questions') },
    agri.season && { name: t('Season'), label: t(SEASON_LABELS[agri.season]), to: filterPath({ season: agri.season }, '/questions') },
    agri.region && { name: t('Region'), label: agri.region, to: filterPath({ region: agri.region }, '/questions') },
    agri.soil && { name: t('Soil'), label: t(SOIL_LABELS[agri.soil]), to: filterPath({ soil: agri.soil }, '/questions') },
  ].filter((chip): chip is { name: string; label: string; to: string } => Boolean(chip))

  // Views arrive once the backend counts them (docs/BACKEND_REQUESTS.md §7); until then the row is left out.
  const views = (question as Question & { viewCount?: number }).viewCount

  return (
    <article className={questionLayout.page}>
      <title>{`${question.title} – AgroTrends`}</title>
      <Link to="/questions" className="-ml-1 inline-flex h-11 items-center gap-1.5 px-1 text-sm font-medium text-muted-foreground hover:text-foreground">
        <ArrowLeft size={16} aria-hidden="true" />
        {t('Back to questions')}
      </Link>
      {/* After Stack Overflow: the question and its answers in the main column, its numbers and Answer in a side panel. */}
      <div className={questionLayout.columns}>
        <div className="min-w-0">
          <section aria-label={t('Question')}>
            <div className="flex items-start gap-3">
              <p className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-1 text-xs font-semibold text-muted-foreground">
                {question.category?.categoryName && (
                  <Link to={`/questions?categoryId=${question.category.id}`} className="text-primary hover:underline">
                    {question.category.categoryName}
                  </Link>
                )}
                {(question.answerCount ?? 0) === 0 && (
                  <span className="inline-flex h-6 items-center rounded-full border border-dashed border-mustard px-2.5 font-medium text-foreground">{t('Unanswered')}</span>
                )}
              </p>
              <PostMenu
                own={own}
                what={t('this question')}
                report={{ targetType: 'QUESTION', targetId: id }}
                editHref={`/questions/${id}/edit`}
                onDelete={() => setConfirmingDelete(true)}
              />
            </div>
            <h1 className="mt-2 font-serif text-[1.625rem] leading-tight font-semibold tracking-[-0.015em] text-balance sm:text-[2rem]">{question.title}</h1>
            {(question.tags?.length ?? 0) > 0 && (
              <TagList
                size="md"
                label={t('Tags')}
                className="mt-3"
                items={question.tags!.map((tag) => ({ label: tag, to: `/questions?tag=${encodeURIComponent(tag)}` }))}
              />
            )}
            {own && confirmingDelete && <DeleteQuestion questionId={id} onCancel={() => setConfirmingDelete(false)} />}
            <div className={questionLayout.post}>
              {/* The question's own vote, beside its text; named so it isn't mistaken for the answers' votes. */}
              <fieldset aria-label={t('Rate this question')} className="flex flex-col items-center">
                {!own && <span className="sr-only">{t('Useful question?')}</span>}
                <VoteControl target="questions" id={id} score={question.score ?? 0} myVote={myVotes.data?.question} own={own} />
              </fieldset>
              <div className="min-w-0">
                {/* A question is a request for help: interface type, not the story's reading serif. */}
                {question.guideSource && <div className="mb-4"><GuideQuestionSource source={question.guideSource} /></div>}
                <SafeHtml html={question.content} className="post-body whitespace-pre-line" />
                {(question.imageUrls?.length ?? 0) > 0 && (
                  <ul aria-label={t('Photos')} className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {question.imageUrls!.map((url, index) => {
                      const label = t('Photo {n} of the question', { n: index + 1 })
                      return (
                        <li key={url}>
                          <ImageViewer src={url} label={label} className="block w-full overflow-hidden rounded-xl ring-1 ring-border">
                            <img src={url} alt={label} loading="lazy" className="aspect-square w-full object-cover transition-transform duration-200 ease-(--ease-out) hover:scale-[1.02]" />
                          </ImageViewer>
                        </li>
                      )
                    })}
                  </ul>
                )}
                {chips.length > 0 && (
                  <ul aria-label={t('Farming context')} className="mt-4 flex flex-wrap gap-2">
                    {chips.map((chip) => (
                      <li key={chip.name}>
                        <Chip to={chip.to}>
                          <span className="mr-1 text-muted-foreground">{t(chip.name)}</span>
                          {chip.label}
                        </Chip>
                      </li>
                    ))}
                  </ul>
                )}
                <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
                  <AuthorLine
                    userId={question.userId}
                    name={question.authorName}
                    photo={question.authorPhotoUrl}
                    badges={question.authorBadges}
                    meta={t('Asked {date}', { date: storyDate(question.createdAt) })}
                  />
                  <div className="flex items-center gap-2">
                    <ShareButton path={`/questions/${id}`} title={question.title ?? ''} />
                    <a href="#your-answer" className={buttonClass('primary', 'sm', 'xl:hidden')}>
                      <ChatCircleText size={16} aria-hidden="true" />
                      {t('Write an answer')}
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </section>
          {own && askedAt != null && <PostedNote />}
          <AiAnswerCard questionId={id} topicId={question.category?.id} askedAt={askedAt} />
          <Answers questionId={id} askerId={question.userId} />
        </div>
        <aside aria-label={t('About this question')} className={questionLayout.sidebar}>
          <dl className="grid grid-cols-[1fr_auto] gap-x-3 gap-y-2">
            <dt className="text-muted-foreground">{t('Answers')}</dt>
            <dd className="font-semibold tabular-nums">{formatNumber(question.answerCount ?? 0)}</dd>
            {views != null && (
              <>
                <dt className="text-muted-foreground">{t('Views')}</dt>
                <dd className="font-semibold tabular-nums">{formatNumber(views)}</dd>
              </>
            )}
            <dt className="text-muted-foreground">{t('Asked')}</dt>
            <dd className="font-semibold">{storyDate(question.createdAt)}</dd>
          </dl>
          <div className="border-t border-border pt-5">
            <p className="flex items-center gap-1.5 font-semibold">
              <Sparkle size={16} weight="fill" className="text-primary" aria-hidden="true" />
              {t('AI advisor')}
            </p>
            <p className="mt-1 text-muted-foreground">{t('An answer written from AgroTrends stories, before people reply.')}</p>
            <a href="#ai-answer" className="mt-2 inline-block font-semibold text-primary hover:underline">
              {t('Read the AI answer')} →
            </a>
          </div>
          <a href="#your-answer" className={buttonClass('primary', 'md', 'hidden w-full xl:inline-flex')}>
            <ChatCircleText size={18} aria-hidden="true" />
            {t('Write an answer')}
          </a>
        </aside>
      </div>
    </article>
  )
}

/** Deleting the question asks first; the answers go with it. */
/** Just after asking: how the asker will hear about answers (e-mail only to a confirmed address that wants it, B8). */
function PostedNote() {
  const t = useT()
  const { user } = useSession()
  const confirmed = Boolean(user?.email && user.emailVerified)
  const settings = useUserSettings(confirmed)
  const mailed = confirmed && settings.data != null && settings.data.emailOnAnswer !== false
  return (
    <output className="mt-6 flex items-start gap-2 rounded-xl bg-surface px-4 py-3 text-sm">
      <CheckCircle size={18} weight="fill" aria-hidden="true" className="mt-px shrink-0 text-primary" />
      {mailed ? t('Posted. We’ll e-mail {email} when someone answers.', { email: user?.email ?? '' }) : t('Posted. Answers will show up in your notifications.')}
    </output>
  )
}

function DeleteQuestion({ questionId, onCancel }: { questionId: number; onCancel: () => void }) {
  const t = useT()
  const remove = useQuestionWrite()
  const navigate = useNavigate()
  return (
    <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-destructive/25 bg-destructive-soft px-4 py-3 text-sm">
      <span className="mr-auto">{t('Delete this question and its answers?')}</span>
      <Button
        variant="danger"
        size="sm"
        loading={remove.isPending} pendingLabel={t('Deleting…')}
        onClick={() => remove.mutate({ kind: 'delete', questionId }, { onSuccess: () => navigate('/questions', { replace: true }) })}
      >
        {t('Delete')}
      </Button>
      <Button variant="quiet" size="sm" onClick={onCancel}>
        {t('Keep it')}
      </Button>
      {remove.isError && (
        <span role="alert" className="w-full text-destructive">
          {errorMessage(remove.error)}
        </span>
      )}
    </div>
  )
}
