import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { STORAGE_KEYS } from '@/shared/config';
import { ApiError } from '@/shared/api';
import { authApi } from './api';
import { GoogleError, requestGoogleToken } from './google';
import type { AuthErrors, AuthResult, FieldErrors, ProfileInput, Registration, SaveResult, User } from './types';

type Auth = {
  /** Нэвтэрсэн хэрэглэгч, нэвтрээгүй бол null */
  user: User | null;
  /** Үйлчлүүлэгч болон админ нэг л форм: и-мэйл + нууц үг. user.role нь аль нь болохыг заана */
  signIn: (email: string, password: string) => Promise<AuthResult>;
  signUp: (input: Registration) => Promise<AuthResult>;
  /** accept: Google-ээр шинээр бүртгэгдэх бол нөхцөлийг зөвшөөрсөн эсэх */
  signInWithGoogle: (accept?: boolean) => Promise<AuthResult>;
  /** И-мэйлийн баталгаажуулах холбоосоор (/verify) */
  verifyEmail: (token: string) => Promise<AuthResult>;
  /** Баталгаажуулах холбоосыг дахин илгээнэ. Хөгжүүлэлтэд холбоосыг шууд буцаана */
  resendVerify: () => Promise<{ ok: boolean; devLink?: string; tooMany?: boolean }>;
  /** Бүртгүүлэх/дахин илгээх үеийн хөгжүүлэлтийн холбоос (и-мэйл тохируулаагүй үед) */
  devVerifyLink: string;
  /** Шинэ token (нууц үг солисны дараа) */
  adoptSession: (token: string, user: User) => void;
  /** И-мэйлийн холбоосоор шинэ нууц үг тавиад нэвтэрнэ. Холбоос хүчингүй бол invalid */
  resetPassword: (token: string, password: string) => Promise<AuthResult>;
  /** Нэвтрэх цонх (нүүр хуудас дээр гарч ирнэ) */
  loginOpen: boolean;
  /** Нээх бүрт нэмэгдэнэ — форм шинээр эхлэхэд ашиглана */
  loginSession: number;
  openLogin: () => void;
  closeLogin: () => void;
  logout: () => void;
  updateProfile: (input: ProfileInput) => Promise<SaveResult>;
};

const AuthContext = createContext<Auth | null>(null);

const str = (v: unknown) => (typeof v === 'string' ? v : '');

function loadUser(): User | null {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEYS.user) ?? 'null');
    if (typeof raw?.id !== 'string' || typeof raw?.name !== 'string') return null;
    return { id: raw.id, role: raw.role === 'admin' ? 'admin' : 'customer', name: raw.name, email: str(raw.email), phone: str(raw.phone), address: str(raw.address), verified: raw.verified !== false };
  } catch {
    return null;
  }
}

/** Нэвтэрсэн хэрэглэгчийн token (backend руу хүсэлт илгээхэд) */
export const getToken = () => { try { return localStorage.getItem(STORAGE_KEYS.token); } catch { return null; } };

function persist(token: string | null, user: User | null) {
  try {
    if (token && user) {
      localStorage.setItem(STORAGE_KEYS.token, token);
      localStorage.setItem(STORAGE_KEYS.user, JSON.stringify(user));
    } else {
      localStorage.removeItem(STORAGE_KEYS.token);
      localStorage.removeItem(STORAGE_KEYS.user);
    }
  } catch { /* ignore */ }
}

/**
 * Нэвтрэлтийн төлөв. Бүх өгөгдөл backend-ээс (features/auth/api.ts); localStorage-д зөвхөн token болон
 * хуудас ачаалах үеийн түр хуулбар хадгална. Хуудас нээгдэх бүрт backend-ээр баталгаажуулна.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const tokenRef = useRef<string | null>(getToken());
  const [user, setUser] = useState<User | null>(() => (tokenRef.current ? loadUser() : null));

  const [loginOpen, setLoginOpen] = useState(false);
  const [loginSession, setLoginSession] = useState(0);
  const openLogin = useCallback(() => { setLoginSession((n) => n + 1); setLoginOpen(true); }, []);
  const closeLogin = useCallback(() => setLoginOpen(false), []);

  const [devVerifyLink, setDevVerifyLink] = useState('');
  const logout = useCallback(() => { tokenRef.current = null; persist(null, null); setUser(null); setDevVerifyLink(''); }, []);
  const adoptSession = useCallback((token: string, u: User) => { tokenRef.current = token; persist(token, u); setUser(u); }, []);

  // Хадгалсан token хүчинтэй эсэхийг шалгаж, хэрэглэгчийн мэдээллийг шинэчилнэ
  useEffect(() => {
    const token = tokenRef.current;
    if (!token) return;
    authApi.me(token).then(
      ({ user: fresh }) => { persist(token, fresh); setUser(fresh); },
      (e) => { if (e instanceof ApiError && e.status === 401) logout(); /* сүлжээний алдаа: хуулбараар үргэлжилнэ */ },
    );
  }, [logout]);

  const enter = useCallback(async (call: () => Promise<{ token: string; user: User; devLink?: string }>): Promise<AuthResult> => {
    try {
      const { token, user: u, devLink } = await call();
      tokenRef.current = token;
      persist(token, u);
      setUser(u);
      setDevVerifyLink(devLink ?? '');
      return { ok: true, user: u };
    } catch (e) {
      if (e instanceof ApiError && e.status === 429) return { ok: false, errors: {}, reason: 'tooMany' };
      if (e instanceof ApiError && e.code === 'terms_required') return { ok: false, errors: {}, reason: 'terms' };
      if (e instanceof ApiError && (e.status === 401 || (e.status === 400 && !e.errors))) return { ok: false, errors: {}, invalid: true };
      if (e instanceof ApiError && e.status === 503) return { ok: false, errors: {}, reason: 'unavailable' };
      return { ok: false, errors: (e instanceof ApiError ? (e.errors ?? {}) : {}) as AuthErrors };
    }
  }, []);

  const signIn = useCallback((email: string, password: string) => enter(() => authApi.login(email, password)), [enter]);
  const signUp = useCallback((input: Registration) => enter(() => authApi.register(input)), [enter]);
  const resetPassword = useCallback((token: string, password: string) => enter(() => authApi.reset(token, password)), [enter]);
  const verifyEmail = useCallback((token: string) => enter(() => authApi.verify(token)), [enter]);

  const resendVerify = useCallback(async () => {
    try {
      const res = await authApi.resend(tokenRef.current);
      if (res.devLink) setDevVerifyLink(res.devLink);
      if (res.verified) setUser((u) => (u ? { ...u, verified: true } : u));
      return { ok: true, devLink: res.devLink };
    } catch (e) {
      return { ok: false, tooMany: e instanceof ApiError && e.status === 429 };
    }
  }, []);

  const signInWithGoogle = useCallback(async (accept = false): Promise<AuthResult> => {
    let token: string;
    try {
      token = await requestGoogleToken();
    } catch (e) {
      const reason = e instanceof GoogleError ? e.reason : 'failed';
      return { ok: false, errors: {}, ...(reason === 'failed' ? {} : { reason }) };
    }
    return enter(() => authApi.google(token, accept));
  }, [enter]);

  const updateProfile = useCallback(async (input: ProfileInput): Promise<SaveResult> => {
    const token = tokenRef.current;
    if (!token) return { ok: false, errors: {} };
    try {
      const { user: saved } = await authApi.update(token, input);
      persist(token, saved);
      setUser(saved);
      return { ok: true };
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) logout();
      return { ok: false, errors: (e instanceof ApiError ? (e.errors ?? {}) : {}) as FieldErrors };
    }
  }, [logout]);

  const value = useMemo<Auth>(
    () => ({ user, signIn, signUp, signInWithGoogle, resetPassword, verifyEmail, resendVerify, devVerifyLink, adoptSession, loginOpen, loginSession, openLogin, closeLogin, logout, updateProfile }),
    [user, signIn, signUp, signInWithGoogle, resetPassword, verifyEmail, resendVerify, devVerifyLink, adoptSession, loginOpen, loginSession, openLogin, closeLogin, logout, updateProfile],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): Auth {
  const v = useContext(AuthContext);
  if (!v) throw new Error('useAuth: AuthProvider дотор ашиглана уу');
  return v;
}
