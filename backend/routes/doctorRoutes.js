const express = require('express');
const bcrypt = require('bcrypt');
const Doctor = require('../models/Doctor');
const User = require('../models/User');
const cache = require('../utils/cache');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');

const router = express.Router();
const DOCTORS_CACHE_KEY = 'doctors:all';

// GET /api/v1/doctors (Public, cached with node-cache)
router.get('/', async (req, res, next) => {
  try {
    const cachedDoctors = cache.get(DOCTORS_CACHE_KEY);
    if (cachedDoctors) {
      res.set('X-Cache', 'HIT');
      return res.status(200).json({
        success: true,
        doctors: cachedDoctors,
      });
    }

    const doctors = await Doctor.find().lean();
    cache.set(DOCTORS_CACHE_KEY, doctors);
    res.set('X-Cache', 'MISS');

    res.status(200).json({
      success: true,
      doctors,
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/v1/doctors (Admin only - adds new doctor + login credentials & invalidates cache)
router.post('/', authGuard, authorize('admin'), async (req, res, next) => {
  try {
    const { name, specialization, consultationFee, isAvailable, email, password, phone } = req.body;

    if (email && password) {
      if (password.length < 6) {
        return res.status(400).json({
          success: false,
          message: 'Doctor password must be at least 6 characters',
        });
      }
      const hashedPassword = await bcrypt.hash(password, 10);
      await User.create({
        name,
        email,
        password: hashedPassword,
        phone: phone || '9876543210',
        role: 'doctor',
      });
    }

    const doctor = await Doctor.create({
      name,
      specialization,
      consultationFee,
      isAvailable: isAvailable !== undefined ? isAvailable : true,
    });

    cache.del(DOCTORS_CACHE_KEY);

    res.status(201).json({
      success: true,
      doctor,
    });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/v1/doctors/:id (Doctor only - toggles isAvailable & invalidates cache)
router.patch('/:id', authGuard, authorize('doctor'), async (req, res, next) => {
  try {
    const doctor = await Doctor.findById(req.params.id);
    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: 'Doctor not found',
      });
    }

    doctor.isAvailable = !doctor.isAvailable;
    await doctor.save();

    cache.del(DOCTORS_CACHE_KEY);

    res.status(200).json({
      success: true,
      doctor,
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
