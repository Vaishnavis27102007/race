from fastapi import APIRouter
from sqlalchemy import create_engine, text
import sys, os
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from config import DATABASE_URL


router = APIRouter()
engine = create_engine(DATABASE_URL)

@router.get("/races")
def get_races():
    with engine.connect() as conn:
        result = conn.execute(text("SELECT * FROM races"))
        races = [dict(row._mapping) for row in result]
    return races

@router.get("/races/{race_id}/laps")
def get_laps(race_id: int):
    with engine.connect() as conn:
        result = conn.execute(text("""
            SELECT d.abbreviation, l.lap_number, l.lap_time_ms,
                   l.sector1_ms, l.sector2_ms, l.sector3_ms,
                   l.compound, l.position
            FROM lap_times l
            JOIN drivers d ON d.id = l.driver_id
            WHERE l.race_id = :race_id
            ORDER BY l.lap_number, l.position
        """), {"race_id": race_id})
        laps = [dict(row._mapping) for row in result]
    return laps

@router.get("/races/{race_id}/drivers")
def get_race_drivers(race_id: int):
    with engine.connect() as conn:
        result = conn.execute(text("""
            SELECT DISTINCT d.abbreviation, d.full_name
            FROM lap_times l
            JOIN drivers d ON d.id = l.driver_id
            WHERE l.race_id = :race_id
        """), {"race_id": race_id})
        drivers = [dict(row._mapping) for row in result]
    return drivers
