import { lazy, Suspense } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router';
import { LocaleProvider } from './i18n/LocaleContext';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider } from './context/AuthContext';
import { PlatformAuthProvider } from './context/PlatformAuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Layout from './components/Layout';
import PageLoader from './components/PageLoader';
import './index.css';

const Login = lazy(() => import('./pages/Login'));
const ForgotPassword = lazy(() => import('./pages/ForgotPassword'));
const ResetPassword = lazy(() => import('./pages/ResetPassword'));
const RegisterSalon = lazy(() => import('./pages/RegisterSalon'));
const PlatformAdmin = lazy(() => import('./pages/PlatformAdmin'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const Clients = lazy(() => import('./pages/Clients'));
const ClientDetails = lazy(() => import('./pages/ClientDetails'));
const Appointments = lazy(() => import('./pages/Appointments'));
const Employees = lazy(() => import('./pages/Employees'));
const EmployeeDetails = lazy(() => import('./pages/EmployeeDetails'));
const Services = lazy(() => import('./pages/Services'));
const Reports = lazy(() => import('./pages/Reports'));
const InvoicekPage = lazy(() => import('./pages/InvoicekPage'));
const Settings = lazy(() => import('./pages/Settings'));
const OnboardingGuide = lazy(() => import('./pages/OnboardingGuide'));
const BookingPage = lazy(() => import('./pages/BookingPage'));
const ReviewPage = lazy(() => import('./pages/ReviewPage'));
const PrivacyPage = lazy(() => import('./pages/PrivacyPage'));

function App() {
  return (
    <ThemeProvider>
    <LocaleProvider>
    <AuthProvider>
    <PlatformAuthProvider>
      <Router>
        <Suspense fallback={<PageLoader />}>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/login/:salonSlug" element={<Login />} />
          <Route path="/forgot-password/:salonSlug" element={<ForgotPassword />} />
          <Route path="/reset-password/:salonSlug/:token" element={<ResetPassword />} />
          <Route path="/register-salon" element={<RegisterSalon />} />
          <Route path="/platform-admin" element={<PlatformAdmin />} />
          <Route path="/book" element={<BookingPage />} />
          <Route path="/book/:salonSlug" element={<BookingPage />} />
          <Route path="/book/:salonSlug/privacy" element={<PrivacyPage />} />
          <Route path="/review/:salonSlug/:token" element={<ReviewPage />} />

          <Route path="/" element={
            <ProtectedRoute>
              <Layout />
            </ProtectedRoute>
          }>
            <Route index element={
              <ProtectedRoute allowedRoles={['admin']}>
                <Dashboard />
              </ProtectedRoute>
            }/>
            <Route path="clients" element={
              <ProtectedRoute allowedRoles={['admin', 'barber']}>
                <Clients />
              </ProtectedRoute>
            }/>
            <Route path="clients/:id" element={
              <ProtectedRoute allowedRoles={['admin', 'barber']}>
                <ClientDetails />
              </ProtectedRoute>
            }/>
            <Route path="appointments" element={
              <ProtectedRoute allowedRoles={['admin', 'barber']}>
                <Appointments />
              </ProtectedRoute>
            }/>
            <Route path="employees" element={
              <ProtectedRoute allowedRoles={['admin']}>
                <Employees />
              </ProtectedRoute>
            }/>
            <Route path="employees/:id" element={
              <ProtectedRoute allowedRoles={['admin']}>
                <EmployeeDetails />
              </ProtectedRoute>
            }/>
            <Route path="services" element={
              <ProtectedRoute allowedRoles={['admin', 'barber']}>
                <Services />
              </ProtectedRoute>
            }/>
            <Route path="documents" element={
              <ProtectedRoute allowedRoles={['admin']}>
                <InvoicekPage />
              </ProtectedRoute>
            }/>
            <Route path="reports" element={
              <ProtectedRoute allowedRoles={['admin', 'barber']}>
                <Reports />
              </ProtectedRoute>
            }/>
            <Route path="settings" element={
              <ProtectedRoute allowedRoles={['admin', 'barber']}>
                <Settings />
              </ProtectedRoute>
            }/>
            <Route path="onboarding" element={
              <ProtectedRoute allowedRoles={['admin']}>
                <OnboardingGuide />
              </ProtectedRoute>
            }/>
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        </Suspense>
      </Router>
    </PlatformAuthProvider>
    </AuthProvider>
    </LocaleProvider>
    </ThemeProvider>
  );
}

export default App;