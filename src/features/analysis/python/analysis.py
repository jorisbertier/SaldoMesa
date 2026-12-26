"""Sorts the movements of a statement and suggests what to look at.

Everything follows fixed rules. What the bank does not say clearly goes to
"review" instead of being guessed.
"""

import json
import re
import unicodedata
from collections import Counter, defaultdict
from datetime import date, timedelta
from statistics import median

from statement import Movement, Statement, StatementError, parse_statement, read_pages

SALES = ("qr", "qr_or_transfer")

# First match wins, so the more specific words come first.
EXPENSE_RULES = [
    ("refunds", r"devolucion|dev|cambio"),
    ("rent", r"alquiler"),
    ("advertising", r"publicidad"),
    ("health", r"curacion|gastos medicos|farmacia"),
    ("delivery", r"yango\w*|delivery|indrive"),
    ("payroll", r"\w*sueldos?|a ?cuenta|adelanto|dias trabajados"),
    ("drinks", r"sodas?|coca cola|refrescos?"),
    (
        "ingredients",
        r"carne|pechuga|pollo|chancho|chorizo|salchicha|huevos?|arroz|fideos?|tallarin|espagueti"
        r"|aceite|sillao|soya|sakura|tomate|cebolla|cebollin|comino|jengibre|abarrotes",
    ),
    ("supplies", r"plasticos?|clavos|velas?|productos electricos"),
]
EXPENSE_PATTERNS = [(key, re.compile(rf"\b(?:{words})\b")) for key, words in EXPENSE_RULES]
# "A cuenta" alone may also be a part payment to a supplier.
CLEAR_PAYROLL = re.compile(r"sueldo|adelanto|trabajados|\bmes\b|a ?cuenta (?:ene|feb|mar|abr|may|jun|jul|ago|sep|oct|nov|dic)")
EMPTY_DETAIL = re.compile(r"[-.\s]*|sin\s+(?:referencia|detalle)|transferencia(?: a \d+)?", re.I)

# A payment this many times above the usual one is unlikely to be a meal.
UNUSUAL_FACTOR = 10
FREQUENT_PURCHASES = 4
WEEKDAYS = ["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"]


def analyze(pdf: bytes) -> str:
    """Entry point for the page: the result, or a readable error, as JSON."""
    try:
        return json.dumps(summarize(parse_statement(read_pages(pdf))), ensure_ascii=False)
    except StatementError as error:
        return json.dumps({"error": str(error)}, ensure_ascii=False)


def summarize(statement: Statement) -> dict:
    movements = statement.movements
    categories = classify(movements)
    totals: dict[str, int] = defaultdict(int)
    for movement, (category, _) in zip(movements, categories):
        totals[(movement.cents > 0, category)] += abs(movement.cents)

    sales = [m for m, (category, _) in zip(movements, categories) if category in SALES]
    staff = _staff(movements, categories)
    return {
        "from": statement.start,
        "to": statement.end,
        "income": sum(m.cents for m in movements if m.cents > 0),
        "expense": -sum(m.cents for m in movements if m.cents < 0),
        "sales": sum(m.cents for m in sales),
        "incomeByCategory": _ranking(totals, True),
        "expenseByCategory": _ranking(totals, False),
        "staff": staff,
        "days": _days(statement, sales),
        "weekdays": _weekday_averages(sales),
        "ideas": _ideas(statement, categories, sales),
        "unread": statement.unread,
        "movements": [
            {
                "id": m.reference,
                "date": m.date,
                "time": m.time,
                "type": "income" if m.cents > 0 else "expense",
                "amountCents": abs(m.cents),
                "category": category,
                "detail": _clean_detail(m),
                "name": _known_name(m),
                "reason": reason,
            }
            for m, (category, reason) in zip(movements, categories)
        ],
    }


def classify(movements: list[Movement]) -> list[tuple[str, str]]:
    """Category of every movement, and why when it needs a look."""
    expenses = {id(m): _expense_category(m) for m in movements if m.cents < 0}
    paid = [m for m in movements if expenses.get(id(m)) == "payroll"]
    staff_accounts = {m.account for m in paid if m.account}
    incoming = [m.cents for m in movements if m.cents > 0 and not m.kind.startswith("Intereses")]
    limit = median(incoming) * UNUSUAL_FACTOR if incoming else 0

    def category_of(m: Movement) -> tuple[str, str]:
        if m.cents < 0:
            category = expenses[id(m)]
            if category != "review":
                return category, ""
            if m.account in staff_accounts:
                return category, "Sin motivo claro, a una persona que también recibe sueldo"
            if _clean_detail(m):
                return category, "No reconocemos este gasto"
            return category, "El detalle no dice para qué fue"
        if m.kind.startswith("Intereses"):
            return "interest", ""
        detail = _normalize(m.detail)
        if re.search(r"\b(?:cambio|devolucion)\b", detail):
            return "returned", ""
        if m.account in staff_accounts:
            return "review", "Viene de una persona que recibe sueldo: quizás no es una venta"
        if m.cents > limit:
            return "review", "Monto muy superior a tus cobros habituales: quizás no es una venta"
        if "via QR" in m.kind or re.search(r"\bqr\b", detail):
            return "qr", ""
        return "qr_or_transfer", ""

    return [category_of(m) for m in movements]


def _expense_category(m: Movement) -> str:
    if m.kind.startswith("RC IVA"):
        return "bank"
    if m.kind.startswith("Pago Servicios"):
        return "utilities"
    # Only the detail counts: the description also says "Cuenta" and people's names.
    detail = _normalize(m.detail)
    return next((key for key, pattern in EXPENSE_PATTERNS if pattern.search(detail)), "review")


def _staff(movements, categories) -> list[dict]:
    people: dict[tuple, list[Movement]] = defaultdict(list)
    for m, (category, _) in zip(movements, categories):
        if category == "payroll":
            # Banks print the same person as "Ana Rojas" or "Rojas Ana".
            people[tuple(sorted(_normalize(m.name).split()))].append(m)
    staff = [
        {
            "name": payments[0].name,
            "amountCents": -sum(m.cents for m in payments),
            "payments": len(payments),
            "isClear": any(CLEAR_PAYROLL.search(_normalize(m.detail)) for m in payments),
        }
        for payments in people.values()
    ]
    return sorted(staff, key=lambda person: -person["amountCents"])


def _ranking(totals, is_income: bool) -> list[dict]:
    items = [(key, cents) for (income, key), cents in totals.items() if income == is_income]
    return [{"key": key, "amountCents": cents} for key, cents in sorted(items, key=lambda i: -i[1])]


def _all_days(statement: Statement) -> list[date]:
    start, end = date.fromisoformat(statement.start), date.fromisoformat(statement.end)
    return [start + timedelta(days=n) for n in range((end - start).days + 1)]


def _days(statement: Statement, sales: list[Movement]) -> list[dict]:
    sold = Counter()
    spent = Counter()
    for m in sales:
        sold[m.date] += m.cents
    for m in statement.movements:
        if m.cents < 0:
            spent[m.date] -= m.cents
    return [
        {"date": day.isoformat(), "sales": sold[day.isoformat()], "expense": spent[day.isoformat()]}
        for day in _all_days(statement)
    ]


def _weekday_averages(sales: list[Movement]) -> list[int]:
    """Average sales from Monday to Sunday, over the days with sales."""
    totals = Counter()
    days = defaultdict(set)
    for m in sales:
        weekday = date.fromisoformat(m.date).weekday()
        totals[weekday] += m.cents
        days[weekday].add(m.date)
    return [round(totals[n] / len(days[n])) if days[n] else 0 for n in range(7)]


def _ideas(statement: Statement, categories, sales: list[Movement]) -> list[dict]:
    movements = statement.movements
    sold = sum(m.cents for m in sales)
    by_category = defaultdict(list)
    for m, (category, _) in zip(movements, categories):
        if m.cents < 0:
            by_category[category].append(m)
    spent = {key: -sum(m.cents for m in items) for key, items in by_category.items()}
    ideas = []

    def add(title: str, text: str):
        ideas.append({"title": title, "text": text})

    def per_hundred(category: str) -> str:
        return f"Bs {_number(spent[category] / sold * 100)} de cada Bs 100 vendidos"

    balance = sum(m.cents for m in movements)
    if balance < 0:
        add(
            f"Salieron {_money(-balance)} más de lo que entró",
            "El extracto no muestra las ventas en efectivo. Súmalas antes de concluir que perdiste dinero.",
        )
    if not sold:
        return ideas

    if rent := by_category["rent"]:
        extra = any(re.search(r"garantia|comision", _normalize(m.detail)) for m in rent)
        add(
            f"El alquiler se llevó {_money(spent['rent'])}",
            f"Son {per_hundred('rent')}."
            + (" Incluye garantía o comisión, que no deberían repetirse cada mes." if extra else ""),
        )
    if by_category["ingredients"]:
        add(
            f"Insumos: {_money(spent['ingredients'])}",
            f"Son {per_hundred('ingredients')}. Compara esta cifra mes a mes: si sube, revisa precios o porciones.",
        )
    suppliers = defaultdict(list)
    for m in by_category["ingredients"]:
        suppliers[m.account or m.name].append(m)
    frequent = max(suppliers.values(), key=len, default=[])
    if len(frequent) >= FREQUENT_PURCHASES:
        total = -sum(m.cents for m in frequent)
        add(
            f"{len(frequent)} compras a {frequent[0].name}",
            f"Suman {_money(total)}, unos {_money(round(total / len(frequent)))} cada una. "
            "Pide un precio por volumen, o compra más cantidad por vez si puedes conservarla.",
        )
    if by_category["payroll"]:
        add(
            f"Sueldos y adelantos: {_money(spent['payroll'])}",
            f"Son {per_hundred('payroll')}, en {len(by_category['payroll'])} pagos. "
            "Fijar uno o dos días de pago al mes ayuda a no perder la cuenta de los adelantos.",
        )
    if by_category["advertising"]:
        add(
            f"Publicidad: {_money(spent['advertising'])}",
            f"Son {per_hundred('advertising')}. Pregunta a los clientes nuevos cómo te conocieron para saber si funciona.",
        )
    if refunds := by_category["refunds"]:
        add(
            f"{len(refunds)} devoluciones y cambios",
            f"Suman {_money(spent['refunds'])}. Confirma el costo del envío antes de cobrar para evitar devolver diferencias.",
        )

    hours = Counter()
    for m in sales:
        hours[int(m.time[:2])] += m.cents
    start = max(range(22), key=lambda hour: sum(hours[hour + n] for n in range(3)))
    share = sum(hours[start + n] for n in range(3)) / sold
    averages = _weekday_averages(sales)
    best = max(range(7), key=lambda n: averages[n])
    add(
        f"Tu hora fuerte: de {start}:00 a {start + 3}:00",
        f"Ahí entra el {round(share * 100)}% de los cobros. El mejor día es el {WEEKDAYS[best]}, "
        f"con {_money(averages[best])} en promedio. Ten todo preparado antes de esa hora.",
    )

    # A weekday that never sells is a closing day, not a lost one.
    sold_days = {m.date for m in sales}
    idle = [d for d in _all_days(statement) if averages[d.weekday()] and d.isoformat() not in sold_days]
    if idle:
        average = round(sold / len(sold_days))
        add(
            f"{len(idle)} {'día' if len(idle) == 1 else 'días'} sin cobros en la cuenta",
            f"{_join([str(d.day) + '/' + str(d.month) for d in idle])}. "
            f"Un día con cobros deja {_money(average)} en promedio. ¿Cerraste, o se cobró por otro medio?",
        )

    visits = defaultdict(set)
    for m in sales:
        if m.account:
            visits[m.account].add(m.date)
    returning = sum(len(dates) > 1 for dates in visits.values())
    if visits:
        add(
            f"{returning} de {len(visits)} clientes volvieron otro día",
            "Contados por cuenta bancaria. Un beneficio en la segunda compra puede animar a más clientes a volver.",
        )

    unclear = sum(category == "review" for category, _ in categories)
    if unclear:
        add(
            f"{unclear} {'movimiento' if unclear == 1 else 'movimientos'} por revisar",
            "Escribe siempre el motivo al transferir, por ejemplo «Sueldo noviembre» o «Carne 2 kg».",
        )
    return ideas


def _known_name(m: Movement) -> str:
    """Empty when the bank prints the account holder instead of who paid."""
    if m.cents < 0 or "via QR" in m.kind:
        return m.name if m.account else ""
    match = re.search(r"Nombre\(S\) (.+)", m.detail, re.I)
    return match[1] if match else ""


def _clean_detail(m: Movement) -> str:
    """The detail as typed, or empty when the bank only filled it in."""
    detail = re.sub(r"Cuenta \d+ Nombre\(S\).*", "", m.detail, flags=re.I)
    detail = re.sub(r"\b\d{7,}\b", "", detail).strip()
    is_automatic = EMPTY_DETAIL.fullmatch(detail) or detail in ("Transferencia A", m.name)
    return "" if is_automatic else detail


def _normalize(text: str) -> str:
    text = unicodedata.normalize("NFD", text.lower())
    return "".join(char for char in text if not unicodedata.combining(char))


def _number(value: float) -> str:
    return f"{value:,.0f}".replace(",", ".")


def _money(cents: int) -> str:
    whole, rest = divmod(cents, 100)
    return f"Bs {_number(whole)},{rest:02d}"


def _join(items: list[str]) -> str:
    return items[0] if len(items) == 1 else f"{', '.join(items[:-1])} y {items[-1]}"
