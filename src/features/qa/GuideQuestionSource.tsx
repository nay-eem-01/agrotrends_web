import { LinkSimple } from '@phosphor-icons/react'
import { Link } from 'react-router-dom'
import type { Schemas } from '../../api/types'
import { useT } from '../../lib/i18n'
import { guideStepPath } from '../../lib/guideQuestion'

export function GuideQuestionSource({ source }: { source: Schemas['QuestionGuideSource'] }) {
  const t = useT()
  const label = <span lang={source.language === 'BN' ? 'bn' : 'en'}>{source.guideTitle} <span aria-hidden="true">→</span> {source.stepTitle}</span>
  return (
    <p className="flex flex-wrap items-baseline gap-x-2 rounded-r-lg border-l-2 border-primary bg-surface px-3 py-2 text-sm">
      <span className="text-muted-foreground">{t('Guide step')}</span>
      {source.guideSlug ? (
        <Link to={guideStepPath(source.guideSlug, source.stepId)} className="inline-flex items-baseline gap-1.5 font-semibold text-primary underline underline-offset-2">
          <LinkSimple size={15} className="shrink-0 self-center" aria-hidden="true" />
          {label}
        </Link>
      ) : label}
    </p>
  )
}
