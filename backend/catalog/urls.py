from django.urls import include, path
from rest_framework.routers import DefaultRouter

from . import views

router = DefaultRouter()
router.register("providers", views.ProviderAdminViewSet, basename="admin-provider")
router.register("plans", views.PlanAdminViewSet, basename="admin-plan")
router.register("users", views.UserAdminViewSet, basename="admin-user")

urlpatterns = [
    path("options/", views.options, name="options"),
    path("plans/", views.plan_search, name="plan-search"),
    path("plans/<int:pk>/", views.plan_detail, name="plan-detail"),
    path("contact/", views.contact, name="contact"),
    path("admin/settings/", views.platform_settings, name="admin-settings"),
    path("auth/login/", views.login, name="login"),
    path("auth/logout/", views.logout, name="logout"),
    path("auth/me/", views.me, name="me"),
    path("admin/", include(router.urls)),
]
