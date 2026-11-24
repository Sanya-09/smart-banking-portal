import apiClient from './client';
import {
  KycDocumentResponse,
  RegisterKycMetadataRequest,
  ReviewKycDocumentRequest,
  PresignedDownloadUrlResponse,
} from '../types/kyc';

export const kycApi = {
  getKycDocuments: async (): Promise<KycDocumentResponse[]> => {
    const { data } = await apiClient.get<KycDocumentResponse[]>('/kyc');
    return data;
  },

  registerKycMetadata: async (payload: RegisterKycMetadataRequest): Promise<KycDocumentResponse> => {
    const { data } = await apiClient.post<KycDocumentResponse>('/kyc', payload);
    return data;
  },

  uploadKycDocument: async (
    file: File,
    documentType: string,
    applicationId?: string
  ): Promise<KycDocumentResponse> => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('documentType', documentType);
    if (applicationId) {
      formData.append('applicationId', applicationId);
    }
    const { data } = await apiClient.post<KycDocumentResponse>('/kyc/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data;
  },

  deleteKycDocument: async (id: string): Promise<void> => {
    await apiClient.delete(`/kyc/${id}`);
  },

  reviewKycDocument: async (id: string, payload: ReviewKycDocumentRequest): Promise<KycDocumentResponse> => {
    const { data } = await apiClient.patch<KycDocumentResponse>(`/kyc/${id}/review`, payload);
    return data;
  },

  getDownloadUrl: async (id: string): Promise<PresignedDownloadUrlResponse> => {
    const { data } = await apiClient.get<PresignedDownloadUrlResponse>(`/kyc/${id}/download-url`);
    return data;
  },
};
