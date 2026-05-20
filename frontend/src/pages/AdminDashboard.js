import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import API from '../api/axios';
import toast from 'react-hot-toast';
import '../styles/Admin.css';

export default function AdminDashboard() {
  const [stats,   setStats]   = useState({});
  const [doctors, setDoctors] = useState([]);
  const [results, setResults] = useState([]);
  const [search,  setSearch]  = useState('');
  const [tab,     setTab]     = useState('overview');
  const navigate = useNavigate();

  useEffect(() => {
    fetchStats();
    fetchDoctors();
    fetchResults();
  }, []);

  const fetchStats   = async () => {
    try {
      const res = await API.get('/results/admin/stats');
      setStats(res.data);
    } catch { toast.error('Could not load stats'); }
  };
  const fetchDoctors = async () => {
    try {
      const res = await API.get('/admin/doctors');
      setDoctors(res.data);
    } catch { toast.error('Could not load doctors'); }
  };
  const fetchResults = async () => {
    try {
      const res = await API.get('/results/admin/all');
      setResults(res.data);
    } catch { toast.error('Could not load results'); }
  };

  const deleteDoctor = async (id) => {
    if (!window.confirm('Remove this doctor and all their data?')) return;
    try {
      await API.delete(`/admin/doctors/${id}`);
      toast.success('Doctor removed');
      fetchDoctors();
    } catch { toast.error('Could not remove doctor'); }
  };

  const logout = () => { localStorage.clear(); navigate('/login'); };

  const filteredResults = results.filter(r =>
    r.patient_name?.toLowerCase().includes(search.toLowerCase()) ||
    r.doctor_name?.toLowerCase().includes(search.toLowerCase()) ||
    r.polyp_status?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="admin-layout">
      <aside className="admin-sidebar">
        <div className="sidebar-logo">🛡️ Admin Panel</div>
        <nav>
          <button className={tab === 'overview' ? 'active' : ''} onClick={() => setTab('overview')}>
            📊 Overview
          </button>
          <button className={tab === 'doctors' ? 'active' : ''} onClick={() => setTab('doctors')}>
            👨‍⚕️ Doctors
          </button>
          <button className={tab === 'results' ? 'active' : ''} onClick={() => setTab('results')}>
            🧪 All Results
          </button>
        </nav>
        <button className="sidebar-logout" onClick={logout}>Logout</button>
      </aside>

      <main className="admin-main">

        {tab === 'overview' && (
          <div>
            <h1>System Overview</h1>
            <div className="stats-grid">
              <div className="stat-card blue">
                <span>{stats.totalDoctors  || 0}</span><p>Registered Doctors</p>
              </div>
              <div className="stat-card green">
                <span>{stats.totalPatients || 0}</span><p>Total Patients</p>
              </div>
              <div className="stat-card purple">
                <span>{stats.totalTests    || 0}</span><p>Tests Performed</p>
              </div>
              <div className="stat-card red">
                <span>{stats.polypFound    || 0}</span><p>Polyps Detected</p>
              </div>
            </div>

            <div className="admin-info-section">
              <h2>About Admin Panel</h2>
              <p>This panel allows you to monitor all activity in the PolypAI system.</p>
              <ul>
                <li>View and manage all registered doctors</li>
                <li>Monitor all polyp screening test results across all doctors</li>
                <li>Track system-wide statistics and polyp detection rates</li>
                <li>Remove doctors from the system if needed</li>
              </ul>
              <div className="admin-credentials-note">
                <strong>🔐 Admin credentials</strong> are set in the server <code>.env</code> file.
                Contact your system administrator to change them.
              </div>
            </div>
          </div>
        )}

        {tab === 'doctors' && (
          <div>
            <h1>Registered Doctors ({doctors.length})</h1>
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Doctor ID</th><th>Name</th><th>Age</th>
                  <th>Specialization</th><th>Action</th>
                </tr>
              </thead>
              <tbody>
                {doctors.map(d => (
                  <tr key={d.doctor_id}>
                    <td><code>{d.doctor_id}</code></td>
                    <td>Dr. {d.doctor_name}</td>
                    <td>{d.doctor_age}</td>
                    <td>{d.specialization}</td>
                    <td>
                      <button
                        className="btn-delete"
                        onClick={() => deleteDoctor(d.doctor_id)}
                      >
                        Remove
                      </button>
                    </td>
                  </tr>
                ))}
                {doctors.length === 0 && (
                  <tr><td colSpan={5} style={{ textAlign: 'center', color: '#94a3b8' }}>
                    No doctors registered yet
                  </td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'results' && (
          <div>
            <div className="history-header">
              <h1>All Test Results ({results.length})</h1>
              <input
                className="search-input"
                placeholder="🔍 Search by patient, doctor, status..."
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Date</th><th>Doctor</th><th>Patient</th>
                  <th>Status</th><th>Type</th><th>Risk</th>
                </tr>
              </thead>
              <tbody>
                {filteredResults.map(r => (
                  <tr key={r.test_id}>
                    <td>{new Date(r.result_date).toLocaleDateString()}</td>
                    <td>Dr. {r.doctor_name}</td>
                    <td>{r.patient_name}</td>
                    <td>
                      <span className={`badge ${r.polyp_status === 'Positive' ? 'badge-danger' : 'badge-success'}`}>
                        {r.polyp_status}
                      </span>
                    </td>
                    <td>{r.polyp_type}</td>
                    <td>{r.risk_level}</td>
                  </tr>
                ))}
                {filteredResults.length === 0 && (
                  <tr><td colSpan={6} style={{ textAlign: 'center', color: '#94a3b8' }}>
                    No results found
                  </td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </div>
  );
}