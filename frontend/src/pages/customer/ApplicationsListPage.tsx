import React, { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { applicationsApi } from '../../api/applications';
import { ApplicationResponse } from '../../types/application';
import { formatCurrency, formatDate, getApplicationStatusMeta } from '../../utils/formatters';
import { Button } from '../../components/common/Button';
import { Spinner } from '../../components/common/Spinner';
import { Alert } from '../../components/common/Alert';
import { EmptyState } from '../../components/common/EmptyState';
import {
  FileText,
  PlusCircle,
  ArrowRight,
} from 'lucide-react';

export const ApplicationsListPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const [applications, setApplications] = useState<ApplicationResponse[]>([]);
  const [filterStatus, setFilterStatus] = useState<string>('ALL');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Check for success banner passed via navigation state
  const successNotice = (location.state as { submittedSuccessMessage?: string })
    ?.submittedSuccessMessage;

  useEffect(() => {
    let isMounted = true;

    const loadApplications = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const data = await applicationsApi.getApplications();
        if (isMounted) {
          setApplications(data);
        }
      } catch (err: any) {
        if (isMounted) {
          setError(
            err.response?.data?.message ||
              'Unable to retrieve applications from the banking database.'
          );
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    loadApplications();

    return () => {
      isMounted = false;
    };
  }, []);

  const filteredApplications = applications.filter((app) => {
    if (filterStatus === 'ALL') return true;
    if (filterStatus === 'PENDING') return app.status === 2 || app.status === 3 || app.status === 4;
    if (filterStatus === 'APPROVED') return app.status === 5;
    if (filterStatus === 'REJECTED') return app.status === 6;
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-lg border border-slate-200 p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center space-x-1.5 px-2.5 py-0.5 rounded bg-sky-50 text-[#163A5F] text-[11px] font-semibold mb-1.5">
            <FileText className="w-3.5 h-3.5" />
            <span>Applications Tracker</span>
          </div>
          <h1 className="text-xl font-bold text-slate-800">
            Portfolio & Lending Applications
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Monitor institutional product applications, underwriting stages, and approval status.
          </p>
        </div>

        <Button
          variant="primary"
          size="sm"
          onClick={() => navigate('/applications/new')}
          icon={<PlusCircle className="w-4 h-4" />}
        >
          New Application
        </Button>
      </div>

      {successNotice && (
        <Alert
          type="success"
          title="Application Submitted"
          message={successNotice}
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
          { id: 'ALL', label: `All (${applications.length})` },
          {
            id: 'PENDING',
            label: `In Review (${
              applications.filter((a) => a.status === 2 || a.status === 3 || a.status === 4).length
            })`,
          },
          {
            id: 'APPROVED',
            label: `Approved (${applications.filter((a) => a.status === 5).length})`,
          },
          {
            id: 'REJECTED',
            label: `Rejected (${applications.filter((a) => a.status === 6).length})`,
          },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setFilterStatus(tab.id)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors border ${
              filterStatus === tab.id
                ? 'bg-[#163A5F] text-white border-[#163A5F]'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Applications Table / Cards */}
      {isLoading ? (
        <div className="py-16">
          <Spinner size="lg" message="Loading submitted applications from SQL Server..." />
        </div>
      ) : filteredApplications.length === 0 ? (
        <EmptyState
          icon={<FileText className="w-6 h-6" />}
          title="No applications found"
          description="You do not have any applications matching the selected status filter."
          action={
            <Button
              variant="primary"
              size="sm"
              onClick={() => navigate('/applications/new')}
            >
              Submit an Application
            </Button>
          }
        />
      ) : (
        <div className="bg-white rounded-lg border border-slate-200 overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider">
                  <th className="py-3 px-4">Application #</th>
                  <th className="py-3 px-4">Product Name</th>
                  <th className="py-3 px-4">Allocation Amount</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Submission Date</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredApplications.map((app) => {
                  const meta = getApplicationStatusMeta(app.status);
                  return (
                    <tr
                      key={app.id}
                      onClick={() => navigate(`/applications/${app.id}`)}
                      className="hover:bg-slate-50/70 cursor-pointer transition-colors"
                    >
                      <td className="py-3.5 px-4 font-mono font-medium text-slate-900">
                        {app.applicationNumber}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-slate-800">{app.productName}</div>
                        <div className="text-[11px] font-mono text-slate-400">{app.productCode}</div>
                      </td>
                      <td className="py-3.5 px-4 font-bold text-slate-800">
                        {formatCurrency(app.requestedAmount)}
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium border ${meta.color}`}
                        >
                          {meta.label}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-slate-500">
                        {formatDate(app.submittedAt)}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <span className="text-[#163A5F] hover:text-[#2A9D8F] font-semibold inline-flex items-center">
                          Details <ArrowRight className="w-3.5 h-3.5 ml-1" />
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
    </div>
  );
};
