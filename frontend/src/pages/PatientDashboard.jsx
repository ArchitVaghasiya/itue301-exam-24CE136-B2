import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getDoctors } from '../api';
import { useAuth } from '../context/AuthContext';

export default function PatientDashboard() {
  const { user } = useAuth();
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const { ok, data } = await getDoctors();
        if (ok && data.doctors) {
          setDoctors(data.doctors);
        }
      } catch (err) {
        // ignore
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const availableCount = doctors.filter((d) => d.isAvailable).length;

  return (
    <div className="page-container">
      <div className="dashboard-hero">
        <div>
          <p className="eyebrow">MediSlot Multi-Speciality Clinic</p>
          <h1>Welcome, {user?.name || 'Patient'}</h1>
          <p className="subtitle">
            Book in-person or video consultations with our specialists, track your visit
            status, and manage your upcoming appointments in one place.
          </p>
        </div>
        <div className="hero-actions">
          <Link to="/book" className="btn-primary btn-inline">
            Book Appointment
          </Link>
          <Link to="/my-appointments" className="btn-outline btn-inline">
            My Appointments
          </Link>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <span className="stat-label">Clinic Hours</span>
          <strong className="stat-value">09:00 – 12:30</strong>
          <span className="stat-note">30-min slots daily</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Doctors Available</span>
          <strong className="stat-value">
            {availableCount} / {doctors.length}
          </strong>
          <span className="stat-note">Active specialists</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Video Consultation</span>
          <strong className="stat-value">20% Off</strong>
          <span className="stat-note">80% of standard fee</span>
        </div>
      </div>

      <div className="section-block">
        <div className="section-header">
          <h2>Hospital Specialists</h2>
          <span className="muted-text">Real-time availability</span>
        </div>

        {loading ? (
          <p className="loading-text">Loading clinic specialists...</p>
        ) : (
          <div className="cards-grid">
            {doctors.map((doc) => (
              <div key={doc._id} className="appointment-card">
                <div className="card-header">
                  <strong>{doc.name}</strong>
                  <span
                    className="status-pill"
                    style={{
                      backgroundColor: doc.isAvailable ? '#dcfce7' : '#f1f5f9',
                      color: doc.isAvailable ? '#166534' : '#64748b',
                    }}
                  >
                    {doc.isAvailable ? 'Available' : 'Unavailable'}
                  </span>
                </div>
                <div className="card-body">
                  <p>
                    <span className="muted-label">Department</span> {doc.specialization}
                  </p>
                  <p>
                    <span className="muted-label">In-Person Fee</span> ₹{doc.consultationFee}
                  </p>
                  <p>
                    <span className="muted-label">Video Fee</span> ₹
                    {Math.round(doc.consultationFee * 0.8)}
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
