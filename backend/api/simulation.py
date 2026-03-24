from fastapi import APIRouter
from pydantic import BaseModel, Field

from simulation.engine import run_strategy_simulation

router = APIRouter()


class SimulationRequest(BaseModel):
    driver: str = Field(..., min_length=2, max_length=3)
    current_lap: int = Field(..., ge=1, le=80)
    pit_in_laps: int = Field(0, ge=0, le=8)
    target_compound: str = Field("MEDIUM")
    aero_balance: int = Field(0, ge=-5, le=5)
    engine_mode: int = Field(5, ge=0, le=10)
    ers_deploy: int = Field(5, ge=0, le=10)
    risk_mode: int = Field(5, ge=0, le=10)
    iterations: int = Field(300, ge=50, le=2000)


@router.post("/simulation/race/{race_id}/run")
def run_simulation(race_id: int, req: SimulationRequest):
    payload = req.model_dump()
    payload["race_id"] = race_id
    return run_strategy_simulation(payload)

