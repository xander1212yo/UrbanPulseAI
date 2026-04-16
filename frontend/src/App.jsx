import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Popup, Circle } from 'react-leaflet';
import { Activity, Car, Wind, BrainCircuit } from 'lucide-react';
import { motion } from 'framer-motion';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';

function App() {
  const [data, setData] = useState({
    traffic: { congestion_level: 0, active_vehicles: 0 },
    environment: { aqi: 0, temperature: 0 },
    incidents: []
  });
  
  const [history, setHistory] = useState([]);
  const [forecasts, setForecasts] = useState([]);

  useEffect(() => {
    // 1. Fetch initial historical data
    fetch("http://localhost:8000/api/history")
      .then(res => res.json())
      .then(historicalData => {
        if (historicalData.length > 0) {
          const lastPoint = historicalData[historicalData.length - 1];
          setData(lastPoint);
          setHistory(historicalData.map(h => ({
            time: new Date(h.timestamp * 1000).toLocaleTimeString(),
            congestion: h.traffic.congestion_level
          })));
        }
      })
      .catch(err => console.error("Could not fetch history:", err));

    // 2. Fetch ML forecast
    const fetchForecast = () => {
      fetch("http://localhost:8000/api/forecast")
        .then(res => res.json())
        .then(fData => setForecasts(fData.predictions))
        .catch(err => console.error("Could not fetch forecast:", err));
    };
    fetchForecast();
    const forecastInterval = setInterval(fetchForecast, 10000);

    // 3. Connect to WebSocket for live updates
    const ws = new WebSocket("ws://localhost:8000/ws/live");
    
    ws.onmessage = (event) => {
      const updatedData = JSON.parse(event.data);
      setData(updatedData);
      
      setHistory(prev => {
        const newHistory = [...prev, {
          time: new Date(updatedData.timestamp * 1000).toLocaleTimeString(),
          congestion: updatedData.traffic.congestion_level
        }];
        return newHistory.slice(-20); // Keep last 20 ticks
      });
    };

    return () => {
      clearInterval(forecastInterval);
      ws.close();
    }
  }, []);

  return (
    <div className="flex bg-background h-screen w-screen text-white font-sans overflow-hidden">
      
      {/* Sidebar Analytics Panel */}
      <div className="w-full md:w-[400px] h-full p-4 flex flex-col gap-4 z-10 pointer-events-none absolute md:relative">
        
        {/* Header Content */}
        <motion.div 
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="glass-panel p-6 pointer-events-auto"
        >
          <div className="flex items-center gap-3">
            <Activity className="text-neonBlue" size={32} />
            <h1 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-neonBlue to-neonPurple">
              UrbanPulse AI
            </h1>
          </div>
          <p className="text-gray-400 text-sm mt-2">Digital Twin Dashboard</p>
        </motion.div>

        {/* Dash KPI Cards */}
        <div className="grid grid-cols-2 gap-4 pointer-events-auto">
          <motion.div whileHover={{ scale: 1.02 }} className="glass-panel p-4 flex flex-col items-center justify-center">
            <Car className="text-neonTeal mb-2" size={24} />
            <span className="text-3xl font-bold text-neonTeal">{data.traffic.active_vehicles}</span>
            <span className="text-xs text-gray-400">Active Vehicles</span>
          </motion.div>
          <motion.div whileHover={{ scale: 1.02 }} className="glass-panel p-4 flex flex-col items-center justify-center">
            <Wind className="text-neonPurple mb-2" size={24} />
            <span className="text-3xl font-bold text-neonPurple">{data.environment.aqi}</span>
            <span className="text-xs text-gray-400">AQI Index</span>
          </motion.div>
        </div>

        {/* ML Forecast Card */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-panel p-4 pointer-events-auto"
        >
          <div className="flex items-center gap-2 mb-4 text-gray-300">
             <BrainCircuit className="text-neonPurple" size={20} />
             <h2 className="text-sm font-semibold">AI Congestion Forecast</h2>
          </div>
          <div className="flex justify-between gap-4">
             {forecasts.map((f, i) => (
                <div key={i} className="flex-1 bg-white/5 rounded-xl p-3 text-center border border-white/10">
                   <div className="text-xs text-gray-400">{f.time_offset}</div>
                   <div className={`text-xl font-bold mt-1 ${f.predicted_congestion > 70 ? 'text-red-400' : 'text-neonBlue'}`}>
                      {f.predicted_congestion}%
                   </div>
                </div>
             ))}
          </div>
        </motion.div>

        {/* Chart Panel */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-panel p-4 flex-grow pointer-events-auto flex flex-col min-h-[200px]"
        >
          <h2 className="text-sm font-semibold mb-4 text-gray-300">Traffic Congestion History</h2>
          <div className="flex-grow">
             <ResponsiveContainer width="100%" height="100%">
              <LineChart data={history}>
                <XAxis dataKey="time" hide />
                <YAxis domain={[0, 100]} hide />
                <Tooltip 
                  contentStyle={{ backgroundColor: 'rgba(10, 10, 15, 0.8)', border: 'none', borderRadius: '8px', backdropFilter: 'blur(4px)' }} 
                  itemStyle={{ color: '#00f0ff' }} 
                />
                <Line type="monotone" dataKey="congestion" stroke="#00f0ff" strokeWidth={3} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </motion.div>
      </div>

      {/* Main Map Area */}
      <div className="flex-grow h-full absolute inset-0 z-0">
        <MapContainer 
          center={[40.7128, -74.0060]} 
          zoom={13} 
          style={{ height: '100%', width: '100%' }}
          zoomControl={false}
        >
          <TileLayer
            url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
          />
          
          {/* Map Incidents */}
          {data.incidents.map((incident, i) => (
             <Circle 
               key={incident.id} 
               center={[incident.lat, incident.lng]} 
               pathOptions={{ color: incident.severity === 'high' ? '#ff0055' : '#ffcc00', fillColor: incident.severity === 'high' ? '#ff0055' : '#ffcc00' }} 
               radius={300}
             >
                <Popup>
                   <div className="text-black">
                     <strong>{incident.type}</strong><br/>
                     Severity: {incident.severity}
                   </div>
                </Popup>
             </Circle>
          ))}
        </MapContainer>
      </div>
    </div>
  );
}

export default App;
