export default function AppointmentCard({
  appointmentNo, doctorName, date, timeSlot, visitType, status, fee, onCancel
}) {
  const colours = {
    booked: '#2563eb',
    'checked-in': '#0d9488',
    'in-consultation': '#ea580c',
    completed: '#16a34a',
    cancelled: '#6b7280'
  };
  const formatted = new Date(date).toLocaleDateString('en-GB', {
    day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'UTC'
  });

  return (
    <article className="appointment-card">
      <div className="card-head">
        <strong>{appointmentNo}</strong>
        <span className="status" style={{ backgroundColor: colours[status] }}>{status}</span>
      </div>
      <p><b>Doctor:</b> {doctorName}</p>
      <p><b>Date:</b> {formatted}</p>
      <p><b>Time:</b> {timeSlot}</p>
      <p><b>Visit:</b> {visitType} {visitType === 'video' && <span className="video-tag">VIDEO</span>}</p>
      <p><b>Fee:</b> ₹{fee}</p>
      {status === 'booked' && (
        <button className="danger" onClick={() => onCancel(appointmentNo)}>Cancel</button>
      )}
    </article>
  );
}
