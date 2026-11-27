"""Sicurezza: password cifrate, token di accesso e controllo dei ruoli."""

import base64
import hashlib
import hmac
import os
from datetime import timedelta

import jwt
from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from . import config
from .database import get_db
from .models import Ruolo, Utente, utc_now

# ---------- Password e token ----------

# Numero di ripetizioni del calcolo: rende lenti i tentativi di indovinare le password.
ITERAZIONI = 600_000


def hash_password(password: str) -> str:
    """Restituisce l'hash della password, nel formato: algoritmo$iterazioni$sale$hash."""
    sale = os.urandom(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode(), sale, ITERAZIONI)
    sale_b64 = base64.b64encode(sale).decode()
    digest_b64 = base64.b64encode(digest).decode()
    return f"pbkdf2_sha256${ITERAZIONI}${sale_b64}${digest_b64}"


def verify_password(password: str, hash_salvato: str) -> bool:
    """Controlla se la password corrisponde all'hash salvato."""
    _algoritmo, iterazioni, sale_b64, digest_b64 = hash_salvato.split("$")
    sale = base64.b64decode(sale_b64)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode(), sale, int(iterazioni))
    return hmac.compare_digest(digest, base64.b64decode(digest_b64))


def create_access_token(utente: Utente) -> str:
    """Crea il token firmato che il frontend invierà a ogni richiesta dell'area riservata."""
    dati = {
        "sub": str(utente.id),
        "ruolo": utente.ruolo.value,
        "exp": utc_now() + timedelta(minutes=config.TOKEN_EXPIRE_MINUTES),
    }
    return jwt.encode(dati, config.SECRET_KEY, algorithm="HS256")

# ---------- Controllo degli accessi ----------

bearer = HTTPBearer(auto_error=False)


def get_current_user(
    credenziali: HTTPAuthorizationCredentials | None = Depends(bearer),
    db: Session = Depends(get_db),
) -> Utente:
    """Riconosce l'utente dal token della richiesta, oppure risponde 401."""
    non_autenticato = HTTPException(status_code=401, detail="Autenticazione richiesta")
    if credenziali is None:
        raise non_autenticato
    try:
        dati = jwt.decode(credenziali.credentials, config.SECRET_KEY, algorithms=["HS256"])
    except jwt.PyJWTError:
        raise non_autenticato
    utente = db.get(Utente, int(dati["sub"]))
    if utente is None or not utente.attivo:
        raise non_autenticato
    return utente


def require_staff(utente: Utente = Depends(get_current_user)) -> Utente:
    """Ammette operatori e amministratori."""
    return utente


def require_admin(utente: Utente = Depends(get_current_user)) -> Utente:
    """Ammette solo gli amministratori, altrimenti risponde 403."""
    if utente.ruolo != Ruolo.AMMINISTRATORE:
        raise HTTPException(status_code=403, detail="Permessi insufficienti")
    return utente