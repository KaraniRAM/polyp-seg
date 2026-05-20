import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import API from '../api/axios';
import toast from 'react-hot-toast';
import '../styles/Auth.css';

export default function Login() {
  const [form, setForm]     = useState({ doctor_id: '', password: '' });
  const [loading, setLoading] = useState(false);
  const navigate            = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await API.post('/auth/login', form);
      localStorage.setItem('token', res.data.token);
      localStorage.setItem('role', 'doctor');
      localStorage.setItem('doctor', JSON.stringify(res.data.doctor));
      toast.success(`Welcome, Dr. ${res.data.doctor.name}!`);
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Login failed');
    }
    setLoading(false);
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <div className="auth-header">
          <div className="auth-logo">🔬</div>
          <h1>PolypAI</h1>
          <p>Doctor Portal</p>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Doctor ID</label>
            <input
              type="text"
              placeholder="Enter your doctor ID"
              value={form.doctor_id}
              onChange={e => setForm({ ...form, doctor_id: e.target.value })}
              required
            />
          </div>
          <div className="form-group">
            <label>Password</label>
            <input
              type="password"
              placeholder="Enter password"
              value={form.password}
              onChange={e => setForm({ ...form, password: e.target.value })}
              required
            />
          </div>
          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>
        <div className="auth-links">
          <p>Don't have an account? <Link to="/signup">Sign Up</Link></p>
        </div>
        {/* Hidden admin link — no visible button */}
        <div style={{ marginTop: '2rem', textAlign: 'center' }}>
          <Link to="/admin-login" style={{ fontSize: '0.7rem', color: '#cbd5e1' }}>
            ·
          </Link>
        </div>
      </div>
    </div>
  );
}