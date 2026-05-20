const express  = require('express');
const router   = express.Router();
const bcrypt   = require('bcryptjs');
const jwt      = require('jsonwebtoken');
const pool     = require('../db');
const { body, validationResult } = require('express-validator');

// ── Validation rules ────────────────────────────────────────────────────────
const signupRules = [
  body('doctor_id')
    .trim().notEmpty().withMessage('Doctor ID is required')
    .isAlphanumeric().withMessage('Doctor ID must be alphanumeric'),
  body('doctor_name')
    .trim().notEmpty().withMessage('Name is required')
    .isLength({ min: 2, max: 100 }).withMessage('Name must be 2–100 characters'),
  body('doctor_age')
    .isInt({ min: 18, max: 100 }).withMessage('Age must be between 18 and 100'),
  body('specialization')
    .trim().notEmpty().withMessage('Specialization is required'),
  body('password')
    .isLength({ min: 8 }).withMessage('Password must be at least 8 characters')
    .matches(/[A-Z]/).withMessage('Password must contain an uppercase letter')
    .matches(/[0-9]/).withMessage('Password must contain a number'),
];

const loginRules = [
  body('doctor_id').trim().notEmpty().withMessage('Doctor ID is required'),
  body('password').notEmpty().withMessage('Password is required'),
];

const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ message: errors.array()[0].msg });
  }
  next();
};

// ── Doctor Signup ───────────────────────────────────────────────────────────
router.post('/signup', signupRules, validate, async (req, res) => {
  const { doctor_id, doctor_name, doctor_age, password, specialization } = req.body;
  try {
    const existing = await pool.query(
      'SELECT * FROM doctors WHERE doctor_id=$1', [doctor_id]
    );
    if (existing.rows.length > 0)
      return res.status(400).json({ message: 'Doctor ID already exists' });

    const hashed = await bcrypt.hash(password, 12);
    await pool.query(
      'INSERT INTO doctors (doctor_id, doctor_name, doctor_age, password, specialization) VALUES ($1,$2,$3,$4,$5)',
      [doctor_id, doctor_name, doctor_age, hashed, specialization]
    );
    res.json({ message: 'Doctor registered successfully' });
  } catch (err) {
    res.status(500).json({ message: 'Server error during signup' });
  }
});

// ── Doctor Login ────────────────────────────────────────────────────────────
router.post('/login', loginRules, validate, async (req, res) => {
  const { doctor_id, password } = req.body;
  try {
    const result = await pool.query(
      'SELECT * FROM doctors WHERE doctor_id=$1', [doctor_id]
    );
    if (result.rows.length === 0)
      return res.status(404).json({ message: 'Doctor not found' });

    const doctor = result.rows[0];
    const match  = await bcrypt.compare(password, doctor.password);
    if (!match)
      return res.status(401).json({ message: 'Invalid password' });

    const token = jwt.sign(
      { id: doctor.doctor_id, name: doctor.doctor_name, role: 'doctor' },
      process.env.JWT_SECRET,
      { expiresIn: '8h' }
    );
    res.json({
      token,
      doctor: {
        id:             doctor.doctor_id,
        name:           doctor.doctor_name,
        age:            doctor.doctor_age,
        specialization: doctor.specialization
      }
    });
  } catch (err) {
    res.status(500).json({ message: 'Server error during login' });
  }
});

// ── Admin Login (no signup — credentials in .env only) ──────────────────────
router.post('/admin-login', [
  body('username').trim().notEmpty(),
  body('password').notEmpty(),
], validate, (req, res) => {
  const { username, password } = req.body;
  if (
    username === process.env.ADMIN_USERNAME &&
    password === process.env.ADMIN_PASSWORD
  ) {
    const token = jwt.sign(
      { role: 'admin' },
      process.env.JWT_SECRET,
      { expiresIn: '8h' }
    );
    return res.json({ token });
  }
  res.status(401).json({ message: 'Invalid admin credentials' });
});

module.exports = router;