import { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import {
  advanceAppointmentStatus,
  getMyDoctorDashboard,
  toggleDoctorAvailability,
} from '../api';
import { useAuth } from '../context/AuthContext';

const TIME_SLOTS = [
  '09:00',
  '09:30',
  '10:00',
  '10:30',
  '11:00',
  '11:30',
  '12:00',
  '12:30',
];

const STATUS_COLORS = {
  booked: '#2563eb',
  'checked-in': '#0d9488',
  'in-consultation': '#ea580c',
  completed: '#16a34a',
  cancelled: '#6b7280',
};

const NEXT_STATUS_LABEL = {
  booked: 'Check In Patient',
  'checked-in': 'Start Consultation',
  'in-consultation': 'Mark Completed',
};

function formatDateDDMMYYYY(dateValue) {
  const d = new Date(dateValue);
  if (isNaN(d.getTime())) return String(dateValue);
  const day = String(d.getUTCDate()).padStart(2, '0');
  const month = String(d.getUTCMonth() + 1).padStart(2, '0');
  const year = d.getUTCFullYear();
  return `${day}/${month}/${year}`;
}

export default function DoctorPanel() {
  const { role, token, logout } = useAuth();
  const navigate = useNavigate();

  const [doctor, setDoctor] = useState(null);
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toggling, setToggling] = useState(false);

  const [selectedDate, setSelectedDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );

  if (role !== 'doctor') {
    return <Navigate to="/my-appointments" replace />;
  }

  useEffect(() => {
    async function loadDashboard() {
      setLoading(true);
      setError('');
      try {
        const { status, ok, data } = await getMyDoctorDashboard(token);
        if (status === 401) {
          logout();
          navigate('/');
          return;
        }
        if (!ok) {
          setError(data.message || 'Unable to load doctor dashboard');
        } else {
          setDoctor(data.doctor);
          setAppointments(data.appointments || []);
        }
      } catch (err) {
        setError('Network error while loading doctor dashboard');
      } finally {
        setLoading(false);
      }
    }

    loadDashboard();
  }, [token, logout, navigate]);

  const handleToggleAvailability = async () => {
    if (!doctor) return;
    setToggling(true);
    try {
      const { status, ok, data } = await toggleDoctorAvailability(doctor._id, token);
      if (status === 401) {
        logout();
        navigate('/');
        return;
      }
      if (ok && data.doctor) {
        setDoctor(data.doctor);
      } else {
        setError(data.message || 'Could not update availability');
      }
    } catch (err) {
      setError('Network error while updating availability');
    } finally {
      setToggling(false);
    }
  };

  const handleAdvanceStatus = async (appointmentId) => {
    try {
      const { status, ok, data } = await advanceAppointmentStatus(appointmentId, token);
      if (status === 401) {
        logout();
        navigate('/');
        return;
      }
      if (ok && data.appointment) {
        setAppointments((prev) =>
          prev.map((a) =>
            a._id === appointmentId
              ? { ...a, status: data.appointment.status }
              : a
          )
        );
      } else {
        setError(data.message || 'Failed to update status');
      }
    } catch (err) {
      setError('Network error while updating status');
    }
  };

  if (loading) {
    return (
      <div className="page-container">
        <p className="loading-text">Loading doctor dashboard...</p>
      </div>
    );
  }

  const bookedSlotsOnDate = appointments
    .filter(
      (a) =>
        a.status !== 'cancelled' &&
        new Date(a.date).toISOString().slice(0, 10) === selectedDate
    )
    .map((a) => a.timeSlot);

  return (
    <div className="page-container">
      {error && <p className="error-msg">{error}</p>}

      {doctor && (
        <div className="dashboard-hero">
          <div>
            <p className="eyebrow">Doctor Panel · {doctor.specialization}</p>
            <h1>{doctor.name}</h1>
            <p className="subtitle">
              Consultation Fee: ₹{doctor.consultationFee} · Status:{' '}
              <strong>{doctor.isAvailable ? 'Available' : 'Unavailable'}</strong>
            </p>
          </div>
          <div className="hero-actions">
            <button
              type="button"
              className={
                doctor.isAvailable
                  ? 'btn-danger btn-inline'
                  : 'btn-primary btn-inline'
              }
              onClick={handleToggleAvailability}
              disabled={toggling}
            >
              {toggling
                ? 'Updating...'
                : doctor.isAvailable
                ? 'Mark as Unavailable'
                : 'Mark as Available'}
            </button>
          </div>
        </div>
      )}

      <div className="panel-card" style={{ marginBottom: '26px' }}>
        <div className="section-header">
          <div>
            <h3>Time Slots Overview</h3>
            <p className="muted-text">Check which slots are booked vs open for a date</p>
          </div>
          <div className="filter-group">
            <label>Date:</label>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
            />
          </div>
        </div>

        <div className="slots-grid">
          {TIME_SLOTS.map((slot) => {
            const isBooked = bookedSlotsOnDate.includes(slot);
            return (
              <div
                key={slot}
                className={`slot-chip ${isBooked ? 'slot-booked' : 'slot-open'}`}
              >
                <strong>{slot}</strong>
                <span>{isBooked ? 'Booked' : 'Open'}</span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="section-block">
        <div className="section-header">
          <h3>My Appointments ({appointments.length})</h3>
          <span className="muted-text">Advance patients through their visit</span>
        </div>

        {appointments.length === 0 ? (
          <div className="empty-box">No appointments assigned to you yet.</div>
        ) : (
          <div className="cards-grid">
            {appointments.map((appt) => (
              <div key={appt._id} className="appointment-card">
                <div className="card-header">
                  <strong>{appt.appointmentNo}</strong>
                  <div className="card-badges">
                    {appt.visitType === 'video' && <span className="video-tag">VIDEO</span>}
                    <span
                      className="status-pill"
                      style={{
                        backgroundColor: STATUS_COLORS[appt.status] || '#6b7280',
                        color: '#fff',
                      }}
                    >
                      {appt.status}
                    </span>
                  </div>
                </div>

                <div className="card-body">
                  <p>
                    <span className="muted-label">Patient</span>{' '}
                    {appt.patientId?.name || 'Patient'}
                  </p>
                  <p>
                    <span className="muted-label">Phone</span>{' '}
                    {appt.patientId?.phone || '-'}
                  </p>
                  <p>
                    <span className="muted-label">Date</span>{' '}
                    {formatDateDDMMYYYY(appt.date)}
                  </p>
                  <p>
                    <span className="muted-label">Time Slot</span> {appt.timeSlot}
                  </p>
                  <p>
                    <span className="muted-label">Fee</span> ₹{appt.fee}
                  </p>
                </div>

                {NEXT_STATUS_LABEL[appt.status] && (
                  <div className="card-footer">
                    <button
                      type="button"
                      className="btn-primary"
                      onClick={() => handleAdvanceStatus(appt._id)}
                    >
                      {NEXT_STATUS_LABEL[appt.status]}
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
