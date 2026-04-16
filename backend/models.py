from sqlalchemy import Column, Integer, Float, String, JSON
from database import Base

class CityMetric(Base):
    __tablename__ = "city_metrics"

    id = Column(Integer, primary_key=True, index=True)
    timestamp = Column(Float, index=True)
    congestion_level = Column(Integer)
    active_vehicles = Column(Integer)
    aqi = Column(Integer)
    temperature = Column(Integer)
    incidents = Column(JSON)
