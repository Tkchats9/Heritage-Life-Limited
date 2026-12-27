from datetime import date, timedelta

from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from rest_framework import serializers

from .models import Plan, PlatformSettings, Provider

STALE_AFTER_DAYS = 180


class ProviderSerializer(serializers.ModelSerializer):
    plan_count = serializers.IntegerField(source="plans.count", read_only=True)
    provider_type_label = serializers.CharField(source="get_provider_type_display", read_only=True)
    remove_logo = serializers.BooleanField(write_only=True, required=False, default=False)

    class Meta:
        model = Provider
        fields = [
            "id", "name", "provider_type", "provider_type_label", "logo", "remove_logo", "plan_count",
            "created_at", "updated_at",
        ]
        read_only_fields = ["created_at", "updated_at"]

    def validate_logo(self, value):
        if value and value.size > 1024 * 1024:
            raise serializers.ValidationError("Logo must be 1 MB or smaller.")
        return value

    def update(self, instance, validated_data):
        if validated_data.pop("remove_logo", False) and "logo" not in validated_data:
            instance.logo.delete(save=False)
            instance.logo = None
        return super().update(instance, validated_data)

    def create(self, validated_data):
        validated_data.pop("remove_logo", None)
        return super().create(validated_data)


class ProviderSummarySerializer(serializers.ModelSerializer):
    class Meta:
        model = Provider
        fields = ["id", "name", "logo"]


class ProviderPublicSerializer(serializers.ModelSerializer):
    provider_type_label = serializers.CharField(source="get_provider_type_display", read_only=True)

    class Meta:
        model = Provider
        fields = ["id", "name", "provider_type_label", "logo"]


class PlatformSettingsSerializer(serializers.ModelSerializer):
    class Meta:
        model = PlatformSettings
        fields = [
            "contact_person", "phone", "whatsapp", "email", "website", "address",
            "office_hours", "updated_at",
        ]
        read_only_fields = ["updated_at"]


class _PlanLabelsMixin(serializers.Serializer):
    policy_type_label = serializers.CharField(source="get_policy_type_display", read_only=True)
    cover_type_label = serializers.CharField(source="get_cover_type_display", read_only=True)
    benefit_type_label = serializers.CharField(source="get_benefit_type_display", read_only=True)
    price_status_label = serializers.CharField(source="get_price_status_display", read_only=True)
    is_stale = serializers.SerializerMethodField()

    def get_is_stale(self, obj):
        return obj.last_updated < date.today() - timedelta(days=STALE_AFTER_DAYS)


PUBLIC_LIST_FIELDS = [
    "id", "name", "provider", "policy_type", "policy_type_label", "cover_type", "cover_type_label", "monthly_premium", "currency",
    "price_status", "price_status_label", "benefit_type", "benefit_type_label",
    "benefit_amount", "policy_term_years", "people_covered", "who_is_covered",
    "waiting_period_months", "last_updated", "is_stale",
]


class PublicPlanListSerializer(_PlanLabelsMixin, serializers.ModelSerializer):
    provider = ProviderSummarySerializer(read_only=True)

    class Meta:
        model = Plan
        fields = PUBLIC_LIST_FIELDS


class PublicPlanDetailSerializer(_PlanLabelsMixin, serializers.ModelSerializer):
    provider = ProviderPublicSerializer(read_only=True)

    class Meta:
        model = Plan
        fields = PUBLIC_LIST_FIELDS + [
            "services_description", "extra_benefits", "min_entry_age", "max_entry_age",
            "child_age_limit", "main_exclusions", "buy_url",
        ]


class AdminPlanSerializer(_PlanLabelsMixin, serializers.ModelSerializer):
    provider_name = serializers.CharField(source="provider.name", read_only=True)

    class Meta:
        model = Plan
        fields = [
            "id", "provider", "provider_name", "name", "policy_type", "policy_type_label",
            "cover_type", "cover_type_label",
            "monthly_premium", "currency", "price_status", "price_status_label",
            "benefit_type", "benefit_type_label", "benefit_amount", "policy_term_years",
            "services_description", "extra_benefits",
            "people_covered", "who_is_covered", "min_entry_age", "max_entry_age",
            "child_age_limit", "waiting_period_months", "main_exclusions", "buy_url",
            "last_updated", "is_active", "is_stale", "created_at", "updated_at",
        ]
        read_only_fields = ["created_at", "updated_at"]

    def validate(self, attrs):
        lo = attrs.get("min_entry_age", getattr(self.instance, "min_entry_age", None))
        hi = attrs.get("max_entry_age", getattr(self.instance, "max_entry_age", None))
        if lo is not None and hi is not None and lo > hi:
            raise serializers.ValidationError(
                {"max_entry_age": "Maximum entry age must be at least the minimum entry age."}
            )
        if attrs.get("policy_type", getattr(self.instance, "policy_type", None)) == "term_life" and not attrs.get(
            "policy_term_years", getattr(self.instance, "policy_term_years", None)
        ):
            raise serializers.ValidationError(
                {"policy_term_years": "Enter how many years a term life policy lasts."}
            )
        if attrs.get("last_updated") and attrs["last_updated"] > date.today():
            raise serializers.ValidationError({"last_updated": "Date cannot be in the future."})
        return attrs


class UserSerializer(serializers.ModelSerializer):
    # is_admin = is_staff

    is_admin = serializers.BooleanField(source="is_staff", required=False)
    password = serializers.CharField(write_only=True, required=False, allow_blank=False, style={"input_type": "password"})

    class Meta:
        model = get_user_model()
        fields = ["id", "username", "first_name", "last_name", "email", "is_admin", "is_active", "password", "last_login", "date_joined"]
        read_only_fields = ["last_login", "date_joined"]

    def validate(self, attrs):
        if not self.instance and not attrs.get("password"):
            raise serializers.ValidationError({"password": "Set a password for the new user."})
        if attrs.get("password"):
            validate_password(attrs["password"], self.instance)
        return attrs

    def create(self, validated_data):
        password = validated_data.pop("password")
        user = get_user_model()(**validated_data)
        user.is_superuser = user.is_staff
        user.set_password(password)
        user.save()
        return user

    def update(self, instance, validated_data):
        password = validated_data.pop("password", None)
        for k, v in validated_data.items():
            setattr(instance, k, v)
        if "is_staff" in validated_data:
            instance.is_superuser = instance.is_staff
        if password:
            instance.set_password(password)
        instance.save()
        return instance
