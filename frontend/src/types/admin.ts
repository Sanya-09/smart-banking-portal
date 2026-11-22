export interface AgentWorkloadResponse {
  agentId: string;
  agentName: string;
  email: string;
  role: string;
  assignedTicketsCount: number;
  resolvedTicketsCount: number;
}
