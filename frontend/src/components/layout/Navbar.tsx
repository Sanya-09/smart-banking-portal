import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { LogOut, User, Landmark, Shield } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface NavbarProps {
  onToggleSidebar?: () => void;
}

export const Navbar: React.FC<NavbarProps> = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const getRoleBadge = () => {
    switch (user?.role) {
      case 'Admin':
        return (
          <span className="text-[10px] uppercase font-semibold tracking-wider text-purple-600 block">
            System Administration
          </span>
        );
      case 'SupportAgent':
        return (
          <span className="text-[10px] uppercase font-semibold tracking-wider text-blue-600 block">
            Support Operations Hub
          </span>
        );
      default:
        return (
          <span className="text-[10px] uppercase font-semibold tracking-wider text-[#2A9D8F] block">
            Wealth Management Client
          </span>
        );
    }
  };

  return (
    <header className="h-16 bg-white border-b border-slate-200 px-6 flex items-center justify-between sticky top-0 z-30">
      <div className="flex items-center space-x-3">
        <div className="w-9 h-9 rounded-md bg-[#163A5F] flex items-center justify-center text-white shadow-sm">
          <Landmark className="w-5 h-5" />
        </div>
        <div>
          <span className="font-bold text-slate-800 text-sm tracking-tight block">
            Smart Banking Portal
          </span>
          {getRoleBadge()}
        </div>
      </div>

      <div className="flex items-center space-x-4">
        {/* Verification badge */}
        <div className="hidden sm:inline-flex items-center space-x-1 px-2.5 py-1 rounded bg-slate-50 border border-slate-200 text-[11px] text-slate-600">
          <Shield className="w-3.5 h-3.5 text-[#2A9D8F]" />
          <span>Encrypted Session</span>
        </div>

        {/* User profile capsule */}
        <div className="flex items-center space-x-3 pl-3 border-l border-slate-200">
          <div className="text-right hidden sm:block">
            <p className="text-xs font-semibold text-slate-800">{user?.fullName || 'User'}</p>
            <p className="text-[11px] text-slate-500">{user?.email}</p>
          </div>
          <div className="w-8 h-8 rounded-full bg-[#163A5F]/10 border border-[#163A5F]/20 flex items-center justify-center text-[#163A5F]">
            <User className="w-4 h-4" />
          </div>

          <button
            onClick={handleLogout}
            title="Sign Out"
            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-md transition-colors"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
};
