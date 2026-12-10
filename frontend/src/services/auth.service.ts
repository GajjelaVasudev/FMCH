import { api } from '@/lib/api';
import type { AuthUser } from '@/types';

export interface LoginPayload {
  identifier: string;
  password: string;
}

export interface AuthResponse {
  message: string;
  user: AuthUser;
}

export const authService = {
  async login(payload: LoginPayload): Promise<AuthResponse> {
    const trimmed = payload.identifier.trim();
    const isEmail = trimmed.includes('@');
    const body = isEmail
      ? { email: trimmed, password: payload.password }
      : { username: trimmed, password: payload.password };

    const { data } = await api.post<AuthResponse>('/auth/login', body);
    return data;
  },

  async logout(): Promise<{ message: string }> {
    const { data } = await api.post<{ message: string }>('/auth/logout');
    return data;
  },

  async getCurrentUser(): Promise<{ user: AuthUser }> {
    const { data } = await api.get<{ user: AuthUser }>('/auth/me');
    return data;
  },
};
