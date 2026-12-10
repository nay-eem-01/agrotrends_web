import type { GuideDetail, GuideStep } from '../api/growGuides'
import { excerpt } from './html'

export function guideStepPath(slug: string, stepId?: number | null) {
  const path = `/guides/${encodeURIComponent(slug)}`
  return stepId ? `${path}?stepId=${stepId}#guide-step-${stepId}` : path
}

export function askFromGuidePath(slug: string, stepId: number) {
  return `/questions/ask?${new URLSearchParams({ guide: slug, step: String(stepId) })}`
}

export function readGuideQuestion(params: URLSearchParams) {
  const slug = params.get('guide')
  const stepId = Number(params.get('step'))
  return slug && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) && Number.isSafeInteger(stepId) && stepId > 0
    ? { slug, stepId } : undefined
}

export function guideQuestionSeed(guide: GuideDetail, step: GuideStep) {
  const bn = guide.guide.language === 'BN'
  return {
    title: step.details?.questionTitle || excerpt(bn ? `${step.title} ধাপে সাহায্য চাই` : `Help with ${step.title}`, 200),
    details: step.details?.questionPrompts?.join('\n') || (bn
      ? `“${step.title}” ধাপের কোন কাজটি করেছি এবং কবে?
গাছ বা টবে কী পরিবর্তন দেখছি?
এ পর্যন্ত কী চেষ্টা করেছি?`
      : `Which part of “${step.title}” did I complete, and when?
What changed in the plant or its growing setup?
What have I already tried?`),
  }
}

export function guideQuestionReturnPath(path: string) {
  const [pathname, search] = path.split('?')
  return pathname === '/questions/ask' && readGuideQuestion(new URLSearchParams(search)) ? path : undefined
}

export function rememberGuideQuestionVerification(userId: number, path?: string) {
  try {
    const key = `agrotrends.guide-question-verification.${userId}`
    if (path) localStorage.setItem(key, path)
    else localStorage.removeItem(key)
  } catch {
    // The draft remains accessible at the guide step when storage is unavailable.
  }
}

export function guideQuestionAfterVerification(userId?: number) {
  if (userId == null) return undefined
  try {
    const path = localStorage.getItem(`agrotrends.guide-question-verification.${userId}`)
    if (!path) return undefined
    const url = new URL(path, window.location.origin)
    if (url.origin === window.location.origin) return guideQuestionReturnPath(url.pathname + url.search)
  } catch {
    return undefined
  }
}
