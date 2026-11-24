export type KycDocumentStatus = 1 | 2 | 3;
// 1 = PendingVerification, 2 = Verified, 3 = Rejected

export interface KycDocumentResponse {
  id: string;
  customerId: string;
  applicationId?: string | null;
  documentType: string;
  storageProvider: string;
  originalFileName: string;
  contentType: string;
  fileSizeBytes: number;
  status: KycDocumentStatus;
  rejectionReason?: string | null;
  uploadedAt: string;
  verifiedAt?: string | null;
}

export interface RegisterKycMetadataRequest {
  applicationId?: string;
  documentType: string;
  originalFileName: string;
  contentType: string;
  fileSizeBytes: number;
}

export interface ReviewKycDocumentRequest {
  status: KycDocumentStatus;
  rejectionReason?: string;
}

export interface PresignedDownloadUrlResponse {
  documentId: string;
  downloadUrl: string;
  originalFileName: string;
  expiresInMinutes: number;
}
