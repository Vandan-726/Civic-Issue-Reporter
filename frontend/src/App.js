import React from 'react';
import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import CitizenHome from './components/CitizenHome';
import ReportIssue from './components/ReportIssue';
import TrackIssue from './components/TrackIssue';
import AdminLogin from './components/AdminLogin';
import AdminDashboard from './components/AdminDashboard';
import UserLogin from './components/UserLogin';
import UserSignup from './components/UserSignup';
import MyIssues from './components/MyIssues';
import ProtectedRoute from './components/ProtectedRoute';
import './App.css';

// Navigation component with auth awareness
function Navigation() {
  const { user, isAuthenticated, logout } = useAuth();

  const handleLogout = () => {
    logout();
  };

  return (
    <nav className="navbar">
      <div className="nav-container">
        <Link to="/" className="nav-brand">Civic Issue Reporter</Link>
        <div className="nav-links">
          <Link to="/">Home</Link>
          <Link to="/report">Report Issue</Link>
          <Link to="/track">Track Issue</Link>
          
          {isAuthenticated() ? (
            <>
              {user?.role !== 'admin' && <Link to="/my-issues">My History</Link>}
              <span style={{ color: '#fff', marginRight: '1rem', marginLeft: '1rem' }}>Welcome, {user?.name}!</span>
              {user?.role === 'admin' && <Link to="/admin/dashboard">Dashboard</Link>}
              <button 
                onClick={handleLogout} 
                style={{ background: 'none', border: '1px solid #fff', color: '#fff', padding: '0.5rem 1rem', borderRadius: '4px', cursor: 'pointer', marginLeft: '1rem' }}
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login">Login</Link>
              <Link to="/signup">Sign Up</Link>
              <Link to="/admin">Admin</Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}

function App() {
  return (
    <AuthProvider>
      <Router>
        <div className="App">
          <Navigation />

          <Routes>
            <Route path="/" element={<CitizenHome />} />
            <Route path="/report" element={<ReportIssue />} />
            <Route path="/track" element={<TrackIssue />} />
            <Route 
              path="/my-issues" 
              element={
                <ProtectedRoute>
                  <MyIssues />
                </ProtectedRoute>
              } 
            />
            <Route path="/login" element={<UserLogin />} />
            <Route path="/signup" element={<UserSignup />} />
            <Route path="/admin" element={<AdminLogin />} />
            <Route 
              path="/admin/dashboard" 
              element={
                <ProtectedRoute requireRole="admin">
                  <AdminDashboard />
                </ProtectedRoute>
              } 
            />
          </Routes>
        </div>
      </Router>
    </AuthProvider>
  );
}

export default App;
