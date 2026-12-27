# plan filtering, closest-match scoring and sorting
from dataclasses import dataclass, field
from decimal import Decimal, InvalidOperation

SORT_OPTIONS = {
    "premium_asc": "Monthly premium, lowest first",
    "premium_desc": "Monthly premium, highest first",
    "benefit_desc": "Cover amount, highest first",
    "waiting_asc": "Waiting period, shortest first",
    "people_desc": "People covered, most first",
    "updated_desc": "Most recently updated first",
    "provider_asc": "Provider name, A to Z",
}
DEFAULT_SORT = "premium_asc"
DEFAULT_CURRENCY = "USD"
CLOSEST_LIMIT = 3


def _decimal(value):
    if value in (None, ""):
        return None
    try:
        d = Decimal(str(value))
    except (InvalidOperation, ValueError):
        raise ValueError(f"'{value}' is not a number")
    if d < 0:
        raise ValueError("Numbers cannot be negative")
    return d


def _int(value):
    d = _decimal(value)
    return None if d is None else int(d)


@dataclass
class Criteria:
    currency: str | None = None
    max_premium: Decimal | None = None
    policy_type: str | None = None
    cover_type: str | None = None
    age: int | None = None
    people: int | None = None
    benefit_type: str | None = None
    min_benefit: Decimal | None = None
    max_waiting_months: int | None = None
    sort: str = DEFAULT_SORT
    errors: dict = field(default_factory=dict)

    @classmethod
    def from_query(cls, params):
        c = cls()
        c.currency = (params.get("currency") or "").upper() or None
        c.policy_type = params.get("policy_type") or None
        c.cover_type = params.get("cover_type") or None
        c.benefit_type = params.get("benefit_type") or None
        c.sort = params.get("sort") or DEFAULT_SORT
        if c.sort not in SORT_OPTIONS:
            c.errors["sort"] = "Unknown sort option"
        for attr, conv in (
            ("max_premium", _decimal),
            ("people", _int),
            ("age", _int),
            ("min_benefit", _decimal),
            ("max_waiting_months", _int),
        ):
            try:
                setattr(c, attr, conv(params.get(attr)))
            except ValueError as exc:
                c.errors[attr] = str(exc)
        # amounts only make sense in one currency
        if not c.currency and (c.max_premium is not None or c.min_benefit is not None):
            c.currency = DEFAULT_CURRENCY
        return c

    @property
    def is_filtering(self):
        return any(
            v is not None
            for v in (self.max_premium, self.policy_type, self.cover_type, self.age, self.people,
                      self.benefit_type, self.min_benefit, self.max_waiting_months)
        )


def _benefit_type_ok(wanted, offered):
    if not wanted:
        return True
    if wanted == "both":
        return offered == "both"
    return offered in (wanted, "both")


def differences(plan, c):
    # returns (score, reasons). 0 = matches everything, bigger = further off
    score = 0.0
    reasons = []
    cur = plan.currency

    if c.max_premium is not None and plan.monthly_premium > c.max_premium:
        over = plan.monthly_premium - c.max_premium
        score += float(over / c.max_premium) if c.max_premium else 1.0
        reasons.append(f"{cur} {over:.2f} a month over your budget")
    if c.policy_type and plan.policy_type != c.policy_type:
        score += 2.0
        reasons.append(f"Different type of policy ({plan.get_policy_type_display()})")
    if c.cover_type and plan.cover_type != c.cover_type:
        score += 1.0
        reasons.append(f"Covers a different group ({plan.get_cover_type_display()})")
    if c.age is not None and not (plan.min_entry_age <= c.age <= plan.max_entry_age):
        gap = plan.min_entry_age - c.age if c.age < plan.min_entry_age else c.age - plan.max_entry_age
        score += 1.0 + gap / 10
        reasons.append(f"You can join only between ages {plan.min_entry_age} and {plan.max_entry_age}")
    if c.people and plan.people_covered < c.people:
        short = c.people - plan.people_covered
        score += short / c.people
        reasons.append(f"Covers {plan.people_covered} {'person' if plan.people_covered == 1 else 'people'}, {short} fewer than you need")
    if not _benefit_type_ok(c.benefit_type, plan.benefit_type):
        score += 0.5
        reasons.append(f"Pays {plan.get_benefit_type_display().lower()} instead")
    if c.min_benefit is not None and plan.benefit_amount < c.min_benefit:
        short = c.min_benefit - plan.benefit_amount
        score += float(short / c.min_benefit) if c.min_benefit else 1.0
        reasons.append(f"Cover amount is {cur} {short:.2f} below your minimum")
    if c.max_waiting_months is not None and plan.waiting_period_months > c.max_waiting_months:
        extra = plan.waiting_period_months - c.max_waiting_months
        score += extra / max(c.max_waiting_months, 1)
        reasons.append(f"Waiting period is {extra} month{'s' if extra != 1 else ''} longer than you want")
    return score, reasons


def sort_plans(plans, sort):
    keys = {
        "premium_asc": lambda p: (p.currency, p.monthly_premium),
        "premium_desc": lambda p: (p.currency, -p.monthly_premium),
        "benefit_desc": lambda p: (p.currency, -p.benefit_amount),
        "waiting_asc": lambda p: (p.waiting_period_months, p.monthly_premium),
        "people_desc": lambda p: (-p.people_covered, p.monthly_premium),
        "updated_desc": lambda p: (-p.last_updated.toordinal(), p.monthly_premium),
        "provider_asc": lambda p: (p.provider.name.lower(), p.name.lower()),
    }
    return sorted(plans, key=keys.get(sort, keys[DEFAULT_SORT]))


def search(plans, c):
    # closest is only filled when there are no matches
    plans = list(plans)
    other_currency = 0
    if c.currency:
        in_cur = [p for p in plans if p.currency == c.currency]
        other_currency = len(plans) - len(in_cur)
        plans = in_cur

    scored = [(p, *differences(p, c)) for p in plans]
    matches = [p for p, score, _ in scored if score == 0]
    closest = []
    if not matches:
        scored.sort(key=lambda t: (t[1], t[0].monthly_premium))
        closest = [(p, reasons) for p, _, reasons in scored[:CLOSEST_LIMIT]]
    return {
        "matches": sort_plans(matches, c.sort),
        "closest": closest,
        "other_currency": other_currency,
    }
