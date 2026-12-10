import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from './client'
import type { Page, Schemas } from './types'

export type GuideSummary = Schemas['GuideSummary']
export type GuideDetail = Schemas['GuideDetail']
export type GuideFields = Schemas['GuideFields']
export type GuideStep = Schemas['GuideStep']
export type GuideKind = GuideSummary['kind']
export type GuideGroup = GuideSummary['group']
export type GuideSetup = Schemas['GuideFields']['setups'][number]
export type GuideDraft = Schemas['GuideDraft']
export type StaffGuide = Schemas['StaffGuide']
type PlanSummary = Schemas['PlanSummary']
type PlanDetail = Schemas['PlanDetail']
type SavePlan = Schemas['SavePlan']

const catalog = '/api/grow-guides'
const plans = '/api/me/plans'
const editor = '/api/admin/grow-guides'
const planListKey = (owner: number | undefined) => ['grow-plans', owner] as const
const planKey = (owner: number | undefined, id: string) => ['grow-plan', owner, id] as const

interface GuideFilters {
  kind?: GuideKind
  group?: GuideGroup
  setup?: GuideSetup
  q?: string
}

export function useGrowGuides(filters: GuideFilters) {
  return useInfiniteQuery({
    queryKey: ['grow-guides', filters],
    staleTime: 0,
    refetchOnMount: 'always',
    queryFn: ({ signal, pageParam }) => api<Page<GuideSummary>>(catalog, {
      signal, anonymous: true, params: { pageNo: pageParam, ...filters },
    }),
    initialPageParam: 0,
    getNextPageParam: (last) => last.last ? undefined : last.number + 1,
  })
}

export function useGrowGuideGroups() {
  return useQuery({
    queryKey: ['grow-guide-groups'],
    staleTime: 0,
    queryFn: ({ signal }) => api<Schemas['GroupList']>('/api/grow-guide-groups', { signal, anonymous: true }),
  })
}

export function useGrowGuide(slug: string, stepId?: number) {
  return useQuery({
    queryKey: ['grow-guide', slug, stepId],
    refetchOnMount: 'always',
    refetchOnWindowFocus: 'always',
    queryFn: ({ signal }) => api<GuideDetail>(`${catalog}/${encodeURIComponent(slug)}`, { signal, anonymous: true, params: { stepId } }),
  })
}

export function useGuestGuideAvailability(slug: string | undefined, revisionId: number | undefined) {
  return useQuery({
    queryKey: ['guest-guide-availability', slug, revisionId],
    queryFn: ({ signal }) => api<Schemas['GuideAvailability']>(`${catalog}/${encodeURIComponent(slug ?? '')}/availability`, {
      signal, anonymous: true, params: { revisionId },
    }),
    enabled: slug != null && revisionId != null,
    staleTime: 0,
    refetchOnMount: 'always',
    refetchOnWindowFocus: 'always',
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
    refetchOnMount: 'always',
    refetchOnWindowFocus: 'always',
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

export function useImportGrowPlan(owner: number | undefined) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (body: Schemas['ImportPlan']) => api<Schemas['ImportResult']>(`${plans}/import`, { method: 'POST', body }),
    onSuccess: () => {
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

export function useStaffGrowGuides() {
  return useInfiniteQuery({
    queryKey: ['staff-grow-guides'],
    queryFn: ({ signal, pageParam }) => api<Schemas['StaffGuidePage']>(editor, { signal, params: { pageNo: pageParam } }),
    initialPageParam: 0,
    getNextPageParam: (last) => last.last ? undefined : last.number + 1,
  })
}

export function useStaffGrowGuide(id: string) {
  return useQuery({
    queryKey: ['staff-grow-guide', id],
    queryFn: ({ signal }) => api<StaffGuide>(`${editor}/${id}`, { signal }),
    enabled: /^\d+$/.test(id),
  })
}

type EditorialAction =
  | { kind: 'create'; slug: string; draft: GuideDraft }
  | { kind: 'save'; draft: GuideDraft; draftVersion: StaffGuide['draftVersion'] }
  | { kind: 'publish'; draftVersion: number }
  | { kind: 'unpublish' }
  | { kind: 'withdraw'; revisionId: number }

export function useGuideEditorialAction(id: string) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (action: EditorialAction) => {
      const path = `${editor}/${id}`
      switch (action.kind) {
        case 'create': return api<StaffGuide>(editor, { method: 'POST', body: { slug: action.slug, draft: action.draft } })
        case 'save': return api<StaffGuide>(`${path}/draft`, { method: 'PUT', body: { ...action.draft, draftVersion: action.draftVersion } })
        case 'publish': return api<StaffGuide>(`${path}/publish`, { method: 'POST', body: { draftVersion: action.draftVersion } })
        case 'withdraw': return api<StaffGuide>(`${path}/revisions/${action.revisionId}/withdraw`, { method: 'POST' })
        default: return api<StaffGuide>(`${path}/${action.kind}`, { method: 'POST' })
      }
    },
    onSuccess: (guide) => {
      client.setQueryData(['staff-grow-guide', String(guide.id)], guide)
      for (const key of ['staff-grow-guides', 'grow-guides', 'grow-guide', 'grow-guide-groups', 'guest-guide-availability', 'grow-plans', 'grow-plan']) {
        void client.invalidateQueries({ queryKey: [key] })
      }
    },
  })
}

export function useDeleteGrowGuide(id: string) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: () => api<null>(`${editor}/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      for (const key of ['staff-grow-guides', 'grow-guides', 'grow-guide', 'grow-guide-groups', 'guest-guide-availability']) {
        void client.invalidateQueries({ queryKey: [key] })
      }
      client.removeQueries({ queryKey: ['staff-grow-guide', id] })
    },
  })
}

export function useLoadEditorRevision(id: string) {
  return useMutation({
    mutationFn: (revisionId: number) => api<GuideDraft>(`${editor}/${id}/revisions/${revisionId}`),
  })
}
