from fastapi import APIRouter
from analytics.race_analysis import get_race_analysis


router = APIRouter()

@router.get("/analysis/race/{race_id}")
def race_analysis(race_id: int):
    return get_race_analysis(race_id)