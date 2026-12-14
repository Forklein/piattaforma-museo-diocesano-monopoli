"""Schemi delle API: validazione dei dati in ingresso e forma delle risposte"""

from datetime import datetime
from decimal import Decimal

# Libreria che FastAPI usa per validare i dati
from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator, model_validator

from .models import Lingua, Ruolo, StatoPrenotazione, TipoAttivita


class SchemaOut(BaseModel):
    """Base degli schemi di risposta: si possono costruire direttamente dai modelli del database."""

    model_config = ConfigDict(from_attributes=True)


# ---------- Catalogo ----------

class SalaOut(SchemaOut):
    id: int
    nome: str


class OperaBreve(SchemaOut):
    id: int
    titolo: str
    autore: str | None
    datazione: str | None


class OperaOut(OperaBreve):
    tecnica: str | None
    provenienza: str | None
    descrizione: str | None
    sala: SalaOut | None


# ---------- Attività ----------

class AttivitaOut(SchemaOut):
    id: int
    titolo: str
    tipo: TipoAttivita
    lingua: Lingua
    descrizione: str | None
    destinatari: str | None
    inizio: datetime
    durata_minuti: int
    capienza: int
    posti_disponibili: int
    prezzo_intero: Decimal
    prezzo_ridotto: Decimal
    prezzo_gruppo: Decimal | None
    annullata: bool


class AttivitaDettaglio(AttivitaOut):
    opere: list[OperaBreve]


class AttivitaIn(BaseModel):
    titolo: str = Field(min_length=3, max_length=200)
    tipo: TipoAttivita
    lingua: Lingua = Lingua.ITALIANO
    descrizione: str | None = None
    destinatari: str | None = Field(default=None, max_length=150)
    inizio: datetime
    durata_minuti: int = Field(default=60, ge=15, le=480)
    capienza: int = Field(gt=0, le=500)
    prezzo_intero: Decimal = Field(default=Decimal("0"), ge=0, max_digits=6, decimal_places=2)
    prezzo_ridotto: Decimal = Field(default=Decimal("0"), ge=0, max_digits=6, decimal_places=2)
    prezzo_gruppo: Decimal | None = Field(default=None, ge=0, max_digits=6, decimal_places=2)
    opere_ids: list[int] = []

    @field_validator("inizio")
    @classmethod
    def check_timezone(cls, valore: datetime) -> datetime:
        if valore.tzinfo is None:
            raise ValueError("indicare il fuso orario, per esempio 2026-12-05T11:00:00+01:00")
        return valore


class AttivitaModifica(BaseModel):
    """Tutti i campi sono facoltativi: si inviano solo quelli da cambiare."""

    titolo: str | None = Field(default=None, min_length=3, max_length=200)
    descrizione: str | None = None
    destinatari: str | None = Field(default=None, max_length=150)
    inizio: datetime | None = None
    durata_minuti: int | None = Field(default=None, ge=15, le=480)
    capienza: int | None = Field(default=None, gt=0, le=500)
    annullata: bool | None = None
    opere_ids: list[int] | None = None
    
    
# ---------- Prenotazioni e feedback ----------

class PrenotazioneIn(BaseModel):
    attivita_id: int
    nome: str = Field(min_length=2, max_length=120)
    email: EmailStr
    telefono: str | None = Field(default=None, max_length=30, pattern=r"^[0-9 +()./-]*$")
    n_interi: int = Field(default=1, ge=0)
    n_ridotti: int = Field(default=0, ge=0)
    consenso_privacy: bool

    @model_validator(mode="after")
    def check_tickets_and_consent(self):
        if self.n_interi + self.n_ridotti < 1:
            raise ValueError("indicare almeno un biglietto")
        if not self.consenso_privacy:
            raise ValueError("è necessario accettare l'informativa sul trattamento dei dati")
        return self


class FeedbackIn(BaseModel):
    codice: str = Field(min_length=6, max_length=12)
    voto: int = Field(ge=1, le=5)
    commento: str | None = Field(default=None, max_length=1000)


class FeedbackOut(SchemaOut):
    voto: int
    commento: str | None
    creato_il: datetime


class PrenotazioneOut(SchemaOut):
    """Ciò che vede il visitatore con il suo codice: niente email né telefono."""

    codice: str
    nome: str
    n_interi: int
    n_ridotti: int
    importo: Decimal
    stato: StatoPrenotazione
    creata_il: datetime
    attivita: AttivitaOut
    feedback: FeedbackOut | None


class PartecipanteOut(SchemaOut):
    """Una riga dell'elenco dei partecipanti, visto dagli operatori."""

    id: int
    codice: str
    nome: str
    email: str
    telefono: str | None
    n_interi: int
    n_ridotti: int
    importo: Decimal
    stato: StatoPrenotazione
    presente: bool | None


class PresenzaIn(BaseModel):
    presente: bool
    

# ---------- Login e utenti ----------

class LoginIn(BaseModel):
    email: EmailStr
    password: str


class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"
    nome: str
    ruolo: Ruolo


class UtenteIn(BaseModel):
    nome: str = Field(min_length=2, max_length=100)
    email: EmailStr
    password: str = Field(min_length=10, max_length=128)
    ruolo: Ruolo
    
class UtenteStato(BaseModel):
    attivo: bool

class UtenteOut(SchemaOut):
    id: int
    nome: str
    email: str
    ruolo: Ruolo
    attivo: bool
    
# ---------- Dashboard ----------

class IndicatoriGruppo(BaseModel):
    """Indicatori di un gruppo di attività: per esempio tutte le visite guidate."""

    gruppo: str
    attivita: int
    partecipanti: int
    tasso_riempimento: float | None
    voto_medio: float | None


class AndamentoSettimana(BaseModel):
    settimana: str
    prenotazioni: int
    partecipanti: int
    

class CommentoOut(BaseModel):
    voto: int
    commento: str
    creato_il: datetime
    attivita: str
    data_attivita: datetime


class DashboardOut(BaseModel):
    dal: datetime
    al: datetime
    attivita_svolte: int
    prenotazioni: int
    partecipanti: int
    incasso: Decimal
    tasso_riempimento: float | None
    tasso_assenze: float | None
    voto_medio: float | None
    numero_feedback: int
    per_tipo: list[IndicatoriGruppo]
    per_lingua: list[IndicatoriGruppo]
    andamento: list[AndamentoSettimana]
    ultimi_commenti: list[CommentoOut]