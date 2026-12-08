import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function NavBar() {
  const { token, role, logout } = useAuth();
  return (
    <nav className="nav">
      <Link className="brand" to="/">MediSlot</Link>
      {token && (
        <div className="nav-links">
          <Link to="/book">Book</Link>
          <Link to="/my-appointments">My Appointments</Link>
          {role === 'doctor' && <Link to="/doctor">Doctor Panel</Link>}
          <button className="link-button" onClick={logout}>Logout</button>
        </div>
      )}
    </nav>
  );
}
