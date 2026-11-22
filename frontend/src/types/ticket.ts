export type TicketPriority = 1 | 2 | 3 | 4;
// 1 = Low, 2 = Medium, 3 = High, 4 = Critical

export type TicketStatus = 1 | 2 | 3 | 4 | 5;
// 1 = Open, 2 = In_Progress, 3 = Pending_Customer, 4 = Resolved, 5 = Closed

export interface TicketMessageResponse {
  id: string;
  ticketId: string;
  senderId: string;
  senderName: string;
  senderRole: string;
  messageText: string;
  sentAt: string;
}

export interface TicketResponse {
  id: string;
  customerId: string;
  customerName: string;
  assignedAgentId?: string | null;
  assignedAgentName?: string | null;
  ticketNumber: string;
  subject: string;
  category: string;
  priority: TicketPriority;
  status: TicketStatus;
  createdAt: string;
  resolvedAt?: string | null;
  messages: TicketMessageResponse[];
}

export interface CreateTicketRequest {
  subject: string;
  category: string;
  priority: TicketPriority;
  initialMessage: string;
}

export interface AddTicketMessageRequest {
  message: string;
}

export interface AssignTicketRequest {
  agentId: string;
}

export interface UpdateTicketStatusRequest {
  status: TicketStatus;
}

export interface UpdateTicketPriorityRequest {
  priority: TicketPriority;
}

export interface TicketStatsResponse {
  totalTickets: number;
  openTickets: number;
  inProgressTickets: number;
  pendingCustomerTickets: number;
  resolvedTickets: number;
  highPriorityTickets: number;
  unassignedTickets: number;
  myAssignedTickets: number;
  priorityDistribution: Record<string, number>;
  categoryDistribution: Record<string, number>;
}

export interface CustomerApplicationSummary {
  id: string;
  applicationNumber: string;
  productName: string;
  productCode: string;
  requestedAmount: number;
  status: number;
  submittedAt: string;
}

export interface CustomerKycSummary {
  id: string;
  documentType: string;
  status: number;
  uploadedAt: string;
}

export interface CustomerTicketSummary {
  id: string;
  ticketNumber: string;
  subject: string;
  category: string;
  status: number;
  priority: number;
  createdAt: string;
}

export interface CustomerProfileSummary {
  userId: string;
  email: string;
  fullName: string;
  phoneNumber?: string | null;
  addressLine1?: string | null;
  city?: string | null;
  state?: string | null;
  postalCode?: string | null;
  country?: string | null;
  occupation?: string | null;
  annualIncome?: number | null;
  riskTolerance?: number | string | null;
  kycTier?: string | null;
  updatedAt?: string | null;
}

export interface CustomerContextResponse {
  profile?: CustomerProfileSummary | null;
  applications: CustomerApplicationSummary[];
  kycDocuments: CustomerKycSummary[];
  previousTickets: CustomerTicketSummary[];
}
