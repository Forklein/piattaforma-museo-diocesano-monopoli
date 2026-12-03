"""Preparazione comune a tutti i test"""

import os
import tempfile
from datetime import timedelta
from decimal import Decimal

# I test usano un database temporaneo, così museo.db non viene mai toccato.
# Questa riga deve stare prima degli import dell'applicazione, che legge il DATABASE_URL all'avvio.
os.environ["DATABASE_URL"] = "sqlite:///" + os.path.join(tempfile.mkdtemp(), "test.db")

import pytest
from fastapi.testclient import TestClient

from app.database import Base, SessionLocal, engine
from app.main import app
from app.models import Attivita, Prenotazione, TipoAttivita, Utente, utc_now
from app.security import hash_password


@pytest.fixture(autouse=True)
def database_vuoto():
    """Eseguita automaticamente prima di ogni test: svuota e ricrea il database."""
    Base.metadata.drop_all(engine)
    Base.metadata.create_all(engine)


@pytest.fixture
def client():
    """Manda richieste HTTP all'applicazione senza avviare il server."""
    with TestClient(app) as c:
        yield c


@pytest.fixture
def crea_attivita():
    """Crea un'attività tra `giorni` giorni (negativo = nel passato), con 10 posti se non indicato."""
    def _crea(giorni=5, capienza=10, titolo="Visita di prova", **altri_campi):
        attivita = Attivita(titolo=titolo, tipo=TipoAttivita.VISITA_GUIDATA,
                            inizio=utc_now() + timedelta(days=giorni), capienza=capienza,
                            prezzo_intero=Decimal("2.00"), prezzo_ridotto=Decimal("0.50"),
                            prezzo_gruppo=Decimal("1.00"), **altri_campi)
        with SessionLocal() as db:
            db.add(attivita)
            db.commit()
        return attivita
    return _crea


@pytest.fixture
def prenotazione_passata(crea_attivita):
    """Prenotazione di 2 persone, codice PASSATA1, per un'attività conclusa 3 giorni fa."""
    attivita = crea_attivita(giorni=-3, posti_prenotati=2)
    prenotazione = Prenotazione(attivita_id=attivita.id, codice="PASSATA1", nome="Visitatore",
                                email="v@esempio.it", n_interi=2, importo=Decimal("4.00"))
    with SessionLocal() as db:
        db.add(prenotazione)
        db.commit()
    return prenotazione


@pytest.fixture
def login(client):
    """Crea un utente con il ruolo indicato, fa il login e restituisce l'intestazione con il token."""
    def _login(ruolo):
        email = f"{ruolo.value}@esempio.it"
        with SessionLocal() as db:
            db.add(Utente(nome=ruolo.value, email=email, password_hash=hash_password("Password-di-prova"),
                          ruolo=ruolo))
            db.commit()
        risposta = client.post("/api/auth/login", json={"email": email, "password": "Password-di-prova"})
        return {"Authorization": "Bearer " + risposta.json()["access_token"]}
    return _login