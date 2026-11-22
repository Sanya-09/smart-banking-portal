import { ApplicationStatus } from '../types/application';
import { KycDocumentStatus } from '../types/kyc';
import { TicketPriority, TicketStatus } from '../types/ticket';
import { RiskTolerance } from '../types/customer';

export const formatCurrency = (amount: number, currency: string = 'USD'): string => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
};

export const formatDate = (dateString?: string | null): string => {
  if (!dateString) return '—';
  try {
    const d = new Date(dateString);
    return new Intl.DateTimeFormat('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(d);
  } catch {
    return dateString;
  }
};

export const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

export const getApplicationStatusMeta = (status: ApplicationStatus) => {
  switch (status) {
    case 1:
      return { label: 'Draft', color: 'bg-slate-100 text-slate-700 border-slate-300' };
    case 2:
      return { label: 'Submitted', color: 'bg-blue-50 text-blue-700 border-blue-200' };
    case 3:
      return { label: 'Under Review', color: 'bg-amber-50 text-amber-700 border-amber-200' };
    case 4:
      return { label: 'KYC Pending', color: 'bg-purple-50 text-purple-700 border-purple-200' };
    case 5:
      return { label: 'Approved', color: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
    case 6:
      return { label: 'Rejected', color: 'bg-rose-50 text-rose-700 border-rose-200' };
    default:
      return { label: 'Unknown', color: 'bg-slate-100 text-slate-700 border-slate-300' };
  }
};

export const getKycStatusMeta = (status: KycDocumentStatus) => {
  switch (status) {
    case 1:
      return { label: 'Pending Verification', color: 'bg-amber-50 text-amber-700 border-amber-200' };
    case 2:
      return { label: 'Verified', color: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
    case 3:
      return { label: 'Rejected', color: 'bg-rose-50 text-rose-700 border-rose-200' };
    default:
      return { label: 'Pending', color: 'bg-slate-100 text-slate-700 border-slate-300' };
  }
};

export const getTicketStatusMeta = (status: TicketStatus) => {
  switch (status) {
    case 1:
      return { label: 'Open', color: 'bg-blue-50 text-blue-700 border-blue-200' };
    case 2:
      return { label: 'In Progress', color: 'bg-amber-50 text-amber-700 border-amber-200' };
    case 3:
      return { label: 'Pending Customer', color: 'bg-purple-50 text-purple-700 border-purple-200' };
    case 4:
      return { label: 'Resolved', color: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
    case 5:
      return { label: 'Closed', color: 'bg-slate-100 text-slate-700 border-slate-300' };
    default:
      return { label: 'Unknown', color: 'bg-slate-100 text-slate-700 border-slate-300' };
  }
};

export const getTicketPriorityMeta = (priority: TicketPriority) => {
  switch (priority) {
    case 1:
      return { label: 'Low', color: 'bg-slate-50 text-slate-600 border-slate-200' };
    case 2:
      return { label: 'Medium', color: 'bg-sky-50 text-sky-700 border-sky-200' };
    case 3:
      return { label: 'High', color: 'bg-amber-50 text-amber-800 border-amber-200' };
    case 4:
      return { label: 'Critical', color: 'bg-rose-50 text-rose-800 border-rose-200' };
    default:
      return { label: 'Medium', color: 'bg-slate-50 text-slate-600 border-slate-200' };
  }
};

export const getRiskToleranceLabel = (risk?: RiskTolerance): string => {
  switch (risk) {
    case 1:
      return 'Conservative';
    case 2:
      return 'Moderate';
    case 3:
      return 'Aggressive';
    default:
      return 'Not Specified';
  }
};
