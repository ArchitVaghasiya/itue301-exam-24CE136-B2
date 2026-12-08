import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function DoctorPanel() {
  const { role } = useAuth();

  if (role !== 'doctor') {
    return <Navigate to="/my-appointments" replace />;
  }

  return (
    <div className="page-container">
      <div className="form-card">
        <h2>Doctor Panel</h2>
        <p>
          Manage patient visit flow (booked → checked-in → in-consultation → completed)
          and doctor availability status updates here.
        </p>
      </div>
    </div>
  );
}
