const mongoose = require('mongoose');

const sensorLogSchema = new mongoose.Schema({
  temperature: { type: Number, required: true },
  humidity: { type: Number, required: true },
  light: { type: Number, required: true },
  soilMoisture: { type: Number, required: true },
  pumpStatus: { type: String, enum: ['ON', 'OFF'], default: 'OFF' },
  timestamp: { type: Date, default: Date.now }
});

module.exports = mongoose.model('SensorLog', sensorLogSchema);
