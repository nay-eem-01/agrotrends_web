import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from './client'
import type { Page, Schemas } from './types'

export type GuideSummary = Schemas['GuideSummary']
export type GuideDetail = Schemas['GuideDetail']
export type GuideCategory = GuideSummary['category']
type PlanSummary = Schemas['PlanSummary']
type PlanDetail = Schemas['PlanDetail']
type SavePlan = Schemas['SavePlan']

const catalog = '/api/grow-guides'
const plans = '/api/me/plans'
const planListKey = (owner: number | undefined) => ['grow-plans', owner] as const
const planKey = (owner: number | undefined, id: string) => ['grow-plan', owner, id] as const

export function useGrowGuides(category: GuideCategory | null) {
  return useInfiniteQuery({
    queryKey: ['grow-guides', category],
    queryFn: ({ signal, pageParam }) => api<Page<GuideSummary>>(catalog, {
      signal, anonymous: true, params: { pageNo: pageParam, category },
    }),
    initialPageParam: 0,
    getNextPageParam: (last) => last.last ? undefined : last.number + 1,
  })
}

export function useGrowGuide(slug: string) {
  return useQuery({
    queryKey: ['grow-guide', slug],
    queryFn: ({ signal }) => api<GuideDetail>(`${catalog}/${encodeURIComponent(slug)}`, { signal, anonymous: true }),
  })
}

export function useGrowPlans(owner: number | undefined) {
  return useInfiniteQuery({
    queryKey: planListKey(owner),
    queryFn: ({ signal, pageParam }) => api<Page<PlanSummary>>(plans, { signal, params: { pageNo: pageParam } }),
    initialPageParam: 0,
    getNextPageParam: (last) => last.last ? undefined : last.number + 1,
    enabled: owner != null,
  })
}

export function useGrowPlan(owner: number | undefined, id: string) {
  return useQuery({
    queryKey: planKey(owner, id),
    queryFn: ({ signal }) => api<PlanDetail>(`${plans}/${id}`, { signal }),
    enabled: owner != null && /^\d+$/.test(id),
  })
}

export function useSaveGrowPlan(owner: number | undefined) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (body: SavePlan) => api<PlanDetail>(plans, { method: 'POST', body }),
    onSuccess: (plan) => {
      client.setQueryData(planKey(owner, String(plan.id)), plan)
      void client.invalidateQueries({ queryKey: planListKey(owner) })
    },
  })
}

export function useCompleteGrowStep(owner: number | undefined, id: string) {
  const client = useQueryClient()
  const key = planKey(owner, id)
  return useMutation({
    mutationFn: ({ step, completed }: { step: number; completed: boolean }) =>
      api<PlanDetail>(`${plans}/${id}/steps/${step}`, { method: 'PUT', body: { completed } }),
    onSuccess: async (plan) => {
      await client.cancelQueries({ queryKey: key })
      client.setQueryData(key, plan)
      void client.invalidateQueries({ queryKey: planListKey(owner) })
    },
  })
}
