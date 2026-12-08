import { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import {
  createDoctor,
  getDoctorAppointments,
  getDoctors,
  getHospitalRevenue,
} from '../api';
import { useAuth } from '../context/AuthContext';

const STATUS_COLORS = {
  booked: '#2563eb',
  'checked-in': '#0d9488',
  'in-consultation': '#ea580c',
  completed: '#16a34a',
  cancelled: '#6b7280',
};

function formatDateDDMMYYYY(dateValue) {
  const d = new Date(dateValue);
  if (isNaN(d.getTime())) return String(dateValue);
  const day = String(d.getUTCDate()).padStart(2, '0');
  const month = String(d.getUTCMonth() + 1).padStart(2, '0');
  const year = d.getUTCFullYear();
  return `${day}/${month}/${year}`;
}

export default function AdminPanel() {
  const { role, token, logout } = useAuth();
  const navigate = useNavigate();

  const [doctors, setDoctors] = useState([]);
  const [selectedDoctorId, setSelectedDoctorId] = useState('');
  const [appointments, setAppointments] = useState([]);
  const [loadingAppts, setLoadingAppts] = useState(false);

  const [revenueData, setRevenueData] = useState({
    totalHospitalRevenue: 0,
    doctorRevenues: [],
  });

  const [name, setName] = useState('');
  const [specialization, setSpecialization] = useState('');
  const [consultationFee, setConsultationFee] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [isAvailable, setIsAvailable] = useState(true);
  const [formMsg, setFormMsg] = useState('');
  const [formError, setFormError] = useState('');

  if (role !== 'admin') {
    return <Navigate to="/my-appointments" replace />;
  }

  const loadDoctors = async () => {
    try {
      const { ok, data } = await getDoctors();
      if (ok && data.doctors) {
        setDoctors(data.doctors);
        if (!selectedDoctorId && data.doctors.length > 0) {
          setSelectedDoctorId(data.doctors[0]._id);
        }
      }
    } catch (err) {
      setFormError('Failed to load doctors');
    }
  };

  const loadRevenue = async () => {
    try {
      const { status, ok, data } = await getHospitalRevenue(token);
      if (status === 401) {
        logout();
        navigate('/');
        return;
      }
      if (ok) {
        setRevenueData({
          totalHospitalRevenue: data.totalHospitalRevenue || 0,
          doctorRevenues: data.doctorRevenues || [],
        });
      }
    } catch (err) {
      // ignore revenue fetch error
    }
  };

  useEffect(() => {
    loadDoctors();
    loadRevenue();
  }, []);

  useEffect(() => {
    if (!selectedDoctorId) return;

    async function fetchAppointments() {
      setLoadingAppts(true);
      try {
        const { status, ok, data } = await getDoctorAppointments(selectedDoctorId, token);
        if (status === 401) {
          logout();
          navigate('/');
          return;
        }
        if (ok) {
          setAppointments(data.appointments || []);
        }
      } catch (err) {
        setAppointments([]);
      } finally {
        setLoadingAppts(false);
      }
    }

    fetchAppointments();
  }, [selectedDoctorId, token, logout, navigate]);

  const handleAddDoctor = async (e) => {
    e.preventDefault();
    setFormMsg('');
    setFormError('');

    try {
      const { status, ok, data } = await createDoctor(
        {
          name,
          specialization,
          consultationFee: Number(consultationFee),
          email,
          password,
          phone,
          isAvailable,
        },
        token
      );

      if (status === 401) {
        logout();
        navigate('/');
        return;
      }

      if (!ok) {
        setFormError(data.message || 'Could not add doctor');
      } else {
        setFormMsg(`Added ${data.doctor.name} (${email})`);
        setName('');
        setSpecialization('');
        setConsultationFee('');
        setEmail('');
        setPassword('');
        setPhone('');
        setIsAvailable(true);
        loadDoctors();
        loadRevenue();
      }
    } catch (err) {
      setFormError('Network error while adding doctor');
    }
  };

  const totalBookings = revenueData.doctorRevenues.reduce(
    (sum, d) => sum + d.appointmentCount,
    0
  );

  return (
    <div className="page-container">
      <div className="page-header">
        <p className="eyebrow">Administration</p>
        <h2>Admin Dashboard</h2>
        <p className="subtitle">
          Manage clinic doctors, inspect appointment time slots, and monitor hospital revenue.
        </p>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <span className="stat-label">Total Hospital Revenue</span>
          <strong className="stat-value">₹{revenueData.totalHospitalRevenue}</strong>
          <span className="stat-note">Sum of all non-cancelled fees</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Registered Doctors</span>
          <strong className="stat-value">{doctors.length}</strong>
          <span className="stat-note">
            {doctors.filter((d) => d.isAvailable).length} currently available
          </span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Active Appointments</span>
          <strong className="stat-value">{totalBookings}</strong>
          <span className="stat-note">Across all departments</span>
        </div>
      </div>

      <div className="admin-grid">
        <div className="panel-card">
          <h3>Add New Doctor</h3>
          {formError && <p className="error-msg">{formError}</p>}
          {formMsg && <p className="success-msg">{formMsg}</p>}

          <form onSubmit={handleAddDoctor}>
            <div className="form-row">
              <div className="form-group">
                <label>Doctor Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Dr. Amit Verma"
                  required
                />
              </div>
              <div className="form-group">
                <label>Specialization</label>
                <input
                  type="text"
                  value={specialization}
                  onChange={(e) => setSpecialization(e.target.value)}
                  placeholder="Neurology"
                  required
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Fee (₹100 – ₹5000)</label>
                <input
                  type="number"
                  min="100"
                  max="5000"
                  value={consultationFee}
                  onChange={(e) => setConsultationFee(e.target.value)}
                  placeholder="500"
                  required
                />
              </div>
              <div className="form-group">
                <label>Phone (10 digits)</label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="9876543210"
                  required
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Login Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="amit@medislot.com"
                  required
                />
              </div>
              <div className="form-group">
                <label>Password (min 6)</label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  minLength={6}
                  placeholder="••••••"
                  required
                />
              </div>
            </div>

            <div className="checkbox-row">
              <label>
                <input
                  type="checkbox"
                  checked={isAvailable}
                  onChange={(e) => setIsAvailable(e.target.checked)}
                />
                <span>Available for booking</span>
              </label>
            </div>

            <button type="submit" className="btn-primary">
              Create Doctor Account
            </button>
          </form>
        </div>

        <div className="panel-card">
          <h3>Revenue by Doctor</h3>
          <div className="table-wrap">
            <table className="clean-table">
              <thead>
                <tr>
                  <th>Doctor</th>
                  <th>Department</th>
                  <th>Bookings</th>
                  <th className="text-right">Total Fees</th>
                </tr>
              </thead>
              <tbody>
                {revenueData.doctorRevenues.map((doc) => (
                  <tr key={doc.doctorId}>
                    <td><strong>{doc.name}</strong></td>
                    <td className="muted-text">{doc.specialization}</td>
                    <td>{doc.appointmentCount}</td>
                    <td className="text-right"><strong>₹{doc.totalFee}</strong></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="section-block" style={{ marginTop: '28px' }}>
        <div className="section-header">
          <div>
            <h3>Doctor Appointments & Time Slots</h3>
            <p className="muted-text">Select a doctor to inspect booked slots</p>
          </div>
          <div className="filter-group">
            <label>Doctor:</label>
            <select
              value={selectedDoctorId}
              onChange={(e) => setSelectedDoctorId(e.target.value)}
            >
              {doctors.map((doc) => (
                <option key={doc._id} value={doc._id}>
                  {doc.name} ({doc.specialization})
                </option>
              ))}
            </select>
          </div>
        </div>

        {loadingAppts ? (
          <p className="loading-text">Loading doctor appointments...</p>
        ) : appointments.length === 0 ? (
          <div className="empty-box">No appointments booked for this doctor yet.</div>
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
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
