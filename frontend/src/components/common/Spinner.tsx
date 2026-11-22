import React from 'react';
import { Loader2 } from 'lucide-react';

interface SpinnerProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  message?: string;
}

export const Spinner: React.FC<SpinnerProps> = ({ size = 'md', className = '', message }) => {
  const sizeClasses = {
    sm: 'w-4 h-4',
    md: 'w-6 h-6',
    lg: 'w-8 h-8',
  };

  return (
    <div className={`flex flex-col items-center justify-center p-6 ${className}`}>
      <Loader2 className={`${sizeClasses[size]} animate-spin text-[#163A5F]`} />
      {message && <p className="text-xs text-slate-500 mt-2 font-medium">{message}</p>}
    </div>
  );
};
