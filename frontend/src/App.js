import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import Login from './pages/Login';
import Signup from './pages/Signup';
import AdminLogin from './pages/AdminLogin';
import Dashboard from './pages/Dashboard';
import Results from './pages/Results';
import AdminDashboard from './pages/AdminDashboard';

const PrivateRoute = ({ children, role }) => {
  const token    = localStorage.getItem('token');
  const userRole = localStorage.getItem('role');
  if (!token) return <Navigate to="/login" />;
  if (role && userRole !== role) return <Navigate to="/login" />;
  return children;
};

export default function App() {
  return (
    <BrowserRouter>
      <Toaster position="top-right" />
      <Routes>
        <Route path="/"            element={<Navigate to="/login" />} />
        <Route path="/login"       element={<Login />} />
        <Route path="/signup"      element={<Signup />} />
        <Route path="/admin-login" element={<AdminLogin />} />
        <Route path="/dashboard"   element={
          <PrivateRoute role="doctor"><Dashboard /></PrivateRoute>
        } />
        <Route path="/results"     element={
          <PrivateRoute role="doctor"><Results /></PrivateRoute>
        } />
        <Route path="/admin"       element={
          <PrivateRoute role="admin"><AdminDashboard /></PrivateRoute>
        } />
      </Routes>
    </BrowserRouter>
  );
}