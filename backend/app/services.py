"""Servizi per la gestione del Museo"""

import secrets
from collections import defaultdict
from datetime import datetime, timedelta
from decimal import Decimal

from fastapi import HTTPException
from sqlalchemy import and_, case, func, select, update
from sqlalchemy.orm import Session, selectinload

from . import config, schemas
from .models import Attivita, Feedback, Opera, Prenotazione, StatoPrenotazione, Utente, utc_now
from .security import hash_password, verify_password

# Caratteri dei codici di prenotazione
CARATTERI_CODICE = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"


class BaseService:
    def __init__(self, db: Session):
        self.db = db


# ---------- Catalogo e attività ----------

class CatalogoService(BaseService):
    def get_all(self) -> list[Opera]:
        query = select(Opera).options(selectinload(Opera.sala)).order_by(Opera.sala_id, Opera.titolo)
        return list(self.db.scalars(query))


class AttivitaService(BaseService):
    def get_all(self, dal=None, al=None, tipo=None, lingua=None,
                solo_disponibili=False, includi_annullate=False) -> list[Attivita]:
        query = select(Attivita).order_by(Attivita.inizio)
        if dal is not None:
            query = query.where(Attivita.inizio >= dal)
        if al is not None:
            query = query.where(Attivita.inizio <= al)
        if tipo is not None:
            query = query.where(Attivita.tipo == tipo)
        if lingua is not None:
            query = query.where(Attivita.lingua == lingua)
        if solo_disponibili:
            query = query.where(Attivita.posti_prenotati < Attivita.capienza)
        if not includi_annullate:
            query = query.where(Attivita.annullata.is_(False))
        return list(self.db.scalars(query))

    def get(self, attivita_id: int) -> Attivita:
        attivita = self.db.get(Attivita, attivita_id, options=[selectinload(Attivita.opere)])
        if attivita is None:
            raise HTTPException(status_code=404, detail="Attività non trovata")
        return attivita

    def _get_opere(self, ids: list[int]) -> list[Opera]:
        opere = list(self.db.scalars(select(Opera).where(Opera.id.in_(ids))))
        if len(opere) != len(set(ids)):
            raise HTTPException(status_code=404, detail="Una o più opere indicate non esistono")
        return opere

    def create(self, dati: schemas.AttivitaIn) -> Attivita:
        valori = dati.model_dump(exclude={"opere_ids"})
        attivita = Attivita(**valori, opere=self._get_opere(dati.opere_ids))
        self.db.add(attivita)
        self.db.commit()
        return self.get(attivita.id)

    def update(self, attivita_id: int, dati: schemas.AttivitaModifica) -> Attivita:
        attivita = self.get(attivita_id)
        valori = dati.model_dump(exclude_unset=True, exclude={"opere_ids"})
        if "capienza" in valori and valori["capienza"] < attivita.posti_prenotati:
            raise HTTPException(
                status_code=409,
                detail=f"La capienza non può scendere sotto i {attivita.posti_prenotati} posti già prenotati",
            )
        for campo, valore in valori.items():
            setattr(attivita, campo, valore)
        if dati.opere_ids is not None:
            attivita.opere = self._get_opere(dati.opere_ids)
        self.db.commit()
        return self.get(attivita_id)

    def get_partecipanti(self, attivita_id: int) -> list[Prenotazione]:
        self.get(attivita_id)  # risponde 404 se l'attività non esiste
        query = (select(Prenotazione).where(Prenotazione.attivita_id == attivita_id)
                 .order_by(Prenotazione.nome))
        return list(self.db.scalars(query))


# ---------- Prenotazioni ----------

class PrenotazioneService(BaseService):
    @staticmethod
    def calculate_importo(attivita: Attivita, n_interi: int, n_ridotti: int) -> Decimal:
        """Tariffe del museo: oltre la soglia di gruppo, gli interi pagano la tariffa di gruppo."""
        prezzo_intero = attivita.prezzo_intero
        if attivita.prezzo_gruppo is not None and n_interi + n_ridotti > config.SOGLIA_GRUPPO:
            prezzo_intero = min(prezzo_intero, attivita.prezzo_gruppo)
        return prezzo_intero * n_interi + attivita.prezzo_ridotto * n_ridotti

    def _new_codice(self) -> str:
        while True:
            codice = "".join(secrets.choice(CARATTERI_CODICE) for _ in range(8))
            gia_usato = self.db.scalar(select(Prenotazione.id).where(Prenotazione.codice == codice))
            if gia_usato is None:
                return codice

    def create(self, dati: schemas.PrenotazioneIn) -> Prenotazione:
        posti = dati.n_interi + dati.n_ridotti
        if posti > config.MAX_BIGLIETTI:
            raise HTTPException(
                status_code=409,
                detail=f"Per più di {config.MAX_BIGLIETTI} persone contattare direttamente il museo",
            )
        limite_preavviso = utc_now() + timedelta(days=config.GIORNI_PREAVVISO)

        # Passo 1: occupazione atomica dei posti.
        # Un'unica istruzione UPDATE controlla tutte le condizioni e aumenta il contatore.
        # Il database la esegue come un'operazione indivisibile: se due visitatori chiedono
        # l'ultimo posto nello stesso istante, la condizione è vera per uno solo dei due.
        risultato = self.db.execute(
            update(Attivita)
            .where(
                Attivita.id == dati.attivita_id,
                Attivita.annullata.is_(False),
                Attivita.inizio >= limite_preavviso,
                Attivita.posti_prenotati + posti <= Attivita.capienza,
            )
            .values(posti_prenotati=Attivita.posti_prenotati + posti)
        )
        if risultato.rowcount != 1:
            self.db.rollback()
            self._explain_rejection(dati.attivita_id, posti, limite_preavviso)

        # Passo 2: registrazione della prenotazione, nella stessa transazione del passo 1.
        attivita = self.db.get(Attivita, dati.attivita_id, populate_existing=True)
        prenotazione = Prenotazione(
            attivita=attivita,
            codice=self._new_codice(),
            nome=dati.nome.strip(),
            email=str(dati.email).lower(),
            telefono=dati.telefono,
            n_interi=dati.n_interi,
            n_ridotti=dati.n_ridotti,
            importo=self.calculate_importo(attivita, dati.n_interi, dati.n_ridotti),
        )
        self.db.add(prenotazione)
        self.db.commit()
        return prenotazione

    def _explain_rejection(self, attivita_id: int, posti: int, limite_preavviso: datetime):
        """Se l'aggiornamento non è riuscito, trova quale condizione non era rispettata."""
        attivita = self.db.get(Attivita, attivita_id)
        if attivita is None:
            raise HTTPException(status_code=404, detail="Attività non trovata")
        if attivita.annullata:
            raise HTTPException(status_code=409, detail="L'attività è stata annullata")
        if attivita.inizio < limite_preavviso:
            raise HTTPException(
                status_code=422,
                detail=f"Le prenotazioni si chiudono {config.GIORNI_PREAVVISO} giorni prima dell'attività",
            )
        disponibili = attivita.posti_disponibili
        messaggio = "Posti esauriti" if disponibili == 0 else f"Sono disponibili solo {disponibili} posti"
        raise HTTPException(status_code=409, detail=messaggio)

    def get_by_codice(self, codice: str) -> Prenotazione:
        query = (select(Prenotazione)
                 .where(Prenotazione.codice == codice.strip().upper())
                 .options(selectinload(Prenotazione.attivita), selectinload(Prenotazione.feedback)))
        prenotazione = self.db.scalar(query)
        if prenotazione is None:
            raise HTTPException(status_code=404, detail="Prenotazione non trovata: controllare il codice")
        return prenotazione

    def cancel(self, codice: str) -> Prenotazione:
        prenotazione = self.get_by_codice(codice)
        if prenotazione.attivita.inizio <= utc_now():
            raise HTTPException(status_code=409, detail="Non è possibile annullare dopo l'inizio dell'attività")
        # Anche qui un aggiornamento condizionale: se due richieste annullano insieme
        # la stessa prenotazione, solo una cambia lo stato e restituisce i posti.
        risultato = self.db.execute(
            update(Prenotazione)
            .where(Prenotazione.id == prenotazione.id, Prenotazione.stato == StatoPrenotazione.CONFERMATA)
            .values(stato=StatoPrenotazione.ANNULLATA)
        )
        if risultato.rowcount != 1:
            self.db.rollback()
            raise HTTPException(status_code=409, detail="La prenotazione è già stata annullata")
        self.db.execute(
            update(Attivita)
            .where(Attivita.id == prenotazione.attivita_id)
            .values(posti_prenotati=Attivita.posti_prenotati - prenotazione.partecipanti)
        )
        self.db.commit()
        return self.get_by_codice(codice)

    def set_presenza(self, prenotazione_id: int, presente: bool) -> Prenotazione:
        prenotazione = self.db.get(Prenotazione, prenotazione_id)
        if prenotazione is None:
            raise HTTPException(status_code=404, detail="Prenotazione non trovata")
        if prenotazione.stato != StatoPrenotazione.CONFERMATA:
            raise HTTPException(status_code=409, detail="La prenotazione è annullata")
        prenotazione.presente = presente
        self.db.commit()
        return prenotazione
    
# ---------- Feedback e utenti ----------

class FeedbackService(BaseService):
    def submit(self, dati: schemas.FeedbackIn) -> Feedback:
        prenotazione = PrenotazioneService(self.db).get_by_codice(dati.codice)
        if prenotazione.stato != StatoPrenotazione.CONFERMATA:
            raise HTTPException(status_code=409, detail="La prenotazione è stata annullata")
        if prenotazione.attivita.fine > utc_now():
            raise HTTPException(status_code=409, detail="Il feedback si può inviare al termine dell'attività")
        if prenotazione.presente is False:
            raise HTTPException(status_code=409, detail="Risulta un'assenza registrata per questa prenotazione")
        if prenotazione.feedback is not None:
            raise HTTPException(status_code=409, detail="Il feedback per questa prenotazione è già stato inviato")
        commento = dati.commento.strip() if dati.commento else None
        feedback = Feedback(prenotazione=prenotazione, voto=dati.voto, commento=commento or None)
        self.db.add(feedback)
        self.db.commit()
        return feedback


class UtenteService(BaseService):
    def authenticate(self, email: str, password: str) -> Utente:
        utente = self.db.scalar(select(Utente).where(Utente.email == email.lower()))
        # Stesso messaggio per email inesistente e password sbagliata: non rivela quali account esistono.
        if utente is None or not utente.attivo or not verify_password(password, utente.password_hash):
            raise HTTPException(status_code=401, detail="Email o password non corretti")
        return utente

    def get_all(self) -> list[Utente]:
        return list(self.db.scalars(select(Utente).order_by(Utente.nome)))

    def create(self, dati: schemas.UtenteIn) -> Utente:
        email = str(dati.email).lower()
        if self.db.scalar(select(Utente.id).where(Utente.email == email)) is not None:
            raise HTTPException(status_code=409, detail="Esiste già un utente con questa email")
        utente = Utente(nome=dati.nome, email=email, password_hash=hash_password(dati.password), ruolo=dati.ruolo)
        self.db.add(utente)
        self.db.commit()
        return utente
    
    def set_attivo(self, utente_id: int, attivo: bool, richiedente: Utente) -> Utente:
        # Disattivare il proprio account potrebbe lasciare il museo senza amministratori
        if utente_id == richiedente.id:
            raise HTTPException(status_code=409, detail="Non è possibile disattivare il proprio account")
        utente = self.db.get(Utente, utente_id)
        if utente is None:
            raise HTTPException(status_code=404, detail="Utente non trovato")
        utente.attivo = attivo
        self.db.commit()
        return utente
    
    
# ---------- Dashboard ----------

class DashboardService(BaseService):
    """Indicatori sulle attività concluse in un periodo, calcolati dal database con SQL."""

    @staticmethod
    def _ratio(numeratore, denominatore) -> float | None:
        if not denominatore:
            return None
        return round(float(numeratore) / float(denominatore), 4)

    def calculate(self, dal: datetime, al: datetime) -> schemas.DashboardOut:
        fine_periodo = min(al, utc_now())  # contano solo le attività già svolte
        nel_periodo = and_(Attivita.annullata.is_(False), Attivita.inizio >= dal, Attivita.inizio <= fine_periodo)
        confermata = Prenotazione.stato == StatoPrenotazione.CONFERMATA
        persone = Prenotazione.n_interi + Prenotazione.n_ridotti

        n_attivita, posti, capienza = self.db.execute(
            select(func.count(Attivita.id),
                   func.coalesce(func.sum(Attivita.posti_prenotati), 0),
                   func.coalesce(func.sum(Attivita.capienza), 0))
            .where(nel_periodo)
        ).one()

        prenotazioni, partecipanti, incasso, assenti, registrati = self.db.execute(
            select(func.count(Prenotazione.id),
                   func.coalesce(func.sum(persone), 0),
                   func.coalesce(func.sum(Prenotazione.importo), 0),
                   func.coalesce(func.sum(case((Prenotazione.presente.is_(False), persone), else_=0)), 0),
                   func.coalesce(func.sum(case((Prenotazione.presente.is_not(None), persone), else_=0)), 0))
            .join(Attivita).where(nel_periodo, confermata)
        ).one()

        voto_medio, n_feedback = self.db.execute(
            select(func.avg(Feedback.voto), func.count(Feedback.id))
            .join(Prenotazione).join(Attivita).where(nel_periodo)
        ).one()

        return schemas.DashboardOut(
            dal=dal,
            al=al,
            attivita_svolte=n_attivita,
            prenotazioni=prenotazioni,
            partecipanti=partecipanti,
            incasso=incasso,
            tasso_riempimento=self._ratio(posti, capienza),
            tasso_assenze=self._ratio(assenti, registrati),
            voto_medio=round(float(voto_medio), 2) if voto_medio is not None else None,
            numero_feedback=n_feedback,
            per_tipo=self._by_group(Attivita.tipo, nel_periodo),
            per_lingua=self._by_group(Attivita.lingua, nel_periodo),
            andamento=self._weekly_trend(nel_periodo),
            ultimi_commenti=self._latest_commenti(nel_periodo),
        )

    def _by_group(self, colonna, nel_periodo) -> list[schemas.IndicatoriGruppo]:
        righe = self.db.execute(
            select(colonna, func.count(Attivita.id), func.sum(Attivita.posti_prenotati), func.sum(Attivita.capienza))
            .where(nel_periodo).group_by(colonna)
        ).all()
        voti = dict(self.db.execute(
            select(colonna, func.avg(Feedback.voto)).select_from(Feedback)
            .join(Prenotazione).join(Attivita).where(nel_periodo).group_by(colonna)
        ).all())
        risultato = []
        for gruppo, n_attivita, posti, capienza in righe:
            voto = voti.get(gruppo)
            risultato.append(schemas.IndicatoriGruppo(
                gruppo=gruppo.value,
                attivita=n_attivita,
                partecipanti=posti,
                tasso_riempimento=self._ratio(posti, capienza),
                voto_medio=round(float(voto), 2) if voto is not None else None,
            ))
        return risultato

    def _weekly_trend(self, nel_periodo) -> list[schemas.AndamentoSettimana]:
        # Il raggruppamento per settimana è fatto in Python, perché le funzioni SQL
        # sulle date sono diverse in SQLite e PostgreSQL.
        righe = self.db.execute(
            select(Attivita.inizio, Prenotazione.n_interi + Prenotazione.n_ridotti)
            .join(Attivita).where(nel_periodo, Prenotazione.stato == StatoPrenotazione.CONFERMATA)
        ).all()
        settimane = defaultdict(lambda: [0, 0])
        for inizio, persone in righe:
            lunedi = (inizio - timedelta(days=inizio.weekday())).date().isoformat()
            settimane[lunedi][0] += 1
            settimane[lunedi][1] += persone
        return [schemas.AndamentoSettimana(settimana=s, prenotazioni=v[0], partecipanti=v[1])
                for s, v in sorted(settimane.items())]

    def _latest_commenti(self, nel_periodo, quanti: int = 5) -> list[schemas.CommentoOut]:
        righe = self.db.execute(
            select(Feedback.voto, Feedback.commento, Feedback.creato_il,
                   Attivita.titolo.label("attivita"), Attivita.inizio.label("data_attivita"))
            .select_from(Feedback).join(Prenotazione).join(Attivita)
            .where(nel_periodo, Feedback.commento.is_not(None))
            .order_by(Feedback.creato_il.desc()).limit(quanti)
        )
        return [schemas.CommentoOut(**riga._mapping) for riga in righe]