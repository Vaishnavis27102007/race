from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from api.races import router as races_router
from api.analysis import router as analysis_router
from api.simulation import router as simulation_router

app = FastAPI(title="PitWall API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(races_router, prefix="/api")
app.include_router(analysis_router, prefix="/api")
app.include_router(simulation_router, prefix="/api")

@app.get("/")
def root():
    return {"message": "PitWall API is running"}