import { api } from '@/lib/api';
import type {
  AIResult,
  CounsellingResponseItem,
  CounsellingSession,
  FollowUpItem,
  Mother,
  PregnancyStatus,
  RiskLevel,
  Trimester,
} from '@/types';

export interface TodaysVisitsResponse {
  message: string;
  data: Mother[];
  count: number;
}

export interface PaginatedMothersResponse {
  message: string;
  data: Mother[];
  count: number;
  total: number;
  page: number;
  totalPages: number;
}

export interface MotherDetailResponse {
  message: string;
  mother: Mother;
}

export interface MotherPayload {
  name: string;
  age: number;
  phoneNumber?: string;
  village: string;
  pregnancyStatus?: PregnancyStatus;
  trimester?: Trimester;
  nextCounsellingDate?: string | null;
  followUpRequired?: boolean;
}

export interface FollowUpsResponse {
  message: string;
  data: FollowUpItem[];
  count: number;
}

export interface MotherSessionsResponse {
  message: string;
  data: CounsellingSession[];
  count: number;
  total: number;
  page: number;
  totalPages: number;
}

export interface CreateSessionPayload {
  motherId: string;
  counsellingDate?: string;
}

export interface CreateSessionResponse {
  message: string;
  session: CounsellingSession;
}

export interface CompleteSessionPayload {
  responses: CounsellingResponseItem[];
  notes?: string;
}

export interface CompleteSessionResponse {
  message: string;
  session: CounsellingSession;
  aiResult: AIResult;
}

export interface UploadImagesResponse {
  message: string;
  images: string[];
}

export const mothersService = {
  async getTodaysVisits(): Promise<TodaysVisitsResponse> {
    const { data } = await api.get<TodaysVisitsResponse>('/mothers/todays-visits');
    return data;
  },

  async getAssignedMothers(params?: {
    search?: string;
    risklevel?: RiskLevel | '';
    trimester?: Trimester | '';
    page?: number;
    limit?: number;
  }): Promise<PaginatedMothersResponse> {
    const { data } = await api.get<PaginatedMothersResponse>('/mothers', { params });
    return data;
  },

  async createMother(payload: MotherPayload): Promise<MotherDetailResponse> {
    const { data } = await api.post<MotherDetailResponse>('/mothers', payload);
    return data;
  },

  async updateMother(id: string, payload: Partial<MotherPayload>): Promise<MotherDetailResponse> {
    const { data } = await api.patch<MotherDetailResponse>(`/mothers/${id}`, payload);
    return data;
  },

  async getFollowUps(params?: {
    search?: string;
    status?: 'all' | 'overdue' | 'due_today' | 'upcoming';
  }): Promise<FollowUpsResponse> {
    const { data } = await api.get<FollowUpsResponse>('/mothers/follow-ups', { params });
    return data;
  },

  async getMotherSessions(
    id: string,
    params?: { page?: number; limit?: number }
  ): Promise<MotherSessionsResponse> {
    const { data } = await api.get<MotherSessionsResponse>(`/mothers/${id}/sessions`, { params });
    return data;
  },

  async getMotherById(id: string): Promise<MotherDetailResponse> {
    const { data } = await api.get<MotherDetailResponse>(`/mothers/${id}`);
    return data;
  },

  async createSession(payload: CreateSessionPayload): Promise<CreateSessionResponse> {
    const { data } = await api.post<CreateSessionResponse>('/mothers/sessions', payload);
    return data;
  },

  async getActiveSession(motherId: string): Promise<CreateSessionResponse> {
    const { data } = await api.get<CreateSessionResponse>(`/mothers/${motherId}/active-session`);
    return data;
  },

  async completeSession(
    sessionId: string,
    payload: CompleteSessionPayload
  ): Promise<CompleteSessionResponse> {
    const { data } = await api.patch<CompleteSessionResponse>(
      `/mothers/sessions/${sessionId}/complete`,
      payload
    );
    return data;
  },

  async uploadSessionImages(sessionId: string, files: File[]): Promise<UploadImagesResponse> {
    const formData = new FormData();
    files.forEach((file) => {
      formData.append('images', file);
    });
    const { data } = await api.post<UploadImagesResponse>(
      `/mothers/sessions/${sessionId}/upload`,
      formData
    );
    return data;
  },
};
