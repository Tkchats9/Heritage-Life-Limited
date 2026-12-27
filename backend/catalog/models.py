from datetime import date

from django.core.validators import MinValueValidator
from django.db import models


class Provider(models.Model):
    class ProviderType(models.TextChoices):
        LIFE_ASSURER = "life_assurer", "Life assurer"
        FUNERAL_ASSURER = "funeral_assurer", "Funeral assurance company"
        FUNERAL_SERVICES = "funeral_services", "Funeral service provider"
        BROKER = "broker", "Insurance broker"
        AGENT = "agent", "Insurance agent"
        OTHER = "other", "Other"

    name = models.CharField(max_length=150, unique=True)
    provider_type = models.CharField(
        max_length=30, choices=ProviderType.choices, default=ProviderType.FUNERAL_ASSURER
    )
    logo = models.ImageField(upload_to="logos/", blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["name"]

    def __str__(self):
        return self.name


class PlatformSettings(models.Model):
    # single row (pk=1), use load()
    contact_person = models.CharField("Contact person or desk", max_length=120, blank=True)
    phone = models.CharField(max_length=40, blank=True)
    whatsapp = models.CharField("WhatsApp number", max_length=40, blank=True)
    email = models.EmailField(blank=True)
    website = models.URLField(blank=True)
    address = models.TextField(blank=True)
    office_hours = models.CharField(max_length=120, blank=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "platform settings"
        verbose_name_plural = "platform settings"

    def __str__(self):
        return "Platform contact details"

    def save(self, *args, **kwargs):
        self.pk = 1
        super().save(*args, **kwargs)

    @classmethod
    def load(cls):
        obj, _ = cls.objects.get_or_create(pk=1)
        return obj


class Plan(models.Model):
    class PolicyType(models.TextChoices):
        TERM_LIFE = "term_life", "Term life"
        WHOLE_LIFE = "whole_life", "Whole of life"
        FUNERAL = "funeral", "Funeral cover"

    class CoverType(models.TextChoices):
        INDIVIDUAL = "individual", "Individual"
        FAMILY = "family", "Family or joint"
        EXTENDED_GROUP = "extended_group", "Extended family or group"

    class Currency(models.TextChoices):
        USD = "USD", "US dollar (USD)"
        ZWG = "ZWG", "Zimbabwe Gold (ZWG)"

    class BenefitType(models.TextChoices):
        CASH = "cash", "Cash payout"
        SERVICES = "services", "Funeral services"
        BOTH = "both", "Cash and funeral services"

    class PriceStatus(models.TextChoices):
        INDICATIVE = "indicative", "Indicative (confirm with provider)"
        CONFIRMED = "confirmed", "Confirmed by provider"
    test3 = models.CharField(max_length=10, default="mydata")

    provider = models.ForeignKey(Provider, on_delete=models.PROTECT, related_name="plans")
    name = models.CharField(max_length=150)
    policy_type = models.CharField(max_length=20, choices=PolicyType.choices)
    cover_type = models.CharField(
        max_length=20, choices=CoverType.choices, help_text="Who the policy covers."
    )
    monthly_premium = models.DecimalField(
        max_digits=12, decimal_places=2, validators=[MinValueValidator(0)]
    )
    currency = models.CharField(
        max_length=3, choices=Currency.choices, default=Currency.USD,
        help_text="Currency of both the premium and the benefit amount.",
    )
    price_status = models.CharField(
        max_length=12, choices=PriceStatus.choices, default=PriceStatus.INDICATIVE
    )
    benefit_type = models.CharField(max_length=10, choices=BenefitType.choices)
    benefit_amount = models.DecimalField(
        max_digits=12, decimal_places=2, validators=[MinValueValidator(0)],
        help_text="Sum assured: the amount paid on death, or the stated value of funeral services.",
    )
    policy_term_years = models.PositiveSmallIntegerField(
        null=True, blank=True,
        help_text="How many years the cover lasts. Leave blank for cover that lasts for life.",
    )
    extra_benefits = models.TextField(
        blank=True, help_text="Riders or extras, e.g. disability, critical illness, premium waiver."
    )
    services_description = models.TextField(
        blank=True, help_text="What services are provided, e.g. coffin, hearse, transport."
    )
    people_covered = models.PositiveSmallIntegerField(
        validators=[MinValueValidator(1)], help_text="Maximum number of people covered."
    )
    who_is_covered = models.CharField(
        max_length=255, blank=True,
        help_text="Plain-language description, e.g. 'Main member, spouse and up to 4 children'.",
    )
    min_entry_age = models.PositiveSmallIntegerField(default=18)
    max_entry_age = models.PositiveSmallIntegerField(default=65)
    child_age_limit = models.PositiveSmallIntegerField(
        null=True, blank=True, help_text="Children covered up to this age (leave blank if none)."
    )
    waiting_period_months = models.PositiveSmallIntegerField(
        default=0, help_text="Months before a natural-death claim can be made."
    )
    main_exclusions = models.TextField(blank=True)
    buy_url = models.URLField(blank=True, help_text="Where a client can apply or buy.")
    last_updated = models.DateField(default=date.today)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["provider__name", "monthly_premium"]
        constraints = [
            models.UniqueConstraint(fields=["provider", "name"], name="unique_plan_name_per_provider")
        ]

    def __str__(self):
        return f"{self.provider.name} – {self.name}"
