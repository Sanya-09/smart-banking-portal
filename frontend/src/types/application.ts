export type ApplicationStatus = 1 | 2 | 3 | 4 | 5 | 6;
// 1 = Draft, 2 = Submitted, 3 = UnderReview, 4 = KYC_Pending, 5 = Approved, 6 = Rejected

export interface ApplicationResponse {
  id: string;
  customerId: string;
  productId: string;
  productCode: string;
  productName: string;
  applicationNumber: string;
  requestedAmount: number;
  status: ApplicationStatus;
  reviewNotes?: string | null;
  submittedAt: string;
  decisionAt?: string | null;
}

export interface CreateApplicationRequest {
  productId: string;
  requestedAmount: number;
}

export interface ReviewApplicationRequest {
  status: ApplicationStatus;
  reviewNotes?: string;
}
