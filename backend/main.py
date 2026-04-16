from fastapi import FastAPI, WebSocket, WebSocketDisconnect, Depends
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
import json
import asyncio
import time
import models
from database import SessionLocal, engine

# Create the database tables
models.Base.metadata.create_all(bind=engine)

app = FastAPI(title="UrbanPulse AI Backend")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Dependency to get DB session
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

active_connections = []

@app.get("/")
def root():
    return {"status": "ok", "message": "UrbanPulse API Running"}

@app.websocket("/ws/live")
async def websocket_endpoint(websocket: WebSocket):
    await websocket.accept()
    active_connections.append(websocket)
    try:
        while True:
            data = await websocket.receive_text()
            pass
    except WebSocketDisconnect:
        active_connections.remove(websocket)

@app.post("/api/update")
async def receive_update(data: dict, db: Session = Depends(get_db)):
    # Save to database
    metric = models.CityMetric(
        timestamp=data.get("timestamp", time.time()),
        congestion_level=data.get("traffic", {}).get("congestion_level", 0),
        active_vehicles=data.get("traffic", {}).get("active_vehicles", 0),
        aqi=data.get("environment", {}).get("aqi", 0),
        temperature=data.get("environment", {}).get("temperature", 0),
        incidents=data.get("incidents", [])
    )
    db.add(metric)
    db.commit()

    # Broadcast to websocket clients
    message = json.dumps(data)
    for connection in active_connections:
        await connection.send_text(message)
    return {"status": "success"}

@app.get("/api/history")
def get_history(db: Session = Depends(get_db)):
    # Fetch last 20 metrics
    metrics = db.query(models.CityMetric).order_by(models.CityMetric.timestamp.desc()).limit(20).all()
    metrics.reverse()
    results = []
    for m in metrics:
        results.append({
            "timestamp": m.timestamp,
            "traffic": {
                "congestion_level": m.congestion_level,
                "active_vehicles": m.active_vehicles
            },
            "environment": {
                "aqi": m.aqi,
                "temperature": m.temperature
            },
            "incidents": m.incidents
        })
    return results

@app.get("/api/forecast")
def get_forecast():
    # Mock ML forecast logic
    import random
    current_congestion = random.randint(30, 80)
    return {
        "predictions": [
            {"time_offset": "30m", "predicted_congestion": min(100, current_congestion + random.randint(-10, 20))},
            {"time_offset": "60m", "predicted_congestion": min(100, current_congestion + random.randint(-15, 30))}
        ]
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
