import React from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import ProtectedRoute from './ProtectedRoute';

import PublicLayout from '../components/layout/PublicLayout';
import DashboardShell from '../components/layout/DashboardShell';
import StaffShell from '../components/layout/StaffShell';
import FarmerShell from '../components/layout/FarmerShell';
import OperatorShell from '../components/layout/OperatorShell';

import LandingPage from '../pages/public/LandingPage';
import LoginPage from '../pages/public/LoginPage';
import RegisterPage from '../pages/public/RegisterPage';
import ForgotPasswordPage from '../pages/public/ForgotPasswordPage';
import ContactPage from '../pages/public/ContactPage';
import OperatorApprovalPage from '../pages/public/OperatorApprovalPage';

import FarmerHome from '../pages/farmer/FarmerHome';
import FarmerBook from '../pages/farmer/FarmerBook';
import FarmerBookings from '../pages/farmer/FarmerBookings';
import FarmerFields from '../pages/farmer/FarmerFields';
import FarmerPayments from '../pages/farmer/FarmerPayments';
import FarmerAccount from '../pages/farmer/FarmerAccount';
import FarmerTrackPage from '../pages/farmer/FarmerTrackPage';

import OperatorJobs from '../pages/operator/OperatorJobs';
import OperatorBreakdown from '../pages/operator/OperatorBreakdown';

import StaffDashboard from '../pages/staff/StaffDashboard';

import AdminDashboard from '../pages/admin/AdminDashboard';
import LiveOperationsPage from '../pages/admin/LiveOperationsPage';
import BookingsPage from '../pages/admin/BookingsPage';
import QueuePage from '../pages/admin/QueuePage';
import SchedulePage from '../pages/admin/SchedulePage';
import FarmersPage from '../pages/admin/FarmersPage';
import VillagesPage from '../pages/admin/VillagesPage';
import FleetPage from '../pages/admin/FleetPage';
import FuelPage from '../pages/admin/FuelPage';
import ToolsPage from '../pages/admin/ToolsPage';
import MaintenancePage from '../pages/admin/MaintenancePage';
import KhataPage from '../pages/admin/KhataPage';
import FinancePage from '../pages/admin/FinancePage';
import TeamManagementPage from '../pages/admin/TeamManagementPage';
import AnalyticsPage from '../pages/admin/AnalyticsPage';
import NotificationsPage from '../pages/admin/NotificationsPage';
import SettingsPage from '../pages/admin/SettingsPage';

export default function AppRoutes() {
  return (
    <Routes>
      {/* Public Routes */}
      <Route element={<PublicLayout />}>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route element={<ProtectedRoute allowedRoles={['farmer', 'operator', 'staff', 'admin']} />}>
          <Route path="/operator-status" element={<OperatorApprovalPage />} />
        </Route>
      </Route>

      {/* Farmer Portal (Hindi-first mobile experience) */}
      <Route element={<ProtectedRoute allowedRoles={['farmer', 'admin']} />}>
        <Route path="/farmer" element={<FarmerShell />}>
          <Route index element={<FarmerHome />} />
          <Route path="book" element={<FarmerBook />} />
          <Route path="bookings" element={<FarmerBookings />} />
          <Route path="track/:bookingId" element={<FarmerTrackPage />} />
          <Route path="fields" element={<FarmerFields />} />
          <Route path="payments" element={<FarmerPayments />} />
          <Route path="account" element={<FarmerAccount />} />
        </Route>
      </Route>

      {/* Operator Field Mode */}
      <Route element={<ProtectedRoute allowedRoles={['operator', 'admin']} />}>
        <Route path="/operator" element={<OperatorShell />}>
          <Route index element={<OperatorJobs />} />
          <Route path="breakdown" element={<OperatorBreakdown />} />
        </Route>
      </Route>

      {/* Dedicated Office Staff Portal (no Admin settings, roles, EMI, subsidy or audit logs) */}
      <Route element={<ProtectedRoute allowedRoles={['staff', 'admin']} />}>
        <Route path="/staff" element={<StaffShell />}>
          <Route index element={<StaffDashboard />} />
          <Route path="live" element={<LiveOperationsPage />} />
          <Route path="bookings" element={<BookingsPage />} />
          <Route path="queue" element={<QueuePage />} />
          <Route path="schedule" element={<SchedulePage />} />
          <Route path="farmers" element={<FarmersPage />} />
          <Route path="fleet" element={<FleetPage />} />
          <Route path="tools" element={<ToolsPage />} />
          <Route path="khata" element={<KhataPage />} />
          <Route path="notifications" element={<NotificationsPage />} />
        </Route>
      </Route>

      {/* Admin / Owner Command Center */}
      <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
        <Route path="/admin" element={<DashboardShell />}>
          <Route index element={<AdminDashboard />} />
          <Route path="live" element={<LiveOperationsPage />} />
          <Route path="bookings" element={<BookingsPage />} />
          <Route path="queue" element={<QueuePage />} />
          <Route path="schedule" element={<SchedulePage />} />
          <Route path="farmers" element={<FarmersPage />} />
          <Route path="villages" element={<VillagesPage />} />
          <Route path="fleet" element={<FleetPage />} />
          <Route path="fuel" element={<FuelPage />} />
          <Route path="tools" element={<ToolsPage />} />
          <Route path="maintenance" element={<MaintenancePage />} />
          <Route path="khata" element={<KhataPage />} />
          <Route path="finance" element={<FinancePage />} />
          <Route path="team" element={<TeamManagementPage />} />
          <Route path="analytics" element={<AnalyticsPage />} />
          <Route path="notifications" element={<NotificationsPage />} />
          <Route path="settings" element={<SettingsPage />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
