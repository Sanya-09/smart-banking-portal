import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  LayoutDashboard,
  Coins,
  FileText,
  ShieldCheck,
  Headphones,
  UserCheck,
  Inbox,
  Users,
  BarChart3,
  LifeBuoy,
} from 'lucide-react';

export const Sidebar: React.FC = () => {
  const { user } = useAuth();

  const customerItems = [
    {
      to: '/dashboard',
      label: 'Portfolio Overview',
      icon: <LayoutDashboard className="w-4 h-4" />,
    },
    {
      to: '/products',
      label: 'Wealth Products',
      icon: <Coins className="w-4 h-4" />,
    },
    {
      to: '/applications',
      label: 'My Applications',
      icon: <FileText className="w-4 h-4" />,
    },
    {
      to: '/kyc',
      label: 'KYC & Compliance',
      icon: <ShieldCheck className="w-4 h-4" />,
    },
    {
      to: '/tickets',
      label: 'Support Tickets',
      icon: <Headphones className="w-4 h-4" />,
    },
    {
      to: '/profile',
      label: 'Client Profile',
      icon: <UserCheck className="w-4 h-4" />,
    },
  ];

  const agentItems = [
    {
      to: '/agent/dashboard',
      label: 'Agent Overview',
      icon: <LayoutDashboard className="w-4 h-4" />,
    },
    {
      to: '/agent/tickets',
      label: 'Support Ticket Queue',
      icon: <Inbox className="w-4 h-4" />,
    },
    {
      to: '/agent/kyc',
      label: 'KYC & Compliance',
      icon: <ShieldCheck className="w-4 h-4" />,
    },
  ];

  const adminItems = [
    {
      to: '/admin/dashboard',
      label: 'System Oversight',
      icon: <BarChart3 className="w-4 h-4" />,
    },
    {
      to: '/admin/tickets',
      label: 'Ticket Management',
      icon: <LifeBuoy className="w-4 h-4" />,
    },
    {
      to: '/admin/agents',
      label: 'Staff & Workload',
      icon: <Users className="w-4 h-4" />,
    },
    {
      to: '/admin/kyc',
      label: 'KYC & Compliance',
      icon: <ShieldCheck className="w-4 h-4" />,
    },
  ];

  let navItems = customerItems;
  let sectionLabel = 'Banking Services';
  let badgeColor = 'bg-[#163A5F]';

  if (user?.role === 'SupportAgent') {
    navItems = agentItems;
    sectionLabel = 'Agent Desk';
    badgeColor = 'bg-blue-600';
  } else if (user?.role === 'Admin') {
    navItems = adminItems;
    sectionLabel = 'Administration';
    badgeColor = 'bg-purple-700';
  }

  return (
    <aside className="w-64 bg-white border-r border-slate-200 flex flex-col shrink-0 min-h-[calc(100vh-4rem)]">
      <div className="p-4 flex-1">
        <div className="flex items-center justify-between px-3 mb-2">
          <p className="text-[10px] uppercase font-bold tracking-wider text-slate-400">
            {sectionLabel}
          </p>
          <span
            className={`text-[9px] font-semibold text-white px-1.5 py-0.5 rounded ${badgeColor}`}
          >
            {user?.role || 'Customer'}
          </span>
        </div>
        <nav className="space-y-1">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex items-center space-x-3 px-3.5 py-2.5 rounded-md text-xs font-medium transition-all ${
                  isActive
                    ? 'bg-[#163A5F] text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`
              }
            >
              {item.icon}
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>
      </div>

      {/* Security & Disclaimer Footer in Sidebar */}
      <div className="p-4 border-t border-slate-100 bg-[#F5F7FA]/70">
        <div className="text-[11px] text-slate-500 leading-normal">
          <p className="font-semibold text-slate-700">
            {user?.role === 'Admin'
              ? 'Executive Operations'
              : user?.role === 'SupportAgent'
              ? 'Customer Operations'
              : 'Wealth Management'}
          </p>
          <p className="text-[10px] text-slate-400 mt-0.5">
            Role: <span className="font-medium text-slate-600">{user?.role}</span>
          </p>
          <p className="text-[9px] text-slate-400 mt-1">
            Institutional-grade security. TLS 1.3 active.
          </p>
        </div>
      </div>
    </aside>
  );
};
