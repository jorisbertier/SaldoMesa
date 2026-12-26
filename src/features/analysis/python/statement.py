"""Reads the movements of an Altoke (BancoSol) account statement in PDF."""

import io
import re
from dataclasses import dataclass, field

# Left edge of each column, in PDF points. Text starts exactly on it.
DESCRIPTION_X, DETAIL_X, REFERENCE_X, AMOUNT_X = 130, 275, 355, 430

DATE = re.compile(r"(\d\d)/(\d\d)/(\d{4})")
TIME = re.compile(r"\d\d:\d\d")
AMOUNT = re.compile(r"Bs (- )?(\d{1,3}(?:\.\d{3})*,\d\d)")
REFERENCE = re.compile(r"(\d{8})/\d+/\d+/\d+/\d+")
PERIOD = re.compile(r"Del (\d\d/\d\d/\d{4}) al (\d\d/\d\d/\d{4})")


class StatementError(Exception):
    """The file cannot be analyzed. The message is shown to the user."""


@dataclass
class Movement:
    date: str
    time: str
    cents: int
    """Negative when money leaves the account."""
    kind: str
    """First line of the description, such as "Transacción ACH"."""
    name: str
    """Name printed in the description. For incoming ACH it is the account holder."""
    account: str
    """Account on the other side."""
    detail: str
    reference: str


@dataclass
class Statement:
    start: str
    end: str
    movements: list[Movement] = field(default_factory=list)
    unread: list[str] = field(default_factory=list)
    """Rows that could not be understood, so that nothing is dropped silently."""


def read_pages(pdf: bytes) -> list[list[tuple[float, str]]]:
    """Text fragments of every page, in order, with their horizontal position."""
    from pypdf import PdfReader
    from pypdf.errors import PyPdfError

    try:
        reader = PdfReader(io.BytesIO(pdf))
        if reader.is_encrypted:
            raise StatementError("El PDF tiene contraseña. Descarga una copia sin protección.")
        pages = []
        for page in reader.pages:
            fragments = []

            def visit(text, _cm, tm, _font, _size, fragments=fragments):
                if text.strip():
                    fragments.append((tm[4], text.strip()))

            page.extract_text(visitor_text=visit)
            pages.append(fragments)
    except (PyPdfError, ValueError, KeyError, TypeError, AttributeError) as error:
        raise StatementError("No pudimos abrir el archivo. Comprueba que sea un PDF válido.") from error
    return pages


def parse_statement(pages: list[list[tuple[float, str]]]) -> Statement:
    fragments = [fragment for page in pages for fragment in page]
    if not fragments:
        raise StatementError("El PDF no contiene texto. Usa el extracto original, no una foto.")

    text = " ".join(content for _, content in fragments)
    period = PERIOD.search(text)
    if "Extracto de Cuenta" not in text or not period:
        raise StatementError("Este PDF no parece un extracto de cuenta Altoke de BancoSol.")

    rows: list[list[tuple[float, str]]] = []
    for x, content in fragments:
        if x < DESCRIPTION_X and DATE.fullmatch(content):
            rows.append([])
        if rows:
            rows[-1].append((x, content))

    statement = Statement(start=_iso(period[1]), end=_iso(period[2]))
    seen = set()
    for row in rows:
        movement = _parse_row(row)
        if movement is None or movement.reference in seen:
            statement.unread.append(_hide_accounts(" ".join(content for _, content in row)))
            continue
        seen.add(movement.reference)
        statement.movements.append(movement)
    if not statement.movements:
        raise StatementError("No encontramos movimientos en este extracto.")
    return statement


def _parse_row(row: list[tuple[float, str]]) -> Movement | None:
    def column(start: float, end: float) -> list[str]:
        return [content for x, content in row if start <= x < end]

    day, *times = column(0, DESCRIPTION_X)
    description = column(DESCRIPTION_X, DETAIL_X)
    reference = "".join(column(REFERENCE_X, AMOUNT_X))
    amounts = column(AMOUNT_X, float("inf"))

    amount = AMOUNT.fullmatch(amounts[0]) if len(amounts) == 1 else None
    found = REFERENCE.fullmatch(reference)
    is_complete = amount and found and description and len(times) == 1 and TIME.fullmatch(times[0])
    # The reference starts with the date, which catches rows mixed together.
    if not is_complete or found[1] != day.replace("/", ""):
        return None

    cents = int(re.sub(r"\D", "", amount[2]))
    name, account = _parse_party(" ".join(description[1:]))
    return Movement(
        date=_iso(day),
        time=times[0],
        cents=-cents if amount[1] else cents,
        kind=description[0],
        name=name,
        account=account,
        detail=" ".join(" ".join(column(DETAIL_X, REFERENCE_X)).split()),
        reference=reference,
    )


def _parse_party(text: str) -> tuple[str, str]:
    """Name and account out of either layout used by the bank."""
    text = " ".join(text.split())
    if match := re.match(r"(?:Remitente|Beneficiario): (\S+) (.*?)(?: Glosa:.*)?$", text):
        return match[2], match[1]
    if match := re.match(r"(.*?) ?Cuenta: (\S+)", text):
        return " ".join(match[1].replace("--", " ").split()), match[2]
    return text, ""


def _hide_accounts(text: str) -> str:
    return re.sub(r"\b\d[\d-]{6,}\b(?!/)", "•••", text)


def _iso(date: str) -> str:
    day, month, year = date.split("/")
    return f"{year}-{month}-{day}"
