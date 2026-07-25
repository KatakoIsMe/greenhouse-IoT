const express = require('express');
const http = require('http');
const mongoose = require('mongoose');
const mqtt = require('mqtt');
const { Server } = require('socket.io');
const cors = require('cors');
const SensorLog = require('./models/SensorLog');

// VARIABEL KONTROL MODE
let isManualOverride = false;
let overrideTimer = null;

const app = express();
app.use(cors());
app.use(express.json());

const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' } });

// [KONEKSI MONGODB DENGAN AUTENTIKASI DOCKER ANDA]
const mongoURI = 'mongodb://admin:rahasiaMongo123@127.0.0.1:27017/greenhouse?authSource=admin';
mongoose.connect(mongoURI)
  .then(() => console.log('✅ MongoDB Connected (Auth Success)'))
  .catch(err => console.error('❌ MongoDB Connection Error:', err));

// [KONEKSI MQTT KE MOSQUITTO LOKAL UBUNTU]
const mqttClient = mqtt.connect('mqtt://127.0.0.1:1883');

let latestData = {
  temperature: 0,
  humidity: 0,
  light: 0,
  soilMoisture: 0,
  pumpStatus: 'OFF'
};

mqttClient.on('connect', () => {
  console.log('✅ Connected to Local MQTT Broker');
  mqttClient.subscribe('kreativascope/greenhouse/env');
  mqttClient.subscribe('kreativascope/greenhouse/soil');
});

mqttClient.on('message', async(topic, message) => {
  try {
    const payload = JSON.parse(message.toString());

    if (topic === 'kreativascope/greenhouse/env') {
      latestData.temperature = payload.temperature;
      latestData.humidity = payload.humidity;
      latestData.light = payload.light;
    } else if (topic === 'kreativascope/greenhouse/soil') {
      latestData.soilMoisture = payload.moisture;
    }

    if (!isManualOverride) {
      if (latestData.soilMoisture < 40 && latestData.pumpStatus !== 'ON') {
        latestData.pumpStatus = 'ON';
        mqttClient.publish('kreativascope/greenhouse/pump/control', 'ON');
        console.log('[AUTO] Tanah kering (<40%), Pompa dinyalakan.');
      } else if (latestData.soilMoisture >= 60 && latestData.pumpStatus !== 'OFF') {
        latestData.pumpStatus = 'OFF';
        mqttClient.publish('kreativascope/greenhouse/pump/control', 'OFF');
        console.log('[Auto] Tanah basah (>=60%), Pompa dimatikan.');
      }
    }

    const log = new SensorLog(latestData);
    await log.save();
    io.emit('sensorData', latestData);

  } catch (err) {
    console.error('⚠️ MQTT Parse Error:', err);
  }
});

// Endpoint Override Frontend (Untuk Axios)
app.post('/api/pump', (req, res) => {
  const { status } = req.body;
  if (status === 'ON' || status === 'OFF') {
    latestData.pumpStatus = status;
    mqttClient.publish('kreativascope/greenhouse/pump/control', status);
    io.emit('sensorData', latestData);

    isManualOverride = true;
    console.log(`[API] OVERRIDE Manual: Pompa dipaksa ${status}`);

    if (overrideTimer) {
      clearTimeout(overrideTimer);
    }

    // Override dimatikan agar kembali ke mode AUTO setelah 5 menit
    overrideTimer = setTimeout(() => {
      isManualOverride = false;
      console.log('[SYSTEM] Waktu Override habis. Sistem kembali ke mode AUTO.');
    }, 300000);


    res.status(200).json({ message: 'Success' });
  } else {
    res.status(400).json({ error: 'Invalid payload' });
  }
});

const PORT = 5000;
server.listen(PORT, () => {
  console.log(`🌐 Backend Server berjalan di port ${PORT}`);
});
