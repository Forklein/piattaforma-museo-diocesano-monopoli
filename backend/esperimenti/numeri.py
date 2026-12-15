"""Esperimento 4: somme di importi in euro con i numeri float e con Decimal.

Il backend salva prezzi e importi come Decimal (colonne Numeric nel database).
Questo script mostra cosa succederebbe usando i float, cioè i numeri in virgola mobile
dello standard IEEE 754 che il processore usa per i calcoli con la virgola.
Si lancia dalla cartella backend con:  python -m esperimenti.numeri
"""

import struct
from decimal import ROUND_HALF_UP, Decimal

PREZZI = ["0.10", "3.30", "1.50"]           # prezzi di prova di un biglietto, in euro
BIGLIETTI = [10, 100, 1_000, 10_000, 100_000]  # quanti biglietti si sommano


def bit_float(numero: float) -> str:
    """I 64 bit con cui il processore memorizza un float: segno | esponente | mantissa."""
    bit = format(struct.unpack(">Q", struct.pack(">d", numero))[0], "064b")
    return f"{bit[0]} | {bit[1:12]} | {bit[12:]}"


def main() -> None:
    print("1. Come viene memorizzato 0,10 €")
    print(f"   bit del float:  {bit_float(0.1)}")
    print(f"   valore esatto:  {Decimal(0.1)}")
    print(f"   0.1 + 0.2 == 0.3 con float:   {0.1 + 0.2 == 0.3}  (risultato {0.1 + 0.2!r})")
    print(f"   0.1 + 0.2 == 0.3 con Decimal: {Decimal('0.1') + Decimal('0.2') == Decimal('0.3')}\n")

    print("2. Incasso di N biglietti sommati uno alla volta")
    print(f"{'Prezzo':>7} {'Biglietti':>10} | {'Somma float':>24} | {'Somma Decimal':>13} | {'Esatta?':>7}")
    print("-" * 74)
    for prezzo in PREZZI:
        for n in BIGLIETTI:
            somma_float = 0.0
            somma_decimal = Decimal("0")
            for _ in range(n):
                somma_float += float(prezzo)
                somma_decimal += Decimal(prezzo)
            esatta = "sì" if Decimal(somma_float) == somma_decimal else "no"
            print(f"{prezzo:>7} {n:>10} | {somma_float!r:>24} | {somma_decimal:>13} | {esatta:>7}")
        print()

    print("3. Arrotondamento al centesimo di 2,675 €")
    print(f"   float:   round(2.675, 2) = {round(2.675, 2)}")
    print(f"   Decimal: {Decimal('2.675').quantize(Decimal('0.01'), rounding=ROUND_HALF_UP)}")


if __name__ == "__main__":
    main()