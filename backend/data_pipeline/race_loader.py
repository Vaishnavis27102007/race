import fastf1
import pandas as pd
import os
import sys

sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker
from config import DATABASE_URL

os.makedirs("data_pipeline/cache", exist_ok=True)
fastf1.Cache.enable_cache("data_pipeline/cache")

engine = create_engine(DATABASE_URL)
SessionLocal = sessionmaker(bind=engine)

def load_race_to_db(year: int, race_name: str):
    print(f"Loading {race_name} {year}...")

    session = fastf1.get_session(year, race_name, "R")
    session.load()

    db = SessionLocal()

    try:
        # 1. Insert race
        db.execute(text("""
            INSERT INTO races (season, round, race_name, race_date)
            VALUES (:season, :round, :name, :date)
            ON CONFLICT DO NOTHING
        """), {
            "season": year,
            "round": int(session.event["RoundNumber"]),
            "name": race_name,
            "date": str(session.event["EventDate"].date())
        })
        db.commit()

        race = db.execute(text(
            "SELECT id FROM races WHERE season=:s AND race_name=:n"
        ), {"s": year, "n": race_name}).fetchone()
        race_id = race[0]
        print(f"Race ID: {race_id}")

        # 2. Insert drivers and lap times
        laps = session.laps

        for driver_abbr in laps["Driver"].unique():
            db.execute(text("""
                INSERT INTO drivers (abbreviation, full_name)
                VALUES (:abbr, :name)
                ON CONFLICT (abbreviation) DO NOTHING
            """), {"abbr": driver_abbr, "name": driver_abbr})
            db.commit()

            driver = db.execute(text(
                "SELECT id FROM drivers WHERE abbreviation=:a"
            ), {"a": driver_abbr}).fetchone()
            driver_id = driver[0]

            driver_laps = laps[laps["Driver"] == driver_abbr]

            for _, lap in driver_laps.iterrows():
                def to_ms(td):
                    if pd.isnull(td):
                        return None
                    return td.total_seconds() * 1000

                db.execute(text("""
                    INSERT INTO lap_times
                    (race_id, driver_id, lap_number, lap_time_ms,
                     sector1_ms, sector2_ms, sector3_ms, compound, position)
                    VALUES
                    (:race_id, :driver_id, :lap, :laptime,
                     :s1, :s2, :s3, :compound, :pos)
                """), {
                    "race_id": race_id,
                    "driver_id": driver_id,
                    "lap": int(lap["LapNumber"]),
                    "laptime": to_ms(lap["LapTime"]),
                    "s1": to_ms(lap["Sector1Time"]),
                    "s2": to_ms(lap["Sector2Time"]),
                    "s3": to_ms(lap["Sector3Time"]),
                    "compound": lap["Compound"],
                    "pos": int(lap["Position"]) if not pd.isnull(lap["Position"]) else None
                })
            db.commit()
            print(f"  ✅ {driver_abbr} loaded")

        # 3. Load pit stops
        print("Loading pit stops...")
        laps_df = session.laps

        for driver_abbr in laps_df["Driver"].unique():
            driver = db.execute(text(
                "SELECT id FROM drivers WHERE abbreviation=:a"
            ), {"a": driver_abbr}).fetchone()
            if not driver:
                continue
            driver_id = driver[0]

            driver_laps = laps_df[laps_df["Driver"] == driver_abbr]
            pit_laps = driver_laps[driver_laps["PitInTime"].notna()]

            for _, lap in pit_laps.iterrows():
                pit_duration = None
                if pd.notna(lap["PitInTime"]) and pd.notna(lap["PitOutTime"]):
                    pit_duration = (lap["PitOutTime"] - lap["PitInTime"]).total_seconds() * 1000

                current_compound = lap["Compound"]
                next_laps = driver_laps[driver_laps["LapNumber"] == lap["LapNumber"] + 1]
                next_compound = next_laps["Compound"].iloc[0] if len(next_laps) > 0 else None

                db.execute(text("""
                    INSERT INTO pit_stops (race_id, driver_id, lap, duration_ms, tire_from, tire_to)
                    VALUES (:race_id, :driver_id, :lap, :duration, :from_tire, :to_tire)
                """), {
                    "race_id": race_id,
                    "driver_id": driver_id,
                    "lap": int(lap["LapNumber"]),
                    "duration": pit_duration,
                    "from_tire": current_compound,
                    "to_tire": next_compound,
                })

        db.commit()
        print("  ✅ Pit stops loaded")
        print(f"\n🏁 {race_name} {year} fully loaded into database!")

    except Exception as e:
        db.rollback()
        print(f"❌ Error: {e}")
        raise
    finally:
        db.close()

if __name__ == "__main__":
    load_race_to_db(2024, "Bahrain")