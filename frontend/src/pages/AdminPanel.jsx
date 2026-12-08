import { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import {
  createDoctor,
  getDoctorAppointments,
  getDoctors,
  getHospitalRevenue,
} from '../api';
import { useAuth } from '../context/AuthContext';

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
        setFormMsg(`Added ${data.doctor.name} and created login (${email})!`);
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

  return (
    <div className="page-container">
      <h2>Admin Panel</h2>

      <div className="fee-preview" style={{ marginTop: '16px', fontSize: '1.1rem' }}>
        <strong>Total Hospital Revenue: ₹{revenueData.totalHospitalRevenue}</strong>
      </div>

      <div style={{ marginBottom: '24px' }}>
        <h3>Revenue by Doctor</h3>
        <div className="cards-grid" style={{ marginTop: '10px' }}>
          {revenueData.doctorRevenues.map((doc) => (
            <div key={doc.doctorId} className="appointment-card">
              <div className="card-header">
                <strong>{doc.name}</strong>
              </div>
              <div className="card-body">
                <p><strong>Specialization:</strong> {doc.specialization}</p>
                <p><strong>Appointments:</strong> {doc.appointmentCount}</p>
                <p><strong>Total Fees:</strong> ₹{doc.totalFee}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="form-card" style={{ margin: '20px 0' }}>
        <h3>Add New Doctor & Set Login Credentials</h3>
        {formError && <p className="error-msg">{formError}</p>}
        {formMsg && <p className="success-msg">{formMsg}</p>}

        <form onSubmit={handleAddDoctor}>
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

          <div className="form-group">
            <label>Consultation Fee (₹100 - ₹5000)</label>
            <input
              type="number"
              min="100"
              max="5000"
              value={consultationFee}
              onChange={(e) => setConsultationFee(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label>Doctor Login Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="amit@medislot.com"
              required
            />
          </div>

          <div className="form-group">
            <label>Doctor Password (min 6 chars)</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={6}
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

          <div className="form-group">
            <label>
              <input
                type="checkbox"
                checked={isAvailable}
                onChange={(e) => setIsAvailable(e.target.checked)}
                style={{ marginRight: '8px' }}
              />
              Available for booking
            </label>
          </div>

          <button type="submit" className="btn-primary">
            Add Doctor
          </button>
        </form>
      </div>

      <div style={{ marginTop: '30px' }}>
        <h3>Doctor Appointments & Time Slots</h3>
        <div className="filter-group" style={{ margin: '12px 0 18px' }}>
          <label>Select Doctor:</label>
          <select
            value={selectedDoctorId}
            onChange={(e) => setSelectedDoctorId(e.target.value)}
          >
            {doctors.map((doc) => (
              <option key={doc._id} value={doc._id}>
                {doc.name} ({doc.specialization}) - ₹{doc.consultationFee}
              </option>
            ))}
          </select>
        </div>

        {loadingAppts ? (
          <p className="loading-text">Loading doctor appointments...</p>
        ) : appointments.length === 0 ? (
          <p>No appointments booked for this doctor yet.</p>
        ) : (
          <div className="cards-grid">
            {appointments.map((appt) => (
              <div key={appt._id} className="appointment-card">
                <div className="card-header">
                  <strong>{appt.appointmentNo}</strong>
                  <span className="status-pill" style={{ backgroundColor: '#1e293b', color: '#fff' }}>
                    {appt.status}
                  </span>
                </div>
                <div className="card-body">
                  <p><strong>Patient:</strong> {appt.patientId?.name || 'Patient'}</p>
                  <p><strong>Phone:</strong> {appt.patientId?.phone || '-'}</p>
                  <p><strong>Date:</strong> {formatDateDDMMYYYY(appt.date)}</p>
                  <p><strong>Time Slot:</strong> {appt.timeSlot}</p>
                  <p><strong>Visit Type:</strong> {appt.visitType}</p>
                  <p><strong>Fee:</strong> ₹{appt.fee}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
