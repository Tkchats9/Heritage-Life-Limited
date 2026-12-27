from django.contrib import admin

from .models import Plan, PlatformSettings, Provider


class PlanInline(admin.TabularInline):
    model = Plan
    extra = 0
    fields = ["name", "policy_type", "cover_type", "monthly_premium", "currency", "is_active"]


@admin.register(Provider)
class ProviderAdmin(admin.ModelAdmin):
    list_display = ["name", "provider_type"]
    search_fields = ["name"]
    inlines = [PlanInline]


@admin.register(PlatformSettings)
class PlatformSettingsAdmin(admin.ModelAdmin):
    def has_add_permission(self, request):
        return not PlatformSettings.objects.exists()

    def has_delete_permission(self, request, obj=None):
        return False


@admin.register(Plan)
class PlanAdmin(admin.ModelAdmin):
    list_display = ["name", "provider", "policy_type", "cover_type", "monthly_premium", "currency", "is_active", "last_updated"]
    list_filter = ["is_active", "policy_type", "cover_type", "currency", "provider"]
    search_fields = ["name", "provider__name"]
