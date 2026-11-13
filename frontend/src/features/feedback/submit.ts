import { request } from '@/shared/api';
import { getToken } from '@/features/auth';

export type Feedback = { message: string; /** Асуудал гарсан хуудас (pathname) */ page: string };

/** Админд харагдах санал хүсэлт: нэвтэрсэн бол хэн бичсэн нь хамт бүртгэгдэнэ */
export const submitFeedback = (feedback: Feedback) => request<{ ok: true }>('/api/feedback', { method: 'POST', token: getToken(), body: feedback });

export type FeedbackItem = Feedback & { id: string; author: string; createdAt: string };

export const feedbackApi = {
  list: () => request<{ feedback: FeedbackItem[] }>('/api/admin/feedback', { token: getToken() }),
  remove: (id: string) => request<{ ok: true }>(`/api/admin/feedback/${encodeURIComponent(id)}`, { method: 'DELETE', token: getToken() }),
};
