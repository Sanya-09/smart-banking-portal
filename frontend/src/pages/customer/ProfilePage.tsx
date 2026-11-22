import React, { useEffect, useState } from 'react';
import { customerApi } from '../../api/customer';
import { CustomerProfileResponse, RiskTolerance } from '../../types/customer';
import { formatDate, getRiskToleranceLabel } from '../../utils/formatters';
import { Card } from '../../components/common/Card';
import { Input } from '../../components/common/Input';
import { Select } from '../../components/common/Select';
import { Button } from '../../components/common/Button';
import { Alert } from '../../components/common/Alert';
import { Spinner } from '../../components/common/Spinner';
import {
  User,
  Save,
} from 'lucide-react';

export const ProfilePage: React.FC = () => {
  const [profile, setProfile] = useState<CustomerProfileResponse | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Form State
  const [fullName, setFullName] = useState<string>('');
  const [phoneNumber, setPhoneNumber] = useState<string>('');
  const [addressLine1, setAddressLine1] = useState<string>('');
  const [city, setCity] = useState<string>('');
  const [state, setState] = useState<string>('');
  const [postalCode, setPostalCode] = useState<string>('');
  const [country, setCountry] = useState<string>('USA');
  const [occupation, setOccupation] = useState<string>('');
  const [annualIncome, setAnnualIncome] = useState<string>('');
  const [riskTolerance, setRiskTolerance] = useState<RiskTolerance>(2);

  const loadProfile = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await customerApi.getProfile();
      setProfile(data);
      setFullName(data.fullName || '');
      setPhoneNumber(data.phoneNumber || '');
      setAddressLine1(data.addressLine1 || '');
      setCity(data.city || '');
      setState(data.state || '');
      setPostalCode(data.postalCode || '');
      setCountry(data.country || 'USA');
      setOccupation(data.occupation || '');
      setAnnualIncome(data.annualIncome ? String(data.annualIncome) : '');
      setRiskTolerance(data.riskTolerance || 2);
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
          'Unable to load client profile from the banking server.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadProfile();
  }, []);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setError(null);
    setSuccessMessage(null);

    const incomeVal = annualIncome ? parseFloat(annualIncome) : undefined;
    if (annualIncome && (isNaN(incomeVal!) || incomeVal! < 0)) {
      setError('Please provide a valid annual income figure.');
      setIsSaving(false);
      return;
    }

    try {
      const updated = await customerApi.updateProfile({
        fullName: fullName.trim() || undefined,
        phoneNumber: phoneNumber.trim() || undefined,
        addressLine1: addressLine1.trim() || undefined,
        city: city.trim() || undefined,
        state: state.trim() || undefined,
        postalCode: postalCode.trim() || undefined,
        country: country.trim() || undefined,
        occupation: occupation.trim() || undefined,
        annualIncome: incomeVal,
        riskTolerance: Number(riskTolerance) as RiskTolerance,
      });

      setProfile(updated);
      setSuccessMessage('Client profile and wealth attributes updated successfully in SQL Server.');
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
          'Failed to update profile details. Please verify your inputs.'
      );
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="py-16">
        <Spinner size="lg" message="Loading client wealth profile from SQL Server..." />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="bg-white rounded-lg border border-slate-200 p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center space-x-1.5 px-2.5 py-0.5 rounded bg-sky-50 text-[#163A5F] text-[11px] font-semibold mb-1.5">
            <User className="w-3.5 h-3.5" />
            <span>Account Settings</span>
          </div>
          <h1 className="text-xl font-bold text-slate-800">
            Client Profile & Wealth Attributes
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage your personal data, residential information, and investment suitability profiles.
          </p>
        </div>

        <div className="text-right">
          <span className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold block">
            Compliance Tier
          </span>
          <span className="text-xs font-bold text-[#163A5F]">
            {profile?.kycTier || 'Tier 0 - Standard'}
          </span>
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

      <form onSubmit={handleSaveProfile} className="space-y-6">
        {/* Identity & Contact Information */}
        <Card title="Identity & Contact Information">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <Input
              label="Full Legal Name"
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
            />

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Email Address (Account Identifier)
              </label>
              <input
                type="email"
                value={profile?.email || ''}
                disabled
                className="w-full px-3 py-2 text-xs bg-slate-100 border border-slate-200 rounded-md text-slate-500 cursor-not-allowed"
              />
              <p className="text-[10px] text-slate-400 mt-1">
                Primary authentication email cannot be modified directly.
              </p>
            </div>

            <Input
              label="Phone Number"
              type="tel"
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
              placeholder="+1-555-0199"
            />

            <Input
              label="Occupation / Title"
              type="text"
              value={occupation}
              onChange={(e) => setOccupation(e.target.value)}
              placeholder="e.g. Senior Managing Director"
            />
          </div>
        </Card>

        {/* Residential Address */}
        <Card title="Residential Address">
          <div className="space-y-4 text-xs">
            <Input
              label="Street Address Line 1"
              type="text"
              value={addressLine1}
              onChange={(e) => setAddressLine1(e.target.value)}
              placeholder="742 Evergreen Terrace"
            />

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
              <div className="sm:col-span-2">
                <Input
                  label="City"
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Springfield"
                />
              </div>

              <div>
                <Input
                  label="State / Province"
                  type="text"
                  value={state}
                  onChange={(e) => setState(e.target.value)}
                  placeholder="IL"
                />
              </div>

              <div>
                <Input
                  label="Postal / Zip Code"
                  type="text"
                  value={postalCode}
                  onChange={(e) => setPostalCode(e.target.value)}
                  placeholder="62704"
                />
              </div>
            </div>

            <Input
              label="Country of Residence"
              type="text"
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              placeholder="USA"
            />
          </div>
        </Card>

        {/* Wealth & Investor Suitability Profile */}
        <Card title="Wealth & Investor Suitability Profile">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <Input
              label="Estimated Annual Income (USD)"
              type="number"
              step="5000"
              value={annualIncome}
              onChange={(e) => setAnnualIncome(e.target.value)}
              placeholder="e.g. 250000"
              helperText="Used by underwriting to determine margin lending thresholds."
            />

            <Select
              label="Risk Tolerance Classification"
              value={riskTolerance}
              onChange={(e) => setRiskTolerance(Number(e.target.value) as RiskTolerance)}
              options={[
                { value: 1, label: 'Conservative (Capital Preservation Focus)' },
                { value: 2, label: 'Moderate (Balanced Income & Growth)' },
                { value: 3, label: 'Aggressive (High-Yield & Active Equities)' },
              ]}
              helperText="Determines asset allocation and product eligibility."
            />
          </div>

          <div className="mt-4 p-3.5 bg-[#F5F7FA] rounded-md border border-slate-200 text-slate-600 text-xs flex items-center justify-between">
            <div>
              <span className="font-semibold text-slate-800">Suitability Assessment:</span>{' '}
              {getRiskToleranceLabel(riskTolerance)} Risk Profile
            </div>
            <span className="text-[11px] text-slate-400 font-mono">
              Last Profile Update: {formatDate(profile?.updatedAt)}
            </span>
          </div>
        </Card>

        {/* Submit Button */}
        <div className="flex justify-end pt-2">
          <Button
            type="submit"
            variant="primary"
            size="md"
            isLoading={isSaving}
            icon={<Save className="w-4 h-4" />}
          >
            Save Profile Changes
          </Button>
        </div>
      </form>
    </div>
  );
};
