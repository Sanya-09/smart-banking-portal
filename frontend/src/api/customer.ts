import apiClient from './client';
import { CustomerProfileResponse, UpdateCustomerProfileRequest } from '../types/customer';

export const customerApi = {
  getProfile: async (): Promise<CustomerProfileResponse> => {
    const { data } = await apiClient.get<CustomerProfileResponse>('/customers/me');
    return data;
  },

  updateProfile: async (payload: UpdateCustomerProfileRequest): Promise<CustomerProfileResponse> => {
    const { data } = await apiClient.put<CustomerProfileResponse>('/customers/me', payload);
    return data;
  },
};
