import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import API from '../api/axios';
import toast from 'react-hot-toast';
import '../styles/Auth.css';

function PasswordStrength({ password }) {
  const checks = [
    { label: 'At least 8 characters', pass: password.length >= 8 },
    { label: 'Contains uppercase letter', pass: /[A-Z]/.test(password) },
    { label: 'Contains a number', pass: /[0-9]/.test(password) },
  ];
  const score = checks.filter(c => c.pass).length;
  const colors = ['#ef4444', '#f97316', '#22c55e'];
  const labels = ['Weak', 'Fair', 'Strong'];

  if (!password) return null;

  return (
    <div className="password-strength">
      <div className="strength-bar">
        {[0, 1, 2].map(i => (
          <div
            key={i}
            className="strength-segment"
            style={{ background: i < score ? colors[score - 1] : '#e5e7eb' }}
          />
        ))}
      </div>
      <span style={{ color: colors[score - 1], fontSize: '0.8rem', fontWeight: 500 }}>
        {labels[score - 1]}
      </span>
      <ul className="strength-list">
        {checks.map(c => (
          <li key={c.label} style={{ color: c.pass ? '#22c55e' : '#94a3b8' }}>
            {c.pass ? '✓' : '○'} {c.label}
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function Signup() {
  const [form, setForm] = useState({
    doctor_id: '', doctor_name: '', doctor_age: '',
    specialization: '', password: '', confirm: ''
  });
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.password !== form.confirm)
      return toast.error('Passwords do not match');
    if (form.password.length < 8)
      return toast.error('Password must be at least 8 characters');
    if (!/[A-Z]/.test(form.password))
      return toast.error('Password must contain an uppercase letter');
    if (!/[0-9]/.test(form.password))
      return toast.error('Password must contain a number');

    setLoading(true);
    try {
      await API.post('/auth/signup', form);
      toast.success('Account created! Please login.');
      navigate('/login');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Signup failed');
    }
    setLoading(false);
  };

  const f = (key) => ({
    value: form[key],
    onChange: e => setForm({ ...form, [key]: e.target.value })
  });

  return (
    <div className="auth-container">
      <div className="auth-card wide">
        <div className="auth-header">
          <button className="btn-back" onClick={() => navigate('/login')}>
            ← Back to Login
          </button>
          <div className="auth-logo">🔬</div>
          <h1>PolypAI</h1>
          <p>Create Doctor Account</p>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="form-row">
            <div className="form-group">
              <label>Doctor ID</label>
              <input type="text" placeholder="e.g. DOC001" {...f('doctor_id')} required />
            </div>
            <div className="form-group">
              <label>Full Name</label>
              <input type="text" placeholder="Dr. John Smith" {...f('doctor_name')} required />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label>Age</label>
              <input type="number" placeholder="Age" min="18" max="100" {...f('doctor_age')} required />
            </div>
            <div className="form-group">
              <label>Specialization</label>
              <input type="text" placeholder="Gastroenterology" {...f('specialization')} required />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label>Password</label>
              <input type="password" placeholder="Password" {...f('password')} required />
              <PasswordStrength password={form.password} />
            </div>
            <div className="form-group">
              <label>Confirm Password</label>
              <input type="password" placeholder="Confirm password" {...f('confirm')} required />
            </div>
          </div>
          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? 'Creating account...' : 'Create Account'}
          </button>
        </form>
        <div className="auth-links">
          <p>Already have an account? <Link to="/login">Sign In</Link></p>
        </div>
      </div>
    </div>
  );
}