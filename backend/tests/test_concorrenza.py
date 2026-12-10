"""Test delle prenotazioni simultanee

Venti visitatori prenotano nello stesso istante un'attività con 5 posti: ognuno è un thread
con una propria sessione del database, come succederebbe con richieste HTTP contemporanee.
Devono riuscire esattamente 5 prenotazioni, senza nessun posto in più.

"""

import threading

from fastapi import HTTPException

from app.database import SessionLocal
from app.models import Attivita
from app.schemas import PrenotazioneIn
from app.services import PrenotazioneService


def test_nessun_overbooking(crea_attivita):
    attivita = crea_attivita(capienza=5)
    partenza = threading.Barrier(20)  # fa partire i 20 thread nello stesso momento
    esiti = []

    def visitatore():
        dati = PrenotazioneIn(attivita_id=attivita.id, nome="Visitatore", email="v@esempio.it",
                              n_interi=1, consenso_privacy=True)
        with SessionLocal() as db:
            partenza.wait()
            try:
                PrenotazioneService(db).create(dati)
                esiti.append("riuscita")
            except HTTPException:
                esiti.append("rifiutata")

    thread = [threading.Thread(target=visitatore) for _ in range(20)]
    for t in thread:
        t.start()
    for t in thread:
        t.join()

    assert esiti.count("riuscita") == 5
    assert esiti.count("rifiutata") == 15
    with SessionLocal() as db:
        assert db.get(Attivita, attivita.id).posti_prenotati == 5