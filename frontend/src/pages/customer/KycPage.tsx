import React, { useEffect, useState } from 'react';
import { kycApi } from '../../api/kyc';
import { applicationsApi } from '../../api/applications';
import { KycDocumentResponse } from '../../types/kyc';
import { ApplicationResponse } from '../../types/application';
import { useAuth } from '../../context/AuthContext';
import { formatDate, formatFileSize, getKycStatusMeta } from '../../utils/formatters';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Modal } from '../../components/common/Modal';
import { Select } from '../../components/common/Select';
import { Alert } from '../../components/common/Alert';
import { Spinner } from '../../components/common/Spinner';
import { EmptyState } from '../../components/common/EmptyState';
import {
  ShieldCheck,
  FileCheck,
  UploadCloud,
  Info,
  PlusCircle,
  Download,
  CheckCircle2,
  XCircle,
  Trash2,
} from 'lucide-react';

export const KycPage: React.FC = () => {
  const { user } = useAuth();
  const isStaff = user?.role === 'SupportAgent' || user?.role === 'Admin';
  const isAdmin = user?.role === 'Admin';

  const [documents, setDocuments] = useState<KycDocumentResponse[]>([]);
  const [applications, setApplications] = useState<ApplicationResponse[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Modal State for Upload
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [documentType, setDocumentType] = useState<string>('Passport');
  const [selectedAppId, setSelectedAppId] = useState<string>('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [modalError, setModalError] = useState<string | null>(null);

  // Staff Rejection Modal State
  const [isRejectModalOpen, setIsRejectModalOpen] = useState<boolean>(false);
  const [rejectDocId, setRejectDocId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState<string>('');
  const [isSubmittingReview, setIsSubmittingReview] = useState<boolean>(false);

  const loadData = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [docsData, appsData] = await Promise.all([
        kycApi.getKycDocuments(),
        applicationsApi.getApplications(),
      ]);
      setDocuments(docsData);
      setApplications(appsData);
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
          'Unable to load KYC compliance records from the banking server.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      if (file.size > 20 * 1024 * 1024) {
        setModalError('Selected file exceeds the maximum 20MB regulatory threshold.');
        setSelectedFile(null);
        return;
      }
      setSelectedFile(file);
      setModalError(null);
    }
  };

  const handleRegisterOrUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      setModalError('Please select a KYC document file to register.');
      return;
    }

    setIsSubmitting(true);
    setModalError(null);

    try {
      // Upload physical binary to AWS S3 & record compliance metadata
      await kycApi.uploadKycDocument(
        selectedFile,
        documentType,
        selectedAppId || undefined
      );

      setSuccessMessage(
        `KYC document "${selectedFile.name}" successfully uploaded to secure AWS S3 vault and recorded in compliance ledger.`
      );
      setIsModalOpen(false);
      setSelectedFile(null);
      await loadData();
    } catch (err: any) {
      setModalError(
        err.response?.data?.message ||
          'Failed to upload KYC document to AWS S3.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDownload = async (docId: string) => {
    try {
      const { downloadUrl } = await kycApi.getDownloadUrl(docId);
      window.open(downloadUrl, '_blank');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to generate secure download URL.');
    }
  };

  const handleReview = async (docId: string, status: 2 | 3, reason?: string) => {
    setIsSubmittingReview(true);
    try {
      await kycApi.reviewKycDocument(docId, {
        status,
        rejectionReason: reason,
      });
      setSuccessMessage(`Document successfully ${status === 2 ? 'verified' : 'rejected'}.`);
      setIsRejectModalOpen(false);
      setRejectDocId(null);
      setRejectReason('');
      await loadData();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to update compliance review status.');
    } finally {
      setIsSubmittingReview(false);
    }
  };

  const handleDelete = async (docId: string) => {
    if (!window.confirm('Are you sure you want to delete this KYC document?')) return;
    try {
      await kycApi.deleteKycDocument(docId);
      setSuccessMessage('KYC document deleted successfully.');
      await loadData();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to delete KYC document.');
    }
  };

  const verifiedCount = documents.filter((d) => d.status === 2).length;
  const pendingCount = documents.filter((d) => d.status === 1).length;

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-white rounded-lg border border-slate-200 p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center space-x-1.5 px-2.5 py-0.5 rounded bg-sky-50 text-[#163A5F] text-[11px] font-semibold mb-1.5">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Compliance & AML</span>
          </div>
          <h1 className="text-xl font-bold text-slate-800">
            KYC Identity Verification
          </h1>
          <p className="text-xs text-slate-500 mt-0.5 max-w-2xl">
            Register compliance documentation required under FINRA & BSA anti-money laundering mandates.
          </p>
        </div>

        <Button
          variant="primary"
          size="sm"
          onClick={() => {
            setModalError(null);
            setSelectedFile(null);
            setIsModalOpen(true);
          }}
          icon={<PlusCircle className="w-4 h-4" />}
        >
          Register KYC Document
        </Button>
      </div>

      {/* Cloud Storage Architectural Notice */}
      <div className="bg-sky-50/80 border border-sky-200 rounded-lg p-4 text-xs text-sky-900 flex items-start space-x-3">
        <Info className="w-4 h-4 text-[#163A5F] shrink-0 mt-0.5" />
        <div className="leading-relaxed">
          <p className="font-semibold text-sky-950">
            AWS S3 Cloud Storage Integration Active
          </p>
          <p className="text-sky-800/90 mt-0.5">
            KYC documents are securely transferred to a dedicated, private AWS S3 bucket (<span className="font-mono text-[11px]">smart-banking-kyc-2026-sanya</span> in <span className="font-mono text-[11px]">ap-southeast-2</span>) with Block Public Access enabled and default SSE-S3 encryption. Access is mediated strictly via time-limited 15-minute presigned URLs.
          </p>
        </div>
      </div>

      {successMessage && (
        <Alert
          type="success"
          message={successMessage}
          onClose={() => setSuccessMessage(null)}
        />
      )}

      {error && (
        <Alert
          type="error"
          message={error}
          onClose={() => setError(null)}
        />
      )}

      {/* Status Highlights */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <p className="text-xs font-medium text-slate-500 uppercase">Verification Status</p>
          <h3 className="text-lg font-bold text-slate-800 mt-1">
            {verifiedCount > 0 ? 'Verified Client' : documents.length > 0 ? 'Under Compliance Review' : 'Unverified (Action Required)'}
          </h3>
          <p className="text-[11px] text-slate-500 mt-0.5">
            {verifiedCount} verified of {documents.length} registered
          </p>
        </Card>

        <Card>
          <p className="text-xs font-medium text-slate-500 uppercase">Pending Audits</p>
          <h3 className="text-lg font-bold text-amber-700 mt-1">{pendingCount}</h3>
          <p className="text-[11px] text-slate-500 mt-0.5">Awaiting compliance officer sign-off</p>
        </Card>

        <Card>
          <p className="text-xs font-medium text-slate-500 uppercase">Storage Provider</p>
          <h3 className="text-lg font-bold text-slate-800 mt-1 font-mono text-sm">
            AWS S3 Vault
          </h3>
          <p className="text-[11px] text-slate-500 mt-0.5">ap-southeast-2 (Encrypted)</p>
        </Card>
      </div>

      {/* KYC Documents Table */}
      <Card title="Registered Compliance Records" subtitle="Audit trail of customer identity and residence records in AWS S3">
        {isLoading ? (
          <div className="py-12">
            <Spinner size="md" message="Loading KYC records from SQL Server..." />
          </div>
        ) : documents.length === 0 ? (
          <EmptyState
            icon={<FileCheck className="w-6 h-6" />}
            title="No KYC documents registered"
            description="Submit your government-issued passport or driver's license to fulfill wealth account underwriting requirements."
            action={
              <Button
                variant="primary"
                size="sm"
                onClick={() => setIsModalOpen(true)}
              >
                Register First Document
              </Button>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider">
                  <th className="py-2.5 px-4">Document Type</th>
                  <th className="py-2.5 px-4">File Name</th>
                  <th className="py-2.5 px-4">File Size</th>
                  <th className="py-2.5 px-4">Status</th>
                  <th className="py-2.5 px-4">Storage Provider</th>
                  <th className="py-2.5 px-4">Registered Date</th>
                  <th className="py-2.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {documents.map((doc) => {
                  const meta = getKycStatusMeta(doc.status);
                  return (
                    <tr key={doc.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-4 font-semibold text-slate-800">
                        {doc.documentType}
                      </td>
                      <td className="py-3 px-4 text-slate-700 font-mono text-[11px]">
                        {doc.originalFileName}
                      </td>
                      <td className="py-3 px-4 text-slate-500 font-mono">
                        {formatFileSize(doc.fileSizeBytes)}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-medium border ${meta.color}`}
                        >
                          {meta.label}
                        </span>
                        {doc.status === 3 && doc.rejectionReason && (
                          <div className="text-[10px] text-rose-600 mt-1 max-w-xs">
                            <span className="font-semibold">Reason:</span> {doc.rejectionReason}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 text-slate-500 font-mono text-[11px]">
                        {doc.storageProvider}
                      </td>
                      <td className="py-3 px-4 text-slate-500">
                        {formatDate(doc.uploadedAt)}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center justify-end space-x-1.5">
                          <button
                            onClick={() => handleDownload(doc.id)}
                            className="p-1 text-slate-500 hover:text-[#163A5F] hover:bg-slate-100 rounded transition-colors"
                            title="Download from AWS S3"
                          >
                            <Download className="w-4 h-4" />
                          </button>
                          {isStaff && doc.status === 1 && (
                            <>
                              <button
                                onClick={() => handleReview(doc.id, 2)}
                                className="p-1 text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 rounded transition-colors"
                                title="Verify Document"
                              >
                                <CheckCircle2 className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => {
                                  setRejectDocId(doc.id);
                                  setRejectReason('');
                                  setIsRejectModalOpen(true);
                                }}
                                className="p-1 text-rose-600 hover:text-rose-700 hover:bg-rose-50 rounded transition-colors"
                                title="Reject Document"
                              >
                                <XCircle className="w-4 h-4" />
                              </button>
                            </>
                          )}
                          {(isAdmin || (!isStaff && doc.status !== 2)) && (
                            <button
                              onClick={() => handleDelete(doc.id)}
                              className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded transition-colors"
                              title={isAdmin ? "Admin Delete" : "Delete Unverified Record"}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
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

      {/* Modal: Upload & Register KYC Document */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Upload KYC Compliance Document"
        subtitle="Securely transmit identity documents to private AWS S3 vault"
        maxWidth="md"
      >
        <form onSubmit={handleRegisterOrUpload} className="space-y-4 text-xs">
          {modalError && (
            <Alert
              type="error"
              message={modalError}
              onClose={() => setModalError(null)}
            />
          )}

          <Select
            label="Document Classification"
            value={documentType}
            onChange={(e) => setDocumentType(e.target.value)}
            options={[
              { value: 'Passport', label: 'Government Passport' },
              { value: 'DrivingLicense', label: "State Driver's License" },
              { value: 'NationalIdentityCard', label: 'National ID Card' },
              { value: 'ProofOfAddress', label: 'Utility Bill / Bank Statement (Proof of Address)' },
              { value: 'TaxReturnForm', label: 'W-9 / Tax Clearance Form' },
            ]}
          />

          {applications.length > 0 && (
            <Select
              label="Associated Application (Optional)"
              value={selectedAppId}
              onChange={(e) => setSelectedAppId(e.target.value)}
              options={[
                { value: '', label: 'General Client Profile Record' },
                ...applications.map((app) => ({
                  value: app.id,
                  label: `${app.productName} (${app.applicationNumber})`,
                })),
              ]}
            />
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Select Document File <span className="text-rose-500">*</span>
            </label>
            <div className="border-2 border-dashed border-slate-300 rounded-lg p-5 text-center hover:border-[#163A5F] transition-colors bg-[#F5F7FA]">
              <UploadCloud className="w-8 h-8 text-slate-400 mx-auto mb-2" />
              <p className="text-xs text-slate-700 font-medium">
                {selectedFile ? selectedFile.name : 'Click to select PDF, JPG, or PNG document'}
              </p>
              {selectedFile && (
                <p className="text-[11px] text-slate-500 mt-1 font-mono">
                  {formatFileSize(selectedFile.size)} • {selectedFile.type || 'application/pdf'}
                </p>
              )}
              <input
                type="file"
                onChange={handleFileChange}
                accept=".pdf,.png,.jpg,.jpeg"
                className="mt-3 block mx-auto text-xs text-slate-500 file:mr-4 file:py-1 file:px-3 file:rounded file:border-0 file:text-xs file:font-semibold file:bg-[#163A5F] file:text-white hover:file:bg-[#122f4d] cursor-pointer"
              />
            </div>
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
              Upload to Secure S3 Vault
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal: Reject KYC Document */}
      <Modal
        isOpen={isRejectModalOpen}
        onClose={() => {
          if (!isSubmittingReview) {
            setIsRejectModalOpen(false);
            setRejectDocId(null);
          }
        }}
        title="Reject KYC Document"
        subtitle="Specify the compliance or verification defect"
        maxWidth="sm"
      >
        <div className="space-y-4 text-xs">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Rejection Reason <span className="text-rose-500">*</span>
            </label>
            <textarea
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-1 focus:border-[#163A5F] focus:ring-[#163A5F]"
              rows={3}
              placeholder="e.g. Expired ID, blurry scan, name mismatch..."
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
            />
          </div>

          <div className="flex justify-end space-x-2 pt-2 border-t border-slate-100">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isSubmittingReview}
              onClick={() => {
                setIsRejectModalOpen(false);
                setRejectDocId(null);
              }}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="danger"
              size="sm"
              isLoading={isSubmittingReview}
              disabled={!rejectReason.trim()}
              onClick={() => {
                if (rejectDocId && rejectReason.trim()) {
                  handleReview(rejectDocId, 3, rejectReason.trim());
                }
              }}
            >
              Confirm Rejection
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
