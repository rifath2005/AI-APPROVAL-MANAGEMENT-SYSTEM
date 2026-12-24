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


CURRENCY_ALIASES = {
    "USD": "USD", "$": "USD", "US$": "USD", "DOLLAR": "USD", "DOLLARS": "USD", "US DOLLAR": "USD", "US DOLLARS": "USD", "BUCK": "USD", "BUCKS": "USD",
    "EUR": "EUR", "€": "EUR", "EURO": "EUR", "EUROS": "EUR",
    "GBP": "GBP", "£": "GBP", "POUND": "GBP", "POUNDS": "GBP", "STERLING": "GBP", "BRITISH POUND": "GBP", "BRITISH POUNDS": "GBP",
    "INR": "INR", "₹": "INR", "RS": "INR", "RS.": "INR", "RUPEE": "INR", "RUPEES": "INR", "INDIAN RUPEE": "INR", "INDIAN RUPEES": "INR",
    "CAD": "CAD", "C$": "CAD", "CA$": "CAD", "CANADIAN DOLLAR": "CAD", "CANADIAN DOLLARS": "CAD",
    "AUD": "AUD", "A$": "AUD", "AU$": "AUD", "AUSTRALIAN DOLLAR": "AUD", "AUSTRALIAN DOLLARS": "AUD",
    "JPY": "JPY", "¥": "JPY", "YEN": "JPY", "JAPANESE YEN": "JPY",
    "SGD": "SGD", "S$": "SGD", "SG$": "SGD", "SINGAPORE DOLLAR": "SGD", "SINGAPORE DOLLARS": "SGD",
    "DAY": "Days", "DAYS": "Days",
}


def normalize_currency(currency: str | None) -> str:
    """Normalize currency symbols, names, or ISO codes to canonical currency code."""
    raw = (currency or "").strip()
    if not raw:
        return "USD"
    upper = raw.upper()
    if upper in CURRENCY_ALIASES:
        return CURRENCY_ALIASES[upper]
    if upper in CURRENCY_RATES:
        return upper
    return "USD"


def to_usd(amount: float | int | str | None, currency: str = "USD") -> float:
    """Convert an amount from a given currency to USD base currency."""
    curr = normalize_currency(currency).upper()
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

