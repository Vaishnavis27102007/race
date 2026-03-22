from sqlalchemy import create_engine, text
import sys
import os
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from config import DATABASE_URL

engine = create_engine(DATABASE_URL)

def get_race_analysis(race_id: int) -> dict:
    with engine.connect() as conn:

        # Get all lap times
        laps = conn.execute(text("""
            SELECT d.abbreviation, l.lap_number, l.lap_time_ms,
                   l.sector1_ms, l.sector2_ms, l.sector3_ms,
                   l.compound, l.position
            FROM lap_times l
            JOIN drivers d ON d.id = l.driver_id
            WHERE l.race_id = :race_id AND l.lap_time_ms IS NOT NULL
            ORDER BY l.lap_number, l.position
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
                "s1": lap.sector1_ms,
                "s2": lap.sector2_ms,
                "s3": lap.sector3_ms,
                "compound": lap.compound,
                "position": lap.position,
            })

        # Calculate stats per driver
        driver_stats = {}
        for abbr, dlaps in driver_laps.items():
            times = [l["time_ms"] for l in dlaps if l["time_ms"]]
            s1s = [l["s1"] for l in dlaps if l["s1"]]
            s2s = [l["s2"] for l in dlaps if l["s2"]]
            s3s = [l["s3"] for l in dlaps if l["s3"]]

            if not times:
                continue

            avg_time = sum(times) / len(times)
            best_time = min(times)
            variance = (sum((t - avg_time) ** 2 for t in times) / len(times)) ** 0.5
            consistency = max(0, 100 - variance / 1000 * 8)

            driver_stats[abbr] = {
                "avg_lap_ms": avg_time,
                "best_lap_ms": best_time,
                "avg_lap_s": round(avg_time / 1000, 3),
                "best_lap_s": round(best_time / 1000, 3),
                "consistency": round(consistency, 1),
                "total_laps": len(times),
                "best_s1_ms": min(s1s) if s1s else None,
                "best_s2_ms": min(s2s) if s2s else None,
                "best_s3_ms": min(s3s) if s3s else None,
                "avg_s1_ms": sum(s1s) / len(s1s) if s1s else None,
                "avg_s2_ms": sum(s2s) / len(s2s) if s2s else None,
                "avg_s3_ms": sum(s3s) / len(s3s) if s3s else None,
            }

        if not driver_stats:
            return {"error": "No stats calculated"}

        # Find winner (best avg lap pace)
        winner = min(driver_stats, key=lambda d: driver_stats[d]["avg_lap_ms"])
        winner_avg = driver_stats[winner]["avg_lap_ms"]

        # Field average (all drivers)
        all_avgs = [s["avg_lap_ms"] for s in driver_stats.values()]
        field_avg = sum(all_avgs) / len(all_avgs)

        # Pace advantage vs field
        pace_advantage_s = round((field_avg - winner_avg) / 1000, 3)

        # Sector dominance
        sector_winners = {}
        for sector_key, sector_name in [("best_s1_ms", "S1"), ("best_s2_ms", "S2"), ("best_s3_ms", "S3")]:
            sector_times = {
                abbr: stats[sector_key]
                for abbr, stats in driver_stats.items()
                if stats[sector_key]
            }
            if sector_times:
                sector_winner = min(sector_times, key=lambda d: sector_times[d])
                sector_winners[sector_name] = {
                    "driver": sector_winner,
                    "time_s": round(sector_times[sector_winner] / 1000, 3),
                }

        # Consistency ranking
        consistency_ranking = sorted(
            driver_stats.items(),
            key=lambda x: x[1]["consistency"],
            reverse=True
        )

        # Tire degradation per driver
        degradation = {}
        for abbr, dlaps in driver_laps.items():
            sorted_laps = sorted(dlaps, key=lambda l: l["lap"])
            if len(sorted_laps) >= 10:
                first_10 = [l["time_ms"] for l in sorted_laps[:10] if l["time_ms"]]
                last_10 = [l["time_ms"] for l in sorted_laps[-10:] if l["time_ms"]]
                if first_10 and last_10:
                    deg = (sum(last_10) / len(last_10)) - (sum(first_10) / len(first_10))
                    degradation[abbr] = round(deg / 1000, 3)

        winner_deg = degradation.get(winner, 0)
        field_deg_avg = sum(degradation.values()) / len(degradation) if degradation else 0
        deg_advantage_pct = round(((field_deg_avg - winner_deg) / field_deg_avg * 100) if field_deg_avg else 0, 1)

        # Pit stop analysis
        pit_stops = conn.execute(text("""
            SELECT d.abbreviation, p.lap, p.duration_ms, p.tire_from, p.tire_to
            FROM pit_stops p
            JOIN drivers d ON d.id = p.driver_id
            WHERE p.race_id = :race_id
            ORDER BY p.lap
        """), {"race_id": race_id}).fetchall()

        pit_data = {}
        for pit in pit_stops:
            abbr = pit.abbreviation
            if abbr not in pit_data:
                pit_data[abbr] = []
            pit_data[abbr].append({
                "lap": pit.lap,
                "duration_s": round(pit.duration_ms / 1000, 3) if pit.duration_ms else None,
                "tire_from": pit.tire_from,
                "tire_to": pit.tire_to,
            })

        # Build intelligence report
        key_factors = []

        if pace_advantage_s > 0:
            key_factors.append({
                "factor": "Car Pace",
                "value": f"+{pace_advantage_s}s",
                "detail": f"per lap faster than field average",
                "icon": "pace"
            })

        if sector_winners:
            dominant_sectors = [s for s, data in sector_winners.items() if data["driver"] == winner]
            if dominant_sectors:
                key_factors.append({
                    "factor": "Track Dominance",
                    "value": f"{len(dominant_sectors)}/3 sectors",
                    "detail": f"fastest in {', '.join(dominant_sectors)}",
                    "icon": "sector"
                })

        if deg_advantage_pct > 0:
            key_factors.append({
                "factor": "Tire Management",
                "value": f"-{deg_advantage_pct}%",
                "detail": "lower degradation than field",
                "icon": "tire"
            })

        if consistency_ranking and consistency_ranking[0][0] == winner:
            key_factors.append({
                "factor": "Driver Consistency",
                "value": f"{driver_stats[winner]['consistency']}/100",
                "detail": "most consistent lap times",
                "icon": "consistency"
            })

        return {
            "race_id": race_id,
            "winner": winner,
            "winner_stats": driver_stats[winner],
            "field_avg_lap_s": round(field_avg / 1000, 3),
            "pace_advantage_s": pace_advantage_s,
            "sector_winners": sector_winners,
            "consistency_ranking": [
                {"driver": abbr, "score": stats["consistency"]}
                for abbr, stats in consistency_ranking[:5]
            ],
            "degradation": degradation,
            "deg_advantage_pct": deg_advantage_pct,
            "pit_stops": pit_data,
            "key_factors": key_factors,
            "driver_stats": driver_stats,
        }


if __name__ == "__main__":
    import json
    result = get_race_analysis(1)
    print(json.dumps(result, indent=2))