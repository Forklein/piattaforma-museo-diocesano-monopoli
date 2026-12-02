"""File principale dell'applicazione FastAPI - Avvio in locale con uvicorn app.main:app --reload - Documentazione delle API: http://127.0.0.1:8000/docs"""

from contextlib import asynccontextmanager

from fastapi import FastAPI

from .database import Base, engine
from .routers import auth, public, staff


@asynccontextmanager
async def lifespan(app: FastAPI):
    # All'avvio crea le tabelle che non esistono ancora.
    Base.metadata.create_all(engine)
    yield


app = FastAPI(
    title="Piattaforma digitale del Museo Diocesano di Monopoli",
    description="Prototipo didattico per il Museo Diocesano di Monopoli",
    version="1.0",
    lifespan=lifespan,
)

@app.get("/api/stato", tags=["Sistema"])
def get_stato():
    """Check se il server è attivo"""
    return {"stato": "ok"}

app.include_router(public.router)
app.include_router(auth.router)
app.include_router(staff.router)