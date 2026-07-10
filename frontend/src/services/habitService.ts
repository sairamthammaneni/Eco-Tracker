import api from './api';
import type { CarbonCalculationPayload } from './carbonService';

export interface HabitSubmissionPayload extends CarbonCalculationPayload {
  date?: string;
}

export const habitService = {
  addLog: async (payload: HabitSubmissionPayload) => {
    const res = await api.post('/habits/add', payload);
    return res.data;
  },
  
  getComponentHistory: async () => {
    const res = await api.get('/habits/history');
    return res.data;
  },
  
  updateLog: async (payload: HabitSubmissionPayload) => {
    const res = await api.put('/habits/update', payload);
    return res.data;
  },
  
  deleteLog: async (date: string) => {
    const res = await api.delete(`/habits/delete?date=${date}`);
    return res.data;
  }
};
