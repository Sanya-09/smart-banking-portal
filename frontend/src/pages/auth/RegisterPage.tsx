import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Landmark, ArrowRight, ShieldCheck } from 'lucide-react';
import { Input } from '../../components/common/Input';
import { Button } from '../../components/common/Button';
import { Alert } from '../../components/common/Alert';

export const RegisterPage: React.FC = () => {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setFieldErrors({});

    // Client-side validations
    const errors: Record<string, string> = {};
    if (!fullName.trim()) errors.fullName = 'Full Name is required.';
    if (!email.trim()) errors.email = 'Email Address is required.';
    if (password.length < 8) errors.password = 'Password must be at least 8 characters.';
    if (password !== confirmPassword) errors.confirmPassword = 'Passwords do not match.';

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setIsLoading(true);
    try {
      await register({
        fullName: fullName.trim(),
        email: email.trim(),
        password,
        phoneNumber: phoneNumber.trim() || undefined,
      });

      // Redirect to login with success message
      navigate('/login', {
        state: {
          registeredMessage: 'Registration successful! You may now sign in with your credentials.',
        },
      });
    } catch (err: any) {
      if (err.response?.data?.errors) {
        // Validation errors dictionary
        const apiErrors: Record<string, string> = {};
        for (const [key, msgs] of Object.entries(err.response.data.errors)) {
          apiErrors[key.toLowerCase()] = Array.isArray(msgs) ? msgs[0] : String(msgs);
        }
        setFieldErrors(apiErrors);
        setErrorMessage('Please correct the validation errors below.');
      } else if (err.response?.data?.message) {
        setErrorMessage(err.response.data.message);
      } else if (err.response?.status === 409) {
        setErrorMessage('An account with this email address is already registered.');
      } else {
        setErrorMessage('Failed to register account. Please check your network and try again.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F7FA] flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <div className="inline-flex items-center justify-center w-12 h-12 rounded-lg bg-[#163A5F] text-white shadow-md mb-4">
          <Landmark className="w-6 h-6" />
        </div>
        <h2 className="text-2xl font-bold tracking-tight text-slate-800">
          Open Client Account
        </h2>
        <p className="mt-1 text-xs text-slate-500 font-medium">
          Create your private wealth management portal profile
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-6 shadow-sm rounded-lg sm:px-10 border border-slate-200">
          <div className="mb-6">
            <h3 className="text-base font-semibold text-slate-800">Client Profile Registration</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Complete the initial registration to begin wealth advisory onboarding.
            </p>
          </div>

          {errorMessage && (
            <div className="mb-5">
              <Alert
                type="error"
                message={errorMessage}
                onClose={() => setErrorMessage(null)}
              />
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Input
                label="Full Legal Name"
                type="text"
                id="fullName"
                name="fullName"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Sarah Jenkins"
                required
                error={fieldErrors.fullname || fieldErrors.fullName}
              />
            </div>

            <div>
              <Input
                label="Email Address"
                type="email"
                id="email"
                name="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="client@example.com"
                required
                autoComplete="email"
                error={fieldErrors.email}
              />
            </div>

            <div>
              <Input
                label="Phone Number"
                type="tel"
                id="phoneNumber"
                name="phoneNumber"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                placeholder="+1 (555) 0199"
                helperText="Used for two-factor verification and account notices."
                error={fieldErrors.phonenumber || fieldErrors.phoneNumber}
              />
            </div>

            <div>
              <Input
                label="Create Password"
                type="password"
                id="password"
                name="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                required
                helperText="Minimum 8 characters with at least one number or symbol."
                error={fieldErrors.password}
              />
            </div>

            <div>
              <Input
                label="Confirm Password"
                type="password"
                id="confirmPassword"
                name="confirmPassword"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••••••"
                required
                error={fieldErrors.confirmPassword}
              />
            </div>

            <div className="pt-2">
              <Button
                type="submit"
                variant="primary"
                size="md"
                isLoading={isLoading}
                className="w-full"
                icon={<ArrowRight className="w-4 h-4" />}
              >
                Complete Registration
              </Button>
            </div>
          </form>

          <div className="mt-6 pt-5 border-t border-slate-100 flex items-center justify-between text-xs">
            <span className="text-slate-500">Already registered?</span>
            <Link
              to="/login"
              className="font-semibold text-[#163A5F] hover:text-[#2A9D8F] transition-colors"
            >
              Sign in to portal
            </Link>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-center space-x-2 text-slate-400 text-xs text-center">
          <ShieldCheck className="w-3.5 h-3.5 text-[#2A9D8F]" />
          <span>Compliant with Bank Secrecy Act (BSA) & FINRA customer privacy requirements</span>
        </div>
      </div>
    </div>
  );
};
