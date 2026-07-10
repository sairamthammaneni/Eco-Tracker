import api from './api';

export interface PlatformMetrics {
  totalRegisteredUsers: number;
  totalLoggedFootprints: number;
  globalEmissionsLoggedKg: number;
  globalCarbonOffsetsSavedKg: number;
  averageDailyEmissionsKg: number;
}

export interface ApiUsageTelemetry {
  groq_requests: number;
  carbon_interface_requests: number;
  database_reads: number;
  database_writes: number;
}

export interface AdminStatsResponse {
  platformMetrics: PlatformMetrics;
  apiUsage: ApiUsageTelemetry;
}

export const adminService = {
  getStats: async (): Promise<AdminStatsResponse> => {
    const res = await api.get('/admin/stats');
    return res.data;
  },
  
  getUsers: async () => {
    const res = await api.get('/admin/users');
    return res.data;
  },
  
  deleteUser: async (uid: string) => {
    const res = await api.delete(`/admin/users/${uid}`);
    return res.data;
  }
};
