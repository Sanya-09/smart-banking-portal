import apiClient from './client';
import { AgentWorkloadResponse } from '../types/admin';
import { TicketStatsResponse } from '../types/ticket';

export const adminApi = {
  getMetrics: async (): Promise<TicketStatsResponse> => {
    const { data } = await apiClient.get<TicketStatsResponse>('/admin/metrics');
    return data;
  },

  getAgents: async (): Promise<AgentWorkloadResponse[]> => {
    const { data } = await apiClient.get<AgentWorkloadResponse[]>('/admin/agents');
    return data;
  },
};
