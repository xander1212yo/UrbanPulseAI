import time
import json
import random
import urllib.request
import traceback

def simulate_data():
    while True:
        # Generate random mock data
        data = {
            "type": "city_update",
            "timestamp": time.time(),
            "traffic": {
                "congestion_level": random.randint(10, 90),
                "active_vehicles": random.randint(100, 500)
            },
            "environment": {
                "aqi": random.randint(20, 150),
                "temperature": random.randint(15, 35)
            },
            "incidents": []
        }
        
        # Occasional incidents
        if random.random() > 0.8:
            data["incidents"].append({
                "id": random.randint(1000, 9999),
                "type": random.choice(["Accident", "Fire", "Roadblock", "Medical"]),
                "lat": 40.7128 + random.uniform(-0.05, 0.05),
                "lng": -74.0060 + random.uniform(-0.05, 0.05),
                "severity": random.choice(["low", "medium", "high"])
            })

        # Send to backend
        try:
            req = urllib.request.Request("http://localhost:8000/api/update", method="POST")
            req.add_header('Content-Type', 'application/json')
            data_bytes = json.dumps(data).encode('utf-8')
            with urllib.request.urlopen(req, data=data_bytes) as response:
                print("Sent update:", data["traffic"])
        except Exception as e:
            print("Error connecting to backend:", e)
            traceback.print_exc()

        time.sleep(2)

if __name__ == "__main__":
    print("Starting simulator...")
    simulate_data()
