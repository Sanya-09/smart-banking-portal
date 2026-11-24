import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { ProtectedRoute } from './ProtectedRoute';
import { CustomerLayout } from '../components/layout/CustomerLayout';
import { useAuth } from '../context/AuthContext';

// Public Auth Pages
import { LoginPage } from '../pages/auth/LoginPage';
import { RegisterPage } from '../pages/auth/RegisterPage';

// Customer Pages
import { DashboardPage } from '../pages/customer/DashboardPage';
import { ProductsPage } from '../pages/customer/ProductsPage';
import { ApplicationsListPage } from '../pages/customer/ApplicationsListPage';
import { ApplicationFlowPage } from '../pages/customer/ApplicationFlowPage';
import { ApplicationDetailPage } from '../pages/customer/ApplicationDetailPage';
import { KycPage } from '../pages/customer/KycPage';
import { TicketsListPage } from '../pages/customer/TicketsListPage';
import { TicketDetailPage } from '../pages/customer/TicketDetailPage';
import { ProfilePage } from '../pages/customer/ProfilePage';

// Agent Pages
import { AgentDashboardPage } from '../pages/agent/AgentDashboardPage';
import { AgentTicketsQueuePage } from '../pages/agent/AgentTicketsQueuePage';
import { AgentTicketDetailPage } from '../pages/agent/AgentTicketDetailPage';

// Admin Pages
import { AdminDashboardPage } from '../pages/admin/AdminDashboardPage';
import { AdminTicketsPage } from '../pages/admin/AdminTicketsPage';
import { AdminAgentsPage } from '../pages/admin/AdminAgentsPage';

// 404
import { NotFoundPage } from '../pages/NotFoundPage';

const RootRedirect: React.FC = () => {
  const { user } = useAuth();
  if (user?.role === 'Admin') {
    return <Navigate to="/admin/dashboard" replace />;
  }
  if (user?.role === 'SupportAgent') {
    return <Navigate to="/agent/dashboard" replace />;
  }
  return <Navigate to="/dashboard" replace />;
};

export const AppRoutes: React.FC = () => {
  return (
    <Routes>
      {/* Public Authentication Routes */}
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      {/* Root Path Dispatcher */}
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <RootRedirect />
          </ProtectedRoute>
        }
      />

      {/* Protected Customer Banking Routes */}
      <Route
        element={
          <ProtectedRoute allowedRoles={['Customer']}>
            <CustomerLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/products" element={<ProductsPage />} />
        <Route path="/applications" element={<ApplicationsListPage />} />
        <Route path="/applications/new" element={<ApplicationFlowPage />} />
        <Route path="/applications/:id" element={<ApplicationDetailPage />} />
        <Route path="/tickets" element={<TicketsListPage />} />
        <Route path="/tickets/:id" element={<TicketDetailPage />} />
        <Route path="/profile" element={<ProfilePage />} />
      </Route>

      {/* Protected Shared KYC & Compliance Route */}
      <Route
        element={
          <ProtectedRoute allowedRoles={['Customer', 'SupportAgent', 'Admin']}>
            <CustomerLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/kyc" element={<KycPage />} />
      </Route>

      {/* Protected Agent Routes (Accessible by SupportAgent and Admin) */}
      <Route
        element={
          <ProtectedRoute allowedRoles={['SupportAgent', 'Admin']}>
            <CustomerLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/agent/dashboard" element={<AgentDashboardPage />} />
        <Route path="/agent/tickets" element={<AgentTicketsQueuePage />} />
        <Route path="/agent/tickets/:id" element={<AgentTicketDetailPage />} />
        <Route path="/agent/applications/:id" element={<ApplicationDetailPage />} />
        <Route path="/agent/kyc" element={<KycPage />} />
      </Route>

      {/* Protected Admin Routes (Accessible exclusively by Admin) */}
      <Route
        element={
          <ProtectedRoute allowedRoles={['Admin']}>
            <CustomerLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/admin/dashboard" element={<AdminDashboardPage />} />
        <Route path="/admin/tickets" element={<AdminTicketsPage />} />
        <Route path="/admin/agents" element={<AdminAgentsPage />} />
        <Route path="/admin/kyc" element={<KycPage />} />
      </Route>

      {/* Fallback 404 */}
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
};
