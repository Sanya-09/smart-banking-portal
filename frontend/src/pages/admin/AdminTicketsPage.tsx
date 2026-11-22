import React, { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { ticketsApi } from '../../api/tickets';
import { adminApi } from '../../api/admin';
import { TicketResponse } from '../../types/ticket';
import { AgentWorkloadResponse } from '../../types/admin';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Modal } from '../../components/common/Modal';
import { Spinner } from '../../components/common/Spinner';
import { Alert } from '../../components/common/Alert';
import {
  getTicketPriorityMeta,
  getTicketStatusMeta,
  formatDate,
} from '../../utils/formatters';
import {
  Search,
  RotateCcw,
} from 'lucide-react';

export const AdminTicketsPage: React.FC = () => {
  const navigate = useNavigate();

  const [tickets, setTickets] = useState<TicketResponse[]>([]);
  const [agents, setAgents] = useState<AgentWorkloadResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successBanner, setSuccessBanner] = useState<string | null>(null);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [agentFilter, setAgentFilter] = useState('all');

  // Reassignment Modal State
  const [reassignModalOpen, setReassignModalOpen] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState<TicketResponse | null>(null);
  const [selectedAgentId, setSelectedAgentId] = useState('');
  const [isAssigning, setIsAssigning] = useState(false);

  const fetchData = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [ticketsData, agentsData] = await Promise.all([
        ticketsApi.getTickets(),
        adminApi.getAgents(),
      ]);
      setTickets(ticketsData);
      setAgents(agentsData);
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
          'Failed to load tickets and staff directory.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleOpenReassignModal = (ticket: TicketResponse, e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedTicket(ticket);
    setSelectedAgentId(ticket.assignedAgentId || agents[0]?.agentId || '');
    setReassignModalOpen(true);
  };

  const handleConfirmReassign = async () => {
    if (!selectedTicket || !selectedAgentId) return;
    setIsAssigning(true);
    try {
      await ticketsApi.assignTicket(selectedTicket.id, { agentId: selectedAgentId });
      setSuccessBanner(
        `Ticket ${selectedTicket.ticketNumber} successfully assigned.`
      );
      setReassignModalOpen(false);
      await fetchData();
      setTimeout(() => setSuccessBanner(null), 4000);
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to reassign ticket.');
    } finally {
      setIsAssigning(false);
    }
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setStatusFilter('all');
    setPriorityFilter('all');
    setCategoryFilter('all');
    setAgentFilter('all');
  };

  const availableCategories = useMemo(() => {
    const set = new Set<string>();
    tickets.forEach((t) => {
      if (t.category) set.add(t.category);
    });
    return Array.from(set);
  }, [tickets]);

  const filteredTickets = useMemo(() => {
    return tickets.filter((t) => {
      if (statusFilter !== 'all' && t.status !== parseInt(statusFilter, 10)) {
        return false;
      }
      if (priorityFilter !== 'all' && t.priority !== parseInt(priorityFilter, 10)) {
        return false;
      }
      if (categoryFilter !== 'all' && t.category !== categoryFilter) {
        return false;
      }
      if (agentFilter === 'unassigned' && t.assignedAgentId) {
        return false;
      }
      if (agentFilter !== 'all' && agentFilter !== 'unassigned' && t.assignedAgentId !== agentFilter) {
        return false;
      }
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
  }, [tickets, statusFilter, priorityFilter, categoryFilter, agentFilter, searchQuery]);

  return (
    <div className="space-y-6">
      {/* Title */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 tracking-tight">
            Administrative Ticket Oversight
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Global ticket control, workload rebalancing, and support case reassignment.
          </p>
        </div>
        <div className="flex items-center space-x-3">
          <Button variant="outline" size="sm" onClick={fetchData}>
            Refresh Tickets
          </Button>
        </div>
      </div>

      {successBanner && <Alert type="success" message={successBanner} />}
      {error && <Alert type="error" message={error} />}

      {/* Filter Control Bar */}
      <Card>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-center">
          {/* Search */}
          <div className="relative lg:col-span-2">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search by ticket #, customer, subject..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-md focus:outline-none focus:ring-1 focus:ring-[#163A5F]"
            />
          </div>

          {/* Status */}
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

          {/* Priority */}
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

          {/* Assigned Agent */}
          <div>
            <select
              value={agentFilter}
              onChange={(e) => setAgentFilter(e.target.value)}
              className="w-full py-2 px-3 text-xs border border-slate-300 rounded-md focus:outline-none focus:ring-1 focus:ring-[#163A5F] bg-white"
            >
              <option value="all">All Agents</option>
              <option value="unassigned">Unassigned Only</option>
              {agents.map((ag) => (
                <option key={ag.agentId} value={ag.agentId}>
                  {ag.agentName}
                </option>
              ))}
            </select>
          </div>

          {/* Reset Filters */}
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

      {/* Ticket Table */}
      <Card bodyClassName="p-0">
        {isLoading ? (
          <div className="py-16 flex justify-center">
            <Spinner size="md" message="Refreshing ticket register..." />
          </div>
        ) : filteredTickets.length === 0 ? (
          <div className="py-12 text-center">
            <p className="text-sm font-medium text-slate-700">No tickets found</p>
            <p className="text-xs text-slate-400 mt-1">Try adjusting the filter criteria.</p>
            <Button
              variant="outline"
              size="sm"
              className="mt-4"
              onClick={handleResetFilters}
            >
              Clear All Filters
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
                  <th className="py-3 px-4 text-right">Administrative Action</th>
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
                          className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium border ${priorityMeta.color}`}
                        >
                          {priorityMeta.label}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium border ${statusMeta.color}`}
                        >
                          {statusMeta.label}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        {ticket.assignedAgentName ? (
                          <span className="font-medium text-slate-800">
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
                          <Button
                            variant="outline"
                            size="sm"
                            className="text-xs py-1 px-2.5 text-[#163A5F] border-[#163A5F]/30 hover:bg-slate-100"
                            onClick={(e) => handleOpenReassignModal(ticket, e)}
                          >
                            Reassign
                          </Button>
                          <Button
                            variant="primary"
                            size="sm"
                            className="text-xs py-1 px-2.5"
                            onClick={(e) => {
                              e.stopPropagation();
                              navigate(`/agent/tickets/${ticket.id}`);
                            }}
                          >
                            Inspect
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

      {/* Reassignment Modal */}
      <Modal
        isOpen={reassignModalOpen}
        onClose={() => setReassignModalOpen(false)}
        title="Reassign Support Ticket"
      >
        <div className="space-y-4 text-xs">
          <p className="text-slate-600 leading-normal">
            Reassigning{' '}
            <span className="font-semibold text-slate-800">
              {selectedTicket?.ticketNumber}
            </span>{' '}
            ({selectedTicket?.subject}). Select a qualified support agent to assume ownership.
          </p>

          <div>
            <label className="block font-semibold text-slate-700 mb-1.5 uppercase text-[10px] tracking-wider">
              Target Support Personnel:
            </label>
            <select
              value={selectedAgentId}
              onChange={(e) => setSelectedAgentId(e.target.value)}
              className="w-full p-2.5 border border-slate-300 rounded-md focus:outline-none focus:ring-1 focus:ring-[#163A5F] bg-white text-xs"
            >
              {agents.map((ag) => (
                <option key={ag.agentId} value={ag.agentId}>
                  {ag.agentName} ({ag.role}) — {ag.assignedTicketsCount} active ticket(s)
                </option>
              ))}
            </select>
          </div>

          <div className="bg-slate-50 p-3 rounded border border-slate-200 text-[11px] text-slate-600 space-y-1">
            <p>
              • The reassigned agent will assume responsibility for client SLA resolution.
            </p>
            <p>• An audit log entry will document this administrative reassignment.</p>
          </div>

          <div className="flex justify-end space-x-2 pt-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setReassignModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              isLoading={isAssigning}
              onClick={handleConfirmReassign}
            >
              Confirm Assignment
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
