import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { customerApi } from '../../api/customer';
import { applicationsApi } from '../../api/applications';
import { ticketsApi } from '../../api/tickets';
import { kycApi } from '../../api/kyc';
import { CustomerProfileResponse } from '../../types/customer';
import { ApplicationResponse } from '../../types/application';
import { TicketResponse } from '../../types/ticket';
import { KycDocumentResponse } from '../../types/kyc';
import {
  formatCurrency,
  formatDate,
  getApplicationStatusMeta,
  getTicketStatusMeta,
  getTicketPriorityMeta,
} from '../../utils/formatters';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { Spinner } from '../../components/common/Spinner';
import { Alert } from '../../components/common/Alert';
import { EmptyState } from '../../components/common/EmptyState';
import {
  FileText,
  ShieldCheck,
  Headphones,
  ArrowRight,
  Coins,
  UserCheck,
} from 'lucide-react';

export const DashboardPage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [profile, setProfile] = useState<CustomerProfileResponse | null>(null);
  const [applications, setApplications] = useState<ApplicationResponse[]>([]);
  const [tickets, setTickets] = useState<TicketResponse[]>([]);
  const [kycDocs, setKycDocs] = useState<KycDocumentResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    const loadDashboardData = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const [profileRes, appsRes, ticketsRes, kycRes] = await Promise.all([
          customerApi.getProfile(),
          applicationsApi.getApplications(),
          ticketsApi.getTickets(),
          kycApi.getKycDocuments(),
        ]);

        if (isMounted) {
          setProfile(profileRes);
          setApplications(appsRes);
          setTickets(ticketsRes);
          setKycDocs(kycRes);
        }
      } catch (err: any) {
        if (isMounted) {
          setError(
            err.response?.data?.message ||
              'Unable to synchronize portfolio data with the banking server.'
          );
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    loadDashboardData();

    return () => {
      isMounted = false;
    };
  }, []);

  if (isLoading) {
    return (
      <div className="py-16">
        <Spinner size="lg" message="Synchronizing client portfolio overview from SQL Server..." />
      </div>
    );
  }

  // Profile completion calculation based on real fields
  const profileFields = [
    profile?.fullName,
    profile?.phoneNumber,
    profile?.addressLine1,
    profile?.city,
    profile?.postalCode,
    profile?.occupation,
    profile?.annualIncome,
  ];
  const filledFieldsCount = profileFields.filter(Boolean).length;
  const profileCompletionPct = Math.round((filledFieldsCount / profileFields.length) * 100);

  // Application counts
  const totalApplications = applications.length;
  const pendingApplications = applications.filter((a) => a.status === 2 || a.status === 3 || a.status === 4).length;
  const approvedApplications = applications.filter((a) => a.status === 5).length;

  // KYC verification status
  const verifiedKycCount = kycDocs.filter((d) => d.status === 2).length;
  const kycStatusLabel = verifiedKycCount > 0 ? 'Verified' : kycDocs.length > 0 ? 'Pending Review' : 'Action Required';
  const kycStatusVariant = verifiedKycCount > 0 ? 'success' : kycDocs.length > 0 ? 'warning' : 'danger';

  const recentApplications = [...applications].sort(
    (a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime()
  ).slice(0, 3);

  const recentTickets = [...tickets].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  ).slice(0, 3);

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="bg-[#163A5F] rounded-lg text-white p-6 sm:p-8 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <div className="inline-flex items-center space-x-2 px-2.5 py-1 rounded bg-white/10 text-white/90 text-[11px] font-medium mb-3">
            <span className="w-1.5 h-1.5 rounded-full bg-[#2A9D8F]" />
            <span>Private Client Wealth Portal</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight">
            Welcome back, {profile?.fullName || user?.fullName}
          </h1>
          <p className="text-slate-300 text-xs sm:text-sm mt-1 max-w-xl">
            Access institutional portfolio strategies, track product applications, and communicate securely with your wealth advisory team.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5 shrink-0">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => navigate('/products')}
            icon={<Coins className="w-4 h-4" />}
          >
            Explore Products
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate('/tickets')}
            className="bg-white/10 border-white/20 text-white hover:bg-white/20 hover:text-white"
            icon={<Headphones className="w-4 h-4" />}
          >
            Contact Advisor
          </Button>
        </div>
      </div>

      {error && (
        <Alert
          type="error"
          message={error}
          onClose={() => setError(null)}
        />
      )}

      {/* KPI Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Profile Completion */}
        <Card className="hover:border-slate-300 transition-colors">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Client Profile</p>
              <h3 className="text-xl font-bold text-slate-800 mt-1">{profileCompletionPct}%</h3>
              <p className="text-[11px] text-slate-500 mt-0.5">{profile?.occupation || 'Details pending'}</p>
            </div>
            <div className="w-10 h-10 rounded-md bg-sky-50 text-[#163A5F] flex items-center justify-center">
              <UserCheck className="w-5 h-5" />
            </div>
          </div>
          <div className="w-full bg-slate-100 rounded-full h-1.5 mt-4">
            <div
              className="bg-[#2A9D8F] h-1.5 rounded-full"
              style={{ width: `${profileCompletionPct}%` }}
            />
          </div>
        </Card>

        {/* KYC Verification */}
        <Card className="hover:border-slate-300 transition-colors">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">KYC Compliance</p>
              <div className="mt-1.5">
                <Badge variant={kycStatusVariant as any}>{kycStatusLabel}</Badge>
              </div>
              <p className="text-[11px] text-slate-500 mt-1">
                {kycDocs.length} registered document{kycDocs.length !== 1 ? 's' : ''}
              </p>
            </div>
            <div className="w-10 h-10 rounded-md bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
          </div>
        </Card>

        {/* Submitted Applications */}
        <Card className="hover:border-slate-300 transition-colors">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Total Applications</p>
              <h3 className="text-xl font-bold text-slate-800 mt-1">{totalApplications}</h3>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {approvedApplications} approved, {pendingApplications} in review
              </p>
            </div>
            <div className="w-10 h-10 rounded-md bg-purple-50 text-purple-700 flex items-center justify-center">
              <FileText className="w-5 h-5" />
            </div>
          </div>
        </Card>

        {/* Support Tickets */}
        <Card className="hover:border-slate-300 transition-colors">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Support Inquiries</p>
              <h3 className="text-xl font-bold text-slate-800 mt-1">{tickets.length}</h3>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {tickets.filter((t) => t.status !== 4 && t.status !== 5).length} active thread(s)
              </p>
            </div>
            <div className="w-10 h-10 rounded-md bg-amber-50 text-amber-700 flex items-center justify-center">
              <Headphones className="w-5 h-5" />
            </div>
          </div>
        </Card>
      </div>

      {/* Main Content Grid: Recent Applications & Recent Tickets */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Applications */}
        <Card
          title="Recent Applications"
          subtitle="Portfolio products and credit line applications submitted to underwriter"
          action={
            <Link
              to="/applications"
              className="text-xs font-semibold text-[#163A5F] hover:text-[#2A9D8F] inline-flex items-center"
            >
              View all <ArrowRight className="w-3.5 h-3.5 ml-1" />
            </Link>
          }
        >
          {recentApplications.length === 0 ? (
            <EmptyState
              icon={<FileText className="w-6 h-6" />}
              title="No applications submitted"
              description="Browse our portfolio offerings to apply for tailored wealth management advisory or fixed deposits."
              action={
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => navigate('/products')}
                >
                  Browse Products
                </Button>
              }
            />
          ) : (
            <div className="divide-y divide-slate-100">
              {recentApplications.map((app) => {
                const meta = getApplicationStatusMeta(app.status);
                return (
                  <div
                    key={app.id}
                    onClick={() => navigate(`/applications/${app.id}`)}
                    className="py-3 flex items-center justify-between hover:bg-slate-50/70 p-2 rounded cursor-pointer transition-colors"
                  >
                    <div>
                      <div className="flex items-center space-x-2">
                        <span className="font-semibold text-xs text-slate-800">{app.productName}</span>
                        <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-medium border ${meta.color}`}>
                          {meta.label}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        Ref: <span className="font-mono">{app.applicationNumber}</span> • Submitted: {formatDate(app.submittedAt)}
                      </p>
                    </div>
                    <div className="text-right">
                      <span className="text-xs font-bold text-slate-800">
                        {formatCurrency(app.requestedAmount)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        {/* Recent Support Tickets */}
        <Card
          title="Recent Advisory Inquiries"
          subtitle="Direct conversational thread with your assigned banking officer"
          action={
            <Link
              to="/tickets"
              className="text-xs font-semibold text-[#163A5F] hover:text-[#2A9D8F] inline-flex items-center"
            >
              View all <ArrowRight className="w-3.5 h-3.5 ml-1" />
            </Link>
          }
        >
          {recentTickets.length === 0 ? (
            <EmptyState
              icon={<Headphones className="w-6 h-6" />}
              title="No active inquiries"
              description="Have questions about product terms, capital transfers, or tax strategies? Reach out to support."
              action={
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => navigate('/tickets')}
                >
                  Create Inquiry
                </Button>
              }
            />
          ) : (
            <div className="divide-y divide-slate-100">
              {recentTickets.map((ticket) => {
                const statusMeta = getTicketStatusMeta(ticket.status);
                const priorityMeta = getTicketPriorityMeta(ticket.priority);
                return (
                  <div
                    key={ticket.id}
                    onClick={() => navigate(`/tickets/${ticket.id}`)}
                    className="py-3 flex items-center justify-between hover:bg-slate-50/70 p-2 rounded cursor-pointer transition-colors"
                  >
                    <div>
                      <div className="flex items-center space-x-2">
                        <span className="font-semibold text-xs text-slate-800 line-clamp-1">{ticket.subject}</span>
                        <span className={`inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium border ${statusMeta.color}`}>
                          {statusMeta.label}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        <span className="font-mono">{ticket.ticketNumber}</span> • {ticket.category} • {formatDate(ticket.createdAt)}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <span className={`inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium border ${priorityMeta.color}`}>
                        {priorityMeta.label}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>

      {/* Quick Action Dock */}
      <div className="bg-white rounded-lg border border-slate-200 p-5 shadow-sm">
        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600 mb-3">
          Quick Banking Actions
        </h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <button
            onClick={() => navigate('/products')}
            className="p-3 rounded-md border border-slate-200 hover:border-[#163A5F] hover:bg-slate-50/60 text-left transition-all group"
          >
            <Coins className="w-5 h-5 text-[#163A5F] mb-1.5 group-hover:scale-105 transition-transform" />
            <p className="text-xs font-semibold text-slate-800">Browse Products</p>
            <p className="text-[11px] text-slate-500 mt-0.5">Review wealth portfolios & APYs</p>
          </button>

          <button
            onClick={() => navigate('/applications')}
            className="p-3 rounded-md border border-slate-200 hover:border-[#163A5F] hover:bg-slate-50/60 text-left transition-all group"
          >
            <FileText className="w-5 h-5 text-[#2A9D8F] mb-1.5 group-hover:scale-105 transition-transform" />
            <p className="text-xs font-semibold text-slate-800">Track Applications</p>
            <p className="text-[11px] text-slate-500 mt-0.5">Check real-time underwriter decisions</p>
          </button>

          <button
            onClick={() => navigate('/kyc')}
            className="p-3 rounded-md border border-slate-200 hover:border-[#163A5F] hover:bg-slate-50/60 text-left transition-all group"
          >
            <ShieldCheck className="w-5 h-5 text-purple-600 mb-1.5 group-hover:scale-105 transition-transform" />
            <p className="text-xs font-semibold text-slate-800">KYC Verification</p>
            <p className="text-[11px] text-slate-500 mt-0.5">Register identity & residency files</p>
          </button>

          <button
            onClick={() => navigate('/profile')}
            className="p-3 rounded-md border border-slate-200 hover:border-[#163A5F] hover:bg-slate-50/60 text-left transition-all group"
          >
            <UserCheck className="w-5 h-5 text-amber-600 mb-1.5 group-hover:scale-105 transition-transform" />
            <p className="text-xs font-semibold text-slate-800">Update Wealth Profile</p>
            <p className="text-[11px] text-slate-500 mt-0.5">Set income & risk tolerance</p>
          </button>
        </div>
      </div>
    </div>
  );
};
