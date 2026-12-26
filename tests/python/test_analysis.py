"""Every name, account and amount here is made up."""

import json
import sys
import unittest
from pathlib import Path

SOURCES = Path(__file__).parents[2] / "src/features/analysis/python"
# The app loads this same wheel, so nothing needs to be installed.
sys.path[:0] = [str(SOURCES), str(next(SOURCES.glob("pypdf-*.whl")))]

from analysis import analyze, summarize  # noqa: E402
from statement import StatementError, parse_statement  # noqa: E402

HEADER = [(269, "Extracto de Cuenta"), (164, "Del 01/05/2026 al 10/05/2026")]
counter = iter(range(1000, 9999))


def row(amount, detail="", *, day="04/05/2026", time="19:00", kind="Transacción ACH", party=None, reference=None):
    is_expense = "-" in amount
    party = party or (["Rojas Ana", "Cuenta: 1234567 | Bcp -", "Banco"] if is_expense else ["Dueña Prueba", "Cuenta: 7654321 | Bun"])
    reference = reference or f"{day.replace('/', '')}/295/399/100/{next(counter)}"
    return [
        (80.6, day),
        (80.6, time),
        *[(136.5, line) for line in [kind, *party]],
        *([(284.6, detail)] if detail else []),
        (364.4, reference[:12]),
        (364.4, reference[12:]),
        (527 if is_expense else 450, amount),
    ]


def result(*rows):
    return summarize(parse_statement([HEADER + [fragment for r in rows for fragment in r]]))


def categories(*rows):
    return [m["category"] for m in result(*rows)["movements"]]


class ReadingTest(unittest.TestCase):
    def test_keeps_movements_apart_across_pages(self):
        statement = parse_statement([HEADER + row("Bs 25,00"), row("Bs - 1.250,50")])
        self.assertEqual([m.cents for m in statement.movements], [2500, -125050])

    def test_reports_rows_it_cannot_read(self):
        broken = row("Bs 25,00")[:-1]
        mixed = row("Bs 25,00", reference="01012026/295/399/100/1111")
        twice = row("Bs 25,00", reference="04052026/295/399/100/2222")
        statement = parse_statement([HEADER + broken + mixed + twice + twice])
        self.assertEqual((len(statement.movements), len(statement.unread)), (1, 3))
        self.assertNotIn("7654321", " ".join(statement.unread))

    def test_rejects_other_files(self):
        self.assertIn("PDF válido", json.loads(analyze(b"hello"))["error"])
        self.assertIn("PDF válido", json.loads(analyze(b""))["error"])
        for pages in ([], [[(80, "Factura")]], [HEADER]):
            with self.assertRaises(StatementError):
                parse_statement(pages)


class SortingTest(unittest.TestCase):
    def test_sorts_expenses_by_detail_only(self):
        # "Cuenta:" in the description must not read as "a cuenta".
        details = {
            "1500Gr Carne": "ingredients",
            "Cancelaciónde Sueldo": "payroll",
            "Acuenta": "payroll",
            "A Cuenta De Alquiler": "rent",
            "Devolución Delivery": "refunds",
            "Yangocarrera": "delivery",
            "Pago Publicidad": "advertising",
            "Soda": "drinks",
            "Compra": "review",
            "Transferencia": "review",
            "": "review",
        }
        self.assertEqual(categories(*[row("Bs - 10,00", d) for d in details]), list(details.values()))

    def test_separates_confirmed_qr(self):
        sender = ["Remitente: 555-000-001", "Paz Luis"]
        self.assertEqual(
            categories(
                row("Bs 25,00", kind="Transferencia via QR", party=sender),
                row("Bs 25,00", "Bm Qr Cena"),
                row("Bs 25,00", "Sin Referencia"),
                row("Bs 3,00", kind="Intereses pagados", party=[" "]),
                row("Bs 5,00", "Cambio De Las Compras"),
                row("Bs 1.000,00"),
            ),
            ["qr", "qr", "qr_or_transfer", "interest", "returned", "review"],
        )

    def test_does_not_count_money_from_staff_as_sales(self):
        ana = ["Dueña Prueba", "Cuenta: 1234567 | Bcp"]
        self.assertEqual(categories(row("Bs - 100,00", "Sueldo"), row("Bs 9,00", party=ana)), ["payroll", "review"])

    def test_groups_staff_whatever_the_name_order(self):
        staff = result(
            row("Bs - 100,00", "Adelanto"),
            row("Bs - 50,00", "A Cuenta", party=["Ana -- Rojas", "Cuenta: 99 | Bcp"]),
            row("Bs - 20,00", "A Cuenta", party=["Vera Eva", "Cuenta: 98 | Bcp"]),
        )["staff"]
        self.assertEqual([(p["amountCents"], p["payments"], p["isClear"]) for p in staff], [(15000, 2, True), (2000, 1, False)])

    def test_shows_a_payer_only_when_the_bank_names_one(self):
        movements = result(
            row("Bs 25,00", "Sin Referencia"),
            row("Bs 25,00", "Cuenta 4163547000001 Nombre(S) Paz Luis"),
        )["movements"]
        self.assertEqual([(m["name"], m["detail"]) for m in movements], [("", ""), ("Paz Luis", "")])

    def test_never_returns_account_numbers(self):
        text = json.dumps(result(row("Bs 25,00", "Transferencia A 4163547000001"), row("Bs - 5,00")))
        for account in ("4163547000001", "7654321", "1234567"):
            self.assertNotIn(account, text)

    def test_survives_without_sales(self):
        self.assertEqual(result(row("Bs - 5,00", "Soda"))["sales"], 0)


if __name__ == "__main__":
    unittest.main()
