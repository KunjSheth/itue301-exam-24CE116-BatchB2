const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const NodeCache = require('node-cache');
const mongoose = require('mongoose');

const User = require('../models/User');
const Doctor = require('../models/Doctor');
const Appointment = require('../models/Appointment');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const validateAppointment = require('../middleware/validateAppointment');
const appointmentEvents = require('../events/appointmentEvents');

const doctorsCache = new NodeCache({ stdTTL: 60 });

router.post('/auth/register', async (req, res, next) => {
  try {
    const { name, email, password, phone } = req.body;
    const existing = await User.findOne({ email: String(email).toLowerCase() });
    if (existing) return res.status(409).json({ success: false, message: 'Email already registered' });
    const hashed = await bcrypt.hash(password, 10);
    const user = await User.create({ name, email, password: hashed, phone, role: 'patient' });
    res.status(201).json({ success: true, user: { id: user._id, name: user.name, email: user.email, role: user.role } });
  } catch (error) { next(error); }
});

router.post('/auth/login', async (req, res, next) => {
  try {
    const user = await User.findOne({ email: String(req.body.email).toLowerCase() }).select('+password');
    if (!user || !(await bcrypt.compare(req.body.password, user.password))) {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }
    const token = jwt.sign({ id: user._id.toString(), role: user.role }, process.env.JWT_SECRET, { expiresIn: '1h' });
    res.json({ success: true, token, user: { id: user._id, name: user.name, email: user.email, role: user.role } });
  } catch (error) { next(error); }
});

router.get('/doctors', async (req, res, next) => {
  try {
    const key = 'doctors:all';
    const cached = doctorsCache.get(key);
    if (cached) {
      res.set('X-Cache', 'HIT');
      return res.json({ success: true, data: cached });
    }
    const doctors = await Doctor.find();
    doctorsCache.set(key, doctors);
    res.set('X-Cache', 'MISS');
    res.json({ success: true, data: doctors });
  } catch (error) { next(error); }
});

router.patch('/doctors/:id', authGuard, authorize('doctor'), async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid doctor id' });
    }
    const doctor = await Doctor.findById(req.params.id);
    if (!doctor) return res.status(404).json({ success: false, message: 'Doctor not found' });
    doctor.isAvailable = !doctor.isAvailable;
    await doctor.save();
    doctorsCache.del('doctors:all');
    res.json({ success: true, data: doctor });
  } catch (error) { next(error); }
});

router.post('/appointments', authGuard, authorize('patient'), validateAppointment, async (req, res, next) => {
  try {
    const { doctorId, date, timeSlot, visitType } = req.body;
    const doctor = await Doctor.findById(doctorId);
    if (!doctor) return res.status(400).json({ success: false, message: 'Doctor does not exist' });
    if (!doctor.isAvailable) return res.status(400).json({ success: false, message: 'Doctor is not available' });

    const bookingDate = new Date(date);
    bookingDate.setUTCHours(0, 0, 0, 0);
    const clash = await Appointment.findOne({
      doctorId, date: bookingDate, timeSlot, status: { $ne: 'cancelled' }
    });
    if (clash) return res.status(409).json({ success: false, message: 'This slot is already booked' });

    const fee = visitType === 'video'
      ? Math.round(doctor.consultationFee * 0.8)
      : doctor.consultationFee;
    const appointmentNo = `MS${Date.now()}${Math.floor(100 + Math.random() * 900)}`;
    const appointment = await Appointment.create({
      appointmentNo, patientId: req.user.id, doctorId, date: bookingDate,
      timeSlot, visitType, fee
    });

    const result = await appointment.populate('doctorId', 'name specialization');
    appointmentEvents.emit('appointment-booked', {
      appointmentNo, doctorName: doctor.name, date: bookingDate, timeSlot
    });
    res.status(201).json({ success: true, data: result });
  } catch (error) { next(error); }
});

router.get('/appointments/my', authGuard, authorize('patient'), async (req, res, next) => {
  try {
    const appointments = await Appointment.find({ patientId: req.user.id })
      .populate('doctorId', 'name specialization')
      .sort({ date: -1 });
    res.json({ success: true, data: appointments });
  } catch (error) { next(error); }
});

router.patch('/appointments/:id/cancel', authGuard, authorize('patient'), async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid appointment id' });
    }
    const appointment = await Appointment.findById(req.params.id).populate('doctorId', 'name specialization');
    if (!appointment) return res.status(404).json({ success: false, message: 'Appointment not found' });
    if (appointment.patientId.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: 'You can cancel only your own appointment' });
    }
    if (appointment.status !== 'booked') {
      return res.status(400).json({ success: false, message: 'Only booked appointments can be cancelled' });
    }
    appointment.status = 'cancelled';
    await appointment.save();
    res.json({ success: true, data: appointment });
  } catch (error) { next(error); }
});

router.patch('/appointments/:id/status', authGuard, authorize('doctor'), async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid appointment id' });
    }
    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) return res.status(404).json({ success: false, message: 'Appointment not found' });
    const order = ['booked', 'checked-in', 'in-consultation', 'completed'];
    const current = order.indexOf(appointment.status);
    if (current < 0 || current === order.length - 1) {
      return res.status(400).json({ success: false, message: 'Status cannot be moved forward' });
    }
    const requestedStatus = req.body.status || order[current + 1];
    if (requestedStatus !== order[current + 1]) {
      return res.status(400).json({ success: false, message: 'Appointments must move forward one status at a time' });
    }
    appointment.status = requestedStatus;
    await appointment.save();
    res.json({ success: true, data: appointment });
  } catch (error) { next(error); }
});

module.exports = router;
