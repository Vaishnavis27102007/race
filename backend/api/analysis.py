from fastapi import APIRouter
from analytics.race_analysis import get_race_analysis
from analytics.sector_analysis import get_sector_analysis
from analytics.strategy_analysis import get_strategy_analysis

router = APIRouter()

@router.get("/analysis/race/{race_id}")
def race_analysis(race_id: int):
    return get_race_analysis(race_id)

@router.get("/analysis/sectors/{race_id}")
def sector_analysis(race_id: int):
    return get_sector_analysis(race_id)

@router.get("/analysis/strategy/{race_id}")
def strategy_analysis(race_id: int):
    return get_strategy_analysis(race_id)
