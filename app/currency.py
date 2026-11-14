"""Currency conversion and exchange rates against USD base currency."""

CURRENCY_RATES = {
    "USD": 1.0,
    "EUR": 1.08,
    "GBP": 1.28,
    "INR": 0.012,
    "CAD": 0.74,
    "AUD": 0.66,
    "JPY": 0.0065,
    "SGD": 0.75,
}

CURRENCY_SYMBOLS = {
    "USD": "$",
    "EUR": "€",
    "GBP": "£",
    "INR": "₹",
    "CAD": "C$",
    "AUD": "A$",
    "JPY": "¥",
    "SGD": "S$",
}


def to_usd(amount: float | int | str | None, currency: str = "USD") -> float:
    """Convert an amount from a given currency to USD base currency."""
    curr = (currency or "USD").upper().strip()
    if curr in ("DAYS", "DAY"):
        try:
            return float(amount or 0.0)
        except (ValueError, TypeError):
            return 0.0
    try:
        val = float(amount or 0.0)
    except (ValueError, TypeError):
        val = 0.0
    rate = CURRENCY_RATES.get(curr, 1.0)
    return round(val * rate, 2)


def format_currency(amount: float | int | str | None, currency: str = "USD") -> str:
    """Format an amount with its currency symbol or day units for leave requests."""
    curr = (currency or "USD").upper().strip()
    try:
        val = float(amount or 0.0)
    except (ValueError, TypeError):
        val = 0.0
    if curr in ("DAYS", "DAY"):
        days_label = "Day" if val == 1 else "Days"
        val_str = f"{int(val)}" if val.is_integer() else f"{val:.1f}"
        return f"{val_str} {days_label}"
    sym = CURRENCY_SYMBOLS.get(curr, "$")
    return f"{sym}{val:,.2f}"

