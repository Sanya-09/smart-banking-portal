import apiClient from './client';
import { KycDocumentResponse, RegisterKycMetadataRequest } from '../types/kyc';

export const kycApi = {
  getKycDocuments: async (): Promise<KycDocumentResponse[]> => {
    const { data } = await apiClient.get<KycDocumentResponse[]>('/kyc');
    return data;
  },

  registerKycMetadata: async (payload: RegisterKycMetadataRequest): Promise<KycDocumentResponse> => {
    const { data } = await apiClient.post<KycDocumentResponse>('/kyc', payload);
    return data;
  },
};
