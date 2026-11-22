import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ticketsApi } from '../../api/tickets';
import { TicketResponse, TicketStatsResponse } from '../../types/ticket';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Spinner } from '../../components/common/Spinner';
import { Alert } from '../../components/common/Alert';
import {
  getTicketPriorityMeta,
  getTicketStatusMeta,
} from '../../utils/formatters';
import {
  Inbox,
  AlertTriangle,
  Clock,
  CheckCircle2,
  UserCheck,
  HelpCircle,
  ArrowRight,
} from 'lucide-react';

export const AgentDashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState<TicketStatsResponse | null>(null);
  const [recentTickets, setRecentTickets] = useState<TicketResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const fetchDashboardData = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [statsData, ticketsData] = await Promise.all([
        ticketsApi.getStats(),
        ticketsApi.getTickets(),
      ]);
      setStats(statsData);
      setRecentTickets(ticketsData.slice(0, 6));
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
          'Failed to load agent dashboard statistics. Please ensure backend services are available.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const handleClaimTicket = async (ticketId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setActionLoadingId(ticketId);
    try {
      await ticketsApi.claimTicket(ticketId);
      await fetchDashboardData();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to claim ticket.');
    } finally {
      setActionLoadingId(null);
    }
  };

  if (isLoading) {
    return (
      <div className="py-16 flex justify-center">
        <Spinner size="lg" message="Loading support operations dashboard..." />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 tracking-tight">
            Agent Operations Desk
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Real-time queue monitoring, workload distribution, and ticket triage.
          </p>
        </div>
        <div className="flex items-center space-x-3">
          <Button
            variant="outline"
            size="sm"
            onClick={fetchDashboardData}
          >
            Refresh Queue
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => navigate('/agent/tickets')}
            icon={<ArrowRight className="w-4 h-4" />}
          >
            Open Ticket Queue
          </Button>
        </div>
      </div>

      {error && <Alert type="error" message={error} />}

      {/* Metrics Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3.5">
        <div
          onClick={() => navigate('/agent/tickets?tab=mine')}
          className="bg-white p-4 rounded-lg border border-slate-200 shadow-sm cursor-pointer hover:border-blue-400 transition-colors"
        >
          <div className="flex items-center justify-between text-blue-600 mb-2">
            <UserCheck className="w-4 h-4" />
            <span className="text-[10px] uppercase font-bold text-slate-400">Mine</span>
          </div>
          <div className="text-2xl font-bold text-slate-800">
            {stats?.myAssignedTickets ?? 0}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">Assigned to Me</div>
        </div>

        <div
          onClick={() => navigate('/agent/tickets?tab=unassigned')}
          className="bg-white p-4 rounded-lg border border-slate-200 shadow-sm cursor-pointer hover:border-purple-400 transition-colors"
        >
          <div className="flex items-center justify-between text-purple-600 mb-2">
            <Inbox className="w-4 h-4" />
            <span className="text-[10px] uppercase font-bold text-slate-400">Queue</span>
          </div>
          <div className="text-2xl font-bold text-slate-800">
            {stats?.unassignedTickets ?? 0}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">Unassigned Tickets</div>
        </div>

        <div
          onClick={() => navigate('/agent/tickets?priority=3')}
          className="bg-white p-4 rounded-lg border border-slate-200 shadow-sm cursor-pointer hover:border-amber-400 transition-colors"
        >
          <div className="flex items-center justify-between text-amber-600 mb-2">
            <AlertTriangle className="w-4 h-4" />
            <span className="text-[10px] uppercase font-bold text-slate-400">Urgent</span>
          </div>
          <div className="text-2xl font-bold text-slate-800">
            {stats?.highPriorityTickets ?? 0}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">High / Critical</div>
        </div>

        <div
          onClick={() => navigate('/agent/tickets?status=1')}
          className="bg-white p-4 rounded-lg border border-slate-200 shadow-sm cursor-pointer hover:border-blue-300 transition-colors"
        >
          <div className="flex items-center justify-between text-blue-500 mb-2">
            <HelpCircle className="w-4 h-4" />
            <span className="text-[10px] uppercase font-bold text-slate-400">Status</span>
          </div>
          <div className="text-2xl font-bold text-slate-800">
            {stats?.openTickets ?? 0}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">Open Tickets</div>
        </div>

        <div
          onClick={() => navigate('/agent/tickets?status=2')}
          className="bg-white p-4 rounded-lg border border-slate-200 shadow-sm cursor-pointer hover:border-sky-400 transition-colors"
        >
          <div className="flex items-center justify-between text-sky-600 mb-2">
            <Clock className="w-4 h-4" />
            <span className="text-[10px] uppercase font-bold text-slate-400">Active</span>
          </div>
          <div className="text-2xl font-bold text-slate-800">
            {stats?.inProgressTickets ?? 0}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">In Progress</div>
        </div>

        <div
          onClick={() => navigate('/agent/tickets?status=4')}
          className="bg-white p-4 rounded-lg border border-slate-200 shadow-sm cursor-pointer hover:border-emerald-400 transition-colors"
        >
          <div className="flex items-center justify-between text-emerald-600 mb-2">
            <CheckCircle2 className="w-4 h-4" />
            <span className="text-[10px] uppercase font-bold text-slate-400">Closed</span>
          </div>
          <div className="text-2xl font-bold text-slate-800">
            {stats?.resolvedTickets ?? 0}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">Resolved</div>
        </div>
      </div>

      {/* Priority and Category Distribution */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <Card title="Priority Breakdown">
          <div className="space-y-3">
            {stats?.priorityDistribution ? (
              Object.entries(stats.priorityDistribution).map(([priority, count]) => {
                const total = stats.totalTickets || 1;
                const percentage = Math.round((count / total) * 100);
                const barColor =
                  priority === 'Critical'
                    ? 'bg-rose-600'
                    : priority === 'High'
                    ? 'bg-amber-500'
                    : priority === 'Medium'
                    ? 'bg-sky-500'
                    : 'bg-slate-400';

                return (
                  <div key={priority}>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="font-medium text-slate-700">{priority}</span>
                      <span className="text-slate-500">
                        {count} ({percentage}%)
                      </span>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-2">
                      <div
                        className={`${barColor} h-2 rounded-full transition-all`}
                        style={{ width: `${Math.max(percentage, count > 0 ? 4 : 0)}%` }}
                      />
                    </div>
                  </div>
                );
              })
            ) : (
              <p className="text-xs text-slate-400">No priority data available.</p>
            )}
          </div>
        </Card>

        <Card title="Category Distribution">
          <div className="space-y-3">
            {stats?.categoryDistribution && Object.keys(stats.categoryDistribution).length > 0 ? (
              Object.entries(stats.categoryDistribution).map(([category, count]) => {
                const total = stats.totalTickets || 1;
                const percentage = Math.round((count / total) * 100);
                return (
                  <div key={category}>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="font-medium text-slate-700">{category}</span>
                      <span className="text-slate-500">
                        {count} ({percentage}%)
                      </span>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-2">
                      <div
                        className="bg-[#2A9D8F] h-2 rounded-full transition-all"
                        style={{ width: `${Math.max(percentage, count > 0 ? 4 : 0)}%` }}
                      />
                    </div>
                  </div>
                );
              })
            ) : (
              <p className="text-xs text-slate-400">No active categories recorded.</p>
            )}
          </div>
        </Card>
      </div>

      {/* Recent / Unassigned Tickets */}
      <Card
        title="Immediate Triage Queue"
        subtitle="Recently filed tickets requiring agent assignment and investigation"
      >
        {recentTickets.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-500">
            No active support tickets in queue.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-3">Ticket ID</th>
                  <th className="py-2.5 px-3">Customer</th>
                  <th className="py-2.5 px-3">Subject</th>
                  <th className="py-2.5 px-3">Category</th>
                  <th className="py-2.5 px-3">Priority</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3">Assigned To</th>
                  <th className="py-2.5 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentTickets.map((ticket) => {
                  const statusMeta = getTicketStatusMeta(ticket.status);
                  const priorityMeta = getTicketPriorityMeta(ticket.priority);

                  return (
                    <tr
                      key={ticket.id}
                      onClick={() => navigate(`/agent/tickets/${ticket.id}`)}
                      className="hover:bg-slate-50/80 cursor-pointer transition-colors"
                    >
                      <td className="py-3 px-3 font-mono font-medium text-[#163A5F]">
                        {ticket.ticketNumber}
                      </td>
                      <td className="py-3 px-3 font-medium text-slate-800">
                        {ticket.customerName}
                      </td>
                      <td className="py-3 px-3 text-slate-700 max-w-xs truncate">
                        {ticket.subject}
                      </td>
                      <td className="py-3 px-3 text-slate-500">{ticket.category}</td>
                      <td className="py-3 px-3">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium border ${priorityMeta.color}`}
                        >
                          {priorityMeta.label}
                        </span>
                      </td>
                      <td className="py-3 px-3">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium border ${statusMeta.color}`}
                        >
                          {statusMeta.label}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-slate-600">
                        {ticket.assignedAgentName ? (
                          <span className="inline-flex items-center font-medium text-slate-700">
                            {ticket.assignedAgentName}
                          </span>
                        ) : (
                          <span className="text-amber-600 font-medium italic">Unassigned</span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-right">
                        <div className="flex items-center justify-end space-x-2">
                          {!ticket.assignedAgentId && (
                            <Button
                              variant="outline"
                              size="sm"
                              className="text-xs py-1 px-2.5"
                              isLoading={actionLoadingId === ticket.id}
                              onClick={(e) => handleClaimTicket(ticket.id, e)}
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
