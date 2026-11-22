import React, { useEffect, useState, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ticketsApi } from '../../api/tickets';
import { TicketResponse } from '../../types/ticket';
import { useAuth } from '../../context/AuthContext';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Spinner } from '../../components/common/Spinner';
import { Alert } from '../../components/common/Alert';
import {
  getTicketPriorityMeta,
  getTicketStatusMeta,
  formatDate,
} from '../../utils/formatters';
import { Search, RotateCcw, UserCheck, Inbox, ListFilter } from 'lucide-react';

export const AgentTicketsQueuePage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuth();

  const [tickets, setTickets] = useState<TicketResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [claimingId, setClaimingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Filters state initialized from searchParams
  const [activeTab, setActiveTab] = useState<'all' | 'mine' | 'unassigned'>(
    (searchParams.get('tab') as 'all' | 'mine' | 'unassigned') || 'all'
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>(
    searchParams.get('status') || 'all'
  );
  const [priorityFilter, setPriorityFilter] = useState<string>(
    searchParams.get('priority') || 'all'
  );
  const [categoryFilter, setCategoryFilter] = useState<string>('all');

  const fetchTickets = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await ticketsApi.getTickets();
      setTickets(data);
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
          'Failed to load support tickets. Please verify your connection.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchTickets();
  }, []);

  // Update state if URL query params change
  useEffect(() => {
    const tabParam = searchParams.get('tab');
    if (tabParam === 'mine' || tabParam === 'unassigned' || tabParam === 'all') {
      setActiveTab(tabParam);
    }
    const statusParam = searchParams.get('status');
    if (statusParam) setStatusFilter(statusParam);
    const priorityParam = searchParams.get('priority');
    if (priorityParam) setPriorityFilter(priorityParam);
  }, [searchParams]);

  const handleClaim = async (ticketId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setClaimingId(ticketId);
    try {
      await ticketsApi.claimTicket(ticketId);
      await fetchTickets();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to claim ticket.');
    } finally {
      setClaimingId(null);
    }
  };

  const handleResetFilters = () => {
    setActiveTab('all');
    setSearchQuery('');
    setStatusFilter('all');
    setPriorityFilter('all');
    setCategoryFilter('all');
    setSearchParams({});
  };

  // Distinct categories available in tickets
  const availableCategories = useMemo(() => {
    const set = new Set<string>();
    tickets.forEach((t) => {
      if (t.category) set.add(t.category);
    });
    return Array.from(set);
  }, [tickets]);

  // Filtered tickets
  const filteredTickets = useMemo(() => {
    return tickets.filter((t) => {
      // Tab filter
      if (activeTab === 'mine' && t.assignedAgentId !== user?.id) {
        return false;
      }
      if (activeTab === 'unassigned' && t.assignedAgentId) {
        return false;
      }

      // Status filter
      if (statusFilter !== 'all' && t.status !== parseInt(statusFilter, 10)) {
        return false;
      }

      // Priority filter
      if (priorityFilter !== 'all' && t.priority !== parseInt(priorityFilter, 10)) {
        return false;
      }

      // Category filter
      if (categoryFilter !== 'all' && t.category !== categoryFilter) {
        return false;
      }

      // Search query (number, subject, customer, agent)
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesNumber = t.ticketNumber.toLowerCase().includes(q);
        const matchesSubject = t.subject.toLowerCase().includes(q);
        const matchesCustomer = t.customerName.toLowerCase().includes(q);
        const matchesAgent = t.assignedAgentName?.toLowerCase().includes(q) ?? false;
        if (!matchesNumber && !matchesSubject && !matchesCustomer && !matchesAgent) {
          return false;
        }
      }

      return true;
    });
  }, [tickets, activeTab, statusFilter, priorityFilter, categoryFilter, searchQuery, user?.id]);

  return (
    <div className="space-y-6">
      {/* Page Title & Stats */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 tracking-tight">
            Support Ticket Queue
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Manage incoming inquiries, assign cases, and maintain private wealth client SLAs.
          </p>
        </div>
        <div className="flex items-center space-x-3">
          <Button variant="outline" size="sm" onClick={fetchTickets}>
            Refresh Queue
          </Button>
        </div>
      </div>

      {error && <Alert type="error" message={error} />}

      {/* Triage Tab Switcher */}
      <div className="flex space-x-2 border-b border-slate-200">
        <button
          onClick={() => {
            setActiveTab('all');
            setSearchParams((prev) => {
              prev.delete('tab');
              return prev;
            });
          }}
          className={`flex items-center space-x-2 pb-2.5 px-3 text-xs font-semibold border-b-2 transition-colors ${
            activeTab === 'all'
              ? 'border-[#163A5F] text-[#163A5F]'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <ListFilter className="w-4 h-4" />
          <span>All Tickets ({tickets.length})</span>
        </button>

        <button
          onClick={() => {
            setActiveTab('mine');
            setSearchParams((prev) => {
              prev.set('tab', 'mine');
              return prev;
            });
          }}
          className={`flex items-center space-x-2 pb-2.5 px-3 text-xs font-semibold border-b-2 transition-colors ${
            activeTab === 'mine'
              ? 'border-[#163A5F] text-[#163A5F]'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <UserCheck className="w-4 h-4" />
          <span>
            Assigned to Me ({tickets.filter((t) => t.assignedAgentId === user?.id).length})
          </span>
        </button>

        <button
          onClick={() => {
            setActiveTab('unassigned');
            setSearchParams((prev) => {
              prev.set('tab', 'unassigned');
              return prev;
            });
          }}
          className={`flex items-center space-x-2 pb-2.5 px-3 text-xs font-semibold border-b-2 transition-colors ${
            activeTab === 'unassigned'
              ? 'border-[#163A5F] text-[#163A5F]'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Inbox className="w-4 h-4" />
          <span>
            Unassigned Queue ({tickets.filter((t) => !t.assignedAgentId).length})
          </span>
        </button>
      </div>

      {/* Filter Toolbar */}
      <Card>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-center">
          {/* Search Box */}
          <div className="relative lg:col-span-2">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search by ticket #, subject, customer..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-md focus:outline-none focus:ring-1 focus:ring-[#163A5F]"
            />
          </div>

          {/* Status Dropdown */}
          <div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full py-2 px-3 text-xs border border-slate-300 rounded-md focus:outline-none focus:ring-1 focus:ring-[#163A5F] bg-white"
            >
              <option value="all">All Statuses</option>
              <option value="1">Open</option>
              <option value="2">In Progress</option>
              <option value="3">Pending Customer</option>
              <option value="4">Resolved</option>
              <option value="5">Closed</option>
            </select>
          </div>

          {/* Priority Dropdown */}
          <div>
            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="w-full py-2 px-3 text-xs border border-slate-300 rounded-md focus:outline-none focus:ring-1 focus:ring-[#163A5F] bg-white"
            >
              <option value="all">All Priorities</option>
              <option value="1">Low</option>
              <option value="2">Medium</option>
              <option value="3">High</option>
              <option value="4">Critical</option>
            </select>
          </div>

          {/* Category Dropdown & Reset */}
          <div className="flex items-center space-x-2">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="w-full py-2 px-3 text-xs border border-slate-300 rounded-md focus:outline-none focus:ring-1 focus:ring-[#163A5F] bg-white"
            >
              <option value="all">All Categories</option>
              {availableCategories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <button
              onClick={handleResetFilters}
              title="Reset Filters"
              className="p-2 border border-slate-300 rounded-md hover:bg-slate-100 text-slate-500 transition-colors shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </Card>

      {/* Queue Table */}
      <Card bodyClassName="p-0">
        {isLoading ? (
          <div className="py-16 flex justify-center">
            <Spinner size="md" message="Refreshing ticket queue..." />
          </div>
        ) : filteredTickets.length === 0 ? (
          <div className="py-12 text-center">
            <p className="text-sm font-medium text-slate-700">No tickets matching filter criteria</p>
            <p className="text-xs text-slate-400 mt-1">
              Try adjusting your search terms or clearing active filters.
            </p>
            <Button
              variant="outline"
              size="sm"
              className="mt-4"
              onClick={handleResetFilters}
            >
              Clear Filters
            </Button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Ticket #</th>
                  <th className="py-3 px-4">Customer</th>
                  <th className="py-3 px-4">Subject</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Priority</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Assigned Agent</th>
                  <th className="py-3 px-4">Created</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredTickets.map((ticket) => {
                  const statusMeta = getTicketStatusMeta(ticket.status);
                  const priorityMeta = getTicketPriorityMeta(ticket.priority);

                  return (
                    <tr
                      key={ticket.id}
                      onClick={() => navigate(`/agent/tickets/${ticket.id}`)}
                      className="hover:bg-slate-50/80 cursor-pointer transition-colors"
                    >
                      <td className="py-3.5 px-4 font-mono font-medium text-[#163A5F]">
                        {ticket.ticketNumber}
                      </td>
                      <td className="py-3.5 px-4 font-medium text-slate-900">
                        {ticket.customerName}
                      </td>
                      <td className="py-3.5 px-4 text-slate-700 max-w-xs truncate">
                        {ticket.subject}
                      </td>
                      <td className="py-3.5 px-4 text-slate-500">{ticket.category}</td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded text-[11px] font-medium border ${priorityMeta.color}`}
                        >
                          {priorityMeta.label}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded text-[11px] font-medium border ${statusMeta.color}`}
                        >
                          {statusMeta.label}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        {ticket.assignedAgentName ? (
                          <span className="font-medium text-slate-700">
                            {ticket.assignedAgentName}
                          </span>
                        ) : (
                          <span className="text-amber-600 font-semibold italic bg-amber-50 px-2 py-0.5 rounded text-[11px] border border-amber-200">
                            Unassigned
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-slate-400 text-[11px]">
                        {formatDate(ticket.createdAt)}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end space-x-2">
                          {!ticket.assignedAgentId && (
                            <Button
                              variant="outline"
                              size="sm"
                              className="text-xs py-1 px-2.5"
                              isLoading={claimingId === ticket.id}
                              onClick={(e) => handleClaim(ticket.id, e)}
                            >
                              Claim
                            </Button>
                          )}
                          <Button
                            variant="primary"
                            size="sm"
                            className="text-xs py-1 px-2.5"
                            onClick={(e) => {
                              e.stopPropagation();
                              navigate(`/agent/tickets/${ticket.id}`);
                            }}
                          >
                            Open
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
};
