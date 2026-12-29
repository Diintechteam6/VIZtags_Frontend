import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Layout from './components/Layout';
import { LoadingSpinner } from './components/Common';

import LoginPage from './pages/LoginPage';
import LandingPage from './pages/LandingPage';
import ProfilePage from './pages/ProfilePage';
import SuperAdminLoginPage from './pages/superadmin/SuperAdminLoginPage';
import SuperAdminDashboard from './pages/superadmin/SuperAdminDashboard';
import SuperAdminClients from './pages/superadmin/SuperAdminClients';
import SuperAdminAdmins from './pages/superadmin/SuperAdminAdmins';
import SuperAdminSettings from './pages/superadmin/SuperAdminSettings';
import SuperAdminNotifications from './pages/superadmin/SuperAdminNotifications';
import SuperAdminStoreOrders from './pages/superadmin/SuperAdminStoreOrders';
import AdminLoginPage from './pages/admin/AdminLoginPage';
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminClients from './pages/admin/AdminClients';
import AdminStoreOrders from './pages/admin/AdminStoreOrders';
import AdminNotifications from './pages/admin/AdminNotifications';
import AdminSettings from './pages/admin/AdminSettings';
import ClientLoginPage from './pages/client/ClientLoginPage';
import ClientDashboard from './pages/client/ClientDashboard';
import ProductsPage from './pages/client/ProductsPage';
import RfidTagsPage from './pages/client/RfidTagsPage';
import PrintingPage from './pages/client/PrintingPage';
import ScanningPage from './pages/client/ScanningPage';
import InventoryPage from './pages/client/InventoryPage';
import AuditPage from './pages/client/AuditPage';
import ReportsPage from './pages/client/ReportsPage';
import CheckoutPage from './pages/client/CheckoutPage';
import InvoicesPage from './pages/client/InvoicesPage';
import StorePage from './pages/client/StorePage';
import StoreLayoutPage from './pages/client/StoreLayoutPage';
import NotificationsPage from './pages/client/NotificationsPage';
import BusinessSettingsPage from './pages/client/BusinessSettingsPage';
import ClientAppLoginPage from './pages/clientApp/ClientAppLoginPage';
import ClientAppShell from './pages/clientApp/ClientAppShell';
import AppLayoutPage from './pages/clientApp/AppLayoutPage';
import AppProductsPage from './pages/clientApp/AppProductsPage';
import AppInventoryPage from './pages/clientApp/AppInventoryPage';
import AppRfidPage from './pages/clientApp/AppRfidPage';
import AppProfilePage from './pages/clientApp/AppProfilePage';

function ProtectedRoute({ children, allowedRoles, loginPath = '/login' }) {
  const auth = useAuth();
  if (!auth || auth.loading) return <LoadingSpinner text="Authenticating..." />;

  const activeUser = allowedRoles.map((r) => auth.sessions?.[r]).find(Boolean) || null;
  if (!activeUser) return <Navigate to={loginPath} replace />;

  return <Layout>{children}</Layout>;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/superadmin/login" element={<SuperAdminLoginPage />} />
          <Route path="/admin/login" element={<AdminLoginPage />} />
          <Route path="/client/login" element={<ClientLoginPage />} />
          <Route path="/client/app/login" element={<ClientAppLoginPage />} />

          {/* Separate Installable Client PWA App */}
          <Route path="/client/app" element={<ClientAppShell />}>
            <Route index element={<Navigate to="/client/app/layout" replace />} />
            <Route path="layout" element={<AppLayoutPage />} />
            <Route path="products" element={<AppProductsPage />} />
            <Route path="inventory" element={<AppInventoryPage />} />
            <Route path="rfid" element={<AppRfidPage />} />
            <Route path="profile" element={<AppProfilePage />} />
            <Route path="*" element={<Navigate to="/client/app/layout" replace />} />
          </Route>

          {/* Super Admin */}
          <Route path="/superadmin" element={<ProtectedRoute allowedRoles={['superadmin']} loginPath="/superadmin/login"><SuperAdminDashboard /></ProtectedRoute>} />
          <Route path="/superadmin/clients" element={<ProtectedRoute allowedRoles={['superadmin']} loginPath="/superadmin/login"><SuperAdminClients /></ProtectedRoute>} />
          <Route path="/superadmin/clients/:clientId" element={<ProtectedRoute allowedRoles={['superadmin']} loginPath="/superadmin/login"><SuperAdminClients /></ProtectedRoute>} />
          <Route path="/superadmin/admins" element={<ProtectedRoute allowedRoles={['superadmin']} loginPath="/superadmin/login"><SuperAdminAdmins /></ProtectedRoute>} />
          <Route path="/superadmin/notifications" element={<ProtectedRoute allowedRoles={['superadmin']} loginPath="/superadmin/login"><SuperAdminNotifications /></ProtectedRoute>} />
          <Route path="/superadmin/orders" element={<ProtectedRoute allowedRoles={['superadmin']} loginPath="/superadmin/login"><SuperAdminStoreOrders /></ProtectedRoute>} />
          <Route path="/superadmin/settings" element={<ProtectedRoute allowedRoles={['superadmin']} loginPath="/superadmin/login"><SuperAdminSettings /></ProtectedRoute>} />
          <Route path="/superadmin/profile" element={<ProtectedRoute allowedRoles={['superadmin']} loginPath="/superadmin/login"><ProfilePage /></ProtectedRoute>} />

          {/* Admin */}
          <Route path="/admin" element={<ProtectedRoute allowedRoles={['admin']} loginPath="/admin/login"><AdminDashboard /></ProtectedRoute>} />
          <Route path="/admin/clients" element={<ProtectedRoute allowedRoles={['admin']} loginPath="/admin/login"><AdminClients /></ProtectedRoute>} />
          <Route path="/admin/notifications" element={<ProtectedRoute allowedRoles={['admin']} loginPath="/admin/login"><AdminNotifications /></ProtectedRoute>} />
          <Route path="/admin/orders" element={<ProtectedRoute allowedRoles={['admin']} loginPath="/admin/login"><AdminStoreOrders /></ProtectedRoute>} />
          <Route path="/admin/settings" element={<ProtectedRoute allowedRoles={['admin']} loginPath="/admin/login"><AdminSettings /></ProtectedRoute>} />
          <Route path="/admin/profile" element={<ProtectedRoute allowedRoles={['admin']} loginPath="/admin/login"><ProfilePage /></ProtectedRoute>} />

          {/* Client & Authorized Admin Operations */}
          <Route path="/client" element={<ProtectedRoute allowedRoles={['client']} loginPath="/client/login"><ClientDashboard /></ProtectedRoute>} />
          <Route path="/client/products" element={<ProtectedRoute allowedRoles={['client', 'admin']} loginPath="/client/login"><ProductsPage /></ProtectedRoute>} />
          <Route path="/client/products/:productId" element={<ProtectedRoute allowedRoles={['client', 'admin']} loginPath="/client/login"><ProductsPage /></ProtectedRoute>} />
          <Route path="/client/products/:productId/print" element={<ProtectedRoute allowedRoles={['client', 'admin']} loginPath="/client/login"><ProductsPage /></ProtectedRoute>} />
          <Route path="/client/rfid-tags" element={<ProtectedRoute allowedRoles={['client', 'admin']} loginPath="/client/login"><RfidTagsPage /></ProtectedRoute>} />
          <Route path="/client/printing" element={<ProtectedRoute allowedRoles={['client', 'admin']} loginPath="/client/login"><PrintingPage /></ProtectedRoute>} />
          <Route path="/client/scanning" element={<ProtectedRoute allowedRoles={['client', 'admin']} loginPath="/client/login"><ScanningPage /></ProtectedRoute>} />
          <Route path="/client/inventory" element={<ProtectedRoute allowedRoles={['client', 'admin']} loginPath="/client/login"><InventoryPage /></ProtectedRoute>} />
          <Route path="/client/audit" element={<ProtectedRoute allowedRoles={['client', 'admin']} loginPath="/client/login"><InventoryPage defaultTab="audit" /></ProtectedRoute>} />
          <Route path="/client/checkout" element={<ProtectedRoute allowedRoles={['client', 'admin']} loginPath="/client/login"><CheckoutPage /></ProtectedRoute>} />
          <Route path="/client/invoices" element={<ProtectedRoute allowedRoles={['client', 'admin']} loginPath="/client/login"><InvoicesPage /></ProtectedRoute>} />
          <Route path="/client/reports" element={<ProtectedRoute allowedRoles={['client', 'admin']} loginPath="/client/login"><ReportsPage /></ProtectedRoute>} />
          <Route path="/client/store" element={<ProtectedRoute allowedRoles={['client', 'admin']} loginPath="/client/login"><StorePage /></ProtectedRoute>} />
          <Route path="/client/store/cart" element={<ProtectedRoute allowedRoles={['client', 'admin']} loginPath="/client/login"><StorePage /></ProtectedRoute>} />
          <Route path="/client/store/checkout" element={<ProtectedRoute allowedRoles={['client', 'admin']} loginPath="/client/login"><StorePage /></ProtectedRoute>} />
          <Route path="/client/store/order" element={<ProtectedRoute allowedRoles={['client', 'admin']} loginPath="/client/login"><StorePage /></ProtectedRoute>} />
          <Route path="/client/tools" element={<ProtectedRoute allowedRoles={['client', 'admin']} loginPath="/client/login"><StoreLayoutPage /></ProtectedRoute>} />
          <Route path="/client/tools/rack" element={<ProtectedRoute allowedRoles={['client', 'admin']} loginPath="/client/login"><StoreLayoutPage /></ProtectedRoute>} />
          <Route path="/client/notifications" element={<ProtectedRoute allowedRoles={['client', 'admin']} loginPath="/client/login"><NotificationsPage /></ProtectedRoute>} />
          <Route path="/client/settings" element={<ProtectedRoute allowedRoles={['client', 'admin']} loginPath="/client/login"><BusinessSettingsPage /></ProtectedRoute>} />
          <Route path="/client/profile" element={<ProtectedRoute allowedRoles={['client', 'admin']} loginPath="/client/login"><ProfilePage /></ProtectedRoute>} />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
