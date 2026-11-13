import { request } from '@/shared/api';
import type { ProfileInput, Registration, User } from './types';

type Session = { token: string; user: User };

export const authApi = {
  login: (email: string, password: string) => request<Session>('/api/auth/login', { method: 'POST', body: { email, password } }),
  /** devLink: баталгаажуулах холбоос, зөвхөн хөгжүүлэлтэд (и-мэйл тохируулаагүй үед) */
  register: (input: Registration) => request<Session & { devLink?: string }>('/api/auth/register', { method: 'POST', body: input }),
  /** accept: шинээр бүртгэгдэх бол нөхцөлийг зөвшөөрсөн эсэх */
  google: (accessToken: string, accept: boolean) => request<Session>('/api/auth/google', { method: 'POST', body: { accessToken, accept } }),
  verify: (token: string) => request<Session>('/api/auth/verify', { method: 'POST', body: { token } }),
  /** Баталгаажуулах холбоосыг дахин илгээх */
  resend: (token: string | null) => request<{ ok: true; devLink?: string; verified?: boolean }>('/api/me/verify', { method: 'POST', token }),
  /** devLink: зөвхөн хөгжүүлэлтэд (и-мэйл тохируулаагүй үед) */
  forgot: (email: string) => request<{ ok: true; devLink?: string }>('/api/auth/forgot', { method: 'POST', body: { email } }),
  reset: (token: string, password: string) => request<Session>('/api/auth/reset', { method: 'POST', body: { token, password } }),
  me: (token: string) => request<{ user: User }>('/api/me', { token }),
  /** Бусад төхөөрөмжөөс гаргаж, энэ төхөөрөмжид шинэ token буцаана */
  password: (token: string | null, current: string, next: string) => request<Session>('/api/me/password', { method: 'PUT', token, body: { current, next } }),
  update: (token: string, input: ProfileInput) => request<{ user: User }>('/api/me', { method: 'PUT', token, body: input }),
};
