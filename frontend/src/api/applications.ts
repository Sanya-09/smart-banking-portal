import apiClient from './client';
import { ApplicationResponse, CreateApplicationRequest } from '../types/application';

export const applicationsApi = {
  getApplications: async (): Promise<ApplicationResponse[]> => {
    const { data } = await apiClient.get<ApplicationResponse[]>('/applications');
    return data;
  },

  getApplicationById: async (id: string): Promise<ApplicationResponse> => {
    const { data } = await apiClient.get<ApplicationResponse>(`/applications/${id}`);
    return data;
  },

  submitApplication: async (payload: CreateApplicationRequest): Promise<ApplicationResponse> => {
    const { data } = await apiClient.post<ApplicationResponse>('/applications', payload);
    return data;
  },
};
