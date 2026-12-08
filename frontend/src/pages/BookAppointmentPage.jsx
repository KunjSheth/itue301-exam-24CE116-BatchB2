import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';
const allowedSlots = ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '12:00', '12:30'];

export default function BookAppointmentPage() {
  const { token, logout } = useAuth();
  const [doctors, setDoctors] = useState([]);
  const [doctorId, setDoctorId] = useState('');
  const [date, setDate] = useState('');
  const [timeSlot, setTimeSlot] = useState('09:00');
  const [visitType, setVisitType] = useState('in-person');
  const [message, setMessage] = useState('');

  useEffect(() => {
    fetch(`${API_URL}/doctors`)
      .then((response) => {
        if (!response.ok) throw new Error('Unable to load doctors.');
        return response.json();
      })
      .then((result) => setDoctors(result.data || []))
      .catch(() => setMessage('Unable to load doctors.'));
  }, []);

  const selectedDoctor = doctors.find((doctor) => doctor._id === doctorId);
  const payableFee = selectedDoctor
    ? (visitType === 'video'
      ? Math.round(selectedDoctor.consultationFee * 0.8)
      : selectedDoctor.consultationFee)
    : 0;

  const submit = async (event) => {
    event.preventDefault();
    setMessage('');
    try {
      const response = await fetch(`${API_URL}/appointments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ doctorId, date, timeSlot, visitType })
      });
      const result = await response.json();
      if (response.status === 401) {
        logout();
        return;
      }
      if (!response.ok) throw new Error(result.message || 'Unable to book appointment');
      setMessage(`Appointment booked: ${result.data.appointmentNo}`);
    } catch (error) {
      setMessage(error.message);
    }
  };

  return (
    <section className="card form-card">
      <h1>Book Appointment</h1>
      <form onSubmit={submit}>
        <label>Doctor
          <select value={doctorId} onChange={(event) => setDoctorId(event.target.value)} required>
            <option value="">Select a doctor</option>
            {doctors.map((doctor) => (
              <option key={doctor._id} value={doctor._id} disabled={!doctor.isAvailable}>
                {doctor.name} - {doctor.specialization} (₹{doctor.consultationFee}){!doctor.isAvailable ? ' - unavailable' : ''}
              </option>
            ))}
          </select>
        </label>
        <label>Date<input type="date" value={date} onChange={(event) => setDate(event.target.value)} required /></label>
        <label>Time Slot
          <select value={timeSlot} onChange={(event) => setTimeSlot(event.target.value)}>
            {allowedSlots.map((slot) => <option key={slot}>{slot}</option>)}
          </select>
        </label>
        <label>Visit Type
          <select value={visitType} onChange={(event) => setVisitType(event.target.value)}>
            <option value="in-person">In-person</option>
            <option value="video">Video</option>
          </select>
        </label>
        <div className="payable">Payable fee: ₹{payableFee}</div>
        {message && <p className={message.startsWith('Appointment booked') ? 'success' : 'error'}>{message}</p>}
        <button type="submit">Book Appointment</button>
      </form>
    </section>
  );
}
