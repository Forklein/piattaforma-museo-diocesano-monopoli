"""Esperimento 1: prenotazioni simultanee con il metodo "ingenuo" e con l'UPDATE atomico.

Molti visitatori prenotano un posto nello stesso istante su un'attività con pochi posti.
Si confrontano due modi di gestire la prenotazione:
- ingenuo: legge i posti prenotati, controlla in Python che ci sia spazio, poi scrive il nuovo valore;
- atomico: il metodo del backend (PrenotazioneService.create), con un solo UPDATE condizionale.

Lo script usa sempre un database SQLite temporaneo, quindi non tocca né museo.db né il database online.
Si lancia dalla cartella backend con:  python -m esperimenti.concorrenza
"""

import os
import secrets
import tempfile
import threading
from datetime import timedelta
from decimal import Decimal

# Database temporaneo, impostato prima di importare l'applicazione
os.environ["DATABASE_URL"] = "sqlite:///" + os.path.join(tempfile.mkdtemp(), "esperimento.db")

from fastapi import HTTPException  # noqa: E402

from app.database import Base, SessionLocal, engine  # noqa: E402
from app.models import Attivita, Prenotazione, TipoAttivita, utc_now  # noqa: E402
from app.schemas import PrenotazioneIn  # noqa: E402
from app.services import PrenotazioneService  # noqa: E402

CAPIENZA = 10    # posti dell'attività
VISITATORI = 50  # prenotazioni simultanee, una persona ciascuna
PROVE = 10       # quante volte si ripete l'esperimento per ciascun metodo


def nuova_attivita() -> int:
    """Crea un'attività vuota tra 10 giorni e ne restituisce l'id."""
    with SessionLocal() as db:
        attivita = Attivita(titolo="Visita di prova", tipo=TipoAttivita.VISITA_GUIDATA, capienza=CAPIENZA,
                            inizio=utc_now() + timedelta(days=10), durata_minuti=60,
                            prezzo_intero=Decimal("2.00"), prezzo_ridotto=Decimal("0.50"))
        db.add(attivita)
        db.commit()
        return attivita.id


def prenota_ingenuo(attivita_id: int) -> bool:
    """Leggi, controlla, scrivi: tre passi separati, tra i quali altri visitatori possono inserirsi."""
    with SessionLocal() as db:
        attivita = db.get(Attivita, attivita_id)                  # 1. lettura
        if attivita.posti_prenotati + 1 > attivita.capienza:      # 2. controllo in Python
            return False
        attivita.posti_prenotati = attivita.posti_prenotati + 1   # 3. scrittura del valore calcolato
        db.add(Prenotazione(attivita_id=attivita_id, codice=secrets.token_hex(6), nome="Visitatore",
                            email="v@esempio.it", n_interi=1, importo=Decimal("2.00")))
        db.commit()
        return True


def prenota_atomico(attivita_id: int) -> bool:
    """Il metodo vero del backend: controllo e scrittura in un'unica istruzione UPDATE."""
    dati = PrenotazioneIn(attivita_id=attivita_id, nome="Visitatore", email="v@esempio.it",
                          n_interi=1, consenso_privacy=True)
    with SessionLocal() as db:
        try:
            PrenotazioneService(db).create(dati)
            return True
        except HTTPException:
            return False


def prova(prenota) -> tuple[int, int, int]:
    """Una prova: VISITATORI thread prenotano insieme. Restituisce accettate, contatore e prenotazioni salvate."""
    attivita_id = nuova_attivita()
    partenza = threading.Barrier(VISITATORI)  # fa partire tutti i thread nello stesso momento
    esiti = []

    def visitatore():
        partenza.wait()
        esiti.append(prenota(attivita_id))

    thread = [threading.Thread(target=visitatore) for _ in range(VISITATORI)]
    for t in thread:
        t.start()
    for t in thread:
        t.join()

    with SessionLocal() as db:
        contatore = db.get(Attivita, attivita_id).posti_prenotati
        salvate = db.query(Prenotazione).filter_by(attivita_id=attivita_id).count()
    return esiti.count(True), contatore, salvate


def main() -> None:
    Base.metadata.create_all(engine)
    print(f"Attività con {CAPIENZA} posti, {VISITATORI} prenotazioni simultanee da 1 posto,"
          f" {PROVE} prove per metodo\n")
    print(f"{'Prova':>5} | {'Ingenuo: accettate':>18} {'contatore':>9} | {'Atomico: accettate':>18} {'contatore':>9}")
    print("-" * 70)
    totali = {"ingenuo": [], "atomico": []}
    for n in range(1, PROVE + 1):
        ingenuo = prova(prenota_ingenuo)
        atomico = prova(prenota_atomico)
        totali["ingenuo"].append(ingenuo)
        totali["atomico"].append(atomico)
        print(f"{n:>5} | {ingenuo[0]:>18} {ingenuo[1]:>9} | {atomico[0]:>18} {atomico[1]:>9}")

    print("\nRiepilogo")
    for metodo, risultati in totali.items():
        overbooking = [r[2] - CAPIENZA for r in risultati if r[2] > CAPIENZA]
        incoerenti = sum(1 for r in risultati if r[1] != r[2])
        print(f"- {metodo}: overbooking in {len(overbooking)} prove su {PROVE}"
              f" (massimo {max(overbooking, default=0)} posti in eccesso);"
              f" contatore diverso dalle prenotazioni salvate in {incoerenti} prove")


if __name__ == "__main__":
    main()