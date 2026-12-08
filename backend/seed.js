require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const Doctor = require('./models/Doctor');
const User = require('./models/User');

const sampleDoctors = [
  {
    name: 'Dr. Priya Sharma',
    specialization: 'Cardiology',
    consultationFee: 600,
    isAvailable: true,
  },
  {
    name: 'Dr. Rohan Patel',
    specialization: 'Orthopedics',
    consultationFee: 500,
    isAvailable: true,
  },
  {
    name: 'Dr. Meera Desai',
    specialization: 'Dermatology',
    consultationFee: 450,
    isAvailable: false,
  },
];

async function seed() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB for seeding');

    await Doctor.deleteMany({});
    const doctors = await Doctor.insertMany(sampleDoctors);
    console.log(`Seeded ${doctors.length} doctors`);

    // Create a default doctor login account if not already present
    const existingDocUser = await User.findOne({ email: 'doctor@medislot.com' });
    if (!existingDocUser) {
      const hashedPassword = await bcrypt.hash('doctor123', 10);
      await User.create({
        name: 'Dr. Priya Sharma',
        email: 'doctor@medislot.com',
        password: hashedPassword,
        phone: '9876543210',
        role: 'doctor',
      });
      console.log('Created doctor user: doctor@medislot.com / doctor123');
    }

    // Create a default admin login account if not already present
    const existingAdmin = await User.findOne({ email: 'admin@medislot.com' });
    if (!existingAdmin) {
      const hashedAdminPassword = await bcrypt.hash('admin123', 10);
      await User.create({
        name: 'Clinic Admin',
        email: 'admin@medislot.com',
        password: hashedAdminPassword,
        phone: '9999999999',
        role: 'admin',
      });
      console.log('Created admin user: admin@medislot.com / admin123');
    }

    await mongoose.disconnect();
    console.log('Seeding complete');
  } catch (err) {
    console.error('Seed error:', err.message);
    process.exit(1);
  }
}

seed();
