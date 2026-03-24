from sqlalchemy import create_engine, text
import sys
import os
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from config import DATABASE_URL

engine = create_engine(DATABASE_URL)

def get_sector_analysis(race_id: int) -> dict:
    with engine.connect() as conn:

        laps = conn.execute(text("""
            SELECT d.abbreviation, l.lap_number,
                   l.sector1_ms, l.sector2_ms, l.sector3_ms,
                   l.lap_time_ms, l.compound
            FROM lap_times l
            JOIN drivers d ON d.id = l.driver_id
            WHERE l.race_id = :race_id
            AND l.sector1_ms IS NOT NULL
            AND l.sector2_ms IS NOT NULL
            AND l.sector3_ms IS NOT NULL
            ORDER BY l.lap_number
        """), {"race_id": race_id}).fetchall()

        if not laps:
            return {"error": "No sector data found"}

        driver_sectors: dict = {}
        for lap in laps:
            abbr = lap.abbreviation
            if abbr not in driver_sectors:
                driver_sectors[abbr] = {"s1": [], "s2": [], "s3": []}
            driver_sectors[abbr]["s1"].append(lap.sector1_ms)
            driver_sectors[abbr]["s2"].append(lap.sector2_ms)
            driver_sectors[abbr]["s3"].append(lap.sector3_ms)

        # Best and average per driver per sector
        sector_stats = {}
        for abbr, sectors in driver_sectors.items():
            sector_stats[abbr] = {
                "best_s1": round(min(sectors["s1"]) / 1000, 3),
                "best_s2": round(min(sectors["s2"]) / 1000, 3),
                "best_s3": round(min(sectors["s3"]) / 1000, 3),
                "avg_s1": round(sum(sectors["s1"]) / len(sectors["s1"]) / 1000, 3),
                "avg_s2": round(sum(sectors["s2"]) / len(sectors["s2"]) / 1000, 3),
                "avg_s3": round(sum(sectors["s3"]) / len(sectors["s3"]) / 1000, 3),
            }

        # Overall fastest per sector
        fastest_s1 = min(sector_stats, key=lambda d: sector_stats[d]["best_s1"])
        fastest_s2 = min(sector_stats, key=lambda d: sector_stats[d]["best_s2"])
        fastest_s3 = min(sector_stats, key=lambda d: sector_stats[d]["best_s3"])

        # Sector dominance ranking
        dominance = {}
        for abbr in sector_stats:
            score = 0
            if abbr == fastest_s1: score += 1
            if abbr == fastest_s2: score += 1
            if abbr == fastest_s3: score += 1
            dominance[abbr] = score

        # Top 5 per sector
        top_s1 = sorted(sector_stats.items(), key=lambda x: x[1]["best_s1"])[:5]
        top_s2 = sorted(sector_stats.items(), key=lambda x: x[1]["best_s2"])[:5]
        top_s3 = sorted(sector_stats.items(), key=lambda x: x[1]["best_s3"])[:5]

        # Lap by lap sector data for heatmap
        lap_sectors = []
        for lap in laps:
            lap_sectors.append({
                "driver": lap.abbreviation,
                "lap": lap.lap_number,
                "s1": round(lap.sector1_ms / 1000, 3),
                "s2": round(lap.sector2_ms / 1000, 3),
                "s3": round(lap.sector3_ms / 1000, 3),
                "compound": lap.compound,
            })

        return {
            "race_id": race_id,
            "sector_stats": sector_stats,
            "fastest": {
                "s1": {"driver": fastest_s1, "time": sector_stats[fastest_s1]["best_s1"]},
                "s2": {"driver": fastest_s2, "time": sector_stats[fastest_s2]["best_s2"]},
                "s3": {"driver": fastest_s3, "time": sector_stats[fastest_s3]["best_s3"]},
            },
            "dominance": dominance,
            "top_5": {
                "s1": [{"driver": d, "time": s["best_s1"]} for d, s in top_s1],
                "s2": [{"driver": d, "time": s["best_s2"]} for d, s in top_s2],
                "s3": [{"driver": d, "time": s["best_s3"]} for d, s in top_s3],
            },
            "lap_sectors": lap_sectors,
        }


if __name__ == "__main__":
    import json
    result = get_sector_analysis(1)
    print(json.dumps(result, indent=2))