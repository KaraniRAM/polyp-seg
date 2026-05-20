import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import toast from 'react-hot-toast';
import '../styles/Dashboard.css';

export default function Dashboard() {
  const doctor            = JSON.parse(localStorage.getItem('doctor') || '{}');
  const navigate          = useNavigate();
  const [file, setFile]   = useState(null);
  const [preview, setPreview]     = useState(null);
  const [analyzing, setAnalyzing] = useState(false);

  const handleFileChange = (e) => {
    const f = e.target.files[0];
    if (!f) return;
    setFile(f);
    setPreview(URL.createObjectURL(f));
  };

  const handleAnalyze = async () => {
    if (!file) return toast.error('Please select an image first');
    setAnalyzing(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await axios.post('http://localhost:8000/predict', formData);
      if (res.data.error) throw new Error(res.data.error);

      // Save to sessionStorage so result persists across sidebar navigation
      sessionStorage.setItem('lastResult',  JSON.stringify(res.data));
      sessionStorage.setItem('lastPreview', preview || '');

      navigate('/results', {
        state: { result: res.data, preview: preview }
      });
    } catch (err) {
      toast.error('Analysis failed: ' + (err.message || 'Check all services are running'));
      setAnalyzing(false);
    }
  };

  const logout = () => {
    sessionStorage.clear();
    localStorage.clear();
    navigate('/login');
  };

  return (
    <div className="app-layout">

      {/* ── Sidebar ── */}
      <aside className="sidebar">
        <div className="sidebar-logo">🔬 Polyp<span>AI</span></div>

        <div className="sidebar-doctor">
          <div className="doctor-avatar">
            {doctor.name?.charAt(0).toUpperCase()}
          </div>
          <div>
            <div className="doctor-name">Dr. {doctor.name}</div>
            <div className="doctor-spec">{doctor.specialization}</div>
          </div>
        </div>

        <div className="sidebar-divider" />

        <nav className="sidebar-nav">
          <button className="nav-btn active">
            <span>🔍</span> New Analysis
          </button>
          <button
            className="nav-btn"
            onClick={() => navigate('/results', { state: null })}
          >
            <span>🧬</span> Current Result
          </button>
          <button
            className="nav-btn"
            onClick={() => navigate('/results', { state: { tab: 'history' } })}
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

      {/* ── Main content ── */}
      <main className="main-content">
        <div className="page-header">
          <h1>New Analysis</h1>
          <p>Upload a colonoscopy image to detect polyps using AI</p>
        </div>

        <div className="upload-card">

          {/* Upload zone */}
          <div
            className="upload-area"
            onClick={() => document.getElementById('file-inp').click()}
          >
            {preview ? (
              <img src={preview} alt="preview" className="preview-img" />
            ) : (
              <div className="upload-placeholder">
                <div className="upload-icon-big">🫁</div>
                <h3>Upload Colonoscopy Image</h3>
                <p>Click to browse or drag and drop</p>
                <span>Supports JPG, PNG</span>
              </div>
            )}
          </div>

          <input
            id="file-inp"
            type="file"
            accept="image/*"
            style={{ display: 'none' }}
            onChange={handleFileChange}
          />

          {/* File info row */}
          {preview && (
            <div className="upload-controls">
              <div className="file-info">
                <span className="file-check">✅</span>
                <span>{file?.name}</span>
                <button
                  className="btn-reupload"
                  onClick={() => document.getElementById('file-inp').click()}
                >
                  Change
                </button>
              </div>
            </div>
          )}

          {/* Analyze button */}
          <button
            className="btn-analyze-big"
            onClick={handleAnalyze}
            disabled={analyzing || !file}
          >
            {analyzing ? (
              <><span className="btn-spinner" /> Running AI Analysis...</>
            ) : (
              <>🔍 Analyze Image</>
            )}
          </button>

          {/* Status indicators while analyzing */}
          {analyzing && (
            <div className="analyzing-status">
              <div className="status-item active">
                ⚡ U-Net segmentation model running...
              </div>
              <div className="status-item active">
                🧠 EfficientNet classification running...
              </div>
            </div>
          )}

        </div>
      </main>
    </div>
  );
}