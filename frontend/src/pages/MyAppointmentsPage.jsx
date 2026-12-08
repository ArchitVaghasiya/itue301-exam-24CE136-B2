import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { cancelAppointment, getMyAppointments } from '../api';
import AppointmentCard from '../components/AppointmentCard';
import { useAuth } from '../context/AuthContext';

export default function MyAppointmentsPage() {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');

  const [statusFilter, setStatusFilter] = useState('All');
  const [visitTypeFilter, setVisitTypeFilter] = useState('All');

  const { token, logout } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    async function fetchAppointments() {
      setLoading(true);
      setError('');
      try {
        const { status, ok, data } = await getMyAppointments(token);

        if (status === 401) {
          logout();
          navigate('/');
          return;
        }

        if (!ok) {
          setError('Unable to load your appointments. Please try again.');
        } else {
          setAppointments(data.appointments || []);
        }
      } catch (err) {
        setError('Unable to load your appointments. Please try again.');
      } finally {
        setLoading(false);
      }
    }

    fetchAppointments();
  }, [token, logout, navigate]);

  const handleCancel = async (appointmentNo) => {
    setActionError('');
    const target = appointments.find((a) => a.appointmentNo === appointmentNo);
    if (!target) return;

    try {
      const { status, ok, data } = await cancelAppointment(target._id, token);
      if (status === 401) {
        logout();
        navigate('/');
        return;
      }

      if (ok && data.appointment) {
        setAppointments((prev) =>
          prev.map((a) => (a._id === target._id ? data.appointment : a))
        );
      } else {
        setActionError(data.message || 'Failed to cancel appointment');
      }
    } catch (err) {
      setActionError('Failed to cancel appointment');
    }
  };

  const filteredAppointments = appointments.filter(
    (a) =>
      (statusFilter === 'All' || a.status === statusFilter) &&
      (visitTypeFilter === 'All' || a.visitType === visitTypeFilter)
  );

  if (loading) {
    return (
      <div className="page-container">
        <p className="loading-text">Loading appointments...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="page-container">
        <p className="error-msg">{error}</p>
      </div>
    );
  }

  return (
    <div className="page-container">
      <div className="section-header">
        <div>
          <p className="eyebrow">Patient Portal</p>
          <h2>My Appointments</h2>
        </div>
        <Link to="/book" className="btn-primary btn-inline">
          + Book Appointment
        </Link>
      </div>

      {actionError && <p className="error-msg">{actionError}</p>}

      <div className="toolbar">
        <div className="filters-bar" style={{ margin: 0 }}>
          <div className="filter-group">
            <label>Status:</label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="All">All</option>
              <option value="booked">booked</option>
              <option value="checked-in">checked-in</option>
              <option value="in-consultation">in-consultation</option>
              <option value="completed">completed</option>
              <option value="cancelled">cancelled</option>
            </select>
          </div>

          <div className="filter-group">
            <label>Visit Type:</label>
            <select
              value={visitTypeFilter}
              onChange={(e) => setVisitTypeFilter(e.target.value)}
            >
              <option value="All">All</option>
              <option value="in-person">in-person</option>
              <option value="video">video</option>
            </select>
          </div>
        </div>
        <span className="muted-text">
          Showing {filteredAppointments.length} of {appointments.length}
        </span>
      </div>

      {filteredAppointments.length === 0 ? (
        <div className="empty-box">No appointments match the selected filters.</div>
      ) : (
        <div className="cards-grid">
          {filteredAppointments.map((appt) => (
            <AppointmentCard
              key={appt._id}
              appointmentNo={appt.appointmentNo}
              doctorName={appt.doctorId?.name || 'Doctor'}
              date={appt.date}
              timeSlot={appt.timeSlot}
              visitType={appt.visitType}
              status={appt.status}
              fee={appt.fee}
              onCancel={handleCancel}
            />
          ))}
        </div>
      )}
    </div>
  );
}
