import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { adminApi } from '../../api/admin';
import { AgentWorkloadResponse } from '../../types/admin';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Spinner } from '../../components/common/Spinner';
import { Alert } from '../../components/common/Alert';
import { Users, CheckCircle2, LifeBuoy } from 'lucide-react';

export const AdminAgentsPage: React.FC = () => {
  const navigate = useNavigate();
  const [agents, setAgents] = useState<AgentWorkloadResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchAgents = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await adminApi.getAgents();
      setAgents(data);
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
          'Failed to load support staff directory.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchAgents();
  }, []);

  const totalAssigned = agents.reduce((acc, curr) => acc + curr.assignedTicketsCount, 0);
  const totalResolved = agents.reduce((acc, curr) => acc + curr.resolvedTicketsCount, 0);

  if (isLoading) {
    return (
      <div className="py-20 flex justify-center">
        <Spinner size="lg" message="Loading support staff directory..." />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Title */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 tracking-tight">
            Support Staff & Workload Directory
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Enterprise resource balancing and active workload distribution across support personnel.
          </p>
        </div>
        <div className="flex items-center space-x-3">
          <Button variant="outline" size="sm" onClick={fetchAgents}>
            Refresh Directory
          </Button>
        </div>
      </div>

      {error && <Alert type="error" message={error} />}

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-lg bg-indigo-50 text-indigo-700 flex items-center justify-center">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xl font-bold text-slate-800">{agents.length}</div>
              <div className="text-xs text-slate-500">Active Staff Members</div>
            </div>
          </div>
        </Card>

        <Card>
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center">
              <LifeBuoy className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xl font-bold text-slate-800">{totalAssigned}</div>
              <div className="text-xs text-slate-500">Total In-Progress Tickets</div>
            </div>
          </div>
        </Card>

        <Card>
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xl font-bold text-slate-800">{totalResolved}</div>
              <div className="text-xs text-slate-500">Total Cases Resolved</div>
            </div>
          </div>
        </Card>
      </div>

      {/* Staff Table */}
      <Card bodyClassName="p-0">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">Staff Member</th>
                <th className="py-3 px-4">Internal Email</th>
                <th className="py-3 px-4">Role Classification</th>
                <th className="py-3 px-4">Active Cases</th>
                <th className="py-3 px-4">Resolved Cases</th>
                <th className="py-3 px-4">Load Assessment</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {agents.map((ag) => (
                <tr key={ag.agentId} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-3.5 px-4">
                    <div className="font-semibold text-slate-800">{ag.agentName}</div>
                    <div className="text-[10px] text-slate-400 font-mono">ID: {ag.agentId.substring(0, 8)}...</div>
                  </td>
                  <td className="py-3.5 px-4 font-mono text-[11px] text-slate-600">
                    {ag.email}
                  </td>
                  <td className="py-3.5 px-4">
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
                  <td className="py-3.5 px-4 font-semibold text-slate-800">
                    {ag.assignedTicketsCount} ticket(s)
                  </td>
                  <td className="py-3.5 px-4 text-slate-500">
                    {ag.resolvedTicketsCount} resolved
                  </td>
                  <td className="py-3.5 px-4">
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
                  <td className="py-3.5 px-4 text-right">
                    <Button
                      variant="outline"
                      size="sm"
                      className="text-xs py-1 px-2.5"
                      onClick={() => navigate(`/admin/tickets?agent=${ag.agentId}`)}
                    >
                      View Assigned
                    </Button>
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
