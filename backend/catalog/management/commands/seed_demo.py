# fake providers/plans for local dev. all names and contacts are made up
from datetime import date, timedelta
from decimal import Decimal

from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand
from django.db import transaction

from catalog.models import Plan, Provider

from ._demo_logos import attach_logo

D = Decimal
TODAY = date.today()

PROVIDERS = [
    dict(name="Harmony Demo Funeral Assurance", provider_type="funeral_assurer"),
    dict(name="Evergreen Sample Life Assurance", provider_type="life_assurer"),
    dict(name="Unity Sample Funeral Services", provider_type="funeral_services"),
    dict(name="Sunrise Sample Life Assurance", provider_type="life_assurer"),
    dict(name="Bridgeway Demo Brokers", provider_type="broker"),
]

COMMON_EXCLUSIONS = (
    "Suicide within the first 12 months. Death from a pre-existing condition during the "
    "waiting period. Claims made more than 6 months after death."
)

PLANS = [
    ("Harmony Demo Funeral Assurance", dict(
        name="Basic Individual", policy_type="funeral", cover_type="individual", monthly_premium=D("4.50"),
        benefit_type="cash", benefit_amount=D("1000"), people_covered=1,
        who_is_covered="Main member only", min_entry_age=18, max_entry_age=65,
        waiting_period_months=3, main_exclusions=COMMON_EXCLUSIONS, days_old=12)),
    ("Harmony Demo Funeral Assurance", dict(
        name="Standard Family", policy_type="funeral", cover_type="family", monthly_premium=D("9.00"),
        benefit_type="both", benefit_amount=D("2000"), people_covered=6,
        who_is_covered="Main member, spouse and up to 4 children",
        services_description="Standard coffin, hearse within 100 km, tent and chairs.",
        min_entry_age=18, max_entry_age=65, child_age_limit=21,
        waiting_period_months=6, main_exclusions=COMMON_EXCLUSIONS, days_old=12)),
    ("Harmony Demo Funeral Assurance", dict(
        name="Premium Family", policy_type="funeral", cover_type="family", monthly_premium=D("15.00"),
        benefit_type="both", benefit_amount=D("3500"), people_covered=8,
        who_is_covered="Main member, spouse and up to 6 children",
        services_description="Casket, hearse and bus within 300 km, catering support, repatriation within Zimbabwe.",
        min_entry_age=18, max_entry_age=70, child_age_limit=21,
        waiting_period_months=6, main_exclusions=COMMON_EXCLUSIONS, days_old=12,
        price_status="confirmed")),
    ("Evergreen Sample Life Assurance", dict(
        name="Solo Cash Plan", policy_type="funeral", cover_type="individual", monthly_premium=D("6.00"),
        benefit_type="cash", benefit_amount=D("2500"), people_covered=1,
        who_is_covered="Main member only", min_entry_age=18, max_entry_age=60,
        waiting_period_months=6, main_exclusions=COMMON_EXCLUSIONS + " Deaths from war or riot.",
        days_old=40)),
    ("Evergreen Sample Life Assurance", dict(
        name="Family Cash Plan", policy_type="funeral", cover_type="family", monthly_premium=D("12.00"),
        benefit_type="cash", benefit_amount=D("3000"), people_covered=6,
        who_is_covered="Main member, spouse and up to 4 children (children receive half the benefit)",
        min_entry_age=18, max_entry_age=60, child_age_limit=18,
        waiting_period_months=6, main_exclusions=COMMON_EXCLUSIONS, days_old=40)),
    ("Evergreen Sample Life Assurance", dict(
        name="Extended Family Plus", policy_type="funeral", cover_type="extended_group", monthly_premium=D("22.00"),
        benefit_type="cash", benefit_amount=D("5000"), people_covered=12,
        who_is_covered="Main member, spouse, children, both sets of parents and 2 other relatives",
        min_entry_age=18, max_entry_age=65, child_age_limit=21,
        waiting_period_months=9, main_exclusions=COMMON_EXCLUSIONS, days_old=240)),
    ("Unity Sample Funeral Services", dict(
        name="Dignity Services Individual", policy_type="funeral", cover_type="individual", monthly_premium=D("3.50"),
        benefit_type="services", benefit_amount=D("900"), people_covered=1,
        who_is_covered="Main member only",
        services_description="Basic coffin, body preparation, hearse within 50 km.",
        min_entry_age=18, max_entry_age=75, waiting_period_months=3,
        main_exclusions="Services outside the provider's branch areas. " + COMMON_EXCLUSIONS,
        days_old=5)),
    ("Unity Sample Funeral Services", dict(
        name="Family Services Plan", policy_type="funeral", cover_type="family", monthly_premium=D("8.00"),
        benefit_type="services", benefit_amount=D("1800"), people_covered=7,
        who_is_covered="Main member, spouse and up to 5 children",
        services_description="Coffin, hearse and bus within 150 km, grave equipment, tent.",
        min_entry_age=18, max_entry_age=70, child_age_limit=23, waiting_period_months=3,
        main_exclusions="Services outside the provider's branch areas. " + COMMON_EXCLUSIONS,
        days_old=5)),
    ("Unity Sample Funeral Services", dict(
        name="Church Group Plan", policy_type="funeral", cover_type="extended_group", monthly_premium=D("35.00"),
        benefit_type="services", benefit_amount=D("6000"), people_covered=20,
        who_is_covered="Up to 20 members of a registered church or association",
        services_description="Full funeral service for each member, including transport for mourners within 200 km.",
        min_entry_age=18, max_entry_age=75, waiting_period_months=6,
        main_exclusions="Group must keep at least 10 paying members. " + COMMON_EXCLUSIONS,
        days_old=60)),
    ("Bridgeway Demo Brokers", dict(
        name="Burial Society Group Cover", policy_type="funeral", cover_type="extended_group", monthly_premium=D("18.00"),
        benefit_type="both", benefit_amount=D("4000"), people_covered=15,
        who_is_covered="Burial society members and registered dependants, up to 15 people",
        services_description="Coffin and hearse, plus a cash grocery allowance.",
        min_entry_age=18, max_entry_age=70, child_age_limit=21, waiting_period_months=6,
        main_exclusions=COMMON_EXCLUSIONS, days_old=20)),
    ("Bridgeway Demo Brokers", dict(
        name="Family Cover (ZWG)", policy_type="funeral", cover_type="family", monthly_premium=D("240.00"),
        currency="ZWG", benefit_type="cash", benefit_amount=D("60000"), people_covered=6,
        who_is_covered="Main member, spouse and up to 4 children",
        min_entry_age=18, max_entry_age=65, child_age_limit=21, waiting_period_months=6,
        main_exclusions=COMMON_EXCLUSIONS, days_old=20)),
    ("Bridgeway Demo Brokers", dict(
        name="Legacy Saver (withdrawn)", policy_type="funeral", cover_type="individual", monthly_premium=D("5.00"),
        benefit_type="cash", benefit_amount=D("1500"), people_covered=1,
        who_is_covered="Main member only", waiting_period_months=6,
        main_exclusions=COMMON_EXCLUSIONS, days_old=400, is_active=False)),
]

LIFE_EXCLUSIONS = (
    "Suicide within the first 24 months. Death from a pre-existing condition that was not disclosed. "
    "Death while committing a crime."
)

LIFE_PLANS = [
    ("Evergreen Sample Life Assurance", dict(
        name="Term Protect 10", policy_type="term_life", cover_type="individual", monthly_premium=D("7.00"),
        benefit_type="cash", benefit_amount=D("25000"), policy_term_years=10, people_covered=1,
        who_is_covered="Policyholder only", min_entry_age=18, max_entry_age=55,
        waiting_period_months=0, extra_benefits="Double payout for accidental death.",
        main_exclusions=LIFE_EXCLUSIONS, days_old=10)),
    ("Evergreen Sample Life Assurance", dict(
        name="Term Protect 20", policy_type="term_life", cover_type="individual", monthly_premium=D("12.50"),
        benefit_type="cash", benefit_amount=D("50000"), policy_term_years=20, people_covered=1,
        who_is_covered="Policyholder only", min_entry_age=18, max_entry_age=50,
        waiting_period_months=0, extra_benefits="Double payout for accidental death. Premiums waived if permanently disabled.",
        main_exclusions=LIFE_EXCLUSIONS, days_old=10, price_status="confirmed")),
    ("Evergreen Sample Life Assurance", dict(
        name="Lifetime Cover", policy_type="whole_life", cover_type="individual", monthly_premium=D("28.00"),
        benefit_type="cash", benefit_amount=D("15000"), people_covered=1,
        who_is_covered="Policyholder only", min_entry_age=18, max_entry_age=60,
        waiting_period_months=6, extra_benefits="Premiums waived if permanently disabled.",
        main_exclusions=LIFE_EXCLUSIONS, days_old=30)),
    ("Sunrise Sample Life Assurance", dict(
        name="Family Term Plan", policy_type="term_life", cover_type="family", monthly_premium=D("15.00"),
        benefit_type="cash", benefit_amount=D("40000"), policy_term_years=15, people_covered=2,
        who_is_covered="Policyholder and spouse (joint life, pays on the first death)",
        min_entry_age=21, max_entry_age=55, waiting_period_months=0,
        extra_benefits="25% of the cover paid early on diagnosis of a listed critical illness.",
        main_exclusions=LIFE_EXCLUSIONS, days_old=8)),
    ("Sunrise Sample Life Assurance", dict(
        name="Whole Life Legacy", policy_type="whole_life", cover_type="individual", monthly_premium=D("22.00"),
        benefit_type="cash", benefit_amount=D("10000"), people_covered=1,
        who_is_covered="Policyholder only", min_entry_age=25, max_entry_age=65,
        waiting_period_months=12, main_exclusions=LIFE_EXCLUSIONS, days_old=8)),
    ("Sunrise Sample Life Assurance", dict(
        name="Starter Term (ZWG)", policy_type="term_life", cover_type="individual", currency="ZWG",
        monthly_premium=D("120.00"), benefit_type="cash", benefit_amount=D("300000"), policy_term_years=5,
        people_covered=1, who_is_covered="Policyholder only", min_entry_age=18, max_entry_age=45,
        waiting_period_months=0, main_exclusions=LIFE_EXCLUSIONS, days_old=15)),
]


class Command(BaseCommand):
    help = "Load fictional demo providers and life insurance plans (replaces existing demo records)."

    def add_arguments(self, parser):
        parser.add_argument(
            "--admin-password",
            help="Also create or reset a staff user called 'admin' with this password.",
        )

    @transaction.atomic
    def handle(self, *args, **opts):
        names = [p["name"] for p in PROVIDERS]
        Plan.objects.filter(provider__name__in=names).delete()
        for old in Provider.objects.filter(name__in=names):
            if old.logo:
                old.logo.delete(save=False)
            old.delete()

        providers = {p["name"]: Provider.objects.create(**p) for p in PROVIDERS}
        for provider in providers.values():
            attach_logo(provider)
        for provider_name, data in PLANS + LIFE_PLANS:
            data = dict(data)
            data["last_updated"] = TODAY - timedelta(days=data.pop("days_old"))
            
            Plan.objects.create(provider=providers[provider_name], **data)

        verbose = opts.get("verbosity", 1) > 0
        verbose and self.stdout.write(self.style.SUCCESS(
            f"Loaded {len(PROVIDERS)} fictional providers and {len(PLANS) + len(LIFE_PLANS)} plans."
        ))

        if opts.get("admin_password"):
            User = get_user_model()
            user, created = User.objects.get_or_create(username="admin")
            user.is_staff = True
            user.is_superuser = True
            user.set_password(opts["admin_password"])
            user.save()
            verbose and self.stdout.write(self.style.SUCCESS(
                f"{'Created' if created else 'Updated'} administrator 'admin'."
            ))
