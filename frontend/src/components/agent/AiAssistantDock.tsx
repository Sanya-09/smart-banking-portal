import React, { useState, useEffect } from 'react';
import { aiApi } from '../../api/ai';
import {
  SuggestedRepliesResponse,
  TicketAiAnalysisResponse,
} from '../../types/ai';
import { Card } from '../common/Card';
import { Button } from '../common/Button';
import { Spinner } from '../common/Spinner';
import { Alert } from '../common/Alert';
import {
  Sparkles,
  RefreshCw,
  Send,
  CornerDownLeft,
  X,
  Check,
  TrendingUp,
  FileText,
  Target,
  MessageSquare,
  ListOrdered,
  Settings,
  ShieldAlert,
} from 'lucide-react';

interface AiAssistantDockProps {
  ticketId: string;
  currentCategory: string;
  onApplyCategory: (newCategory: string) => void;
  onInsertReply: (replyText: string) => void;
  onSendDirectReply: (replyText: string) => Promise<void>;
}

export const AiAssistantDock: React.FC<AiAssistantDockProps> = ({
  ticketId,
  currentCategory,
  onApplyCategory,
  onInsertReply,
  onSendDirectReply,
}) => {
  const [activeTab, setActiveTab] = useState<
    'overview' | 'sentiment' | 'intent' | 'replies' | 'actions'
  >('overview');

  const [analysis, setAnalysis] = useState<TicketAiAnalysisResponse | null>(null);
  const [replies, setReplies] = useState<SuggestedRepliesResponse | null>(null);
  const [isLoadingAnalysis, setIsLoadingAnalysis] = useState(false);
  const [isLoadingReplies, setIsLoadingReplies] = useState(false);
  const [isSendingReply, setIsSendingReply] = useState(false);
  const [isApplyingCategory, setIsApplyingCategory] = useState(false);
  const [isConfigError, setIsConfigError] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successBanner, setSuccessBanner] = useState<string | null>(null);

  // Reply tab state
  const [selectedStyle, setSelectedStyle] = useState<
    'concise' | 'professional' | 'detailed'
  >('professional');
  const [editableReply, setEditableReply] = useState('');
  const [customPrompt, setCustomPrompt] = useState('');

  // Intent rejection state
  const [categorySuggestionDismissed, setCategorySuggestionDismissed] = useState(false);

  // Actions completion state
  const [checkedActions, setCheckedActions] = useState<Record<string, boolean>>({});

  // Check for existing cached analysis on mount
  useEffect(() => {
    let isMounted = true;
    const fetchExisting = async () => {
      try {
        const existing = await aiApi.getLatestAnalysis(ticketId);
        if (isMounted && existing) {
          setAnalysis(existing);
        }
      } catch (err: any) {
        if (err.response?.data?.isConfigError || err.response?.status === 503) {
          if (isMounted) setIsConfigError(true);
        }
      }
    };
    fetchExisting();
    return () => {
      isMounted = false;
    };
  }, [ticketId]);

  // Update editable reply when style or replies change
  useEffect(() => {
    if (replies) {
      if (selectedStyle === 'concise') {
        setEditableReply(replies.concise);
      } else if (selectedStyle === 'detailed') {
        setEditableReply(replies.detailed);
      } else {
        setEditableReply(replies.professional);
      }
    }
  }, [replies, selectedStyle]);

  const handleRunAnalysis = async () => {
    setIsLoadingAnalysis(true);
    setErrorMessage(null);
    setIsConfigError(false);
    try {
      const result = await aiApi.analyzeTicket(ticketId);
      setAnalysis(result);
      setSuccessBanner('AI ticket analysis generated and recorded.');
      setTimeout(() => setSuccessBanner(null), 3000);
    } catch (err: any) {
      if (err.response?.data?.isConfigError || err.response?.status === 503) {
        setIsConfigError(true);
        setErrorMessage(
          err.response?.data?.message ||
            'AI Assistant service is not configured. Please set the API key in the backend environment to enable live AI analysis.'
        );
      } else {
        setErrorMessage(
          err.response?.data?.message ||
            'Failed to contact AI Assistant provider. Please verify backend connectivity.'
        );
      }
    } finally {
      setIsLoadingAnalysis(false);
    }
  };

  const handleGenerateReplies = async () => {
    setIsLoadingReplies(true);
    setErrorMessage(null);
    setIsConfigError(false);
    try {
      const result = await aiApi.generateSuggestedReplies(ticketId, {
        customInstructions: customPrompt.trim() || undefined,
        preferredStyle: selectedStyle,
      });
      setReplies(result);
      setSuccessBanner('AI suggested replies generated.');
      setTimeout(() => setSuccessBanner(null), 3000);
    } catch (err: any) {
      if (err.response?.data?.isConfigError || err.response?.status === 503) {
        setIsConfigError(true);
        setErrorMessage(
          err.response?.data?.message ||
            'AI Assistant service is not configured. Please configure an API key to generate suggested replies.'
        );
      } else {
        setErrorMessage(
          err.response?.data?.message || 'Failed to generate AI suggested replies.'
        );
      }
    } finally {
      setIsLoadingReplies(false);
    }
  };

  const handleApplyCategory = async () => {
    if (!analysis?.intent?.suggestedCategory) return;
    setIsApplyingCategory(true);
    try {
      await aiApi.applySuggestedCategory(ticketId, analysis.intent.suggestedCategory);
      onApplyCategory(analysis.intent.suggestedCategory);
      setSuccessBanner(`Ticket category updated to '${analysis.intent.suggestedCategory}'.`);
      setTimeout(() => setSuccessBanner(null), 3500);
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to update ticket category.');
    } finally {
      setIsApplyingCategory(false);
    }
  };

  const handleSendDirect = async () => {
    if (!editableReply.trim()) return;
    if (
      !window.confirm(
        'Confirm transmission: Send this edited AI response directly to the client portal?'
      )
    ) {
      return;
    }
    setIsSendingReply(true);
    try {
      await onSendDirectReply(editableReply.trim());
      setSuccessBanner('Agent response dispatched to client portal.');
      setTimeout(() => setSuccessBanner(null), 3000);
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to dispatch response.');
    } finally {
      setIsSendingReply(false);
    }
  };

  const toggleActionChecked = (actionKey: string) => {
    setCheckedActions((prev) => ({
      ...prev,
      [actionKey]: !prev[actionKey],
    }));
  };

  const getSentimentBadge = (sentiment: string) => {
    switch (sentiment?.toLowerCase()) {
      case 'positive':
        return {
          label: 'Positive',
          classes: 'bg-emerald-50 text-emerald-800 border-emerald-300',
        };
      case 'negative':
        return {
          label: 'Negative',
          classes: 'bg-amber-50 text-amber-800 border-amber-300',
        };
      case 'urgent':
      case 'distressed':
        return {
          label: 'Urgent / Distressed',
          classes: 'bg-rose-50 text-rose-800 border-rose-300 font-bold',
        };
      default:
        return {
          label: 'Neutral',
          classes: 'bg-slate-100 text-slate-700 border-slate-300',
        };
    }
  };

  return (
    <Card className="border-blue-200/90 shadow-sm overflow-hidden" bodyClassName="p-0">
      {/* Copilot Header */}
      <div className="bg-gradient-to-r from-[#163A5F] to-[#1D4E89] text-white px-4 py-3 flex items-center justify-between">
        <div className="flex items-center space-x-2.5">
          <div className="w-7 h-7 rounded-md bg-white/10 flex items-center justify-center text-teal-300 shadow-sm">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <h4 className="text-xs font-bold tracking-wide uppercase flex items-center space-x-1.5">
              <span>AI Assistant Copilot</span>
              {analysis?.modelUsed && (
                <span className="text-[9px] font-normal normal-case px-1.5 py-0.2 bg-white/15 rounded text-slate-200">
                  {analysis.modelUsed}
                </span>
              )}
            </h4>
            <p className="text-[10px] text-slate-300">
              Private wealth advisory triage & response generation
            </p>
          </div>
        </div>

        <Button
          variant="outline"
          size="sm"
          className="text-[11px] py-1 px-2.5 bg-white/10 text-white border-white/20 hover:bg-white/20"
          isLoading={isLoadingAnalysis}
          onClick={handleRunAnalysis}
          icon={<RefreshCw className="w-3 h-3" />}
        >
          {analysis ? 'Regenerate' : 'Run Analysis'}
        </Button>
      </div>

      {/* Alerts */}
      {successBanner && (
        <div className="p-3 bg-emerald-50 border-b border-emerald-100">
          <Alert type="success" message={successBanner} />
        </div>
      )}

      {errorMessage && !isConfigError && (
        <div className="p-3 bg-rose-50 border-b border-rose-100">
          <Alert type="error" message={errorMessage} />
        </div>
      )}

      {/* Unconfigured Provider Notice */}
      {isConfigError && (
        <div className="p-4 bg-amber-50/70 border-b border-amber-200 text-xs">
          <div className="flex items-start space-x-2.5">
            <Settings className="w-4 h-4 text-amber-700 mt-0.5 shrink-0" />
            <div>
              <p className="font-semibold text-amber-900">
                Live AI Provider Key Required
              </p>
              <p className="text-[11px] text-amber-800 mt-0.5 leading-relaxed">
                The AI Assistant service is not configured. To enable live ticket summarization, sentiment classification, intent detection, and suggested replies, set your provider API key in the backend environment:
              </p>
              <div className="mt-2 p-2 bg-white/90 border border-amber-200 rounded font-mono text-[10px] text-slate-800">
                export AI__ApiKey="your-openai-or-azure-api-key"
              </div>
              <p className="text-[10px] text-amber-700 mt-1 italic">
                Notice: Simulated or hardcoded AI outputs are strictly disabled to protect wealth management operational integrity.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex border-b border-slate-200 bg-slate-50 text-[11px] overflow-x-auto">
        <button
          onClick={() => setActiveTab('overview')}
          className={`flex items-center space-x-1.5 py-2.5 px-3 border-b-2 font-semibold transition-colors shrink-0 ${
            activeTab === 'overview'
              ? 'border-[#163A5F] text-[#163A5F] bg-white'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <FileText className="w-3.5 h-3.5" />
          <span>Overview</span>
        </button>

        <button
          onClick={() => setActiveTab('sentiment')}
          className={`flex items-center space-x-1.5 py-2.5 px-3 border-b-2 font-semibold transition-colors shrink-0 ${
            activeTab === 'sentiment'
              ? 'border-[#163A5F] text-[#163A5F] bg-white'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <TrendingUp className="w-3.5 h-3.5" />
          <span>Sentiment</span>
        </button>

        <button
          onClick={() => setActiveTab('intent')}
          className={`flex items-center space-x-1.5 py-2.5 px-3 border-b-2 font-semibold transition-colors shrink-0 ${
            activeTab === 'intent'
              ? 'border-[#163A5F] text-[#163A5F] bg-white'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Target className="w-3.5 h-3.5" />
          <span>Intent & Category</span>
        </button>

        <button
          onClick={() => setActiveTab('replies')}
          className={`flex items-center space-x-1.5 py-2.5 px-3 border-b-2 font-semibold transition-colors shrink-0 ${
            activeTab === 'replies'
              ? 'border-[#163A5F] text-[#163A5F] bg-white'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <MessageSquare className="w-3.5 h-3.5" />
          <span>Suggested Replies</span>
        </button>

        <button
          onClick={() => setActiveTab('actions')}
          className={`flex items-center space-x-1.5 py-2.5 px-3 border-b-2 font-semibold transition-colors shrink-0 ${
            activeTab === 'actions'
              ? 'border-[#163A5F] text-[#163A5F] bg-white'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <ListOrdered className="w-3.5 h-3.5" />
          <span>Next Best Action</span>
        </button>
      </div>

      {/* Tab Contents */}
      <div className="p-4 text-xs">
        {isLoadingAnalysis ? (
          <div className="py-8 flex flex-col items-center justify-center space-y-2">
            <Spinner size="md" message="Consulting AI Copilot..." />
            <p className="text-[11px] text-slate-400">
              Evaluating client messages, risk suitability, and banking context
            </p>
          </div>
        ) : !analysis && !isConfigError ? (
          <div className="py-6 text-center text-slate-500 space-y-2">
            <Sparkles className="w-6 h-6 text-slate-300 mx-auto" />
            <p className="font-semibold text-slate-700">AI Assistant Standing By</p>
            <p className="text-[11px] text-slate-400 max-w-sm mx-auto">
              Click &quot;Run Analysis&quot; to synthesize ticket facts, evaluate customer sentiment, detect inquiry intent, and generate advisory next-best actions.
            </p>
            <Button
              variant="outline"
              size="sm"
              onClick={handleRunAnalysis}
              className="mt-2"
              icon={<Sparkles className="w-3.5 h-3.5 text-blue-600" />}
            >
              Analyze Ticket
            </Button>
          </div>
        ) : (
          <>
            {/* TAB 1: OVERVIEW (SUMMARIZATION) */}
            {activeTab === 'overview' && analysis && (
              <div className="space-y-3.5">
                {/* Main Concern */}
                <div className="p-3 bg-blue-50/60 border border-blue-200 rounded-md">
                  <span className="text-[10px] font-bold text-blue-900 uppercase tracking-wide block mb-1">
                    Primary Concern
                  </span>
                  <p className="text-slate-800 font-medium leading-relaxed">
                    {analysis.summary.mainConcern}
                  </p>
                </div>

                {/* Important Facts */}
                <div>
                  <span className="text-[11px] font-bold text-slate-700 block mb-1">
                    Key Case Facts
                  </span>
                  <ul className="space-y-1 text-slate-600">
                    {analysis.summary.keyFacts.map((fact, i) => (
                      <li key={i} className="flex items-start space-x-1.5">
                        <span className="text-blue-500 font-bold">•</span>
                        <span>{fact}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Actions Taken & Unresolved Issues */}
                <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100 text-[11px]">
                  <div>
                    <span className="font-semibold text-slate-700 block mb-1">
                      Actions Taken
                    </span>
                    <ul className="space-y-0.5 text-slate-500">
                      {analysis.summary.actionsTaken.map((act, i) => (
                        <li key={i}>• {act}</li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <span className="font-semibold text-slate-700 block mb-1">
                      Unresolved Issues
                    </span>
                    <ul className="space-y-0.5 text-rose-700">
                      {analysis.summary.unresolvedIssues.map((iss, i) => (
                        <li key={i}>• {iss}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: SENTIMENT ANALYSIS */}
            {activeTab === 'sentiment' && analysis && (
              <div className="space-y-4">
                <div className="flex items-center justify-between p-3 bg-slate-50 border border-slate-200 rounded-md">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-400 block">
                      Client Sentiment Classification
                    </span>
                    <div className="mt-1 flex items-center space-x-2">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded text-xs font-semibold border ${
                          getSentimentBadge(analysis.sentiment.sentiment).classes
                        }`}
                      >
                        {getSentimentBadge(analysis.sentiment.sentiment).label}
                      </span>
                      <span className="text-slate-500 text-[11px]">
                        Confidence: {Math.round(analysis.sentiment.confidence * 100)}%
                      </span>
                    </div>
                  </div>

                  <div className="w-20 bg-slate-200 rounded-full h-2">
                    <div
                      className="bg-blue-600 h-2 rounded-full"
                      style={{
                        width: `${Math.round(analysis.sentiment.confidence * 100)}%`,
                      }}
                    />
                  </div>
                </div>

                <div>
                  <span className="text-[11px] font-semibold text-slate-700 block mb-1">
                    Analytical Reasoning
                  </span>
                  <p className="text-slate-600 leading-relaxed bg-white p-2.5 border border-slate-200 rounded text-[11px]">
                    {analysis.sentiment.reasoning}
                  </p>
                </div>

                {analysis.sentiment.customerMessageExcerpt && (
                  <div>
                    <span className="text-[11px] font-semibold text-slate-700 block mb-1">
                      Customer Message Excerpt
                    </span>
                    <blockquote className="p-2.5 bg-slate-50 border-l-2 border-blue-400 text-slate-700 italic text-[11px]">
                      &quot;{analysis.sentiment.customerMessageExcerpt}&quot;
                    </blockquote>
                  </div>
                )}

                <div className="p-2.5 bg-amber-50/70 border border-amber-200 rounded text-[11px] text-amber-800 flex items-start space-x-2">
                  <ShieldAlert className="w-3.5 h-3.5 text-amber-600 mt-0.5 shrink-0" />
                  <span>
                    Advisory Directive: Sentiment analysis is strictly diagnostic. AI never automatically modifies ticket priority or SLA thresholds.
                  </span>
                </div>
              </div>
            )}

            {/* TAB 3: INTENT & CATEGORY DETECTION */}
            {activeTab === 'intent' && analysis && (
              <div className="space-y-4">
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-md">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
                    Detected Client Intent
                  </span>
                  <p className="font-semibold text-slate-800 text-xs">
                    {analysis.intent.detectedIntent}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-1">
                    {analysis.intent.reasoning}
                  </p>
                </div>

                <div className="p-3 border border-slate-200 rounded-md space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <div>
                      <span className="text-slate-400 block text-[10px]">
                        Current Ticket Category:
                      </span>
                      <span className="font-medium text-slate-700">{currentCategory}</span>
                    </div>

                    <div className="text-right">
                      <span className="text-slate-400 block text-[10px]">
                        AI Suggested Category:
                      </span>
                      <span className="font-bold text-blue-700">
                        {analysis.intent.suggestedCategory}
                      </span>
                    </div>
                  </div>

                  {analysis.intent.suggestedCategory !== currentCategory &&
                    !categorySuggestionDismissed && (
                      <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                        <span className="text-[11px] text-slate-500">
                          Re-categorize case to {analysis.intent.suggestedCategory}?
                        </span>
                        <div className="flex items-center space-x-2">
                          <button
                            onClick={() => setCategorySuggestionDismissed(true)}
                            className="p-1 text-slate-400 hover:text-slate-600 rounded"
                            title="Dismiss Suggestion"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                          <Button
                            variant="primary"
                            size="sm"
                            className="text-xs py-1 px-2.5"
                            isLoading={isApplyingCategory}
                            onClick={handleApplyCategory}
                            icon={<Check className="w-3 h-3" />}
                          >
                            Apply Category
                          </Button>
                        </div>
                      </div>
                    )}
                </div>

                <p className="text-[10px] text-slate-400 italic">
                  Advisory Directive: Category classification requires explicit agent acceptance and never overwrites ticket metadata automatically.
                </p>
              </div>
            )}

            {/* TAB 4: SUGGESTED REPLIES */}
            {activeTab === 'replies' && (
              <div className="space-y-3.5">
                {/* Generation Controls */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-slate-100">
                  <div className="flex items-center space-x-1.5">
                    <span className="text-[11px] font-semibold text-slate-600">Style:</span>
                    <button
                      onClick={() => setSelectedStyle('concise')}
                      className={`px-2 py-1 rounded text-[11px] font-medium border ${
                        selectedStyle === 'concise'
                          ? 'bg-[#163A5F] text-white border-[#163A5F]'
                          : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      Concise
                    </button>
                    <button
                      onClick={() => setSelectedStyle('professional')}
                      className={`px-2 py-1 rounded text-[11px] font-medium border ${
                        selectedStyle === 'professional'
                          ? 'bg-[#163A5F] text-white border-[#163A5F]'
                          : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      Professional
                    </button>
                    <button
                      onClick={() => setSelectedStyle('detailed')}
                      className={`px-2 py-1 rounded text-[11px] font-medium border ${
                        selectedStyle === 'detailed'
                          ? 'bg-[#163A5F] text-white border-[#163A5F]'
                          : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      Detailed
                    </button>
                  </div>

                  <Button
                    variant="outline"
                    size="sm"
                    className="text-[11px] py-1 px-2"
                    isLoading={isLoadingReplies}
                    onClick={handleGenerateReplies}
                    icon={<Sparkles className="w-3 h-3 text-blue-600" />}
                  >
                    {replies ? 'Regenerate Drafts' : 'Generate Drafts'}
                  </Button>
                </div>

                {/* Optional Custom Instructions Input */}
                <div>
                  <input
                    type="text"
                    value={customPrompt}
                    onChange={(e) => setCustomPrompt(e.target.value)}
                    placeholder="Optional advisor guidance (e.g. mention liquidity lockup period)..."
                    className="w-full text-[11px] p-2 border border-slate-200 rounded focus:outline-none focus:ring-1 focus:ring-[#163A5F]"
                  />
                </div>

                {/* Editable Response Preview */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[11px] font-semibold text-slate-700">
                      Editable Response Draft
                    </span>
                    <span className="text-[10px] text-slate-400">
                      Modify before dispatch
                    </span>
                  </div>
                  <textarea
                    rows={4}
                    value={editableReply}
                    onChange={(e) => setEditableReply(e.target.value)}
                    placeholder={
                      isLoadingReplies
                        ? 'Drafting context-aware response...'
                        : 'Click "Generate Drafts" to compose personalized reply variations.'
                    }
                    className="w-full text-xs p-2.5 border border-slate-300 rounded-md focus:outline-none focus:ring-1 focus:ring-[#163A5F] resize-y leading-relaxed bg-white"
                  />
                </div>

                {/* Response Action Buttons */}
                <div className="flex items-center justify-between pt-1">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={!editableReply.trim()}
                    onClick={() => {
                      onInsertReply(editableReply.trim());
                      setSuccessBanner('Draft inserted into response composer.');
                      setTimeout(() => setSuccessBanner(null), 3000);
                    }}
                    icon={<CornerDownLeft className="w-3 h-3" />}
                  >
                    Insert in Box
                  </Button>

                  <Button
                    variant="primary"
                    size="sm"
                    disabled={!editableReply.trim()}
                    isLoading={isSendingReply}
                    onClick={handleSendDirect}
                    icon={<Send className="w-3 h-3" />}
                  >
                    Send to Client
                  </Button>
                </div>

                <p className="text-[10px] text-slate-400 italic">
                  Advisory Directive: AI drafts require explicit agent action before dispatch. Never make financial promises, interest commitments, or regulatory guarantees.
                </p>
              </div>
            )}

            {/* TAB 5: NEXT BEST ACTION */}
            {activeTab === 'actions' && analysis && (
              <div className="space-y-2.5">
                <span className="text-[11px] font-bold text-slate-700 block">
                  Recommended Advisory Actions ({analysis.nextBestActions.length})
                </span>

                {analysis.nextBestActions.map((action, i) => {
                  const actionKey = `action_${i}`;
                  const isDone = !!checkedActions[actionKey];

                  return (
                    <div
                      key={i}
                      onClick={() => toggleActionChecked(actionKey)}
                      className={`p-2.5 border rounded-md cursor-pointer transition-colors ${
                        isDone
                          ? 'bg-slate-50 border-slate-200 opacity-60'
                          : 'bg-white border-slate-200 hover:border-blue-300'
                      }`}
                    >
                      <div className="flex items-start space-x-2.5">
                        <input
                          type="checkbox"
                          checked={isDone}
                          onChange={() => {}}
                          className="mt-0.5 rounded text-[#163A5F] focus:ring-0 cursor-pointer"
                        />
                        <div className="flex-1">
                          <div className="flex items-center justify-between">
                            <span
                              className={`font-semibold text-xs ${
                                isDone ? 'line-through text-slate-400' : 'text-slate-800'
                              }`}
                            >
                              {action.actionTitle}
                            </span>
                            <span
                              className={`text-[9px] font-bold uppercase px-1.5 py-0.2 rounded border ${
                                action.priority?.toLowerCase() === 'high'
                                  ? 'bg-rose-50 text-rose-700 border-rose-200'
                                  : action.priority?.toLowerCase() === 'medium'
                                  ? 'bg-amber-50 text-amber-700 border-amber-200'
                                  : 'bg-slate-100 text-slate-600 border-slate-200'
                              }`}
                            >
                              {action.priority}
                            </span>
                          </div>
                          <p
                            className={`text-[11px] mt-0.5 leading-normal ${
                              isDone ? 'line-through text-slate-400' : 'text-slate-600'
                            }`}
                          >
                            {action.description}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}

                <p className="text-[10px] text-slate-400 italic pt-1">
                  Advisory Directive: Recommended next-best actions are non-binding operational guidance tailored to client suitability rules.
                </p>
              </div>
            )}
          </>
        )}
      </div>
    </Card>
  );
};
