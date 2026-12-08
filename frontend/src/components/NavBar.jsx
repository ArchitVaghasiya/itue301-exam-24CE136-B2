import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function NavBar() {
  const { token, role, user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <nav className="navbar">
      <div className="nav-brand">
        <Link to="/">MediSlot</Link>
      </div>
      <div className="nav-links">
        {!token && <Link to="/">Login</Link>}
        {token && role === 'patient' && (
          <>
            <Link to="/dashboard">Dashboard</Link>
            <Link to="/book">Book Appointment</Link>
            <Link to="/my-appointments">My Appointments</Link>
          </>
        )}
        {token && role === 'doctor' && <Link to="/doctor">Doctor Panel</Link>}
        {token && role === 'admin' && <Link to="/admin">Admin Panel</Link>}
        {token && (
          <div className="nav-user">
            <span>{user?.name} ({role})</span>
            <button onClick={handleLogout} className="btn-secondary">
              Logout
            </button>
          </div>
        )}
      </div>
    </nav>
  );
}
