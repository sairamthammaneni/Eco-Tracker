import api from './api';

export interface AISuggestion {
  title: string;
  description: string;
  estimated_savings: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  cost: 'Free' | 'Low' | 'Medium' | 'High';
  impact: 'Low' | 'Medium' | 'High';
  action_steps: string[];
}

export const aiService = {
  getSuggestions: async (): Promise<AISuggestion[]> => {
    const res = await api.get('/ai/suggestions');
    return res.data.suggestions;
  }
};
