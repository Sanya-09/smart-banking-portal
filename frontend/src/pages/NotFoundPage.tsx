import React from 'react';
import { Link } from 'react-router-dom';
import { Landmark, ArrowLeft } from 'lucide-react';
import { Button } from '../components/common/Button';

export const NotFoundPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-[#F5F7FA] flex flex-col items-center justify-center p-6 text-center">
      <div className="w-12 h-12 rounded-lg bg-[#163A5F] text-white flex items-center justify-center shadow-md mb-4">
        <Landmark className="w-6 h-6" />
      </div>
      <h1 className="text-4xl font-extrabold text-slate-900 tracking-tight">404</h1>
      <h2 className="text-base font-semibold text-slate-700 mt-2">
        Banking Page Not Found
      </h2>
      <p className="text-xs text-slate-500 max-w-sm mt-1 mb-6">
        The financial portal resource you requested does not exist or has been relocated.
      </p>
      <Link to="/dashboard">
        <Button variant="primary" size="sm" icon={<ArrowLeft className="w-4 h-4" />}>
          Return to Portfolio Dashboard
        </Button>
      </Link>
    </div>
  );
};
