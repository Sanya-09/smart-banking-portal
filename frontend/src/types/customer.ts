export type RiskTolerance = 1 | 2 | 3; // 1: Conservative, 2: Moderate, 3: Aggressive

export interface CustomerProfileResponse {
  userId: string;
  email: string;
  fullName: string;
  phoneNumber?: string | null;
  addressLine1?: string | null;
  city?: string | null;
  state?: string | null;
  postalCode?: string | null;
  country: string;
  occupation?: string | null;
  annualIncome?: number | null;
  riskTolerance: RiskTolerance;
  kycTier: string;
  updatedAt: string;
}

export interface UpdateCustomerProfileRequest {
  fullName?: string;
  phoneNumber?: string;
  addressLine1?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  country?: string;
  occupation?: string;
  annualIncome?: number;
  riskTolerance?: RiskTolerance;
}
