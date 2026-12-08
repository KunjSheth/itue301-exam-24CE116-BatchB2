import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AppointmentCard from '../components/AppointmentCard';
import { useAuth } from '../context/AuthContext';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';

export default function MyAppointmentsPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState('All');

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        setError('');
        const response = await fetch(`${API_URL}/appointments/my`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (response.status === 401) {
          logout();
          navigate('/');
          return;
        }
        if (!response.ok) throw new Error('Unable to load');
        const result = await response.json();
        setAppointments(result.data);
      } catch (requestError) {
        setError('Unable to load your appointments. Please try again.');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [token, logout, navigate]);

  const cancelAppointment = async (appointmentNo) => {
    const appointment = appointments.find((item) => item.appointmentNo === appointmentNo);
    if (!appointment) return;
    try {
      const response = await fetch(`${API_URL}/appointments/${appointment._id}/cancel`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` }
      });
      const result = await response.json();
      if (response.status === 401) {
        logout();
        navigate('/');
        return;
      }
      if (!response.ok) throw new Error(result.message || 'Unable to cancel');
      setAppointments((items) => items.map((item) =>
        item._id === appointment._id ? result.data : item
      ));
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  const filtered = appointments.filter((item) =>
    (statusFilter === 'All' || item.status === statusFilter) &&
    (typeFilter === 'All' || item.visitType === typeFilter)
  );

  return (
    <section>
      <h1>My Appointments</h1>
      <div className="filters">
        <label>Status
          <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
            {['All', 'booked', 'checked-in', 'in-consultation', 'completed', 'cancelled'].map((value) => <option key={value}>{value}</option>)}
          </select>
        </label>
        <label>Visit Type
          <select value={typeFilter} onChange={(event) => setTypeFilter(event.target.value)}>
            {['All', 'in-person', 'video'].map((value) => <option key={value}>{value}</option>)}
          </select>
        </label>
      </div>
      {loading && <p className="loading">Loading your appointments...</p>}
      {error && <p className="error">{error}</p>}
      {!loading && !error && (
        <div className="cards">
          {filtered.map((item) => (
            <AppointmentCard
              key={item._id}
              appointmentNo={item.appointmentNo}
              doctorName={item.doctorId?.name || 'Unknown doctor'}
              date={item.date}
              timeSlot={item.timeSlot}
              visitType={item.visitType}
              status={item.status}
              fee={item.fee}
              onCancel={cancelAppointment}
            />
          ))}
        </div>
      )}
    </section>
  );
}
