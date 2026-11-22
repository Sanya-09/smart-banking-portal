import apiClient from './client';
import {
  AddTicketMessageRequest,
  AssignTicketRequest,
  CreateTicketRequest,
  CustomerContextResponse,
  TicketMessageResponse,
  TicketResponse,
  TicketStatsResponse,
  UpdateTicketPriorityRequest,
  UpdateTicketStatusRequest,
} from '../types/ticket';

export const ticketsApi = {
  getTickets: async (params?: {
    status?: number;
    priority?: number;
    category?: string;
    unassignedOnly?: boolean;
    myAssignedOnly?: boolean;
  }): Promise<TicketResponse[]> => {
    const { data } = await apiClient.get<TicketResponse[]>('/tickets', { params });
    return data;
  },

  getTicketById: async (id: string): Promise<TicketResponse> => {
    const { data } = await apiClient.get<TicketResponse>(`/tickets/${id}`);
    return data;
  },

  createTicket: async (payload: CreateTicketRequest): Promise<TicketResponse> => {
    const { data } = await apiClient.post<TicketResponse>('/tickets', payload);
    return data;
  },

  addMessage: async (
    ticketId: string,
    payload: AddTicketMessageRequest
  ): Promise<TicketMessageResponse> => {
    const { data } = await apiClient.post<TicketMessageResponse>(
      `/tickets/${ticketId}/messages`,
      payload
    );
    return data;
  },

  claimTicket: async (ticketId: string): Promise<TicketResponse> => {
    const { data } = await apiClient.post<TicketResponse>(`/tickets/${ticketId}/claim`);
    return data;
  },

  assignTicket: async (
    ticketId: string,
    payload: AssignTicketRequest
  ): Promise<TicketResponse> => {
    const { data } = await apiClient.put<TicketResponse>(
      `/tickets/${ticketId}/assign`,
      payload
    );
    return data;
  },

  updateStatus: async (
    ticketId: string,
    payload: UpdateTicketStatusRequest
  ): Promise<TicketResponse> => {
    const { data } = await apiClient.patch<TicketResponse>(
      `/tickets/${ticketId}/status`,
      payload
    );
    return data;
  },

  updatePriority: async (
    ticketId: string,
    payload: UpdateTicketPriorityRequest
  ): Promise<TicketResponse> => {
    const { data } = await apiClient.patch<TicketResponse>(
      `/tickets/${ticketId}/priority`,
      payload
    );
    return data;
  },

  getCustomerContext: async (ticketId: string): Promise<CustomerContextResponse> => {
    const { data } = await apiClient.get<CustomerContextResponse>(
      `/tickets/${ticketId}/customer-context`
    );
    return data;
  },

  getStats: async (): Promise<TicketStatsResponse> => {
    const { data } = await apiClient.get<TicketStatsResponse>('/tickets/stats');
    return data;
  },
};
