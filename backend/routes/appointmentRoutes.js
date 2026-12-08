const express = require('express');
const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const User = require('../models/User');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const validateAppointment = require('../middleware/validateAppointment');
const appointmentEvents = require('../events/appointmentEvents');

const router = express.Router();

const STATUS_FLOW = ['booked', 'checked-in', 'in-consultation', 'completed'];

function toUtcMidnight(dateInput) {
  const d = new Date(dateInput);
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}

// POST /api/v1/appointments (Patient only)
router.post(
  '/',
  authGuard,
  authorize('patient'),
  validateAppointment,
  async (req, res, next) => {
    try {
      const { doctorId, date, timeSlot, visitType } = req.body;

      const doctor = await Doctor.findById(doctorId);
      if (!doctor || !doctor.isAvailable) {
        return res.status(400).json({
          success: false,
          message: 'Doctor does not exist or is currently unavailable',
        });
      }

      const normalizedDate = toUtcMidnight(date);

      const clash = await Appointment.findOne({
        doctorId,
        date: normalizedDate,
        timeSlot,
        status: { $ne: 'cancelled' },
      });

      if (clash) {
        return res.status(409).json({
          success: false,
          message: 'This doctor already has an appointment in the selected time slot',
        });
      }

      // Compute fee on server, ignoring any fee sent by client
      const computedFee =
        visitType === 'video'
          ? Math.round(doctor.consultationFee * 0.8)
          : doctor.consultationFee;

      const randomDigits = Math.floor(100 + Math.random() * 900);
      const appointmentNo = `MS${Date.now()}${randomDigits}`;

      const appointment = await Appointment.create({
        appointmentNo,
        patientId: req.user.id,
        doctorId,
        date: normalizedDate,
        timeSlot,
        visitType,
        fee: computedFee,
        status: 'booked',
      });

      // Send response immediately, then emit async reminder event
      res.status(201).json({
        success: true,
        appointment,
      });

      appointmentEvents.emit('appointment-booked', {
        appointmentNo: appointment.appointmentNo,
        doctorName: doctor.name,
        date: appointment.date,
        timeSlot: appointment.timeSlot,
      });
    } catch (err) {
      next(err);
    }
  }
);

// GET /api/v1/appointments/my (Patient only)
router.get('/my', authGuard, authorize('patient'), async (req, res, next) => {
  try {
    const appointments = await Appointment.find({ patientId: req.user.id })
      .sort({ date: -1 })
      .populate('doctorId', 'name specialization');

    res.status(200).json({
      success: true,
      appointments,
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/appointments/doctor-my (Doctor only - view own doctor profile & appointments)
router.get('/doctor-my', authGuard, authorize('doctor'), async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Doctor user not found',
      });
    }

    const doctor = await Doctor.findOne({ name: user.name });
    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: 'Doctor profile not found',
      });
    }

    const appointments = await Appointment.find({ doctorId: doctor._id })
      .sort({ date: -1, timeSlot: 1 })
      .populate('patientId', 'name email phone');

    res.status(200).json({
      success: true,
      doctor,
      appointments,
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/appointments/revenue (Admin only - total hospital revenue & per-doctor fee sum)
router.get('/revenue', authGuard, authorize('admin'), async (req, res, next) => {
  try {
    const doctors = await Doctor.find().lean();
    const appointments = await Appointment.find({ status: { $ne: 'cancelled' } }).lean();

    const doctorRevenues = doctors.map((doc) => {
      const docAppts = appointments.filter(
        (a) => a.doctorId.toString() === doc._id.toString()
      );
      const totalFee = docAppts.reduce((sum, a) => sum + (a.fee || 0), 0);
      return {
        doctorId: doc._id,
        name: doc.name,
        specialization: doc.specialization,
        appointmentCount: docAppts.length,
        totalFee,
      };
    });

    const totalHospitalRevenue = doctorRevenues.reduce(
      (sum, d) => sum + d.totalFee,
      0
    );

    res.status(200).json({
      success: true,
      totalHospitalRevenue,
      doctorRevenues,
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/appointments/doctor/:doctorId (Admin only - view a doctor's appointments & time slots)
router.get('/doctor/:doctorId', authGuard, authorize('admin'), async (req, res, next) => {
  try {
    const appointments = await Appointment.find({ doctorId: req.params.doctorId })
      .sort({ date: -1, timeSlot: 1 })
      .populate('patientId', 'name email phone')
      .populate('doctorId', 'name specialization');

    res.status(200).json({
      success: true,
      appointments,
    });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/v1/appointments/:id/cancel (Owner only)
router.patch('/:id/cancel', authGuard, async (req, res, next) => {
  try {
    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found',
      });
    }

    if (appointment.patientId.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: you can only cancel your own appointment',
      });
    }

    if (appointment.status !== 'booked') {
      return res.status(400).json({
        success: false,
        message: 'Only booked appointments can be cancelled',
      });
    }

    appointment.status = 'cancelled';
    await appointment.save();
    await appointment.populate('doctorId', 'name specialization');

    res.status(200).json({
      success: true,
      appointment,
    });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/v1/appointments/:id/status (Doctor only, forward-only)
router.patch('/:id/status', authGuard, authorize('doctor'), async (req, res, next) => {
  try {
    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found',
      });
    }

    const currentIndex = STATUS_FLOW.indexOf(appointment.status);
    if (currentIndex === -1 || currentIndex === STATUS_FLOW.length - 1) {
      return res.status(400).json({
        success: false,
        message: `Cannot advance status from '${appointment.status}'`,
      });
    }

    const nextExpectedStatus = STATUS_FLOW[currentIndex + 1];
    const requestedStatus = req.body && req.body.status;

    if (requestedStatus && requestedStatus !== nextExpectedStatus) {
      return res.status(400).json({
        success: false,
        message: `Invalid status transition. Next allowed status is '${nextExpectedStatus}'`,
      });
    }

    appointment.status = nextExpectedStatus;
    await appointment.save();

    res.status(200).json({
      success: true,
      appointment,
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
