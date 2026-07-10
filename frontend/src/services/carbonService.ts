import api from './api';

export interface CarbonCalculationPayload {
  travel: {
    transportType: string;
    distance: number;
    passengers: number;
  };
  food: {
    diet: string;
    foodWaste: boolean;
  };
  energy: {
    electricity: number;
    gas: number;
    solar: number;
    waterUsage: number;
    renewablePercentage: number;
  };
}

export const carbonService = {
  calculateOnTheFly: async (payload: CarbonCalculationPayload) => {
    const res = await api.post('/carbon/calculate', payload);
    return res.data;
  },
  
  getTodayCarbon: async () => {
    const res = await api.get('/carbon/today');
    return res.data;
  },
  
  getHistory: async (limit = 30) => {
    const res = await api.get(`/carbon/history?limit=${limit}`);
    return res.data;
  },
  
  getStats: async () => {
    const res = await api.get('/carbon/stats');
    return res.data;
  }
};
