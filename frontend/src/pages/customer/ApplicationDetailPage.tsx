import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { applicationsApi } from '../../api/applications';
import { ApplicationResponse, ApplicationStatus } from '../../types/application';
import { useAuth } from '../../context/AuthContext';
import { formatCurrency, formatDate, getApplicationStatusMeta } from '../../utils/formatters';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Spinner } from '../../components/common/Spinner';
import { Alert } from '../../components/common/Alert';
import { Select } from '../../components/common/Select';
import {
  ArrowLeft,
  CheckCircle2,
  ShieldCheck,
  Headphones,
  FileCheck,
} from 'lucide-react';

export const ApplicationDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();

  const [application, setApplication] = useState<ApplicationResponse | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Review state for SupportAgent / Admin
  const [reviewStatus, setReviewStatus] = useState<ApplicationStatus>(5); // Default to Approved
  const [reviewNotes, setReviewNotes] = useState<string>('');
  const [isSubmittingReview, setIsSubmittingReview] = useState<boolean>(false);
  const [reviewSuccess, setReviewSuccess] = useState<string | null>(null);
  const [reviewError, setReviewError] = useState<string | null>(null);

  const isStaff = user?.role === 'SupportAgent' || user?.role === 'Admin';

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    if (reviewStatus === 6 && !reviewNotes.trim()) {
      setReviewError('Review notes are required when declining an application.');
      return;
    }
    setIsSubmittingReview(true);
    setReviewError(null);
    setReviewSuccess(null);
    try {
      const updated = await applicationsApi.reviewApplication(id, {
        status: Number(reviewStatus) as ApplicationStatus,
        reviewNotes: reviewNotes.trim() || undefined,
      });
      setApplication(updated);
      setReviewSuccess(`Application successfully marked as ${getApplicationStatusMeta(updated.status).label}.`);
    } catch (err: any) {
      setReviewError(err.response?.data?.message || 'Failed to update application review.');
    } finally {
      setIsSubmittingReview(false);
    }
  };

  const successNotice = (location.state as { submittedSuccessMessage?: string })
    ?.submittedSuccessMessage;

  useEffect(() => {
    let isMounted = true;

    const loadApplication = async () => {
      if (!id) return;
      setIsLoading(true);
      setError(null);
      try {
        const data = await applicationsApi.getApplicationById(id);
        if (isMounted) {
          setApplication(data);
        }
      } catch (err: any) {
        if (isMounted) {
          setError(
            err.response?.data?.message ||
              'Unable to load application details from the banking server.'
          );
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    loadApplication();

    return () => {
      isMounted = false;
    };
  }, [id]);

  if (isLoading) {
    return (
      <div className="py-16">
        <Spinner size="lg" message="Loading application record from SQL Server..." />
      </div>
    );
  }

  if (error || !application) {
    return (
      <div className="space-y-4">
        <Alert
          type="error"
          message={error || 'Application not found or access denied.'}
        />
        <Button
          variant="outline"
          size="sm"
          onClick={() => navigate('/applications')}
          icon={<ArrowLeft className="w-4 h-4" />}
        >
          Back to Applications
        </Button>
      </div>
    );
  }

  const meta = getApplicationStatusMeta(application.status);

  // Workflow progress step definitions
  // 1=Draft, 2=Submitted, 3=UnderReview, 4=KYC_Pending, 5=Approved, 6=Rejected
  const stages = [
    { num: 1, label: 'Submitted', isComplete: application.status >= 2 },
    { num: 2, label: 'Under Review', isComplete: application.status >= 3 && application.status !== 6 },
    { num: 3, label: 'KYC & Compliance', isComplete: application.status >= 4 && application.status !== 6 },
    { num: 4, label: application.status === 6 ? 'Declined' : 'Approved', isComplete: application.status === 5 },
  ];

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="bg-white rounded-lg border border-slate-200 p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <span className="font-mono text-xs font-semibold text-slate-500">
              {application.applicationNumber}
            </span>
            <span className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium border ${meta.color}`}>
              {meta.label}
            </span>
          </div>
          <h1 className="text-xl font-bold text-slate-800 mt-1">
            {application.productName}
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Submitted on {formatDate(application.submittedAt)}
          </p>
        </div>

        <div className="flex items-center space-x-2.5">
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate('/applications')}
            icon={<ArrowLeft className="w-4 h-4" />}
          >
            All Applications
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => navigate('/tickets')}
            icon={<Headphones className="w-4 h-4" />}
          >
            Ask Support
          </Button>
        </div>
      </div>

      {successNotice && (
        <Alert
          type="success"
          title="Submission Confirmed"
          message={successNotice}
        />
      )}

      {/* Visual Workflow Tracker */}
      <Card title="Underwriting Progression">
        <div className="py-4 px-2">
          <div className="flex items-center justify-between relative">
            <div className="absolute top-1/2 left-0 right-0 h-0.5 bg-slate-200 -translate-y-1/2 z-0" />
            {stages.map((st, idx) => {
              return (
                <div key={idx} className="relative z-10 flex flex-col items-center">
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-colors ${
                      st.isComplete
                        ? 'bg-[#163A5F] text-white'
                        : 'bg-white border-2 border-slate-300 text-slate-400'
                    }`}
                  >
                    {st.isComplete ? <CheckCircle2 className="w-4 h-4" /> : st.num}
                  </div>
                  <span
                    className={`mt-2 text-xs font-medium text-center ${
                      st.isComplete ? 'text-slate-800 font-semibold' : 'text-slate-400'
                    }`}
                  >
                    {st.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </Card>

      {/* Application Parameters */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card title="Financial Terms">
          <div className="divide-y divide-slate-100 text-xs">
            <div className="py-3 flex justify-between">
              <span className="text-slate-500 font-medium">Requested Allocation:</span>
              <span className="font-bold text-sm text-[#163A5F]">
                {formatCurrency(application.requestedAmount)}
              </span>
            </div>
            <div className="py-3 flex justify-between">
              <span className="text-slate-500 font-medium">Product Code:</span>
              <span className="font-mono font-medium text-slate-700">{application.productCode}</span>
            </div>
            <div className="py-3 flex justify-between">
              <span className="text-slate-500 font-medium">Application ID:</span>
              <span className="font-mono text-[11px] text-slate-400">{application.id}</span>
            </div>
          </div>
        </Card>

        <Card title="Decision & Audit Trail">
          <div className="divide-y divide-slate-100 text-xs">
            <div className="py-3 flex justify-between">
              <span className="text-slate-500 font-medium">Submission Timestamp:</span>
              <span className="text-slate-700">{formatDate(application.submittedAt)}</span>
            </div>
            <div className="py-3 flex justify-between">
              <span className="text-slate-500 font-medium">Final Decision Date:</span>
              <span className="text-slate-700">{formatDate(application.decisionAt)}</span>
            </div>
            <div className="py-3 flex justify-between items-start">
              <span className="text-slate-500 font-medium">Review Notes:</span>
              <span className="text-slate-700 italic max-w-xs text-right">
                {application.reviewNotes || 'Underwriter review in progress.'}
              </span>
            </div>
          </div>
        </Card>
      </div>

      {/* Staff Review Panel */}
      {isStaff && (
        <Card title="Staff Underwriting Decision">
          <div className="space-y-4">
            <p className="text-xs text-slate-500">
              As an authorized banking officer, you can evaluate this application, request KYC documents, or approve/decline the request.
            </p>

            {reviewSuccess && (
              <Alert type="success" message={reviewSuccess} />
            )}
            {reviewError && (
              <Alert type="error" message={reviewError} />
            )}

            <form onSubmit={handleReviewSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Select
                  label="Decision Status"
                  value={reviewStatus}
                  onChange={(e) => setReviewStatus(Number(e.target.value) as ApplicationStatus)}
                  options={[
                    { value: 3, label: '3 - Under Review' },
                    { value: 4, label: '4 - KYC Pending' },
                    { value: 5, label: '5 - Approved' },
                    { value: 6, label: '6 - Rejected' },
                  ]}
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Underwriting / Review Notes {reviewStatus === 6 && <span className="text-rose-500">*</span>}
                </label>
                <textarea
                  className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-md transition-colors focus:outline-none focus:ring-1 focus:border-[#163A5F] focus:ring-[#163A5F] text-slate-900"
                  rows={3}
                  placeholder={
                    reviewStatus === 6
                      ? 'Specify the required reason for application rejection...'
                      : 'Optional review notes or compliance instructions...'
                  }
                  value={reviewNotes}
                  onChange={(e) => setReviewNotes(e.target.value)}
                  required={reviewStatus === 6}
                />
              </div>

              <div className="flex justify-end">
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  isLoading={isSubmittingReview}
                  icon={<FileCheck className="w-4 h-4" />}
                >
                  Submit Underwriting Decision
                </Button>
              </div>
            </form>
          </div>
        </Card>
      )}

      {/* KYC Prompt Banner if KYC Pending */}
      <div className="bg-purple-50/70 border border-purple-200 rounded-lg p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h4 className="text-sm font-semibold text-purple-900 flex items-center">
            <ShieldCheck className="w-4 h-4 mr-1.5 text-purple-700" />
            Compliance & Identity Requirements
          </h4>
          <p className="text-xs text-purple-800/80 mt-1 max-w-xl">
            Underwriting approval requires verified KYC documentation. Ensure your government-issued ID and address verification records are registered.
          </p>
        </div>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => navigate('/kyc')}
          icon={<ShieldCheck className="w-4 h-4" />}
        >
          Check KYC Status
        </Button>
      </div>
    </div>
  );
};
