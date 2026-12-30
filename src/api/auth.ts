import { useMutation } from '@tanstack/react-query'
import { api, beginBrowserSession, endBrowserSession } from './client'
import type { BrowserSession, Schemas, SessionSchemas, UserResponse, WebTokenResponse } from './types'

export type SignInRequest = Schemas['SignInRequest']
export type SignUpRequest = Schemas['SignUpRequest']

export function signIn(request: SessionSchemas['SignInRequest']): Promise<BrowserSession> {
  return beginBrowserSession('/api/auth/sign-in', request)
}

export function signOut(): Promise<boolean> {
  return endBrowserSession()
}

export function useSignIn() {
  return useMutation({ mutationFn: signIn, gcTime: 0 })
}

export function useGoogleSignIn(linking: boolean) {
  return useMutation({
    mutationFn: (idToken: string) => beginBrowserSession('/api/auth/google', { idToken }, linking),
    gcTime: 0,
  })
}

export function useSignUp() {
  return useMutation({
    mutationFn: (request: SignUpRequest) => api<UserResponse>('/api/auth/sign-up', { method: 'POST', body: request }),
    gcTime: 0,
  })
}

const pendingEmailVerifications = new Map<string, Promise<null>>()

export function useVerifyEmail() {
  return useMutation({
    mutationFn: (token: string) => {
      const pending = pendingEmailVerifications.get(token)
      if (pending) return pending
      const request = api<null>('/api/auth/verify-email', { method: 'POST', body: { token } })
        .finally(() => pendingEmailVerifications.delete(token))
      pendingEmailVerifications.set(token, request)
      return request
    },
    gcTime: 0,
  })
}

export function useResendVerification() {
  return useMutation({ mutationFn: (email: string) => api<null>('/api/auth/resend-verification', { method: 'POST', body: { email } }) })
}

export function fetchMe(): Promise<UserResponse> {
  return api<UserResponse>('/api/user/me')
}

/** Always succeeds for a well-formed e-mail, so accounts can't be discovered; the e-mail holds the reset link. */
export function forgotPassword(email: string): Promise<null> {
  return api<null>('/api/auth/forgot-password', { method: 'POST', body: { email } })
}

/** Sets a new password with the token from the reset link; the token is single-use. */
export function resetPassword(request: Schemas['ResetPasswordWithTokenRequest']): Promise<null> {
  return api<null>('/api/auth/reset-password', { method: 'POST', body: request })
}

export function useForgotPassword() {
  return useMutation({ mutationFn: forgotPassword })
}

export function useResetPassword() {
  return useMutation({ mutationFn: resetPassword })
}

/** Admins sign in on their own endpoint; the regular one refuses them (and this one refuses everyone else). */
export function useAdminSignIn() {
  return useMutation({ mutationFn: (request: SignInRequest) => api<WebTokenResponse>('/api/admin/sign-in', { method: 'POST', body: request }) })
}

/** Any role besides USER is staff; the backend checks the exact permission on each call. */
export function isAdmin(user: { roles?: string[] } | null | undefined): boolean {
  return (user?.roles ?? []).some((role) => role !== 'USER')
}

export type PhoneRequest = Schemas['PhoneRequest']

/** Confirms the phone number with the 6-digit SMS code; 400 when the code is wrong, used or expired. */
export function useVerifyPhone() {
  return useMutation({ mutationFn: (request: Schemas['VerifyPhoneRequest']) => api<null>('/api/auth/verify-phone', { method: 'POST', body: request }) })
}

/** Always 200, so numbers can't be discovered; at most three codes an hour per number. */
export function useResendPhoneCode() {
  return useMutation({ mutationFn: (request: PhoneRequest) => api<null>('/api/auth/resend-phone-code', { method: 'POST', body: request }) })
}

/** Always 200, so numbers can't be discovered; texts a 6-digit code when the number has an account. */
export function useForgotPasswordByPhone() {
  return useMutation({ mutationFn: (request: PhoneRequest) => api<null>('/api/auth/forgot-password/phone', { method: 'POST', body: request }) })
}

/** Sets a new password with the texted code (which also confirms the number); every session is signed out. */
export function useResetPasswordByPhone() {
  return useMutation({
    mutationFn: (request: Schemas['ResetPasswordWithCodeRequest']) => api<null>('/api/auth/reset-password/phone', { method: 'POST', body: request }),
  })
}
