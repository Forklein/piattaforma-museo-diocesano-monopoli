"""Test dell'area riservata: login, ruoli e funzioni del personale."""

from app.models import Ruolo

NUOVA_ATTIVITA = {"titolo": "Laboratorio di Natale", "tipo": "laboratorio",
                  "inizio": "2030-12-20T17:30:00+01:00", "capienza": 12}


def test_serve_il_login(client):
    assert client.get("/api/gestione/attivita").status_code == 401


def test_password_sbagliata(client, login):
    login(Ruolo.OPERATORE)
    risposta = client.post("/api/auth/login", json={"email": "operatore@esempio.it", "password": "sbagliata"})
    assert risposta.status_code == 401


def test_permessi_dei_ruoli(client, login):
    operatore = login(Ruolo.OPERATORE)
    amministratore = login(Ruolo.AMMINISTRATORE)
    assert client.get("/api/gestione/attivita", headers=operatore).status_code == 200
    assert client.get("/api/gestione/dashboard", headers=operatore).status_code == 403
    assert client.get("/api/gestione/dashboard", headers=amministratore).status_code == 200


def test_crea_e_modifica_attivita(client, login):
    operatore = login(Ruolo.OPERATORE)
    risposta = client.post("/api/gestione/attivita", json=NUOVA_ATTIVITA, headers=operatore)
    assert risposta.status_code == 201
    attivita_id = risposta.json()["id"]
    risposta = client.patch(f"/api/gestione/attivita/{attivita_id}", json={"capienza": 15}, headers=operatore)
    assert risposta.json()["capienza"] == 15


def test_capienza_non_sotto_i_prenotati(client, login, prenotazione_passata):
    """Regola 7: la capienza non può scendere sotto i posti già prenotati (qui 2)."""
    risposta = client.patch(f"/api/gestione/attivita/{prenotazione_passata.attivita_id}", json={"capienza": 1},
                            headers=login(Ruolo.OPERATORE))
    assert risposta.status_code == 409


def test_registra_presenza(client, login, prenotazione_passata):
    risposta = client.put(f"/api/gestione/prenotazioni/{prenotazione_passata.id}/presenza",
                          json={"presente": False}, headers=login(Ruolo.OPERATORE))
    assert risposta.json()["presente"] is False
    # Regola 6: chi risulta assente non può lasciare il feedback.
    assert client.post("/api/feedback", json={"codice": "PASSATA1", "voto": 5}).status_code == 409


def test_dashboard(client, login, prenotazione_passata):
    client.post("/api/feedback", json={"codice": "PASSATA1", "voto": 4, "commento": "Bella visita"})
    dati = client.get("/api/gestione/dashboard", headers=login(Ruolo.AMMINISTRATORE)).json()
    assert dati["partecipanti"] == 2
    assert dati["tasso_riempimento"] == 0.2  # 2 posti occupati su 10
    assert dati["voto_medio"] == 4.0
    assert dati["ultimi_commenti"][0]["attivita"] == "Visita di prova"


def test_crea_utente(client, login):
    amministratore = login(Ruolo.AMMINISTRATORE)
    nuovo = {"nome": "Nuovo", "email": "peppe@esempio.it", "password": "Password-lunga", "ruolo": "operatore"}
    risposta = client.post("/api/gestione/utenti", json=nuovo, headers=amministratore)
    assert risposta.status_code == 201
    assert "password_hash" not in risposta.json()
    assert client.post("/api/gestione/utenti", json=nuovo, headers=amministratore).status_code == 409
    
def test_disattiva_utente(client, login):
    amministratore = login(Ruolo.AMMINISTRATORE)
    operatore = login(Ruolo.OPERATORE)
    utenti = client.get("/api/gestione/utenti", headers=amministratore).json()
    id_operatore = next(u["id"] for u in utenti if u["ruolo"] == "operatore")
    risposta = client.patch(f"/api/gestione/utenti/{id_operatore}", json={"attivo": False}, headers=amministratore)
    assert risposta.json()["attivo"] is False
    # Il token già ottenuto non vale più, e un nuovo login viene rifiutato
    assert client.get("/api/gestione/attivita", headers=operatore).status_code == 401
    credenziali = {"email": "operatore@esempio.it", "password": "Password-di-prova"}
    assert client.post("/api/auth/login", json=credenziali).status_code == 401


def test_non_si_disattiva_se_stessi(client, login):
    amministratore = login(Ruolo.AMMINISTRATORE)
    id_amministratore = client.get("/api/gestione/utenti", headers=amministratore).json()[0]["id"]
    risposta = client.patch(f"/api/gestione/utenti/{id_amministratore}", json={"attivo": False}, headers=amministratore)
    assert risposta.status_code == 409