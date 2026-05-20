const express = require('express');
const router = express.Router();
const pool = require('../db');
const { verifyToken, verifyAdmin } = require('../middleware/auth');

// Save test result
router.post('/', verifyToken, async (req, res) => {
  const { patient_id, polyp_status, polyp_type, risk_level, img_path } = req.body;
  const doctor_id = req.user.id;
  try {
    const result = await pool.query(
      `INSERT INTO test_results (patient_id, doctor_id, polyp_status, polyp_type, risk_level, img_path, result_date)
       VALUES ($1,$2,$3,$4,$5,$6,NOW()) RETURNING *`,
      [patient_id, doctor_id, polyp_status, polyp_type, risk_level, img_path]
    );
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Get results for a doctor
router.get('/', verifyToken, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT tr.*, p.patient_name, p.patient_age
       FROM test_results tr
       JOIN patients p ON tr.patient_id = p.patient_id
       WHERE tr.doctor_id=$1 ORDER BY result_date DESC`,
      [req.user.id]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Admin: all results
router.get('/admin/all', verifyAdmin, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT tr.*, p.patient_name, p.patient_age, d.doctor_name
       FROM test_results tr
       JOIN patients p ON tr.patient_id = p.patient_id
       JOIN doctors d ON tr.doctor_id = d.doctor_id
       ORDER BY result_date DESC`
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Admin: stats
router.get('/admin/stats', verifyAdmin, async (req, res) => {
  try {
    const doctors = await pool.query('SELECT COUNT(*) FROM doctors');
    const patients = await pool.query('SELECT COUNT(*) FROM patients');
    const tests = await pool.query('SELECT COUNT(*) FROM test_results');
    const polyps = await pool.query("SELECT COUNT(*) FROM test_results WHERE polyp_status='Positive'");
    res.json({
      totalDoctors: doctors.rows[0].count,
      totalPatients: patients.rows[0].count,
      totalTests: tests.rows[0].count,
      polypFound: polyps.rows[0].count,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;