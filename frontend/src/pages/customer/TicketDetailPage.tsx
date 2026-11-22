import React, { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ticketsApi } from '../../api/tickets';
import { useAuth } from '../../context/AuthContext';
import { TicketResponse } from '../../types/ticket';
import {
  formatDate,
  getTicketPriorityMeta,
  getTicketStatusMeta,
} from '../../utils/formatters';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Spinner } from '../../components/common/Spinner';
import { Alert } from '../../components/common/Alert';
import {
  ArrowLeft,
  Send,
  User,
  Shield,
} from 'lucide-react';

export const TicketDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [ticket, setTicket] = useState<TicketResponse | null>(null);
  const [replyMessage, setReplyMessage] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSending, setIsSending] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const loadTicket = async () => {
    if (!id) return;
    setIsLoading(true);
    setError(null);
    try {
      const data = await ticketsApi.getTicketById(id);
      setTicket(data);
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
          'Unable to retrieve ticket conversation thread from the banking server.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadTicket();
  }, [id]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [ticket?.messages]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyMessage.trim() || !id) return;

    setIsSending(true);
    try {
      const newMsg = await ticketsApi.addMessage(id, {
        message: replyMessage.trim(),
      });

      if (ticket) {
        setTicket({
          ...ticket,
          messages: [...ticket.messages, newMsg],
        });
      }
      setReplyMessage('');
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
          'Failed to send message to advisory desk. Please try again.'
      );
    } finally {
      setIsSending(false);
    }
  };

  if (isLoading) {
    return (
      <div className="py-16">
        <Spinner size="lg" message="Loading secure advisory message thread..." />
      </div>
    );
  }

  if (error || !ticket) {
    return (
      <div className="space-y-4">
        <Alert
          type="error"
          message={error || 'Ticket not found or access denied.'}
        />
        <Button
          variant="outline"
          size="sm"
          onClick={() => navigate('/tickets')}
          icon={<ArrowLeft className="w-4 h-4" />}
        >
          Back to Tickets
        </Button>
      </div>
    );
  }

  const statusMeta = getTicketStatusMeta(ticket.status);
  const priorityMeta = getTicketPriorityMeta(ticket.priority);

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="bg-white rounded-lg border border-slate-200 p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <span className="font-mono text-xs font-semibold text-slate-500">
              {ticket.ticketNumber}
            </span>
            <span
              className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-medium border ${statusMeta.color}`}
            >
              {statusMeta.label}
            </span>
            <span
              className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-medium border ${priorityMeta.color}`}
            >
              {priorityMeta.label} Priority
            </span>
          </div>

          <h1 className="text-xl font-bold text-slate-800 mt-1">
            {ticket.subject}
          </h1>

          <p className="text-xs text-slate-500 mt-0.5">
            Category: <span className="font-medium text-slate-700">{ticket.category}</span> • Created {formatDate(ticket.createdAt)}
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={() => navigate('/tickets')}
          icon={<ArrowLeft className="w-4 h-4" />}
        >
          All Tickets
        </Button>
      </div>

      {/* Messages Thread Container */}
      <Card title="Secured Communication Thread" subtitle="Direct audit trail of customer inquiry and banking responses">
        <div className="space-y-4 mb-6 max-h-[480px] overflow-y-auto p-2">
          {ticket.messages.map((msg) => {
            const isClient = msg.senderRole === 'Customer' || msg.senderId === user?.id;
            return (
              <div
                key={msg.id}
                className={`flex flex-col ${isClient ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-lg p-4 border text-xs leading-relaxed ${
                    isClient
                      ? 'bg-[#163A5F] text-white border-[#163A5F] shadow-sm'
                      : 'bg-white text-slate-800 border-slate-200 shadow-sm'
                  }`}
                >
                  <div
                    className={`flex items-center justify-between gap-4 mb-2 pb-1.5 border-b text-[10px] font-medium ${
                      isClient ? 'border-white/20 text-slate-200' : 'border-slate-100 text-slate-400'
                    }`}
                  >
                    <span className="flex items-center space-x-1">
                      {isClient ? (
                        <User className="w-3 h-3 mr-0.5" />
                      ) : (
                        <Shield className="w-3 h-3 mr-0.5 text-[#2A9D8F]" />
                      )}
                      <span>{msg.senderName} ({msg.senderRole})</span>
                    </span>
                    <span>{formatDate(msg.sentAt)}</span>
                  </div>
                  <p className="whitespace-pre-wrap">{msg.messageText}</p>
                </div>
              </div>
            );
          })}
          <div ref={messagesEndRef} />
        </div>

        {/* Reply Editor */}
        {ticket.status === 4 || ticket.status === 5 ? (
          <div className="p-3 bg-slate-50 border border-slate-200 rounded-md text-center text-xs text-slate-500">
            This inquiry thread has been marked as {statusMeta.label}. Open a new ticket if further support is needed.
          </div>
        ) : (
          <form onSubmit={handleSendMessage} className="pt-4 border-t border-slate-100">
            <div className="flex gap-3">
              <textarea
                rows={2}
                value={replyMessage}
                onChange={(e) => setReplyMessage(e.target.value)}
                placeholder="Type your response to the support team..."
                required
                className="flex-1 px-3 py-2 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:border-[#163A5F] focus:ring-1 focus:ring-[#163A5F]"
              />
              <Button
                type="submit"
                variant="primary"
                size="md"
                isLoading={isSending}
                icon={<Send className="w-4 h-4" />}
                className="self-end"
              >
                Send
              </Button>
            </div>
          </form>
        )}
      </Card>
    </div>
  );
};
