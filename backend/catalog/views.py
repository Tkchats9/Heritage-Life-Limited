from django.contrib.auth import authenticate, get_user_model
from django.db.models import ProtectedError
from django.shortcuts import get_object_or_404
from rest_framework import status, viewsets
from rest_framework.exceptions import ValidationError
from rest_framework.authtoken.models import Token
from rest_framework.decorators import action, api_view, permission_classes, throttle_classes
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.permissions import AllowAny, IsAdminUser, IsAuthenticated
from rest_framework.response import Response
from rest_framework.throttling import AnonRateThrottle

from . import matching
from .models import Plan, PlatformSettings, Provider
from .serializers import (
    AdminPlanSerializer,
    PlatformSettingsSerializer,
    ProviderSerializer,
    PublicPlanDetailSerializer,
    PublicPlanListSerializer,
    UserSerializer,
)


def _choices(enum):
    return [{"value": v, "label": l} for v, l in enum.choices]


# public

@api_view(["GET"])
@permission_classes([AllowAny])
def options(request):
    active = Plan.objects.filter(is_active=True)
    return Response({
        "policy_types": _choices(Plan.PolicyType),
        "cover_types": _choices(Plan.CoverType),
        "benefit_types": _choices(Plan.BenefitType),
        "currencies": _choices(Plan.Currency),
        "price_statuses": _choices(Plan.PriceStatus),
        "provider_types": _choices(Provider.ProviderType),
        "sort_options": [{"value": k, "label": v} for k, v in matching.SORT_OPTIONS.items()],
        "default_sort": matching.DEFAULT_SORT,
        "stats": {
            "active_plans": active.count(),
            "providers": Provider.objects.filter(plans__is_active=True).distinct().count(),
        },
    })


@api_view(["GET"])
@permission_classes([AllowAny])
def plan_search(request):
    # criteria come from the query string, nothing is saved
    criteria = matching.Criteria.from_query(request.query_params)
    if criteria.errors:
        return Response({"errors": criteria.errors}, status=status.HTTP_400_BAD_REQUEST)

    plans = Plan.objects.filter(is_active=True).select_related("provider")
    result = matching.search(plans, criteria)
    ctx = {"request": request}
    return Response({
        "filtered": criteria.is_filtering,
        "sort": criteria.sort,
        "count": len(result["matches"]),
        "results": PublicPlanListSerializer(result["matches"], many=True, context=ctx).data,
        "closest": [
            {"plan": PublicPlanListSerializer(p, context=ctx).data, "differences": reasons}
            for p, reasons in result["closest"]
        ],
        "other_currency_count": result["other_currency"],
    })


@api_view(["GET"])
@permission_classes([AllowAny])
def plan_detail(request, pk):
    plan = get_object_or_404(Plan.objects.select_related("provider"), pk=pk, is_active=True)
    return Response(PublicPlanDetailSerializer(plan, context={"request": request}).data)


@api_view(["GET"])
@permission_classes([AllowAny])
def contact(request):
    return Response(PlatformSettingsSerializer(PlatformSettings.load()).data)


# auth

class LoginThrottle(AnonRateThrottle):
    rate = "10/min"


@api_view(["POST"])
@permission_classes([AllowAny])
@throttle_classes([LoginThrottle])
def login(request):
    user = authenticate(
        username=request.data.get("username", ""), password=request.data.get("password", "")
    )
    if user is None:
        return Response(
            {"detail": "Incorrect username or password."},
            status=status.HTTP_400_BAD_REQUEST,
        )
    token, _ = Token.objects.get_or_create(user=user)
    return Response({"token": token.key, "username": user.username, "is_admin": user.is_staff})


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def logout(request):
    Token.objects.filter(user=request.user).delete()
    return Response(status=status.HTTP_204_NO_CONTENT)


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def me(request):
    return Response({"username": request.user.username, "is_admin": request.user.is_staff})



# admin

class ProviderAdminViewSet(viewsets.ModelViewSet):
    queryset = Provider.objects.all().prefetch_related("plans")
    serializer_class = ProviderSerializer
    permission_classes = [IsAdminUser]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def destroy(self, request, *args, **kwargs):
        provider = self.get_object()
        logo = provider.logo
        try:
            provider.delete()
        except ProtectedError:
            n = provider.plans.count()
            return Response(
                {"detail": f"{provider.name} still has {n} plan{'s' if n != 1 else ''}. "
                           "Delete them or move them to another provider first."},
                status=status.HTTP_409_CONFLICT,
            )
        if logo:
            logo.delete(save=False)
        return Response(status=status.HTTP_204_NO_CONTENT)


@api_view(["GET", "PUT", "PATCH"])
@permission_classes([IsAdminUser])
def platform_settings(request):
    settings_obj = PlatformSettings.load()
    if request.method == "GET":
        return Response(PlatformSettingsSerializer(settings_obj).data)
    ser = PlatformSettingsSerializer(settings_obj, data=request.data, partial=request.method == "PATCH")
    ser.is_valid(raise_exception=True)
    ser.save()
    return Response(ser.data)


class UserAdminViewSet(viewsets.ModelViewSet):
    serializer_class = UserSerializer
    permission_classes = [IsAdminUser]
    http_method_names = ["get", "post", "patch", "delete"]

    def get_queryset(self):
        return get_user_model().objects.order_by("username")

    def destroy(self, request, *args, **kwargs):
        if self.get_object() == request.user:
            return Response({"detail": "You cannot delete your own account."}, status=status.HTTP_400_BAD_REQUEST)
        return super().destroy(request, *args, **kwargs)

    def perform_update(self, serializer):
        user = serializer.instance
        if user == self.request.user and (
            serializer.validated_data.get("is_active") is False or serializer.validated_data.get("is_staff") is False
        ):
            raise ValidationError({"detail": "You cannot deactivate yourself or remove your own admin rights."})
        serializer.save()
        if not user.is_active:
            Token.objects.filter(user=user).delete()  # log them out


class PlanAdminViewSet(viewsets.ModelViewSet):
    serializer_class = AdminPlanSerializer
    permission_classes = [IsAdminUser]

    def get_queryset(self):
        qs = Plan.objects.select_related("provider")
        provider = self.request.query_params.get("provider")
        if provider:
            qs = qs.filter(provider_id=provider)
        return qs

    @action(detail=True, methods=["post"])
    def toggle_active(self, request, pk=None):
        plan = self.get_object()
        plan.is_active = not plan.is_active
        plan.save(update_fields=["is_active", "updated_at"])
        return Response(self.get_serializer(plan).data)
