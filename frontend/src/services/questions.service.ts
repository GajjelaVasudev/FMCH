import { api } from '@/lib/api';
import type { Question } from '@/types';

export const questionsService = {
  async getAllQuestions(): Promise<Question[]> {
    const { data } = await api.get<Question[]>('/questions');
    return data;
  },
};
