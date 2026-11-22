import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ticketsApi } from '../../api/tickets';
import { TicketPriority, TicketResponse } from '../../types/ticket';
import {
  formatDate,
  getTicketPriorityMeta,
  getTicketStatusMeta,
} from '../../utils/formatters';
import { Button } from '../../components/common/Button';
import { Modal } from '../../components/common/Modal';
import { Input } from '../../components/common/Input';
import { Select } from '../../components/common/Select';
import { Spinner } from '../../components/common/Spinner';
import { Alert } from '../../components/common/Alert';
import { EmptyState } from '../../components/common/EmptyState';
import {
  Headphones,
  PlusCircle,
  MessageSquare,
  ArrowRight,
} from 'lucide-react';

export const TicketsListPage: React.FC = () => {
  const navigate = useNavigate();

  const [tickets, setTickets] = useState<TicketResponse[]>([]);
  const [filterStatus, setFilterStatus] = useState<string>('ALL');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // New Ticket Modal State
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [subject, setSubject] = useState<string>('');
  const [category, setCategory] = useState<string>('Portfolio Management');
  const [priority, setPriority] = useState<number>(2); // 2: Medium
  const [initialMessage, setInitialMessage] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [modalError, setModalError] = useState<string | null>(null);
  const [successBanner, setSuccessBanner] = useState<string | null>(null);

  const loadTickets = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await ticketsApi.getTickets();
      setTickets(data);
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
          'Unable to retrieve support tickets from the banking server.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadTickets();
  }, []);

  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError(null);

    if (!subject.trim()) {
      setModalError('Please enter a ticket subject.');
      return;
    }
    if (!initialMessage.trim()) {
      setModalError('Please enter your inquiry details or question.');
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await ticketsApi.createTicket({
        subject: subject.trim(),
        category,
        priority: priority as TicketPriority,
        initialMessage: initialMessage.trim(),
      });

      setSuccessBanner(
        `Support ticket ${response.ticketNumber} created successfully. An advisory specialist has been notified.`
      );
      setIsModalOpen(false);
      setSubject('');
      setInitialMessage('');
      await loadTickets();
      navigate(`/tickets/${response.id}`);
    } catch (err: any) {
      setModalError(
        err.response?.data?.message ||
          'Failed to create support ticket. Please verify inputs and try again.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const filteredTickets = tickets.filter((t) => {
    if (filterStatus === 'ALL') return true;
    if (filterStatus === 'ACTIVE') return t.status === 1 || t.status === 2 || t.status === 3;
    if (filterStatus === 'RESOLVED') return t.status === 4 || t.status === 5;
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-lg border border-slate-200 p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center space-x-1.5 px-2.5 py-0.5 rounded bg-sky-50 text-[#163A5F] text-[11px] font-semibold mb-1.5">
            <Headphones className="w-3.5 h-3.5" />
            <span>Advisory Support</span>
          </div>
          <h1 className="text-xl font-bold text-slate-800">
            Customer Support & Advisory Inquiries
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Directly communicate with your dedicated portfolio officer and compliance managers.
          </p>
        </div>

        <Button
          variant="primary"
          size="sm"
          onClick={() => {
            setModalError(null);
            setIsModalOpen(true);
          }}
          icon={<PlusCircle className="w-4 h-4" />}
        >
          Create Support Ticket
        </Button>
      </div>

      {successBanner && (
        <Alert
          type="success"
          message={successBanner}
          onClose={() => setSuccessBanner(null)}
        />
      )}

      {error && (
        <Alert
          type="error"
          message={error}
          onClose={() => setError(null)}
        />
      )}

      {/* Filter Tabs */}
      <div className="flex items-center space-x-2">
        {[
          { id: 'ALL', label: `All Inquiries (${tickets.length})` },
          {
            id: 'ACTIVE',
            label: `Active (${
              tickets.filter((t) => t.status === 1 || t.status === 2 || t.status === 3).length
            })`,
          },
          {
            id: 'RESOLVED',
            label: `Resolved (${tickets.filter((t) => t.status === 4 || t.status === 5).length})`,
          },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setFilterStatus(tab.id)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors border ${
              filterStatus === tab.id
                ? 'bg-[#163A5F] text-white border-[#163A5F]'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tickets List */}
      {isLoading ? (
        <div className="py-16">
          <Spinner size="lg" message="Loading support inquiries from SQL Server..." />
        </div>
      ) : filteredTickets.length === 0 ? (
        <EmptyState
          icon={<MessageSquare className="w-6 h-6" />}
          title="No support inquiries found"
          description="Have questions regarding an active allocation, KYC requirements, or wire instructions? Create a ticket."
          action={
            <Button
              variant="primary"
              size="sm"
              onClick={() => setIsModalOpen(true)}
            >
              Open New Ticket
            </Button>
          }
        />
      ) : (
        <div className="bg-white rounded-lg border border-slate-200 overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider">
                  <th className="py-3 px-4">Ticket #</th>
                  <th className="py-3 px-4">Subject</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Priority</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Created Date</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredTickets.map((t) => {
                  const statusMeta = getTicketStatusMeta(t.status);
                  const priorityMeta = getTicketPriorityMeta(t.priority);
                  return (
                    <tr
                      key={t.id}
                      onClick={() => navigate(`/tickets/${t.id}`)}
                      className="hover:bg-slate-50/70 cursor-pointer transition-colors"
                    >
                      <td className="py-3.5 px-4 font-mono font-medium text-slate-900">
                        {t.ticketNumber}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-slate-800 line-clamp-1">{t.subject}</div>
                        <div className="text-[11px] text-slate-500">
                          {t.messages?.length || 1} message{t.messages?.length !== 1 ? 's' : ''} in thread
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-slate-600 font-medium">{t.category}</td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-medium border ${priorityMeta.color}`}
                        >
                          {priorityMeta.label}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-medium border ${statusMeta.color}`}
                        >
                          {statusMeta.label}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-slate-500">{formatDate(t.createdAt)}</td>
                      <td className="py-3.5 px-4 text-right">
                        <span className="text-[#163A5F] hover:text-[#2A9D8F] font-semibold inline-flex items-center">
                          View Thread <ArrowRight className="w-3.5 h-3.5 ml-1" />
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal: New Ticket */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Create Wealth Advisory Support Ticket"
        subtitle="Initiate a secure inquiry with your portfolio management desk"
        maxWidth="lg"
      >
        <form onSubmit={handleCreateTicket} className="space-y-4 text-xs">
          {modalError && (
            <Alert
              type="error"
              message={modalError}
              onClose={() => setModalError(null)}
            />
          )}

          <Input
            label="Inquiry Subject"
            type="text"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="e.g. Allocation inquiry for municipal bond portfolio"
            required
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Select
              label="Classification Category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              options={[
                { value: 'Portfolio Management', label: 'Portfolio Management' },
                { value: 'Fixed Income & Rates', label: 'Fixed Income & Rates' },
                { value: 'KYC & Compliance', label: 'KYC & Compliance' },
                { value: 'Wire & Custody', label: 'Wire & Custodial Operations' },
                { value: 'Technical Support', label: 'Technical & Access Support' },
              ]}
            />

            <Select
              label="Priority Level"
              value={priority}
              onChange={(e) => setPriority(Number(e.target.value))}
              options={[
                { value: 1, label: 'Low - General Question' },
                { value: 2, label: 'Medium - Routine Request' },
                { value: 3, label: 'High - Action Required' },
                { value: 4, label: 'Critical - Time-Sensitive' },
              ]}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Initial Message Details <span className="text-rose-500">*</span>
            </label>
            <textarea
              rows={4}
              value={initialMessage}
              onChange={(e) => setInitialMessage(e.target.value)}
              placeholder="Provide complete context regarding your inquiry..."
              required
              className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:border-[#163A5F] focus:ring-1 focus:ring-[#163A5F]"
            />
          </div>

          <div className="pt-4 border-t border-slate-100 flex justify-end space-x-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              isLoading={isSubmitting}
            >
              Submit Ticket
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
