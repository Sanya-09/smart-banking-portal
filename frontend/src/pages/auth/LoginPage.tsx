import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Landmark, ArrowRight, Lock } from 'lucide-react';
import { Input } from '../../components/common/Input';
import { Button } from '../../components/common/Button';
import { Alert } from '../../components/common/Alert';

export const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const from = (location.state as { from?: { pathname: string } })?.from?.pathname || '/dashboard';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!email || !password) {
      setErrorMessage('Please enter both your email address and password.');
      return;
    }

    setIsLoading(true);
    try {
      const loggedInUser = await login({ email, password });
      if (loggedInUser.role === 'Admin') {
        navigate('/admin/dashboard', { replace: true });
      } else if (loggedInUser.role === 'SupportAgent') {
        navigate('/agent/dashboard', { replace: true });
      } else {
        const dest = from && from !== '/login' && !from.startsWith('/agent') && !from.startsWith('/admin')
          ? from
          : '/dashboard';
        navigate(dest, { replace: true });
      }
    } catch (err: any) {
      if (err.response?.data?.message) {
        setErrorMessage(err.response.data.message);
      } else if (err.response?.status === 401) {
        setErrorMessage('Invalid credentials. Please verify your email and password.');
      } else if (err.response?.status === 429) {
        setErrorMessage('Too many authentication attempts. Please wait a minute before trying again.');
      } else if (err.code === 'ECONNABORTED' || err.response?.status === 502 || err.response?.status === 503) {
        setErrorMessage('The banking server is waking up from idle sleep (free-tier cold starts can take up to 60 seconds). Please wait a moment and try again.');
      } else if (err.response?.status === 0 || !err.response) {
        setErrorMessage('Unable to reach the banking API server. If the server was sleeping, please retry in a few seconds.');
      } else {
        setErrorMessage('An unexpected error occurred during sign-in. Please try again.');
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
          Smart Banking Portal
        </h2>
        <p className="mt-1 text-xs text-slate-500 font-medium">
          Wealth Management & Private Client Services
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-6 shadow-sm rounded-lg sm:px-10 border border-slate-200">
          <div className="mb-6">
            <h3 className="text-base font-semibold text-slate-800">Sign in to your account</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Enter your verified credentials to access your financial portfolio.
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
                label="Email Address"
                type="email"
                id="email"
                name="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="client@example.com"
                required
                autoComplete="email"
              />
            </div>

            <div>
              <Input
                label="Password"
                type="password"
                id="password"
                name="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                required
                autoComplete="current-password"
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
                Sign In to Banking Portal
              </Button>
            </div>
          </form>

          {/* Quick Demo Role Selector (strictly stripped from production builds) */}
          {import.meta.env.DEV && (
            <div className="mt-5 pt-4 border-t border-slate-100">
              <p className="text-[11px] font-semibold text-slate-500 mb-2 uppercase tracking-wider">
                Quick Demo Fill (Development Only)
              </p>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setEmail('sarah.jenkins@example.com');
                    setPassword('Password123!');
                  }}
                  className="px-2 py-1.5 text-[11px] font-medium bg-slate-100 hover:bg-slate-200 text-slate-700 rounded border border-slate-200 transition-colors"
                >
                  Customer
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEmail('agent.marcus@smartbank.internal');
                    setPassword('AgentPassword123!');
                  }}
                  className="px-2 py-1.5 text-[11px] font-medium bg-blue-50 hover:bg-blue-100 text-blue-700 rounded border border-blue-200 transition-colors"
                >
                  Agent Marcus
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEmail('admin.elena@smartbank.internal');
                    setPassword('AdminPassword123!');
                  }}
                  className="px-2 py-1.5 text-[11px] font-medium bg-purple-50 hover:bg-purple-100 text-purple-700 rounded border border-purple-200 transition-colors"
                >
                  Admin Elena
                </button>
              </div>
            </div>
          )}

          <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between text-xs">
            <span className="text-slate-500">New wealth client?</span>
            <Link
              to="/register"
              className="font-semibold text-[#163A5F] hover:text-[#2A9D8F] transition-colors"
            >
              Register client profile
            </Link>
          </div>
        </div>

        {/* Security assurance */}
        <div className="mt-6 flex items-center justify-center space-x-2 text-slate-400 text-xs text-center">
          <Lock className="w-3.5 h-3.5" />
          <span>Protected by AES-256 Transport Encryption & PBKDF2 Password Hashing</span>
        </div>
      </div>
    </div>
  );
};
