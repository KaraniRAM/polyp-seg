const express = require('express');
const router = express.Router();
const pool = require('../db');
const { verifyAdmin } = require('../middleware/auth');

router.get('/doctors', verifyAdmin, async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT doctor_id, doctor_name, doctor_age, specialization FROM doctors ORDER BY doctor_name'
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.delete('/doctors/:id', verifyAdmin, async (req, res) => {
  try {
    await pool.query('DELETE FROM doctors WHERE doctor_id=$1', [req.params.id]);
    res.json({ message: 'Doctor removed' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;