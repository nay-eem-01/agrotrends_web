import { useEffect, useState } from 'react'
import type { GuideDetail } from '../../api/growGuides'

const prefix = 'agrotrends.guest-plan.'
const changed = 'agrotrends.guest-plans-changed'

export interface GuestPlan {
  id: string
  guideId: number
  revisionId: number
  slug: string
  title: string
  language: 'BN' | 'EN'
  steps: GuideDetail['steps']
  completedStepIds: number[]
}

function readPlan(raw: string | null): GuestPlan | null {
  if (!raw) return null
  try {
    const plan = JSON.parse(raw) as GuestPlan
    if (typeof plan?.id !== 'string' || typeof plan.slug !== 'string' || typeof plan.title !== 'string'
      || !Number.isSafeInteger(plan.guideId) || !Number.isSafeInteger(plan.revisionId)
      || !['BN', 'EN'].includes(plan.language) || !Array.isArray(plan.steps) || !Array.isArray(plan.completedStepIds)
      || !plan.steps.every((step) => step && Number.isSafeInteger(step.id) && typeof step.title === 'string' && typeof step.body === 'string')
      || !plan.completedStepIds.every((id) => plan.steps.some((step) => step.id === id))) return null
    return plan
  } catch {
    return null
  }
}

function lists() {
  try {
    const plans = Object.keys(localStorage)
      .filter((key) => key.startsWith(prefix))
      .map((key) => readPlan(localStorage.getItem(key)))
      .filter((plan): plan is GuestPlan => plan !== null)
    return { plans, unavailable: false }
  } catch {
    return { plans: [], unavailable: true }
  }
}

export function useGuestPlans() {
  const [state, setState] = useState(lists)
  useEffect(() => {
    const refresh = () => setState(lists())
    window.addEventListener('storage', refresh)
    window.addEventListener(changed, refresh)
    refresh()
    return () => {
      window.removeEventListener('storage', refresh)
      window.removeEventListener(changed, refresh)
    }
  }, [])
  return state
}

function save(plan: GuestPlan) {
  localStorage.setItem(prefix + plan.id, JSON.stringify(plan))
  window.dispatchEvent(new Event(changed))
  return plan
}

export function startGuestPlan(guide: GuideDetail) {
  return save({
    id: crypto.randomUUID(),
    guideId: guide.guide.id,
    revisionId: guide.revisionId,
    slug: guide.guide.slug,
    title: guide.guide.title,
    language: guide.guide.language,
    steps: guide.steps,
    completedStepIds: [],
  })
}

export function updateGuestStep(id: string, stepId: number, completed: boolean) {
  const plan = readPlan(localStorage.getItem(prefix + id))
  if (!plan || !plan.steps.some(({ id: step }) => step === stepId)) throw new Error('Guest plan or step is unavailable')
  const steps = new Set(plan.completedStepIds)
  if (completed) steps.add(stepId)
  else steps.delete(stepId)
  return save({ ...plan, completedStepIds: [...steps] })
}

/** Leave any checklist that changed in another tab while the import was saving. */
export function removeImportedGuestPlan(imported: GuestPlan) {
  const key = prefix + imported.id
  if (localStorage.getItem(key) !== JSON.stringify(imported)) return false
  localStorage.removeItem(key)
  window.dispatchEvent(new Event(changed))
  return true
}

export const guestPlanPath = (id: string) => `/me/plans/local-${id}`
