""" Seeder per il database del backend: Il nome del museo, le sale nominate e le opere sono reali (fonti: monopolitourism.com,
cultura.gov.it). La collocazione di alcune opere, le attività, le prenotazioni, i visitatori
e i feedback sono tutti dati simulati."""

from datetime import datetime, time, timedelta
from decimal import Decimal
from zoneinfo import ZoneInfo

from app.database import Base, SessionLocal, engine
from app.models import (
    Attivita, Feedback, Lingua, Opera, Prenotazione, Ruolo, Sala, TipoAttivita, Utente, utc_now,
)
from app.security import hash_password

ROMA = ZoneInfo("Europe/Rome")

# Credenziali di prova
UTENTI_DEMO = [
    ("Amministratore", "admin@museo.it", "Amministratore2026", Ruolo.AMMINISTRATORE),
    ("Operatore", "operatore@museo.it", "Operatore2026", Ruolo.OPERATORE),
]

# Sale con descrizione
SALE = [
    ("Sala delle icone", "Icone, dipinti e sculture."),
    ("Sala dei Veneti", "Dipinti di ambito veneto."),
    ("Sala della suppellettile liturgica", "Argenti e oggetti per la liturgia."),
    ("Sala IV", "Denominazione simulata."),
    ("Sala V", "Denominazione simulata."),
    ("Sala VI", "Denominazione simulata."),
]

# Opere con titolo, autore, datazione, tecnica, provenienza, descrizione e sala di collocazione (indice nella lista SALE)
OPERE = [
    ("San Girolamo nello studio e donatore", "Lazzaro Bastiani (attribuito)", "1470-1474 circa", "Tempera su tavola",
     None, "Il santo è raffigurato nel suo studio insieme al donatore che commissionò l'opera.", 1),
    ("Madonna con Gesù Bambino benedicente", "Ignazio Montella", "XVIII secolo", "Olio su tela",
     "Chiesa di San Pietro, Monopoli", "Dipinto devozionale proveniente da una chiesa cittadina.", 0),
    ("Stauroteca", "Bottega italo-bizantina", "Fine X - inizio XI secolo", "Argento dorato e smalti cloisonnés", None,
     "Reliquiario della Croce con Cristo crocifisso tra la Madonna e i santi Giovanni, Pietro e Paolo.", 2),
    ("Trittico ligneo", "Campsa", "1500", "Legno", None, "Trittico in legno composto da tre pannelli.", 3),
    ("Miniature", "Reginaldo de Pirano", None, "Miniatura su pergamena", None,
     "Manoscritti decorati con miniature.", 4),
    ("Portulano", None, None, "Carta nautica", None,
     "Carta per la navigazione costiera, testimonianza della vocazione marinara della città.", 5),
]

# Feedback
COMMENTI = [
    "Guida molto preparata, visita interessante.",
    "Bellissima esperienza, la stauroteca è straordinaria.",
    "Ottimo laboratorio, i ragazzi si sono divertiti.",
    "Interessante, ma la visita era un po' lunga.",
    "Very informative tour, highly recommended.",
    "Peccato non poter fotografare alcune opere.",
    "Personale gentile e disponibile.",
    "Great guide, beautiful collection.",
    "Prenotazione semplice, tutto puntuale.",
    "Sale un po' calde nel pomeriggio.",
]

# Nomi di visitatori simulati, italiani e stranieri, per generare prenotazioni e feedback
NOMI = [
    "Maria Rossi", "Giovanni Bianchi", "Anna Lorusso", "Francesco Colucci", "Lucia Pinto", "Paolo Leone",
    "Sara Laera", "Michele Caramia", "Giulia Indiveri", "Antonio Muolo", "Emma Taylor", "John Smith",
    "Claire Martin", "Hans Muller", "Rosa Narracci", "Vito Sgobba", "Elena Dibello", "Luca Palmisano",
]

# Attività tipo: (titolo, tipo, lingua, durata, capienza, prezzo intero, prezzo ridotto, opere illustrate)
# Le opere illustrate sono indicate con la loro posizione nella lista OPERE.
VISITA_IT = ("Visita guidata: i tesori del Museo Diocesano", TipoAttivita.VISITA_GUIDATA, Lingua.ITALIANO,
             60, 25, "2.00", "0.50", [0, 1, 2])
VISITA_EN = ("Guided tour: the treasures of the Diocesan Museum", TipoAttivita.VISITA_GUIDATA, Lingua.INGLESE,
             60, 20, "2.00", "0.50", [0, 1, 2, 5])
LABORATORIO = ("Laboratorio: impara l'arte al museo", TipoAttivita.LABORATORIO, Lingua.ITALIANO,
               90, 15, "3.00", "3.00", [1, 3])

# Calendario: (giorni da oggi, ora, attività tipo, posti prenotati, voti dei feedback)
# I giorni negativi sono nel passato. Le attività future non hanno ancora feedback.
CALENDARIO = [
    (-28, "11:00", VISITA_IT, 22, [5, 4, 5, 4]),
    (-27, "17:30", LABORATORIO, 14, [5, 5, 4]),
    (-21, "11:00", VISITA_IT, 18, [4, 3, 5]),
    (-20, "17:30", VISITA_EN, 12, [5, 4]),
    (-14, "11:00", VISITA_IT, 25, [5, 4, 4, 5]),
    (-13, "17:30", LABORATORIO, 10, [4, 5]),
    (-7, "11:00", VISITA_IT, 20, [3, 4, 5]),
    (-6, "17:30", VISITA_EN, 16, [5, 5]),
    (3, "11:00", VISITA_IT, 9, []),
    (4, "17:30", LABORATORIO, 15, []),   # al completo: per mostrare il caso "Posti esauriti"
    (10, "11:00", VISITA_IT, 4, []),
    (11, "17:30", VISITA_EN, 6, []),
    (17, "11:00", VISITA_IT, 0, []),
    (18, "17:30", LABORATORIO, 3, []),
]


# ---------- Generazione ----------

def main() -> None:
    Base.metadata.drop_all(engine)
    Base.metadata.create_all(engine)
    with SessionLocal() as db:
        for nome, email, password, ruolo in UTENTI_DEMO:
            db.add(Utente(nome=nome, email=email, password_hash=hash_password(password), ruolo=ruolo))

        sale = [Sala(nome=nome, descrizione=descrizione, ordine=i + 1) for i, (nome, descrizione) in enumerate(SALE)]
        opere = [Opera(titolo=t, autore=a, datazione=d, tecnica=tc, provenienza=p, descrizione=ds, sala=sale[s])
                 for t, a, d, tc, p, ds, s in OPERE]
        db.add_all(sale + opere)

        oggi = utc_now().astimezone(ROMA).date()
        numero = 0  # numera le prenotazioni, per creare codici, nomi e commenti diversi
        for giorni, ora, attivita_tipo, posti, voti in CALENDARIO:
            titolo, tipo, lingua, durata, capienza, intero, ridotto, posizioni_opere = attivita_tipo
            ore, minuti = map(int, ora.split(":"))
            attivita = Attivita(
                titolo=titolo, tipo=tipo, lingua=lingua, durata_minuti=durata, capienza=capienza,
                inizio=datetime.combine(oggi + timedelta(days=giorni), time(ore, minuti), tzinfo=ROMA),
                prezzo_intero=Decimal(intero), prezzo_ridotto=Decimal(ridotto), posti_prenotati=posti,
                opere=[opere[i] for i in posizioni_opere],
            )
            passata = giorni < 0

            # I posti prenotati vengono divisi in prenotazioni da 2 persone (l'ultima da 1 se sono dispari).
            n_prenotazioni = (posti + 1) // 2
            for i in range(n_prenotazioni):
                persone = min(2, posti - 2 * i)
                nome = NOMI[numero % len(NOMI)]
                prenotazione = Prenotazione(
                    codice=f"DEMO{numero:04d}",
                    nome=nome,
                    email=nome.lower().replace(" ", ".") + "@esempio.it",
                    n_interi=persone,
                    importo=attivita.prezzo_intero * persone,
                )
                if passata:
                    # L'ultima prenotazione risulta assente; le prime lasciano i feedback.
                    prenotazione.presente = i != n_prenotazioni - 1
                    if i < len(voti):
                        prenotazione.feedback = Feedback(voto=voti[i], commento=COMMENTI[numero % len(COMMENTI)])
                attivita.prenotazioni.append(prenotazione)
                numero += 1
            db.add(attivita)
        db.commit()

    print(f"Creati {len(UTENTI_DEMO)} utenti, {len(SALE)} sale, {len(OPERE)} opere e {len(CALENDARIO)} attività.")
    print("Credenziali di prova:")
    for _nome, email, password, ruolo in UTENTI_DEMO:
        print(f"  {ruolo.value:<15} {email:<26} password: {password}")

# Best practice in python: main() parte solo se il file viene eseguito direttamente (python seed.py),
# non quando viene importato da un altro file, per esempio dai test.
if __name__ == "__main__":
    main()