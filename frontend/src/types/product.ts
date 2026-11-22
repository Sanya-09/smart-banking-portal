export interface BankingProduct {
  id: string;
  code: string;
  name: string;
  category: string;
  description: string;
  minimumDeposit: number;
  interestRate?: number | null;
  currency: string;
  isActive: boolean;
}
