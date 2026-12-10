import { api } from '@/lib/api';
import type {
  AdminDashboardStats,
  AuthUser,
  AwwPerformanceItem,
  CounsellingSession,
  Mother,
  RiskLevel,
  SessionStatus,
  Trimester,
} from '@/types';

export interface AdminDashboardResponse {
  message: string;
  data: AdminDashboardStats;
}

export interface HighRiskMothersResponse {
  message: string;
  data: Mother[];
  count: number;
}

export interface AdminMothersResponse {
  message: string;
  data: Mother[];
  count: number;
  total: number;
  page: number;
  totalPages: number;
}

export interface AdminSessionsResponse {
  message: string;
  data: CounsellingSession[];
  count: number;
  total?: number;
  page?: number;
  totalPages?: number;
}

export interface AdminAwwsResponse {
  message: string;
  awws: AuthUser[];
  count: number;
}

export interface AdminAwwPerformanceResponse {
  message: string;
  data: AwwPerformanceItem[];
}

export const adminService = {
  async getDashboardData(): Promise<AdminDashboardResponse> {
    const { data } = await api.get<AdminDashboardResponse>('/admin/dashboard');
    return data;
  },

  async getAllMothers(params?: {
    search?: string;
    risklevel?: RiskLevel | '';
    trimester?: Trimester | '';
    awwId?: string;
    page?: number;
    limit?: number;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
  }): Promise<AdminMothersResponse> {
    const { data } = await api.get<AdminMothersResponse>('/admin/mothers', { params });
    return data;
  },

  async getHighRiskMothers(): Promise<HighRiskMothersResponse> {
    const { data } = await api.get<HighRiskMothersResponse>('/admin/high-risk-mothers');
    return data;
  },

  async getSessions(params?: {
    status?: SessionStatus | '';
    risklevel?: RiskLevel | '';
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<AdminSessionsResponse> {
    const { data } = await api.get<AdminSessionsResponse>('/admin/sessions', { params });
    return data;
  },

  async getAllAwws(search?: string): Promise<AdminAwwsResponse> {
    const { data } = await api.get<AdminAwwsResponse>('/admin/awws', {
      params: search ? { search } : undefined,
    });
    return data;
  },

  async updateAww(
    id: string,
    payload: { phoneNumber?: string; assignedVillages?: string; isActive?: boolean }
  ): Promise<{ message: string; aww: AuthUser }> {
    const { data } = await api.patch<{ message: string; aww: AuthUser }>(
      `/admin/awws/${id}`,
      payload
    );
    return data;
  },

  async getAwwPerformance(): Promise<AdminAwwPerformanceResponse> {
    const { data } = await api.get<AdminAwwPerformanceResponse>('/admin/aww-performance');
    return data;
  },
};
