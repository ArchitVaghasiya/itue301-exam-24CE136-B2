const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export async function loginUser(credentials) {
  const res = await fetch(`${BASE_URL}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(credentials),
  });
  const data = await res.json();
  return { status: res.status, ok: res.ok, data };
}

export async function registerUser(userData) {
  const res = await fetch(`${BASE_URL}/api/v1/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(userData),
  });
  const data = await res.json();
  return { status: res.status, ok: res.ok, data };
}

export async function getDoctors() {
  const res = await fetch(`${BASE_URL}/api/v1/doctors`);
  const data = await res.json();
  return { status: res.status, ok: res.ok, data };
}

export async function bookAppointment(payload, token) {
  const res = await fetch(`${BASE_URL}/api/v1/appointments`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  return { status: res.status, ok: res.ok, data };
}

export async function getMyAppointments(token) {
  const res = await fetch(`${BASE_URL}/api/v1/appointments/my`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  const data = await res.json();
  return { status: res.status, ok: res.ok, data };
}

export async function cancelAppointment(id, token) {
  const res = await fetch(`${BASE_URL}/api/v1/appointments/${id}/cancel`, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  const data = await res.json();
  return { status: res.status, ok: res.ok, data };
}

export async function createDoctor(doctorData, token) {
  const res = await fetch(`${BASE_URL}/api/v1/doctors`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(doctorData),
  });
  const data = await res.json();
  return { status: res.status, ok: res.ok, data };
}

export async function getDoctorAppointments(doctorId, token) {
  const res = await fetch(`${BASE_URL}/api/v1/appointments/doctor/${doctorId}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  const data = await res.json();
  return { status: res.status, ok: res.ok, data };
}

export async function getHospitalRevenue(token) {
  const res = await fetch(`${BASE_URL}/api/v1/appointments/revenue`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  const data = await res.json();
  return { status: res.status, ok: res.ok, data };
}

export async function getMyDoctorDashboard(token) {
  const res = await fetch(`${BASE_URL}/api/v1/appointments/doctor-my`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  const data = await res.json();
  return { status: res.status, ok: res.ok, data };
}

export async function toggleDoctorAvailability(doctorId, token) {
  const res = await fetch(`${BASE_URL}/api/v1/doctors/${doctorId}`, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  const data = await res.json();
  return { status: res.status, ok: res.ok, data };
}

export async function advanceAppointmentStatus(appointmentId, token) {
  const res = await fetch(`${BASE_URL}/api/v1/appointments/${appointmentId}/status`, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  const data = await res.json();
  return { status: res.status, ok: res.ok, data };
}
