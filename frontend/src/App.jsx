import { useState, useEffect } from 'react';
import io from 'socket.io-client';
import axios from 'axios';
import { Thermometer, Droplets, Sun, Sprout, Power, TerminalSquare } from 'lucide-react';

// UBAH INI: IP Tailscale atau Lokal Ubuntu Anda
const BACKEND_URL = 'https://acid-zap-dictator.ngrok-free.dev'; 

function App() {
  const [envData, setEnvData] = useState({ temp: 0, hum: 0, light: 0 });
  const [soilMoisture, setSoilMoisture] = useState(0);
  const [pumpStatus, setPumpStatus] = useState(false);

  const [logs, setLogs] = useState([
    { time: new Date().toLocaleTimeString(), msg: "SYSTEM INIT. CONNECTING..." }
  ]);

  const addLog = (msg) => {
    setLogs(prev => [{ time: new Date().toLocaleTimeString(), msg }, ...prev].slice(0, 10));
  };

  useEffect(() => {
    const socket = io(BACKEND_URL, {
      extraHeaders: { "ngrok-skip-browser-warning": "true" }
    });

    socket.on('connect', () => addLog(`WS_CONNECT: OK`));
    
    socket.on('sensorData', (data) => {
      setEnvData({ temp: data.temperature, hum: data.humidity, light: data.light });
      setSoilMoisture(data.soilMoisture);
      setPumpStatus(data.pumpStatus === 'ON');
    });

    socket.on('disconnect', () => addLog(`WS_DISCONNECT: LOST CONNECTION`));

    return () => socket.disconnect();
  }, []);

  const togglePump = async () => {
    const newStatusBoolean = !pumpStatus;
    const newStatusString = newStatusBoolean ? 'ON' : 'OFF';
    
    setPumpStatus(newStatusBoolean);
    addLog(`CMD: OVERRIDE PUMP -> ${newStatusString}`);
    
    try {
      await axios.post(`${BACKEND_URL}/api/pump`, { status: newStatusString }, {
        headers: { "ngrok-skip-browser-warning": "true" }
      });
      addLog(`SERVER ACK: PUMP ${newStatusString}`);
    } catch (error) {
      addLog(`ERROR: ${error.message}`);
      setPumpStatus(!newStatusBoolean); 
    }
  };

  return (
    <>       
      <div className="top-right-controls">
      
        <div className="watermark-dropdown-container">
          <div className="watermark-name">
            Muhammad Adya Damara <span>&#9662;</span>
          </div>
          <div className="dropdown-content">
            <div className="dropdown-text">adyadamara@gmail.com</div>
            <a href="https://linkedin.com/in/adyadamara" target="_blank" rel="noopener noreferrer">LinkedIn</a>
            <a href="https://instagram.com/_damaraaaa" target="_blank" rel="noopener noreferrer">Instagram</a>
            <a href="https://github.com/KatakoIsMe" target="_blank" rel="noopener noreferrer">GitHub</a>
          </div>
        </div>

        <div className="credits-wrapper">
          <div className="credits-btn">
           👥
          </div>
          <div className="credits-content">
            <div className="credit-row">
              <span className="credit-name">Muhammad Adya Damara</span>
              <span className="credit-role">System Architecture</span>
            </div>
            <div className="credit-row">
              <span className="credit-name">Muhammad Zakki Thoriq R.</span>
              <span className="credit-role">Firmware Engineer</span>
            </div>
            <div className="credit-row">
              <span className="credit-name">Hilmi Fikri</span>
              <span className="credit-role">Frontend Design</span>
            </div>
            <div className="credit-row">
              <span className="credit-name">Muhammad Rizki</span>
              <span className="credit-role">Testing</span>
            </div>
            <div className="credit-row">
              <span className="credit-name">Andhika Rahman</span>
              <span className="credit-role">Quality Assurance</span>
            </div>
          </div>
        </div>

      </div>

      <header className="brutal-header">
        <h1>Greenhouse_CTRL</h1>
        <div className="status-badge">Live</div>
      </header>

      <div className="brutal-grid">
        {/* Widget: Temperature */}
        <div className="brutal-card temp-card">
          <div className="card-header">
            <div className="card-icon"><Thermometer size={24} strokeWidth={3} /></div>
            <div className="card-title">Temp</div>
          </div>
          <div className="card-value">
            {envData.temp} <span className="card-unit">°C</span>
          </div>
        </div>

        {/* Widget: Humidity */}
        <div className="brutal-card hum-card">
          <div className="card-header">
            <div className="card-icon"><Droplets size={24} strokeWidth={3} /></div>
            <div className="card-title">Humidity</div>
          </div>
          <div className="card-value">
            {envData.hum} <span className="card-unit">%</span>
          </div>
        </div>

        {/* Widget: Light */}
        <div className="brutal-card light-card">
          <div className="card-header">
            <div className="card-icon"><Sun size={24} strokeWidth={3} /></div>
            <div className="card-title">Light</div>
          </div>
          <div className="card-value">
            {envData.light} <span className="card-unit">LUX</span>
          </div>
        </div>

        {/* Widget: Soil */}
        <div className="brutal-card soil-card">
          <div className="card-header">
            <div className="card-icon"><Sprout size={24} strokeWidth={3} /></div>
            <div className="card-title">Soil Moisture</div>
          </div>
          <div className="card-value">
            {soilMoisture} <span className="card-unit">%</span>
          </div>
        </div>

        {/* Control Panel */}
        <div className="control-panel">
          <div>
            <h2 style={{ margin: '0 0 5px 0', textTransform: 'uppercase', fontSize: '1.5rem' }}>Water Pump</h2>
            <p style={{ margin: 0, fontWeight: 700 }}>ACTUATOR_01</p>
          </div>
          <button
            className={`brutal-btn ${pumpStatus ? 'active' : ''}`}
            onClick={togglePump}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <Power size={24} strokeWidth={3} />
              {pumpStatus ? 'ON' : 'OFF'}
            </div>
          </button>
        </div>

        {/* System Logs */}
        <div className="brutal-logs">
          <div className="logs-header">
            <TerminalSquare size={20} strokeWidth={3} />
            System Output
          </div>
          <div className="logs-body">
            {logs.map((log, index) => (
              <div key={index} className="log-line">
                <span style={{ marginRight: '15px' }}>[{log.time}]</span>
                <span>{log.msg}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}

export default App;
