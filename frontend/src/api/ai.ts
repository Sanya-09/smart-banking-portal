import apiClient from './client';
import {
  ApplySuggestedCategoryRequest,
  GenerateReplyRequest,
  SuggestedRepliesResponse,
  TicketAiAnalysisResponse,
} from '../types/ai';
import { TicketResponse } from '../types/ticket';

export const aiApi = {
  analyzeTicket: async (ticketId: string): Promise<TicketAiAnalysisResponse> => {
    const { data } = await apiClient.post<TicketAiAnalysisResponse>(
      `/tickets/${ticketId}/ai/analyze`
    );
    return data;
  },

  getLatestAnalysis: async (ticketId: string): Promise<TicketAiAnalysisResponse | null> => {
    try {
      const { data } = await apiClient.get<TicketAiAnalysisResponse>(
        `/tickets/${ticketId}/ai/analysis`
      );
      return data;
    } catch (err: any) {
      if (err.response?.status === 404) {
        return null;
      }
      throw err;
    }
  },

  generateSuggestedReplies: async (
    ticketId: string,
    payload: GenerateReplyRequest = {}
  ): Promise<SuggestedRepliesResponse> => {
    const { data } = await apiClient.post<SuggestedRepliesResponse>(
      `/tickets/${ticketId}/ai/suggest-reply`,
      payload
    );
    return data;
  },

  applySuggestedCategory: async (
    ticketId: string,
    category: string
  ): Promise<TicketResponse> => {
    const payload: ApplySuggestedCategoryRequest = { category };
    const { data } = await apiClient.post<TicketResponse>(
      `/tickets/${ticketId}/ai/apply-category`,
      payload
    );
    return data;
  },
};
