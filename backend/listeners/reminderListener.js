const appointmentEvents = require('../events/appointmentEvents');

appointmentEvents.on('appointment-booked', ({ appointmentNo, doctorName, date, timeSlot }) => {
  try {
    const startTime = new Date().toISOString();
    console.log(
      `[REMINDER] start at ${startTime} | Appointment ${appointmentNo} with ${doctorName} on ${new Date(date).toISOString().slice(0, 10)} at ${timeSlot}`
    );

    // Simulate SMS reminder taking 2 seconds asynchronously
    setTimeout(() => {
      try {
        const doneTime = new Date().toISOString();
        console.log(
          `[REMINDER] done at ${doneTime} | SMS sent for ${appointmentNo}`
        );
      } catch (innerErr) {
        console.error('[REMINDER] error during async send:', innerErr.message);
      }
    }, 2000);
  } catch (err) {
    console.error('[REMINDER] listener error:', err.message);
  }
});

appointmentEvents.on('error', (err) => {
  console.error('[REMINDER] EventEmitter error:', err.message);
});
