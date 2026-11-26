"""Configurazione modelli DB"""

import enum
from datetime import datetime, timedelta, timezone
from decimal import Decimal

from sqlalchemy import (CheckConstraint, Column, DateTime, Enum, ForeignKey, Numeric, String, Table, Text)
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.types import TypeDecorator

from .database import Base


# ---------- Strumenti comuni ----------

def utc_now() -> datetime:
    """Data e ora attuali in UTC."""
    return datetime.now(timezone.utc)


class UTCDateTime(TypeDecorator):
    """Tipo di colonna per date e ore, sempre in UTC.

    PostgreSQL conserva il fuso orario, SQLite no: senza questo tipo una data letta
    da SQLite non avrebbe il fuso orario e non si potrebbe confrontare con utc_now().
    """
    impl = DateTime(timezone=True)
    cache_ok = True

    def process_bind_param(self, value, dialect):
        # Prima di salvare: converte la data in UTC.
        if value is not None:
            value = value.astimezone(timezone.utc)
        return value

    def process_result_value(self, value, dialect):
        # Dopo la lettura: se manca il fuso orario (succede con SQLite), aggiunge UTC.
        if value is not None and value.tzinfo is None:
            value = value.replace(tzinfo=timezone.utc)
        return value


class Ruolo(str, enum.Enum):
    OPERATORE = "operatore"
    AMMINISTRATORE = "amministratore"


class TipoAttivita(str, enum.Enum):
    VISITA_GUIDATA = "visita_guidata"
    LABORATORIO = "laboratorio"
    EVENTO = "evento"


class Lingua(str, enum.Enum):
    ITALIANO = "it"
    INGLESE = "en"


class StatoPrenotazione(str, enum.Enum):
    CONFERMATA = "confermata"
    ANNULLATA = "annullata"


def enum_column(enum_class):
    """Colonna con valori prestabiliti: testo con un vincolo CHECK, uguale in SQLite e PostgreSQL."""
    return Enum(
        enum_class,
        native_enum=False,
        create_constraint=True,
        values_callable=lambda e: [membro.value for membro in e],
    )


# ---------- Catalogo e utenti ----------

attivita_opere = Table(
    "attivita_opere",
    Base.metadata,
    Column("attivita_id", ForeignKey("attivita.id", ondelete="CASCADE"), primary_key=True),
    Column("opera_id", ForeignKey("opere.id", ondelete="CASCADE"), primary_key=True),
)


class Utente(Base):
    __tablename__ = "utenti"

    id: Mapped[int] = mapped_column(primary_key=True)
    nome: Mapped[str] = mapped_column(String(100))
    email: Mapped[str] = mapped_column(String(255), unique=True)
    password_hash: Mapped[str] = mapped_column(String(255))
    ruolo: Mapped[Ruolo] = mapped_column(enum_column(Ruolo))
    attivo: Mapped[bool] = mapped_column(default=True)
    creato_il: Mapped[datetime] = mapped_column(UTCDateTime, default=utc_now)


class Sala(Base):
    __tablename__ = "sale"

    id: Mapped[int] = mapped_column(primary_key=True)
    nome: Mapped[str] = mapped_column(String(120), unique=True)
    descrizione: Mapped[str | None] = mapped_column(Text)
    ordine: Mapped[int] = mapped_column(default=0)

    opere: Mapped[list["Opera"]] = relationship(back_populates="sala")


class Opera(Base):
    __tablename__ = "opere"

    id: Mapped[int] = mapped_column(primary_key=True)
    sala_id: Mapped[int | None] = mapped_column(ForeignKey("sale.id", ondelete="SET NULL"), index=True)
    titolo: Mapped[str] = mapped_column(String(200))
    autore: Mapped[str | None] = mapped_column(String(150))
    datazione: Mapped[str | None] = mapped_column(String(100))
    tecnica: Mapped[str | None] = mapped_column(String(200))
    provenienza: Mapped[str | None] = mapped_column(String(200))
    descrizione: Mapped[str | None] = mapped_column(Text)

    sala: Mapped[Sala | None] = relationship(back_populates="opere")
    attivita: Mapped[list["Attivita"]] = relationship(secondary=attivita_opere, back_populates="opere")
    

# ---------- Attività, prenotazioni e feedback ----------

class Attivita(Base):
    __tablename__ = "attivita"
    __table_args__ = (
        CheckConstraint("capienza > 0", name="ck_capienza_positiva"),
        CheckConstraint("posti_prenotati >= 0 AND posti_prenotati <= capienza", name="ck_posti_validi"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    titolo: Mapped[str] = mapped_column(String(200))
    tipo: Mapped[TipoAttivita] = mapped_column(enum_column(TipoAttivita), index=True)
    lingua: Mapped[Lingua] = mapped_column(enum_column(Lingua), default=Lingua.ITALIANO)
    descrizione: Mapped[str | None] = mapped_column(Text)
    destinatari: Mapped[str | None] = mapped_column(String(150))
    inizio: Mapped[datetime] = mapped_column(UTCDateTime, index=True)
    durata_minuti: Mapped[int] = mapped_column(default=60)
    capienza: Mapped[int]
    posti_prenotati: Mapped[int] = mapped_column(default=0)
    prezzo_intero: Mapped[Decimal] = mapped_column(Numeric(6, 2), default=Decimal("0"))
    prezzo_ridotto: Mapped[Decimal] = mapped_column(Numeric(6, 2), default=Decimal("0"))
    prezzo_gruppo: Mapped[Decimal | None] = mapped_column(Numeric(6, 2))
    annullata: Mapped[bool] = mapped_column(default=False)

    prenotazioni: Mapped[list["Prenotazione"]] = relationship(back_populates="attivita")
    opere: Mapped[list[Opera]] = relationship(secondary=attivita_opere, back_populates="attivita")

    @property
    def fine(self) -> datetime:
        return self.inizio + timedelta(minutes=self.durata_minuti)

    @property
    def posti_disponibili(self) -> int:
        return self.capienza - self.posti_prenotati


class Prenotazione(Base):
    __tablename__ = "prenotazioni"
    __table_args__ = (
        CheckConstraint("n_interi >= 0 AND n_ridotti >= 0 AND n_interi + n_ridotti > 0", name="ck_biglietti"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    attivita_id: Mapped[int] = mapped_column(ForeignKey("attivita.id", ondelete="RESTRICT"), index=True)
    codice: Mapped[str] = mapped_column(String(12), unique=True)
    nome: Mapped[str] = mapped_column(String(120))
    email: Mapped[str] = mapped_column(String(255))
    telefono: Mapped[str | None] = mapped_column(String(30))
    n_interi: Mapped[int] = mapped_column(default=0)
    n_ridotti: Mapped[int] = mapped_column(default=0)
    importo: Mapped[Decimal] = mapped_column(Numeric(8, 2))
    stato: Mapped[StatoPrenotazione] = mapped_column(
        enum_column(StatoPrenotazione), default=StatoPrenotazione.CONFERMATA
    )
    presente: Mapped[bool | None]
    creata_il: Mapped[datetime] = mapped_column(UTCDateTime, default=utc_now)

    attivita: Mapped[Attivita] = relationship(back_populates="prenotazioni")
    feedback: Mapped["Feedback | None"] = relationship(back_populates="prenotazione")

    @property
    def partecipanti(self) -> int:
        return self.n_interi + self.n_ridotti


class Feedback(Base):
    __tablename__ = "feedback"
    __table_args__ = (CheckConstraint("voto BETWEEN 1 AND 5", name="ck_voto"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    prenotazione_id: Mapped[int] = mapped_column(
        ForeignKey("prenotazioni.id", ondelete="CASCADE"), unique=True
    )
    voto: Mapped[int]
    commento: Mapped[str | None] = mapped_column(Text)
    creato_il: Mapped[datetime] = mapped_column(UTCDateTime, default=utc_now)

    prenotazione: Mapped[Prenotazione] = relationship(back_populates="feedback")