import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { adminApi } from '../../api/admin';
import { AgentWorkloadResponse } from '../../types/admin';
import { TicketStatsResponse } from '../../types/ticket';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Spinner } from '../../components/common/Spinner';
import { Alert } from '../../components/common/Alert';
import {
  Users,
  AlertTriangle,
  Clock,
  CheckCircle2,
  Inbox,
  ArrowRight,
  LifeBuoy,
} from 'lucide-react';

export const AdminDashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const [metrics, setMetrics] = useState<TicketStatsResponse | null>(null);
  const [agents, setAgents] = useState<AgentWorkloadResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchDashboardData = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [metricsData, agentsData] = await Promise.all([
        adminApi.getMetrics(),
        adminApi.getAgents(),
      ]);
      setMetrics(metricsData);
      setAgents(agentsData);
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
          'Failed to load administrative oversight metrics. Ensure backend services are running.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  if (isLoading) {
    return (
      <div className="py-20 flex justify-center">
        <Spinner size="lg" message="Loading enterprise executive oversight metrics..." />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 tracking-tight">
            Executive Operations Oversight
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            System-wide banking support volume, agent allocation, and SLA compliance monitoring.
          </p>
        </div>
        <div className="flex items-center space-x-3">
          <Button variant="outline" size="sm" onClick={fetchDashboardData}>
            Refresh Metrics
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => navigate('/admin/tickets')}
            icon={<ArrowRight className="w-4 h-4" />}
          >
            Manage All Tickets
          </Button>
        </div>
      </div>

      {error && <Alert type="error" message={error} />}

      {/* KPI Overview */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3.5">
        <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-700 mb-2">
            <LifeBuoy className="w-4 h-4" />
            <span className="text-[10px] uppercase font-bold text-slate-400">Total</span>
          </div>
          <div className="text-2xl font-bold text-slate-800">{metrics?.totalTickets ?? 0}</div>
          <div className="text-[11px] text-slate-500 mt-0.5">Total System Tickets</div>
        </div>

        <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-purple-600 mb-2">
            <Inbox className="w-4 h-4" />
            <span className="text-[10px] uppercase font-bold text-slate-400">Unassigned</span>
          </div>
          <div className="text-2xl font-bold text-purple-700">
            {metrics?.unassignedTickets ?? 0}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">Awaiting Allocation</div>
        </div>

        <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-rose-600 mb-2">
            <AlertTriangle className="w-4 h-4" />
            <span className="text-[10px] uppercase font-bold text-slate-400">Escalated</span>
          </div>
          <div className="text-2xl font-bold text-rose-700">
            {metrics?.highPriorityTickets ?? 0}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">High / Critical</div>
        </div>

        <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-blue-600 mb-2">
            <Clock className="w-4 h-4" />
            <span className="text-[10px] uppercase font-bold text-slate-400">Active</span>
          </div>
          <div className="text-2xl font-bold text-blue-700">
            {(metrics?.openTickets ?? 0) + (metrics?.inProgressTickets ?? 0)}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">Open & In Progress</div>
        </div>

        <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-emerald-600 mb-2">
            <CheckCircle2 className="w-4 h-4" />
            <span className="text-[10px] uppercase font-bold text-slate-400">Resolved</span>
          </div>
          <div className="text-2xl font-bold text-emerald-700">
            {metrics?.resolvedTickets ?? 0}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">Successfully Closed</div>
        </div>

        <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-indigo-600 mb-2">
            <Users className="w-4 h-4" />
            <span className="text-[10px] uppercase font-bold text-slate-400">Staff</span>
          </div>
          <div className="text-2xl font-bold text-slate-800">{agents.length}</div>
          <div className="text-[11px] text-slate-500 mt-0.5">Support Agents & Admins</div>
        </div>
      </div>

      {/* Distribution Charts */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <Card title="System Priority Distribution">
          <div className="space-y-3">
            {metrics?.priorityDistribution ? (
              Object.entries(metrics.priorityDistribution).map(([priority, count]) => {
                const total = metrics.totalTickets || 1;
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
                        style={{ width: `${Math.max(percentage, count > 0 ? 5 : 0)}%` }}
                      />
                    </div>
                  </div>
                );
              })
            ) : (
              <p className="text-xs text-slate-400">No priority metrics recorded.</p>
            )}
          </div>
        </Card>

        <Card title="Inquiry Categories">
          <div className="space-y-3">
            {metrics?.categoryDistribution && Object.keys(metrics.categoryDistribution).length > 0 ? (
              Object.entries(metrics.categoryDistribution).map(([category, count]) => {
                const total = metrics.totalTickets || 1;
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
                        className="bg-[#163A5F] h-2 rounded-full transition-all"
                        style={{ width: `${Math.max(percentage, count > 0 ? 5 : 0)}%` }}
                      />
                    </div>
                  </div>
                );
              })
            ) : (
              <p className="text-xs text-slate-400">No categories active.</p>
            )}
          </div>
        </Card>
      </div>

      {/* Agent Workload Allocation Table */}
      <Card
        title="Support Staff Workload Overview"
        subtitle="Current ticket distribution across private banking operations personnel"
        action={
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate('/admin/agents')}
          >
            Full Team Directory
          </Button>
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
              <tr>
                <th className="py-2.5 px-3">Agent / Administrator</th>
                <th className="py-2.5 px-3">Email Address</th>
                <th className="py-2.5 px-3">Role</th>
                <th className="py-2.5 px-3">Active Assigned Tickets</th>
                <th className="py-2.5 px-3">Resolved Cases</th>
                <th className="py-2.5 px-3 text-right">Workload Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {agents.map((ag) => (
                <tr key={ag.agentId} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-3 px-3 font-semibold text-slate-800">
                    {ag.agentName}
                  </td>
                  <td className="py-3 px-3 text-slate-500 font-mono text-[11px]">
                    {ag.email}
                  </td>
                  <td className="py-3 px-3">
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold ${
                        ag.role === 'Admin'
                          ? 'bg-purple-50 text-purple-700 border border-purple-200'
                          : 'bg-blue-50 text-blue-700 border border-blue-200'
                      }`}
                    >
                      {ag.role}
                    </span>
                  </td>
                  <td className="py-3 px-3 font-medium text-slate-800">
                    {ag.assignedTicketsCount} ticket(s)
                  </td>
                  <td className="py-3 px-3 text-slate-500">
                    {ag.resolvedTicketsCount} resolved
                  </td>
                  <td className="py-3 px-3 text-right">
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-medium ${
                        ag.assignedTicketsCount > 8
                          ? 'bg-rose-50 text-rose-700 border border-rose-200'
                          : ag.assignedTicketsCount > 4
                          ? 'bg-amber-50 text-amber-700 border border-amber-200'
                          : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      }`}
                    >
                      {ag.assignedTicketsCount > 8
                        ? 'High Load'
                        : ag.assignedTicketsCount > 4
                        ? 'Moderate'
                        : 'Optimal'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
};
