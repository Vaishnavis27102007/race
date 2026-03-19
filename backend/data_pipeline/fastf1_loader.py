import fastf1
import pandas as pd
import os

# Cache so you don't re-download every time
os.makedirs("cache", exist_ok=True)
fastf1.Cache.enable_cache("cache")

def load_race(year: int, race_name: str):
    session = fastf1.get_session(year, race_name, "R")
    session.load()
    return session

def get_lap_data(session):
    laps = session.laps
    return laps[[
        "Driver",
        "LapNumber",
        "LapTime",
        "Sector1Time",
        "Sector2Time", 
        "Sector3Time",
        "Compound",
        "PitInTime",
        "PitOutTime",
        "Position"
    ]].copy()

def get_results(session):
    return session.results[[
        "DriverNumber",
        "Abbreviation",
        "FullName",
        "TeamName",
        "Position",
        "GridPosition",
        "Points",
        "Status"
    ]].copy()


if __name__ == "__main__":
    session = load_race(2024, "Bahrain")
    
    laps = get_lap_data(session)
    print("=== LAP DATA ===")
    print(laps.head(10))
    
    results = get_results(session)
    print("\n=== RACE RESULTS ===")
    print(results)