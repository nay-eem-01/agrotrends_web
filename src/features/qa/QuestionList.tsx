import type { ReactNode } from 'react'
import type { InfiniteData, UseInfiniteQueryResult } from '@tanstack/react-query'
import { cn } from 'cn'
import { errorMessage } from '../../api/errors'
import type { Question } from '../../api/questions'
import type { Page } from '../../api/types'
import { useT } from '../../lib/i18n'
import { Button } from '../../ui/Button'
import { RowsSkeleton } from '../../ui/LoadingSkeleton'
import { QuestionCard } from './QuestionRow'

type QuestionQuery = UseInfiniteQueryResult<InfiniteData<Page<Question>>>

export function QuestionList({ query, empty, className }: { query: QuestionQuery; empty: ReactNode; className?: string }) {
  const t = useT()
  const questions = query.data?.pages.flatMap((page) => page.content) ?? []
  const failedMore = query.isFetchNextPageError

  if (query.isPending) return <RowsSkeleton label={t('Loading questions')} kind="question" />
  if (!query.isError && questions.length === 0) return <>{empty}</>

  return (
    <>
      {questions.length > 0 && (
        <ul className={cn('border-t border-border', className)}>
          {questions.map((question) => <QuestionCard key={question.questionId} question={question} />)}
        </ul>
      )}
      {(query.isError || query.hasNextPage) && (
        <div className="flex flex-col items-center gap-2 py-8">
          {query.isError && (
            <p role="alert" className="text-sm text-muted-foreground">
              {failedMore ? t("Couldn't load more questions.") : errorMessage(query.error)}
            </p>
          )}
          <Button variant="secondary" size="sm" loading={query.isFetching}
            onClick={() => void (query.isError && !failedMore ? query.refetch() : query.fetchNextPage())}>
            {query.isError ? t('Try again') : t('Show more questions')}
          </Button>
        </div>
      )}
    </>
  )
}
