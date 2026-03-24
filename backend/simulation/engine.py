from __future__ import annotations

from dataclasses import dataclass
from random import gauss
from statistics import mean
from typing import Any

from sqlalchemy import create_engine, text

import sys
import os

sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from config import DATABASE_URL

engine = create_engine(DATABASE_URL)


@dataclass
class SimInput:
    race_id: int
    driver: str
    current_lap: int
    pit_in_laps: int
    target_compound: str
    aero_balance: int
    engine_mode: int
    ers_deploy: int
    risk_mode: int
    iterations: int


def _clamp(value: int, lo: int, hi: int) -> int:
    return max(lo, min(hi, value))


def _fetch_race_data(race_id: int) -> list[dict[str, Any]]:
    with engine.connect() as conn:
        result = conn.execute(
            text(
                """
                SELECT d.abbreviation, l.lap_number, l.lap_time_ms,
                       l.sector1_ms, l.sector2_ms, l.sector3_ms,
                       l.compound, l.position
                FROM lap_times l
                JOIN drivers d ON d.id = l.driver_id
                WHERE l.race_id = :race_id AND l.lap_time_ms IS NOT NULL
                ORDER BY l.lap_number, l.position
                """
            ),
            {"race_id": race_id},
        ).fetchall()
    return [dict(r._mapping) for r in result]


def _driver_baseline(laps: list[dict[str, Any]], driver: str) -> dict[str, Any]:
    driver_laps = [l for l in laps if l["abbreviation"] == driver and l["lap_time_ms"]]
    if len(driver_laps) < 3:
        return {"error": f"Not enough data for driver {driver}"}

    lap_times = [l["lap_time_ms"] for l in driver_laps]
    s1 = [l["sector1_ms"] for l in driver_laps if l["sector1_ms"]]
    s2 = [l["sector2_ms"] for l in driver_laps if l["sector2_ms"]]
    s3 = [l["sector3_ms"] for l in driver_laps if l["sector3_ms"]]
    return {
        "avg_lap_ms": mean(lap_times),
        "best_lap_ms": min(lap_times),
        "avg_s1_ms": mean(s1) if s1 else None,
        "avg_s2_ms": mean(s2) if s2 else None,
        "avg_s3_ms": mean(s3) if s3 else None,
    }


def _position_map_at_lap(laps: list[dict[str, Any]], lap: int) -> list[dict[str, Any]]:
    rows = [l for l in laps if l["lap_number"] == lap and l["position"]]
    rows.sort(key=lambda x: x["position"])
    return [{"driver": r["abbreviation"], "position": r["position"]} for r in rows]


def _compound_adjustment_ms(compound: str) -> float:
    compound = (compound or "").upper()
    if compound == "SOFT":
        return -300.0
    if compound == "MEDIUM":
        return 0.0
    if compound == "HARD":
        return 350.0
    if compound == "INTERMEDIATE":
        return 900.0
    if compound == "WET":
        return 1600.0
    return 100.0


def _run_single(base_ms: float, sim_input: SimInput, stint_age: int) -> dict[str, Any]:
    aero = _clamp(sim_input.aero_balance, -5, 5)
    engine = _clamp(sim_input.engine_mode, 0, 10)
    ers = _clamp(sim_input.ers_deploy, 0, 10)
    risk = _clamp(sim_input.risk_mode, 0, 10)
    pit_in_lap = sim_input.current_lap + _clamp(sim_input.pit_in_laps, 0, 8)

    laps_to_model = 6
    cumulative_delta = 0.0
    lap_breakdown: list[dict[str, Any]] = []
    tyre_age = max(1, stint_age)

    for i in range(1, laps_to_model + 1):
        absolute_lap = sim_input.current_lap + i
        baseline = base_ms
        fuel_burn_bonus = -16.0 * i
        tyre_deg_penalty = 42.0 * tyre_age
        traffic_penalty = 180.0 if i <= 2 else 50.0

        aero_effect = -aero * 18.0
        engine_effect = -engine * 14.0
        ers_effect = -ers * 11.0
        risk_effect = -risk * 8.0
        noise = gauss(0, 120 + (10 - risk) * 5)

        pit_event_penalty = 0.0
        if absolute_lap == pit_in_lap:
            pit_event_penalty += 21000.0 + gauss(0, 400)
            tyre_age = 1
        else:
            tyre_age += 1

        compound_effect = _compound_adjustment_ms(sim_input.target_compound)

        simulated = (
            baseline
            + fuel_burn_bonus
            + tyre_deg_penalty
            + traffic_penalty
            + pit_event_penalty
            + compound_effect
            + aero_effect
            + engine_effect
            + ers_effect
            + risk_effect
            + noise
        )
        delta = simulated - baseline
        cumulative_delta += delta
        lap_breakdown.append(
            {
                "lap": absolute_lap,
                "baseline_ms": round(baseline, 1),
                "simulated_ms": round(simulated, 1),
                "delta_ms": round(delta, 1),
            }
        )

    return {"cumulative_delta_ms": cumulative_delta, "lap_breakdown": lap_breakdown}


def run_strategy_simulation(payload: dict[str, Any]) -> dict[str, Any]:
    sim_input = SimInput(
        race_id=int(payload["race_id"]),
        driver=str(payload["driver"]).upper(),
        current_lap=int(payload["current_lap"]),
        pit_in_laps=int(payload["pit_in_laps"]),
        target_compound=str(payload["target_compound"]).upper(),
        aero_balance=int(payload["aero_balance"]),
        engine_mode=int(payload["engine_mode"]),
        ers_deploy=int(payload["ers_deploy"]),
        risk_mode=int(payload["risk_mode"]),
        iterations=_clamp(int(payload.get("iterations", 300)), 50, 2000),
    )

    laps = _fetch_race_data(sim_input.race_id)
    if not laps:
        return {"error": "No lap data found for race"}

    baseline = _driver_baseline(laps, sim_input.driver)
    if "error" in baseline:
        return baseline

    grid = _position_map_at_lap(laps, sim_input.current_lap)
    current_pos = next((p["position"] for p in grid if p["driver"] == sim_input.driver), None)
    if current_pos is None:
        current_pos = 10

    rival = next((p["driver"] for p in grid if p["position"] == max(1, current_pos - 1)), grid[0]["driver"] if grid else "VER")

    rival_base = _driver_baseline(laps, rival)
    rival_avg = float(rival_base.get("avg_lap_ms", baseline["avg_lap_ms"] + 500))
    base_ms = float(baseline["avg_lap_ms"])

    driver_laps = [l for l in laps if l["abbreviation"] == sim_input.driver and l["lap_number"] <= sim_input.current_lap]
    current_compound = (driver_laps[-1]["compound"] if driver_laps else "MEDIUM") or "MEDIUM"
    tyre_age = 1
    for idx in range(len(driver_laps) - 1, -1, -1):
        if (driver_laps[idx]["compound"] or "MEDIUM") == current_compound:
            tyre_age += 1
        else:
            break

    runs: list[float] = []
    representative_breakdown: list[dict[str, Any]] = []
    for n in range(sim_input.iterations):
        one = _run_single(base_ms, sim_input, tyre_age)
        runs.append(one["cumulative_delta_ms"])
        if n == 0:
            representative_breakdown = one["lap_breakdown"]

    avg_delta_ms = mean(runs)
    p10_ms = sorted(runs)[int(len(runs) * 0.10)]
    p90_ms = sorted(runs)[int(len(runs) * 0.90)]

    projected_gap_to_rival_ms = (base_ms - rival_avg) * 3 + avg_delta_ms
    projected_pos = max(1, current_pos - 1) if projected_gap_to_rival_ms < 0 else current_pos
    win_probability = max(2.0, min(96.0, 55.0 + ((-projected_gap_to_rival_ms) / 1000) * 18))
    undercut_success = max(5.0, min(97.0, 50.0 + ((-avg_delta_ms) / 1000) * 20))

    return {
        "driver": sim_input.driver,
        "rival": rival,
        "current_position": current_pos,
        "projected_position": projected_pos,
        "current_compound": current_compound,
        "target_compound": sim_input.target_compound,
        "pit_call_lap": sim_input.current_lap + sim_input.pit_in_laps,
        "expected_gain_ms": round(-avg_delta_ms, 1),
        "expected_gain_s": round((-avg_delta_ms) / 1000, 2),
        "projected_gap_to_rival_ms": round(projected_gap_to_rival_ms, 1),
        "confidence_interval_ms": {"p10": round(p10_ms, 1), "p90": round(p90_ms, 1)},
        "probabilities": {
            "undercut_success_pct": round(undercut_success, 1),
            "race_win_pct": round(win_probability, 1),
        },
        "model_inputs": {
            "aero_balance": sim_input.aero_balance,
            "engine_mode": sim_input.engine_mode,
            "ers_deploy": sim_input.ers_deploy,
            "risk_mode": sim_input.risk_mode,
            "iterations": sim_input.iterations,
        },
        "lap_breakdown": representative_breakdown,
    }

