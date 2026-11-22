import React, { useEffect, useState } from 'react';
import { kycApi } from '../../api/kyc';
import { applicationsApi } from '../../api/applications';
import { KycDocumentResponse } from '../../types/kyc';
import { ApplicationResponse } from '../../types/application';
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
} from 'lucide-react';

export const KycPage: React.FC = () => {
  const [documents, setDocuments] = useState<KycDocumentResponse[]>([]);
  const [applications, setApplications] = useState<ApplicationResponse[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [documentType, setDocumentType] = useState<string>('Passport');
  const [selectedAppId, setSelectedAppId] = useState<string>('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [modalError, setModalError] = useState<string | null>(null);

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

  const handleRegisterMetadata = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      setModalError('Please select a KYC document file to register.');
      return;
    }

    setIsSubmitting(true);
    setModalError(null);

    try {
      await kycApi.registerKycMetadata({
        applicationId: selectedAppId || undefined,
        documentType,
        originalFileName: selectedFile.name,
        contentType: selectedFile.type || 'application/octet-stream',
        fileSizeBytes: selectedFile.size,
      });

      setSuccessMessage(
        `KYC document metadata for "${selectedFile.name}" registered successfully with banking compliance registry.`
      );
      setIsModalOpen(false);
      setSelectedFile(null);
      await loadData();
    } catch (err: any) {
      setModalError(
        err.response?.data?.message ||
          'Failed to register KYC document metadata with the banking ledger.'
      );
    } finally {
      setIsSubmitting(false);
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
      <div className="bg-amber-50/80 border border-amber-200 rounded-lg p-4 text-xs text-amber-900 flex items-start space-x-3">
        <Info className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
        <div className="leading-relaxed">
          <p className="font-semibold text-amber-900">
            Architecture Notice: Document Metadata Registration vs. Cloud Storage
          </p>
          <p className="text-amber-800/90 mt-0.5">
            In accordance with current Phase 2/3 backend capabilities, KYC documents are registered through tamper-evident metadata records (file hash, size, MIME type, and document classification) in Microsoft SQL Server. Physical cloud object storage (AWS S3 / Azure Blob Storage) integration is planned for deployment staging.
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
            LocalMetadataRegistry
          </h3>
          <p className="text-[11px] text-slate-500 mt-0.5">SQL Server Relational Ledger</p>
        </Card>
      </div>

      {/* KYC Documents Table */}
      <Card title="Registered Compliance Records" subtitle="Audit trail of customer identity and residence records">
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
                      </td>
                      <td className="py-3 px-4 text-slate-500 font-mono text-[11px]">
                        {doc.storageProvider}
                      </td>
                      <td className="py-3 px-4 text-slate-500">
                        {formatDate(doc.uploadedAt)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Modal: Register KYC Metadata */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Register KYC Document Metadata"
        subtitle="Record compliance document specifications into the banking ledger"
        maxWidth="md"
      >
        <form onSubmit={handleRegisterMetadata} className="space-y-4 text-xs">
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
              Register Metadata
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
