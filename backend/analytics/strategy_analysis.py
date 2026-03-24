from sqlalchemy import create_engine, text
import sys
import os
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from config import DATABASE_URL

engine = create_engine(DATABASE_URL)

def get_strategy_analysis(race_id: int) -> dict:
    with engine.connect() as conn:

        laps = conn.execute(text("""
            SELECT d.abbreviation, l.lap_number,
                   l.lap_time_ms, l.compound, l.position
            FROM lap_times l
            JOIN drivers d ON d.id = l.driver_id
            WHERE l.race_id = :race_id
            AND l.lap_time_ms IS NOT NULL
            ORDER BY d.abbreviation, l.lap_number
        """), {"race_id": race_id}).fetchall()

        if not laps:
            return {"error": "No data found"}

        # Group by driver
        driver_laps: dict = {}
        for lap in laps:
            abbr = lap.abbreviation
            if abbr not in driver_laps:
                driver_laps[abbr] = []
            driver_laps[abbr].append({
                "lap": lap.lap_number,
                "time_ms": lap.lap_time_ms,
                "compound": lap.compound,
                "position": lap.position,
            })

        # Detect tire stints
        driver_stints = {}
        for abbr, dlaps in driver_laps.items():
            stints = []
            current_compound = None
            stint_start = None
            stint_laps = []

            for lap in sorted(dlaps, key=lambda l: l["lap"]):
                if lap["compound"] != current_compound:
                    if current_compound is not None:
                        avg_time = sum(l["time_ms"] for l in stint_laps) / len(stint_laps)
                        stints.append({
                            "compound": current_compound,
                            "start_lap": stint_start,
                            "end_lap": lap["lap"] - 1,
                            "length": len(stint_laps),
                            "avg_time_s": round(avg_time / 1000, 3),
                            "best_time_s": round(min(l["time_ms"] for l in stint_laps) / 1000, 3),
                        })
                    current_compound = lap["compound"]
                    stint_start = lap["lap"]
                    stint_laps = [lap]
                else:
                    stint_laps.append(lap)

            if stint_laps:
                avg_time = sum(l["time_ms"] for l in stint_laps) / len(stint_laps)
                stints.append({
                    "compound": current_compound,
                    "start_lap": stint_start,
                    "end_lap": stint_laps[-1]["lap"],
                    "length": len(stint_laps),
                    "avg_time_s": round(avg_time / 1000, 3),
                    "best_time_s": round(min(l["time_ms"] for l in stint_laps) / 1000, 3),
                })

            driver_stints[abbr] = stints

        # Detect undercuts
        undercuts = []
        drivers = list(driver_laps.keys())
        for i, abbr1 in enumerate(drivers):
            for abbr2 in drivers[i+1:]:
                stints1 = driver_stints.get(abbr1, [])
                stints2 = driver_stints.get(abbr2, [])
                for s1 in stints1:
                    for s2 in stints2:
                        lap_diff = abs(s1["start_lap"] - s2["start_lap"])
                        if 1 <= lap_diff <= 5:
                            earlier = abbr1 if s1["start_lap"] < s2["start_lap"] else abbr2
                            later = abbr2 if earlier == abbr1 else abbr1
                            undercuts.append({
                                "driver": earlier,
                                "vs": later,
                                "lap": min(s1["start_lap"], s2["start_lap"]),
                                "type": "Undercut" if lap_diff <= 3 else "Overcut",
                            })

        # Strategy summary per driver
        strategy_summary = {}
        for abbr, stints in driver_stints.items():
            strategy_summary[abbr] = {
                "stops": len(stints) - 1,
                "stints": stints,
                "compounds_used": list(set(s["compound"] for s in stints if s["compound"])),
            }

        return {
            "race_id": race_id,
            "driver_stints": driver_stints,
            "strategy_summary": strategy_summary,
            "undercuts": undercuts[:10],
        }


if __name__ == "__main__":
    import json
    result = get_strategy_analysis(1)
    print(json.dumps(result, indent=2))