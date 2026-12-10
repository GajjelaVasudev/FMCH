import axios, { AxiosError } from 'axios';

export interface ApiErrorInfo {
  status: number;
  message: string;
  isNetworkError: boolean;
  isUnauthorized: boolean;
  isForbidden: boolean;
}

type UnauthorizedHandler = () => void;

let onUnauthorized: UnauthorizedHandler | null = null;

export function registerUnauthorizedHandler(handler: UnauthorizedHandler) {
  onUnauthorized = handler;
}

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  withCredentials: true,
  timeout: 30000,
});

api.interceptors.response.use(
  (response) => response,
  (error: AxiosError<{ message?: string; error?: string }>) => {
    if (error.response?.status === 401 && !error.config?.url?.includes('/auth/login')) {
      onUnauthorized?.();
    }
    return Promise.reject(error);
  }
);

export function parseApiError(error: unknown): ApiErrorInfo {
  if (axios.isAxiosError(error)) {
    const status = error.response?.status ?? 0;
    const isNetworkError = !error.response;
    const serverMessage =
      (error.response?.data as { message?: string; error?: string } | undefined)?.message ||
      (error.response?.data as { error?: string } | undefined)?.error;

    if (isNetworkError) {
      return {
        status: 0,
        message: 'Unable to reach the server. Please check your connection and try again.',
        isNetworkError: true,
        isUnauthorized: false,
        isForbidden: false,
      };
    }

    return {
      status,
      message: serverMessage || error.message || 'An unexpected error occurred.',
      isNetworkError: false,
      isUnauthorized: status === 401,
      isForbidden: status === 403,
    };
  }

  if (error instanceof Error) {
    return {
      status: 0,
      message: error.message,
      isNetworkError: false,
      isUnauthorized: false,
      isForbidden: false,
    };
  }

  return {
    status: 0,
    message: 'An unexpected error occurred.',
    isNetworkError: false,
    isUnauthorized: false,
    isForbidden: false,
  };
}
