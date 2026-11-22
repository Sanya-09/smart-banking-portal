export interface TicketSummaryDto {
  mainConcern: string;
  keyFacts: string[];
  actionsTaken: string[];
  unresolvedIssues: string[];
}

export interface SentimentAnalysisDto {
  sentiment: 'Positive' | 'Neutral' | 'Negative' | 'Urgent' | string;
  confidence: number;
  reasoning: string;
  customerMessageExcerpt?: string | null;
}

export interface IntentDetectionDto {
  detectedIntent: string;
  suggestedCategory: string;
  confidence: number;
  reasoning: string;
}

export interface NextBestActionDto {
  actionTitle: string;
  description: string;
  priority: 'High' | 'Medium' | 'Low' | string;
}

export interface TicketAiAnalysisResponse {
  ticketId: string;
  summary: TicketSummaryDto;
  sentiment: SentimentAnalysisDto;
  intent: IntentDetectionDto;
  nextBestActions: NextBestActionDto[];
  modelUsed: string;
  generatedAt: string;
}

export interface SuggestedRepliesResponse {
  ticketId: string;
  concise: string;
  professional: string;
  detailed: string;
  modelUsed: string;
  generatedAt: string;
}

export interface GenerateReplyRequest {
  customInstructions?: string;
  preferredStyle?: string;
}

export interface ApplySuggestedCategoryRequest {
  category: string;
}
