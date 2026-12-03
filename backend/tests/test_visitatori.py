"""Test delle funzioni pubbliche: prenotazioni e feedback."""


def prenotazione(attivita_id, interi=1, ridotti=0, **altri_campi):
    """Dati di un modulo di prenotazione valido."""
    return {"attivita_id": attivita_id, "nome": "Giuseppe Pisani", "email": "peppe@esempio.it",
            "n_interi": interi, "n_ridotti": ridotti, "consenso_privacy": True, **altri_campi}


# ---------- Prenotazioni ----------

def test_prenotazione_riuscita(client, crea_attivita):
    attivita = crea_attivita(capienza=10)
    risposta = client.post("/api/prenotazioni", json=prenotazione(attivita.id, interi=2, ridotti=1))
    assert risposta.status_code == 201
    assert risposta.json()["importo"] == "4.50"  # 2 interi da 2,00 € + 1 ridotto da 0,50 €
    assert "email" not in risposta.json()  # la risposta non mostra i dati personali
    assert client.get(f"/api/attivita/{attivita.id}").json()["posti_disponibili"] == 7


def test_posti_esauriti(client, crea_attivita):
    """Regola 1: i posti prenotati non superano mai la capienza."""
    attivita = crea_attivita(capienza=1)
    client.post("/api/prenotazioni", json=prenotazione(attivita.id))
    risposta = client.post("/api/prenotazioni", json=prenotazione(attivita.id))
    assert risposta.status_code == 409
    assert risposta.json()["detail"] == "Posti esauriti"


def test_preavviso_di_due_giorni(client, crea_attivita):
    """Regola 2: le prenotazioni si chiudono 2 giorni prima."""
    attivita = crea_attivita(giorni=1)
    assert client.post("/api/prenotazioni", json=prenotazione(attivita.id)).status_code == 422


def test_tariffa_di_gruppo(client, crea_attivita):
    """Regola 3: oltre 20 persone si paga la tariffa di gruppo."""
    attivita = crea_attivita(capienza=30)
    risposta = client.post("/api/prenotazioni", json=prenotazione(attivita.id, interi=21))
    assert risposta.json()["importo"] == "21.00"  # 21 x 1,00 € invece di 21 x 2,00 €


def test_massimo_quaranta_biglietti(client, crea_attivita):
    """Regola 4: al massimo 40 biglietti per prenotazione."""
    attivita = crea_attivita(capienza=100)
    assert client.post("/api/prenotazioni", json=prenotazione(attivita.id, interi=41)).status_code == 409


def test_annullamento(client, crea_attivita):
    """Regola 5: l'annullamento libera i posti e non si può ripetere."""
    attivita = crea_attivita(capienza=5)
    codice = client.post("/api/prenotazioni", json=prenotazione(attivita.id, interi=3)).json()["codice"]
    assert client.delete(f"/api/prenotazioni/{codice}").json()["stato"] == "annullata"
    assert client.get(f"/api/attivita/{attivita.id}").json()["posti_disponibili"] == 5
    assert client.delete(f"/api/prenotazioni/{codice}").status_code == 409


def test_attivita_annullata_non_prenotabile(client, crea_attivita):
    """Regola 8: le attività annullate non sono prenotabili."""
    attivita = crea_attivita(annullata=True)
    assert client.post("/api/prenotazioni", json=prenotazione(attivita.id)).status_code == 409


def test_dati_non_validi(client, crea_attivita):
    attivita = crea_attivita()
    casi = [
        prenotazione(attivita.id, consenso_privacy=False),
        prenotazione(attivita.id, email="non-una-email"),
        prenotazione(attivita.id, interi=0, ridotti=0),
    ]
    for dati in casi:
        assert client.post("/api/prenotazioni", json=dati).status_code == 422


def test_calendario_solo_attivita_future(client, crea_attivita):
    crea_attivita(titolo="Visita passata", giorni=-2)
    crea_attivita(titolo="Visita futura", giorni=4)
    assert [a["titolo"] for a in client.get("/api/attivita").json()] == ["Visita futura"]


# ---------- Feedback ----------

def test_feedback_dopo_la_visita(client, prenotazione_passata):
    """Regola 6: il feedback si invia dopo l'attività, una sola volta."""
    assert client.post("/api/feedback", json={"codice": "PASSATA1", "voto": 5}).status_code == 201
    assert client.post("/api/feedback", json={"codice": "PASSATA1", "voto": 3}).status_code == 409


def test_feedback_prima_della_visita(client, crea_attivita):
    """Regola 6: prima della fine dell'attività il feedback non è ammesso."""
    attivita = crea_attivita(giorni=5)
    codice = client.post("/api/prenotazioni", json=prenotazione(attivita.id)).json()["codice"]
    assert client.post("/api/feedback", json={"codice": codice, "voto": 5}).status_code == 409


def test_voto_fuori_scala(client, prenotazione_passata):
    assert client.post("/api/feedback", json={"codice": "PASSATA1", "voto": 6}).status_code == 422