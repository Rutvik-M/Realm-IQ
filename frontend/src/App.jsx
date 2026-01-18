import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import './index.css';
import MyFeesPage from './pages/MyFeesPage';
import PaymentSuccessPage from './pages/PaymentSuccessPage';
import HomePage from './pages/HomePage';
import AuthPage from './pages/AuthPage';
import VerifyOtpPage from './pages/VerifyOtpPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import ResetPasswordPage from './pages/ResetPasswordPage';
import DashboardPage from './pages/DashboardPage';
import AnalyticsPage from './pages/AnalyticsPage';
import ManageStaffPage from './pages/ManageStaffPage';
import ManageTasksPage from './pages/ManageTasksPage';
import ManageStudentTasksPage from './pages/ManageStudentTasksPage';
import ProfilePage from './pages/ProfilePage';
import SearchResultsPage from './pages/SearchResultsPage';
import UserProfilePage from './pages/UserProfilePage';
import MyMeetingsPage from './pages/MyMeetingsPage';
import ThemeToggle from './components/ThemeToggle'; // <-- 1. Import ThemeToggle
import ManageFeesPage from './pages/ManageFeesPage';

function App() {
  const { user, token } = useAuth();

  return (
    <>
      <ToastContainer
        position="top-right"
        autoClose={3000}
        hideProgressBar={false}
        newestOnTop={false}
        closeOnClick
        pauseOnFocusLoss
        draggable
        pauseOnHover
        theme="light"
      />
      
      {/* 2. Add the toggle here, outside the Routes */}
      {/* This div makes it float in the bottom-right corner on every page */}
      <div className="fixed bottom-4 right-4 z-50">
        <ThemeToggle />
      </div>

      <Routes>
        {/* --- Public Routes --- */}
        <Route path="/" element={!token ? <HomePage /> : <Navigate to="/dashboard" />} />
        <Route path="/auth" element={!token ? <AuthPage /> : <Navigate to="/dashboard" />} />
        <Route path="/verify-otp" element={!token ? <VerifyOtpPage /> : <Navigate to="/dashboard" />} />
        <Route path="/forgot-password" element={!token ? <ForgotPasswordPage /> : <Navigate to="/dashboard" />} />
        <Route path="/reset-password" element={!token ? <ResetPasswordPage /> : <Navigate to="/dashboard" />} />

        {/* --- General Protected Routes --- */}
        <Route path="/dashboard" element={token ? <DashboardPage /> : <Navigate to="/auth" />} />
        <Route path="/profile" element={token ? <ProfilePage /> : <Navigate to="/auth" />} />
        <Route path="/my-meetings" element={token ? <MyMeetingsPage /> : <Navigate to="/auth" />} />
        <Route path="/profile/:userId" element={token ? <UserProfilePage /> : <Navigate to="/auth" />} />
        
        {/* --- Admin-Only Routes --- */}
        <Route path="/analytics" element={token && user?.role === 'admin' ? <AnalyticsPage /> : <Navigate to="/dashboard" />} />
        <Route path="/manage-staff" element={token && user?.role === 'admin' ? <ManageStaffPage /> : <Navigate to="/dashboard" />} />
        <Route path="/manage-tasks" element={token && user?.role === 'admin' ? <ManageTasksPage /> : <Navigate to="/dashboard" />} />
        <Route path="/search" element={token && user?.role === 'admin' ? <SearchResultsPage /> : <Navigate to="/dashboard" />} />
        
        {/* --- Staff/Admin Routes --- */}
        <Route 
          path="/manage-student-tasks" 
          element={token && (user?.role === 'staff' || user?.role === 'admin') ? <ManageStudentTasksPage /> : <Navigate to="/dashboard" />} 
        />
        
        {/* --- Catch-All Route --- */}
        <Route path="*" element={<Navigate to={token ? "/dashboard" : "/"} />} />
        <Route 
  path="/my-fees" 
  element={token ? <MyFeesPage /> : <Navigate to="/auth" />} 
/>
<Route 
  path="/payment-success" 
  element={token ? <PaymentSuccessPage /> : <Navigate to="/auth" />} 
/>
<Route 
  path="/manage-fees" 
  element={token && user?.role === 'admin' ? <ManageFeesPage /> : <Navigate to="/dashboard" />} 
/>
      </Routes>
    </>
  );
}

export default App;