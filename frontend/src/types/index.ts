export type UserRole = 'aww' | 'admin';

export type RiskLevel = 'low' | 'medium' | 'high';

export type PregnancyStatus = 'pregnant' | 'postpartum' | 'not-pregnant';

export type Trimester = 'first' | 'second' | 'third';

export type SessionStatus = 'pending' | 'in_progress' | 'completed';

export type QuestionType = 'text' | 'number' | 'boolean';

export interface AuthUser {
  _id: string;
  username: string;
  email: string;
  role: UserRole;
  phoneNumber?: string;
  assignedVillages?: string;
  isActive?: boolean;
  assignedMotherCount?: number;
}

export interface AssignedAwwSummary {
  _id: string;
  username?: string;
  name?: string;
  email?: string;
  phoneNumber?: string;
}

export interface Mother {
  _id: string;
  name: string;
  age: number;
  phoneNumber?: string;
  village: string;
  pregnancyStatus: PregnancyStatus;
  assignedAWW?: string | AssignedAwwSummary | null;
  trimester: Trimester;
  risklevel: RiskLevel;
  nextCounsellingDate: string | null;
  followUpRequired: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface Question {
  _id: string;
  questions?: string;
  question?: string;
  text?: string;
  type: QuestionType;
  active: boolean;
}

export interface CounsellingResponseItem {
  questionId: string;
  answer: string;
}

export interface AIResult {
  riskLevel: RiskLevel;
  recommendations: string[];
  followUpDays: number;
}

export interface CounsellingSession {
  _id: string;
  motherId:
    | string
    | {
        _id: string;
        name: string;
        age?: number;
        village?: string;
        risklevel?: RiskLevel;
      };
  awwId:
    | string
    | {
        _id: string;
        username?: string;
        email?: string;
        phoneNumber?: string;
      };
  counsellingDate: string;
  status: SessionStatus;
  responses: CounsellingResponseItem[];
  recommendations?: string;
  notes?: string;
  startedAt?: string;
  completedAt?: string | null;
  images: string[];
  createdAt?: string;
  updatedAt?: string;
}

export interface AdminDashboardStats {
  totalMothers: number;
  highRiskMothers: number;
  lowRiskMothers: number;
  mediumRiskMothers: number;
  completedSessions: number;
  sessionsToday: number;
  pendingSessions: number;
  totalAwws?: number;
}

export interface AwwPerformanceItem {
  awwId?: string;
  name: string;
  email: string;
  totalSessions: number;
  completedSessions: number;
  pendingSessions: number;
  inProgressSessions: number;
  completionRate?: number;
}

export type FollowUpStatus = 'overdue' | 'due_today' | 'upcoming';

export interface FollowUpItem {
  _id: string;
  name: string;
  age: number;
  village: string;
  phoneNumber?: string;
  trimester: Trimester;
  risklevel: RiskLevel;
  followUpRequired: boolean;
  nextCounsellingDate: string | null;
  followUpStatus: FollowUpStatus;
  urgency: 'urgent' | 'routine';
  lastSessionDate: string | null;
}
