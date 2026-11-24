import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ticketsApi } from '../../api/tickets';
import {
  CustomerContextResponse,
  TicketPriority,
  TicketResponse,
  TicketStatus,
} from '../../types/ticket';
import { useAuth } from '../../context/AuthContext';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Spinner } from '../../components/common/Spinner';
import { Alert } from '../../components/common/Alert';
import {
  formatCurrency,
  formatDate,
  getApplicationStatusMeta,
  getKycStatusMeta,
  getTicketPriorityMeta,
  getTicketStatusMeta,
} from '../../utils/formatters';
import {
  ArrowLeft,
  Send,
  User,
  Download,
  ExternalLink,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import { AiAssistantDock } from '../../components/agent/AiAssistantDock';
import { Modal } from '../../components/common/Modal';
import { kycApi } from '../../api/kyc';

export const AgentTicketDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [ticket, setTicket] = useState<TicketResponse | null>(null);
  const [customerContext, setCustomerContext] = useState<CustomerContextResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [replyText, setReplyText] = useState('');
  const [isSendingReply, setIsSendingReply] = useState(false);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [isUpdatingPriority, setIsUpdatingPriority] = useState(false);
  const [isClaiming, setIsClaiming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successBanner, setSuccessBanner] = useState<string | null>(null);

  // KYC review state
  const [rejectDocId, setRejectDocId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState<string>('');
  const [isRejectModalOpen, setIsRejectModalOpen] = useState<boolean>(false);
  const [isSubmittingKycReview, setIsSubmittingKycReview] = useState<boolean>(false);

  const handleDownloadKyc = async (docId: string) => {
    try {
      const { downloadUrl } = await kycApi.getDownloadUrl(docId);
      window.open(downloadUrl, '_blank');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to generate presigned download URL for KYC document.');
    }
  };

  const handleReviewKyc = async (docId: string, status: 2 | 3, reason?: string) => {
    setIsSubmittingKycReview(true);
    try {
      await kycApi.reviewKycDocument(docId, {
        status,
        rejectionReason: reason,
      });
      setSuccessBanner(`KYC Document successfully ${status === 2 ? 'verified' : 'rejected'}.`);
      if (status === 3) {
        setIsRejectModalOpen(false);
        setRejectDocId(null);
        setRejectReason('');
      }
      await fetchTicketAndContext();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to update KYC document review status.');
    } finally {
      setIsSubmittingKycReview(false);
    }
  };

  const fetchTicketAndContext = async () => {
    if (!id) return;
    setIsLoading(true);
    setError(null);
    try {
      const [ticketData, contextData] = await Promise.all([
        ticketsApi.getTicketById(id),
        ticketsApi.getCustomerContext(id),
      ]);
      setTicket(ticketData);
      setCustomerContext(contextData);
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
          'Failed to load ticket details or customer context.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchTicketAndContext();
  }, [id]);

  const handleStatusChange = async (newStatus: TicketStatus) => {
    if (!id || !ticket) return;
    setIsUpdatingStatus(true);
    try {
      const updated = await ticketsApi.updateStatus(id, { status: newStatus });
      setTicket(updated);
      setSuccessBanner(`Ticket status successfully updated to ${getTicketStatusMeta(newStatus).label}`);
      setTimeout(() => setSuccessBanner(null), 4000);
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to update ticket status.');
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const handlePriorityChange = async (newPriority: TicketPriority) => {
    if (!id || !ticket) return;
    setIsUpdatingPriority(true);
    try {
      const updated = await ticketsApi.updatePriority(id, { priority: newPriority });
      setTicket(updated);
      setSuccessBanner(`Ticket priority updated to ${getTicketPriorityMeta(newPriority).label}`);
      setTimeout(() => setSuccessBanner(null), 4000);
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to update ticket priority.');
    } finally {
      setIsUpdatingPriority(false);
    }
  };

  const handleClaim = async () => {
    if (!id) return;
    setIsClaiming(true);
    try {
      const updated = await ticketsApi.claimTicket(id);
      setTicket(updated);
      setSuccessBanner('You have successfully claimed this ticket.');
      setTimeout(() => setSuccessBanner(null), 4000);
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to claim ticket.');
    } finally {
      setIsClaiming(false);
    }
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id || !replyText.trim()) return;

    setIsSendingReply(true);
    try {
      await ticketsApi.addMessage(id, { message: replyText.trim() });
      setReplyText('');
      const updatedTicket = await ticketsApi.getTicketById(id);
      setTicket(updatedTicket);
      setSuccessBanner('Agent reply delivered to client.');
      setTimeout(() => setSuccessBanner(null), 4000);
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to send agent reply.');
    } finally {
      setIsSendingReply(false);
    }
  };

  const handleApplyCategory = (newCategory: string) => {
    setTicket((prev) => (prev ? { ...prev, category: newCategory } : null));
    setSuccessBanner(`Ticket category updated to '${newCategory}'.`);
    setTimeout(() => setSuccessBanner(null), 4000);
  };

  const handleInsertReply = (text: string) => {
    setReplyText(text);
  };

  const handleSendDirectReply = async (text: string) => {
    if (!id || !text.trim()) return;
    setIsSendingReply(true);
    try {
      await ticketsApi.addMessage(id, { message: text.trim() });
      setReplyText('');
      const updatedTicket = await ticketsApi.getTicketById(id);
      setTicket(updatedTicket);
      setSuccessBanner('AI-suggested reply reviewed and sent to client.');
      setTimeout(() => setSuccessBanner(null), 4000);
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to send reply.');
    } finally {
      setIsSendingReply(false);
    }
  };

  if (isLoading) {
    return (
      <div className="py-20 flex justify-center">
        <Spinner size="lg" message="Loading ticket intelligence & customer profile..." />
      </div>
    );
  }

  if (!ticket) {
    return (
      <div className="py-12">
        <Alert type="error" message="Ticket not found or inaccessible." />
        <Button variant="outline" className="mt-4" onClick={() => navigate('/agent/tickets')}>
          Return to Queue
        </Button>
      </div>
    );
  }

  const statusMeta = getTicketStatusMeta(ticket.status);

  return (
    <div className="space-y-6">
      {/* Top Navigation & Status Bar */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-3 border-b border-slate-200">
        <div>
          <button
            onClick={() => navigate('/agent/tickets')}
            className="inline-flex items-center text-xs font-semibold text-slate-500 hover:text-[#163A5F] mb-1.5 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5 mr-1" /> Back to Support Queue
          </button>
          <div className="flex items-center space-x-3">
            <h1 className="text-xl font-bold text-slate-800">
              {ticket.ticketNumber}: {ticket.subject}
            </h1>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Category:{' '}
            <span className="font-medium text-slate-700">{ticket.category}</span> • Created:{' '}
            {formatDate(ticket.createdAt)}
          </p>
        </div>

        {/* Live Controls */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Claim Button */}
          {!ticket.assignedAgentId && (
            <Button
              variant="outline"
              size="sm"
              isLoading={isClaiming}
              onClick={handleClaim}
              className="text-xs"
            >
              Claim Ticket
            </Button>
          )}

          {/* Status Selector */}
          <div className="flex items-center space-x-1.5 bg-white border border-slate-300 rounded-md px-2.5 py-1 shadow-sm">
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
              Status:
            </span>
            <select
              value={ticket.status}
              disabled={isUpdatingStatus}
              onChange={(e) => handleStatusChange(parseInt(e.target.value, 10) as TicketStatus)}
              className="text-xs font-medium bg-transparent focus:outline-none text-slate-800 cursor-pointer"
            >
              <option value="1">Open</option>
              <option value="2">In Progress</option>
              <option value="3">Pending Customer</option>
              <option value="4">Resolved</option>
              <option value="5">Closed</option>
            </select>
          </div>

          {/* Priority Selector */}
          <div className="flex items-center space-x-1.5 bg-white border border-slate-300 rounded-md px-2.5 py-1 shadow-sm">
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
              Priority:
            </span>
            <select
              value={ticket.priority}
              disabled={isUpdatingPriority}
              onChange={(e) =>
                handlePriorityChange(parseInt(e.target.value, 10) as TicketPriority)
              }
              className="text-xs font-medium bg-transparent focus:outline-none text-slate-800 cursor-pointer"
            >
              <option value="1">Low</option>
              <option value="2">Medium</option>
              <option value="3">High</option>
              <option value="4">Critical</option>
            </select>
          </div>
        </div>
      </div>

      {successBanner && <Alert type="success" message={successBanner} />}
      {error && <Alert type="error" message={error} />}

      {/* 2-Column Split: Conversation on Left, Customer Context on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: Conversation Thread & Reply Box (7 Cols) */}
        <div className="lg:col-span-7 space-y-5">
          <Card
            title="Conversation History"
            subtitle={`${ticket.messages.length} total interaction(s)`}
            action={
              <span
                className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium border ${statusMeta.color}`}
              >
                {statusMeta.label}
              </span>
            }
          >
            <div className="space-y-4 max-h-[500px] overflow-y-auto pr-1">
              {ticket.messages.map((msg) => {
                const isCustomer = msg.senderRole === 'Customer';
                const isCurrentAgent = msg.senderId === user?.id;

                return (
                  <div
                    key={msg.id}
                    className={`p-4 rounded-lg text-xs leading-relaxed border ${
                      isCustomer
                        ? 'bg-slate-50 border-slate-200'
                        : isCurrentAgent
                        ? 'bg-blue-50/70 border-blue-200 ml-4'
                        : 'bg-purple-50/70 border-purple-200 ml-4'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center space-x-2">
                        <span className="font-semibold text-slate-800">
                          {msg.senderName}
                        </span>
                        <span
                          className={`text-[10px] font-medium px-1.5 py-0.2 rounded border ${
                            isCustomer
                              ? 'bg-slate-200 text-slate-700 border-slate-300'
                              : 'bg-[#163A5F] text-white border-[#163A5F]'
                          }`}
                        >
                          {msg.senderRole}
                        </span>
                      </div>
                      <span className="text-[11px] text-slate-400">
                        {formatDate(msg.sentAt)}
                      </span>
                    </div>
                    <p className="text-slate-700 whitespace-pre-wrap">{msg.messageText}</p>
                  </div>
                );
              })}
            </div>
          </Card>

          {/* Agent Reply Box */}
          <Card title="Compose Agent Response">
            <form onSubmit={handleSendReply} className="space-y-3">
              <div>
                <textarea
                  rows={4}
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Draft clear, professional advice for this wealth client. Reference relevant application guidelines or account statuses..."
                  className="w-full text-xs p-3 border border-slate-300 rounded-md focus:outline-none focus:ring-1 focus:ring-[#163A5F] leading-relaxed resize-y"
                  required
                />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-slate-400">
                  Transmitted directly to client portal and archived in audit trail.
                </span>
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  isLoading={isSendingReply}
                  disabled={!replyText.trim()}
                  icon={<Send className="w-3.5 h-3.5" />}
                >
                  Send Response
                </Button>
              </div>
            </form>
          </Card>
        </div>

        {/* RIGHT COLUMN: Customer Context Panel & AI Assistant Dock (5 Cols) */}
        <div className="lg:col-span-5 space-y-5">
          {/* Phase 5 AI Assistant Copilot Dock */}
          {ticket && (
            <AiAssistantDock
              ticketId={ticket.id}
              currentCategory={ticket.category}
              onApplyCategory={handleApplyCategory}
              onInsertReply={handleInsertReply}
              onSendDirectReply={handleSendDirectReply}
            />
          )}

          {/* Customer Profile & Financial Tier */}
          <Card title="Client Profile & Risk Overview">
            {customerContext?.profile ? (
              <div className="space-y-3 text-xs">
                <div className="flex items-center space-x-3 pb-3 border-b border-slate-100">
                  <div className="w-9 h-9 rounded-full bg-[#163A5F]/10 text-[#163A5F] flex items-center justify-center font-bold">
                    <User className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="font-bold text-slate-800">{customerContext.profile.fullName}</h4>
                    <p className="text-slate-500 text-[11px]">{customerContext.profile.email}</p>
                    {customerContext.profile.phoneNumber && (
                      <p className="text-slate-400 text-[10px]">{customerContext.profile.phoneNumber}</p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <div>
                    <span className="text-slate-400 block">Risk Profile:</span>
                    <span className="font-semibold text-slate-700">
                      {customerContext.profile.riskTolerance === 3
                        ? 'Aggressive'
                        : customerContext.profile.riskTolerance === 2
                        ? 'Moderate'
                        : 'Conservative'}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">KYC Tier:</span>
                    <span className="inline-block font-semibold px-1.5 py-0.2 rounded border bg-emerald-50 text-emerald-700 border-emerald-200">
                      {customerContext.profile.kycTier || 'Verified Tier'}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Reported Income:</span>
                    <span className="font-semibold text-slate-700">
                      {customerContext.profile.annualIncome
                        ? formatCurrency(customerContext.profile.annualIncome)
                        : '—'}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Occupation:</span>
                    <span className="font-semibold text-slate-700">
                      {customerContext.profile.occupation || 'Executive'}
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-400">Loading profile...</p>
            )}
          </Card>

          {/* Related Banking Applications */}
          <Card
            title="Active Banking Applications"
            subtitle={`${customerContext?.applications?.length ?? 0} application(s) on file`}
          >
            {!customerContext?.applications?.length ? (
              <p className="text-xs text-slate-400 italic">No applications submitted yet.</p>
            ) : (
              <div className="space-y-2.5">
                {customerContext.applications.map((app) => {
                  const meta = getApplicationStatusMeta(app.status as any);
                  return (
                    <div
                      key={app.id}
                      className="p-2.5 bg-slate-50 border border-slate-200 rounded text-xs flex items-center justify-between"
                    >
                      <div>
                        <div className="font-semibold text-slate-800">
                          {app.productName}
                        </div>
                        <div className="text-[10px] text-slate-500">
                          {app.applicationNumber} • {formatCurrency(app.requestedAmount)}
                        </div>
                      </div>
                      <div className="flex items-center space-x-1.5">
                        <span
                          className={`text-[10px] font-medium px-2 py-0.5 rounded border ${meta.color}`}
                        >
                          {meta.label}
                        </span>
                        <button
                          onClick={() => navigate(`/agent/applications/${app.id}`)}
                          className="p-1 text-slate-400 hover:text-[#163A5F] hover:bg-slate-200/60 rounded transition-colors"
                          title="Review Application"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>

          {/* KYC Documents */}
          <Card
            title="KYC Compliance Records"
            subtitle={`${customerContext?.kycDocuments?.length ?? 0} document(s) uploaded`}
          >
            {!customerContext?.kycDocuments?.length ? (
              <p className="text-xs text-slate-400 italic">No KYC documents registered yet.</p>
            ) : (
              <div className="space-y-2 text-xs">
                {customerContext.kycDocuments.map((doc) => {
                  const kycMeta = getKycStatusMeta(doc.status as any);
                  return (
                    <div
                      key={doc.id}
                      className="p-2.5 bg-slate-50 border border-slate-200 rounded space-y-1.5"
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="font-medium text-slate-800">{doc.documentType}</div>
                          <div className="text-[10px] text-slate-400">
                            Uploaded: {formatDate(doc.uploadedAt)}
                          </div>
                        </div>
                        <div className="flex items-center space-x-1">
                          <span
                            className={`text-[10px] font-medium px-1.5 py-0.5 rounded border ${kycMeta.color}`}
                          >
                            {kycMeta.label}
                          </span>
                          <button
                            onClick={() => handleDownloadKyc(doc.id)}
                            className="p-1 text-slate-400 hover:text-[#163A5F] hover:bg-slate-200/60 rounded transition-colors"
                            title="Download KYC File from S3"
                          >
                            <Download className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {doc.status === 1 && (
                        <div className="flex items-center justify-end space-x-2 pt-1 border-t border-slate-200/60">
                          <button
                            disabled={isSubmittingKycReview}
                            onClick={() => handleReviewKyc(doc.id, 2)}
                            className="inline-flex items-center space-x-1 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded transition-colors disabled:opacity-50"
                          >
                            <CheckCircle2 className="w-3 h-3" />
                            <span>Verify</span>
                          </button>
                          <button
                            disabled={isSubmittingKycReview}
                            onClick={() => {
                              setRejectDocId(doc.id);
                              setRejectReason('');
                              setIsRejectModalOpen(true);
                            }}
                            className="inline-flex items-center space-x-1 px-2 py-0.5 text-[11px] font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded transition-colors disabled:opacity-50"
                          >
                            <XCircle className="w-3 h-3" />
                            <span>Reject</span>
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </Card>

          {/* Prior Support Tickets */}
          <Card
            title="Prior Support Tickets"
            subtitle="Previous customer touchpoints"
          >
            {!customerContext?.previousTickets?.length ? (
              <p className="text-xs text-slate-400 italic">No prior tickets recorded.</p>
            ) : (
              <div className="space-y-2 text-xs">
                {customerContext.previousTickets.map((t) => {
                  const tStatus = getTicketStatusMeta(t.status as any);
                  return (
                    <div
                      key={t.id}
                      onClick={() => navigate(`/agent/tickets/${t.id}`)}
                      className="p-2 bg-slate-50 border border-slate-200 rounded hover:border-slate-300 cursor-pointer flex items-center justify-between"
                    >
                      <div className="truncate max-w-[190px]">
                        <div className="font-medium text-slate-800 truncate">
                          {t.subject}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          {t.ticketNumber} • {formatDate(t.createdAt)}
                        </div>
                      </div>
                      <span
                        className={`text-[10px] font-medium px-1.5 py-0.5 rounded border ${tStatus.color}`}
                      >
                        {tStatus.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        </div>
      </div>

      {/* KYC Rejection Modal */}
      <Modal
        isOpen={isRejectModalOpen}
        onClose={() => {
          if (!isSubmittingKycReview) {
            setIsRejectModalOpen(false);
            setRejectDocId(null);
          }
        }}
        title="Reject KYC Document"
        subtitle="Specify the regulatory or verification defect for this document"
        maxWidth="sm"
      >
        <div className="space-y-4 text-xs">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Rejection Reason <span className="text-rose-500">*</span>
            </label>
            <textarea
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-1 focus:border-[#163A5F] focus:ring-[#163A5F]"
              rows={3}
              placeholder="e.g. Expired passport, blurry image, address mismatch..."
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
            />
          </div>

          <div className="flex justify-end space-x-2 pt-2 border-t border-slate-100">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isSubmittingKycReview}
              onClick={() => {
                setIsRejectModalOpen(false);
                setRejectDocId(null);
              }}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="danger"
              size="sm"
              isLoading={isSubmittingKycReview}
              disabled={!rejectReason.trim()}
              onClick={() => {
                if (rejectDocId && rejectReason.trim()) {
                  handleReviewKyc(rejectDocId, 3, rejectReason.trim());
                }
              }}
            >
              Confirm Rejection
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
