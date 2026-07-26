# greenhouse-IoT
A full-stack IoT monitoring system me and my group project made. This whole system is a simulated physical hardware (ESP32 via Wokwi) connected to a server infrastructure, featuring a custom brutalist web dashboard for real-time data visualization and manual actuator overrides.

https://uas-iot.serveousercontent.com/

## System Architecture

The system utilizes a multi-node, distributed architecture managed by a centralized Node.js brain.

```mermaid
graph TD
    %% Hardware & Simulation Layer
    subgraph Wokwi ["Hardware Simulation (Wokwi)"]
        Node1["ESP32 (Node 1)<br>DHT22 & LDR"]
        Node2["ESP32 (Node 2)<br>Potentiometer & Relay"]
    end

    %% Network Tunnels
    subgraph Tunnels ["Public Access Tunnels"]
        NgrokTCP["Ngrok (TCP)<br>MQTT Traffic"]
        NgrokHTTP["Ngrok (HTTPS)<br>API & WebSockets"]
        LocaTunnel["LocalTunnel (HTTPS)<br>Web UI Access"]
    end

    %% Ubuntu Host Server Layer
    subgraph Server ["Ubuntu Host Server"]
        Mosquitto["Mosquitto MQTT Broker<br>(Port 1883)"]
        NodeJS["Node.js Backend (PM2)<br>Logic & Logging"]
        Vite["React Frontend (PM2)<br>Brutalist Dashboard"]
        
        subgraph Docker ["Docker Stack"]
            MongoDB[("MongoDB 4.4<br>(Port 27017)")]
            MongoExpress["Mongo Express UI<br>(Port 8082)"]
        end
    end

    %% Data Flow
    Node1 -->|Publish Env Data| NgrokTCP
    Node2 <-->|Pub Soil / Sub Actuator| NgrokTCP
    NgrokTCP -->|Forward to 1883| Mosquitto
    Mosquitto <-->|Subscribe / Publish| NodeJS
    NodeJS -->|Save Logs| MongoDB
    
    NodeJS <-->|Socket.io / Axios| NgrokHTTP
    NgrokHTTP <-->|Real-time Data & Overrides| Vite
    Vite <-->|Serve Dashboard| LocaTunnel
    LocaTunnel -->|HTTPS| Client["Client Browser (User)"]
```

## Key Features
* **Closed-Loop Automation:** The backend dynamically evaluates incoming MQTT data; if the temperature exceeds 30°C and soil moisture drops below 40%, the backend automatically triggers the water pump relay.
* **Manual Override:** A secure REST API endpoint allows users to toggle the physical relay directly from the web dashboard.
* **Real-Time Telemetry:** Socket.io pushes sensor readings from the ESP32s to the React frontend instantly.
* **Crash-Resilient DB:** MongoDB deployed via Docker with strict RAM caps (`--wiredTigerCacheSizeGB 0.25`) to ensure stability on constrained host hardware.

## Hardwares (Well, as in firmware in Wokwik)
| Component | Function / Assignment | Node |
| :--- | :--- | :--- |
| **ESP32** | Main Microcontroller (x2) | Node 1 & 2 |
| **DHT22** | Temperature & Humidity reading | Node 1 |
| **LDR** | Ambient light intensity reading | Node 1 |
| **Potentiometer** | Simulated soil moisture sensor | Node 2 |
| **5V Relay** | Actuator for the water pump | Node 2 |

## Quick Start / Deployment

### 1. Database & Broker
Ensure Docker and Mosquitto are installed on the host.
```bash
# Start the database stack
docker compose up -d

# Verify Mosquitto is running
sudo systemctl status mosquitto
```

### 2. Backend Server
Navigate to the `backend/` directory, install dependencies, and start via PM2.
```bash
npm install
pm2 start index.js --name "iot-backend"
```

### 3. Frontend Dashboard
Navigate to the `frontend/` directory, install dependencies, and start the Vite server.
```bash
npm install
pm2 start npm --name "iot-frontend" -- run dev --host
```

*(Note: Tunneling configurations via Ngrok and LocalTunnel are required for external access and Wokwi simulation connections).*
