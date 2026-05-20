const express = require('express');
const router = express.Router();
const pool = require('../db');
const { verifyToken } = require('../middleware/auth');

// Add patient
router.post('/', verifyToken, async (req, res) => {
  const { patient_id, patient_name, patient_age, test_date } = req.body;
  const doctor_id = req.user.id;
  try {
    const existing = await pool.query('SELECT * FROM patients WHERE patient_id=$1', [patient_id]);
    if (existing.rows.length === 0) {
      await pool.query(
        'INSERT INTO patients (patient_id, patient_name, patient_age, doctor_id, test_date) VALUES ($1,$2,$3,$4,$5)',
        [patient_id, patient_name, patient_age, doctor_id, test_date]
      );
    }
    res.json({ message: 'Patient saved' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Get patients for this doctor
router.get('/', verifyToken, async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM patients WHERE doctor_id=$1 ORDER BY test_date DESC',
      [req.user.id]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;