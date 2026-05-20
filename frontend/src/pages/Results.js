import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import API from '../api/axios';
import toast from 'react-hot-toast';
import jsPDF from 'jspdf';
import '../styles/Dashboard.css';
import '../styles/Results.css';

const CLASS_COLORS = {
  'Adenomatous':      '#ef4444',
  'Normal':           '#22c55e',
  'Hyperplastic':     '#eab308',
  'Serrated Lesions': '#f97316',
};
const RISK_COLORS = {
  'None': '#22c55e', 'Low': '#eab308', 'Medium': '#f97316', 'High': '#ef4444',
};

function ClassBar({ label, percent, color }) {
  const [width, setWidth] = useState(0);
  useEffect(() => { setTimeout(() => setWidth(percent), 100); }, [percent]);
  return (
    <div className="cls-row">
      <div className="cls-meta">
        <span className="cls-dot" style={{ background: color }} />
        <span className="cls-label">{label}</span>
        <strong className="cls-pct">{percent.toFixed(1)}%</strong>
      </div>
      <div className="cls-track">
        <div className="cls-fill" style={{ width: `${width}%`, background: color }} />
      </div>
    </div>
  );
}

function PatientForm({ onSave, onSkip, saving }) {
  const [p, setP] = useState({
    patient_id: '', patient_name: '', patient_age: '',
    test_date: new Date().toISOString().slice(0, 10),
  });
  const f = k => ({ value: p[k], onChange: e => setP({ ...p, [k]: e.target.value }) });
  const submit = () => {
    if (!p.patient_id || !p.patient_name || !p.patient_age)
      return toast.error('Fill all fields');
    onSave(p);
  };
  return (
    <div className="patient-form-card">
      <div className="pf-header">
        <h3>💾 Save to Database</h3>
        <p>Enter patient details to store this result (optional)</p>
      </div>
      <div className="pf-grid">
        <div className="pf-field">
          <label>Patient ID</label>
          <input placeholder="e.g. PAT001" {...f('patient_id')} />
        </div>
        <div className="pf-field">
          <label>Patient Name</label>
          <input placeholder="Full name" {...f('patient_name')} />
        </div>
        <div className="pf-field">
          <label>Age</label>
          <input type="number" min="1" max="120" placeholder="Age" {...f('patient_age')} />
        </div>
        <div className="pf-field">
          <label>Test Date</label>
          <input type="date" {...f('test_date')} />
        </div>
      </div>
      <div className="pf-actions">
        <button className="pf-skip" onClick={onSkip}>Skip</button>
        <button className="pf-save" onClick={submit} disabled={saving}>
          {saving ? 'Saving...' : '💾 Save Result'}
        </button>
      </div>
    </div>
  );
}

export default function Results() {
  const navigate  = useNavigate();
  const location  = useLocation();
  const doctor    = JSON.parse(localStorage.getItem('doctor') || '{}');

  // ── Load result: first from navigation state, then from sessionStorage ──
  const [result, setResult]   = useState(() => {
    if (location.state?.result) {
      sessionStorage.setItem('lastResult',  JSON.stringify(location.state.result));
      sessionStorage.setItem('lastPreview', location.state.preview || '');
      return location.state.result;
    }
    const saved = sessionStorage.getItem('lastResult');
    return saved ? JSON.parse(saved) : null;
  });

  const [preview, setPreview] = useState(() => {
    if (location.state?.preview) return location.state.preview;
    return sessionStorage.getItem('lastPreview') || null;
  });

  const [tab, setTab] = useState(() => location.state?.tab || 'result');
  const [history, setHistory]           = useState([]);
  const [search, setSearch]             = useState('');
  const [saving, setSaving]             = useState(false);
  const [savedPatient, setSavedPatient] = useState(null);
  const [showForm, setShowForm]         = useState(true);
  const [stats, setStats]               = useState({ total: 0, positive: 0, negative: 0 });

  useEffect(() => { if (tab === 'history') loadHistory(); }, [tab]);

  const loadHistory = async () => {
    try {
      const res = await API.get('/results');
      setHistory(res.data);
      const pos = res.data.filter(r => r.polyp_status === 'Positive').length;
      setStats({ total: res.data.length, positive: pos, negative: res.data.length - pos });
    } catch { toast.error('Could not load history'); }
  };

  const handleSave = async (patient) => {
    if (!result) return;
    setSaving(true);
    try {
      await API.post('/patients', patient);
      await API.post('/results', {
        patient_id:   patient.patient_id,
        polyp_status: result.polyp_status,
        polyp_type:   result.top_class,
        risk_level:   result.risk_level,
        img_path:     result.saved_image_path,
      });
      setSavedPatient(patient);
      setShowForm(false);
      toast.success('Result saved!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Save failed');
    }
    setSaving(false);
  };

  const generatePDF = () => {
    if (!result) return;
    const doc = new jsPDF();
    doc.setFillColor(30, 58, 95);
    doc.rect(0, 0, 210, 35, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(22);
    doc.text('PolypAI Diagnostic Report', 20, 20);
    doc.setFontSize(10);
    doc.text(`Generated: ${new Date().toLocaleString()}`, 20, 29);
    doc.setTextColor(0, 0, 0);
    doc.setFontSize(11);
    doc.text(`Doctor: Dr. ${doctor.name}  |  ${doctor.specialization}`, 20, 47);
    if (savedPatient) {
      doc.setFillColor(241, 245, 249);
      doc.rect(15, 52, 180, 25, 'F');
      doc.setFontSize(10);
      doc.text(`Patient: ${savedPatient.patient_name}   Age: ${savedPatient.patient_age}   ID: ${savedPatient.patient_id}`, 20, 62);
      doc.text(`Test Date: ${savedPatient.test_date}`, 20, 70);
    }
    const yb = savedPatient ? 88 : 58;
    doc.setFontSize(13);
    doc.text('Analysis Results', 20, yb);
    doc.line(20, yb + 2, 190, yb + 2);
    doc.setFontSize(11);
    doc.text(`Polyp Status : ${result.polyp_status}`,      20, yb + 12);
    doc.text(`Risk Level   : ${result.risk_level}`,        20, yb + 21);
    doc.text(`Coverage     : ${result.coverage_percent}%`, 20, yb + 30);
    doc.text(`Top Class    : ${result.top_class} (${result.top_score}%)`, 20, yb + 39);
    let yi = yb + 52;
    doc.setFontSize(12);
    doc.text('Class Probabilities', 20, yi); yi += 8;
    if (result.class_scores) {
      Object.entries(result.class_scores).forEach(([cls, pct]) => {
        doc.setFontSize(10);
        doc.text(`${cls}: ${pct.toFixed(1)}%`, 25, yi);
        doc.setFillColor(220, 220, 220);
        doc.rect(95, yi - 4, 75, 5, 'F');
        doc.setFillColor(59, 130, 246);
        doc.rect(95, yi - 4, Math.min(pct * 0.75, 75), 5, 'F');
        yi += 9;
      });
    }
    if (result.result_image_base64) {
      doc.addImage(`data:image/png;base64,${result.result_image_base64}`, 'PNG', 20, yi + 4, 75, 75);
      doc.setFontSize(9);
      doc.setTextColor(120, 120, 120);
      doc.text('Red region = detected polyp area', 20, yi + 83);
    }
    doc.setFontSize(8);
    doc.setTextColor(150, 150, 150);
    doc.text('PolypAI — AI-assisted report. Always consult a qualified physician.', 20, 285);
    doc.save(`PolypAI_${savedPatient?.patient_id || 'report'}_${new Date().toISOString().slice(0,10)}.pdf`);
    toast.success('PDF downloaded!');
  };

  const logout = () => {
    sessionStorage.clear();
    localStorage.clear();
    navigate('/login');
  };

  const filteredHistory = history.filter(r =>
    r.patient_name?.toLowerCase().includes(search.toLowerCase()) ||
    r.patient_id?.toLowerCase().includes(search.toLowerCase()) ||
    r.polyp_status?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-logo">🔬 Polyp<span>AI</span></div>
        <div className="sidebar-doctor">
          <div className="doctor-avatar">{doctor.name?.charAt(0).toUpperCase()}</div>
          <div>
            <div className="doctor-name">Dr. {doctor.name}</div>
            <div className="doctor-spec">{doctor.specialization}</div>
          </div>
        </div>
        <div className="sidebar-divider" />
        <nav className="sidebar-nav">
          <button className="nav-btn" onClick={() => navigate('/dashboard')}>
            <span>🔍</span> New Analysis
          </button>
          <button
            className={`nav-btn ${tab === 'result' ? 'active' : ''}`}
            onClick={() => setTab('result')}
          >
            <span>🧬</span> Current Result
          </button>
          <button
            className={`nav-btn ${tab === 'history' ? 'active' : ''}`}
            onClick={() => setTab('history')}
          >
            <span>📋</span> History
          </button>
        </nav>
        <div className="sidebar-bottom">
          <button className="nav-btn logout-btn" onClick={logout}>
            <span>🚪</span> Logout
          </button>
        </div>
      </aside>

      <main className="main-content">

        {/* ── CURRENT RESULT TAB ── */}
        {tab === 'result' && (
          <>
            {!result ? (
              <div className="no-result">
                <div style={{ fontSize: 64 }}>🩺</div>
                <h2>No Analysis Yet</h2>
                <p>Go to New Analysis to upload and analyze an image</p>
                <button className="btn-goto" onClick={() => navigate('/dashboard')}>
                  Go to New Analysis →
                </button>
              </div>
            ) : (
              <>
                <div className="page-header">
                  <h1>Analysis Result</h1>
                  <p>AI-powered polyp detection and classification</p>
                </div>

                <div className="result-grid">
                  <div className="result-card">
                    <div className="card-title">Original Image</div>
                    {preview && (
                      <img src={preview} alt="original" className="result-img" />
                    )}
                  </div>

                  <div className="result-card">
                    <div className="card-title">Segmentation Output</div>
                    <div className="img-wrap">
                      <img
                        src={`data:image/png;base64,${result.result_image_base64}`}
                        alt="mask" className="result-img"
                      />
                      <div className="img-badge">🔴 Red = polyp region</div>
                    </div>
                  </div>

                  <div className="result-card diagnosis-card">
                    <div className="card-title">Diagnosis</div>

                    <div className="diag-status" style={{
                      background:  result.polyp_status === 'Positive' ? '#450a0a' : '#052e16',
                      borderColor: result.polyp_status === 'Positive' ? '#991b1b' : '#166534',
                    }}>
                      <span className="diag-icon">
                        {result.polyp_status === 'Positive' ? '⚠️' : '✅'}
                      </span>
                      <div>
                        <div className="diag-label" style={{
                          color: result.polyp_status === 'Positive' ? '#fca5a5' : '#86efac'
                        }}>
                          {result.polyp_status === 'Positive' ? 'Polyp Detected' : 'No Polyp Detected'}
                        </div>
                        <div className="diag-sub">
                          Coverage: {result.coverage_percent}%
                        </div>
                      </div>
                    </div>

                    <div className="risk-row">
                      <div className="risk-item">
                        <span className="risk-label">Risk Level</span>
                        <span className="risk-value"
                          style={{ color: RISK_COLORS[result.risk_level] }}>
                          {result.risk_level}
                        </span>
                      </div>
                      <div className="risk-item">
                        <span className="risk-label">Top Class</span>
                        <span className="risk-value" style={{ color: '#38bdf8' }}>
                          {result.top_class}
                        </span>
                      </div>
                    </div>

                    {result.class_scores && (
                      <div className="cls-section">
                        <div className="cls-title">Classification Probabilities</div>
                        {Object.entries(result.class_scores)
                          .sort((a, b) => b[1] - a[1])
                          .map(([cls, pct]) => (
                            <ClassBar key={cls} label={cls} percent={pct}
                              color={CLASS_COLORS[cls] || '#3b82f6'} />
                          ))
                        }
                      </div>
                    )}

                    <button className="btn-pdf" onClick={generatePDF}>
                      📄 Download PDF Report
                    </button>
                  </div>
                </div>

                {showForm && !savedPatient && (
                  <PatientForm
                    onSave={handleSave}
                    onSkip={() => setShowForm(false)}
                    saving={saving}
                  />
                )}
                {savedPatient && (
                  <div className="saved-banner">
                    ✅ Result saved for patient <strong>{savedPatient.patient_name}</strong>
                    &nbsp;(ID: {savedPatient.patient_id})
                  </div>
                )}
              </>
            )}
          </>
        )}

        {/* ── HISTORY TAB ── */}
        {tab === 'history' && (
          <div>
            <div className="page-header">
              <h1>Test History</h1>
              <p>All previous polyp screening results</p>
            </div>

            <div className="stats-row">
              <div className="stat-box blue"><span>{stats.total}</span><p>Total Tests</p></div>
              <div className="stat-box red"><span>{stats.positive}</span><p>Polyps Found</p></div>
              <div className="stat-box green"><span>{stats.negative}</span><p>Clear</p></div>
            </div>

            <div className="history-card">
              <div className="history-top">
                <h2>All Results</h2>
                <input
                  className="search-box"
                  placeholder="🔍 Search by name, ID, status..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                />
              </div>
              {filteredHistory.length === 0
                ? <div className="no-data">No results found</div>
                : (
                  <table className="htable">
                    <thead>
                      <tr>
                        <th>Date</th><th>Patient</th><th>Age</th>
                        <th>Status</th><th>Top Class</th><th>Risk</th><th>Coverage</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredHistory.map(r => (
                        <tr key={r.test_id}>
                          <td>{new Date(r.result_date).toLocaleDateString()}</td>
                          <td>{r.patient_name}</td>
                          <td>{r.patient_age}</td>
                          <td>
                            <span className={`badge ${r.polyp_status === 'Positive' ? 'badge-danger' : 'badge-success'}`}>
                              {r.polyp_status}
                            </span>
                          </td>
                          <td>{r.polyp_type}</td>
                          <td>
                            <span className={`badge badge-${r.risk_level?.toLowerCase()}`}>
                              {r.risk_level}
                            </span>
                          </td>
                          <td>{r.coverage_percent ?? '—'}%</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )
              }
            </div>
          </div>
        )}

      </main>
    </div>
  );
}