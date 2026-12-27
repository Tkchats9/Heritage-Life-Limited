from django.contrib.auth import get_user_model
from django.core.management import call_command
import tempfile

from django.test import TestCase, override_settings
from rest_framework.test import APIClient

from .models import Plan


TEST_MEDIA = tempfile.mkdtemp(prefix="heritage-test-media-")


@override_settings(MEDIA_ROOT=TEST_MEDIA)
class PublicApiTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        call_command("seed_demo", verbosity=0)

    def setUp(self):
        self.c = APIClient()
        user, _ = get_user_model().objects.get_or_create(username="viewer")
        self.c.force_authenticate(user)

    def test_client_pages_are_public_admin_is_not(self):
        anon = APIClient()
        plan_id = Plan.objects.filter(is_active=True).first().pk
        for url in ("/api/options/", "/api/plans/", f"/api/plans/{plan_id}/", "/api/contact/"):
            self.assertEqual(anon.get(url).status_code, 200, url)
        for url in ("/api/auth/me/", "/api/admin/plans/", "/api/admin/providers/", "/api/admin/users/", "/api/admin/settings/"):
            self.assertEqual(anon.get(url).status_code, 401, url)

    def test_home_lists_only_active_plans(self):
        r = self.c.get("/api/plans/")
        self.assertEqual(r.status_code, 200)
        names = [p["name"] for p in r.data["results"]]
        self.assertEqual(len(names), 17)
        self.assertNotIn("Legacy Saver (withdrawn)", names)
        self.assertFalse(r.data["filtered"])

    def test_budget_and_expectations_filter(self):
        r = self.c.get("/api/plans/", {
            "currency": "USD", "max_premium": "10", "cover_type": "family",
            "people": "6", "benefit_type": "services", "max_waiting_months": "6",
        })
        names = [p["name"] for p in r.data["results"]]
        self.assertEqual(names, ["Family Services Plan", "Standard Family"])
        self.assertEqual(r.data["closest"], [])
        self.assertEqual(r.data["other_currency_count"], 2)

    def test_no_match_returns_closest_with_reasons(self):
        r = self.c.get("/api/plans/", {
            "currency": "USD", "max_premium": "5", "cover_type": "family", "people": "6",
        })
        self.assertEqual(r.data["count"], 0)
        self.assertEqual(len(r.data["closest"]), 3)
        first = r.data["closest"][0]
        self.assertEqual(first["plan"]["name"], "Family Services Plan")
        self.assertTrue(any("over your budget" in d for d in first["differences"]))

    def test_budget_without_currency_defaults_to_usd(self):
        r = self.c.get("/api/plans/", {"max_premium": "300"})
        self.assertTrue(all(p["currency"] == "USD" for p in r.data["results"]))
        self.assertEqual(r.data["other_currency_count"], 2)

    def test_life_filters_policy_type_age_and_cover_amount(self):
        r = self.c.get("/api/plans/", {
            "currency": "USD", "policy_type": "term_life", "age": "52", "min_benefit": "20000",
        })
        names = [p["name"] for p in r.data["results"]]
        self.assertEqual(names, ["Term Protect 10", "Family Term Plan"])
        self.assertTrue(all(p["policy_term_years"] for p in r.data["results"]))

    def test_age_outside_limits_is_explained(self):
        r = self.c.get("/api/plans/", {"currency": "USD", "policy_type": "whole_life", "age": "70"})
        self.assertEqual(r.data["count"], 0)
        self.assertTrue(any("ages" in d for d in r.data["closest"][0]["differences"]))

    def test_sorting(self):
        r = self.c.get("/api/plans/", {"currency": "USD", "sort": "benefit_desc"})
        amounts = [float(p["benefit_amount"]) for p in r.data["results"]]
        self.assertEqual(amounts, sorted(amounts, reverse=True))

    def test_bad_input_is_rejected(self):
        r = self.c.get("/api/plans/", {"max_premium": "abc"})
        self.assertEqual(r.status_code, 400)

    def test_detail_hides_inactive_plans(self):
        r = self.c.get("/api/plans/")
        pid = r.data["results"][0]["id"]
        d = self.c.get(f"/api/plans/{pid}/")
        self.assertEqual(d.status_code, 200)
        self.assertNotIn("phone", d.data["provider"])
        self.assertTrue(d.data["provider"]["logo"])
        self.assertIn("main_exclusions", d.data)
        from catalog.models import Plan
        hidden = Plan.objects.get(is_active=False)
        self.assertEqual(self.c.get(f"/api/plans/{hidden.id}/").status_code, 404)


@override_settings(MEDIA_ROOT=TEST_MEDIA)
class AdminApiTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        call_command("seed_demo", verbosity=0, admin_password="pw-for-tests")
        get_user_model().objects.create_user("client", password="pw-client")

    def setUp(self):
        self.c = APIClient()

    def login(self, username="admin", password="pw-for-tests"):
        r = self.c.post("/api/auth/login/", {"username": username, "password": password}, format="json")
        if r.status_code == 200:
            self.c.credentials(HTTP_AUTHORIZATION=f"Token {r.data['token']}")
        return r

    def test_admin_endpoints_require_login(self):
        self.assertEqual(self.c.get("/api/admin/plans/").status_code, 401)
        self.assertEqual(self.c.post("/api/admin/providers/", {"name": "X"}).status_code, 401)

    def test_non_admin_can_view_but_not_manage(self):
        r = self.login("client", "pw-client")
        self.assertEqual(r.status_code, 200)
        self.assertFalse(r.data["is_admin"])
        self.assertEqual(self.c.get("/api/plans/").status_code, 200)
        self.assertEqual(self.c.get("/api/admin/plans/").status_code, 403)
        self.assertEqual(self.c.get("/api/admin/users/").status_code, 403)

    def test_admin_manages_users(self):
        self.login()
        r = self.c.post("/api/admin/users/", {"username": "agent1", "password": "Str0ng-pass-123", "is_admin": False}, format="json")
        self.assertEqual(r.status_code, 201, r.data)
        self.assertNotIn("password", r.data)
        other = APIClient()
        self.assertEqual(other.post("/api/auth/login/", {"username": "agent1", "password": "Str0ng-pass-123"}, format="json").status_code, 200)
        self.c.patch(f"/api/admin/users/{r.data['id']}/", {"is_active": False}, format="json")
        self.assertEqual(other.post("/api/auth/login/", {"username": "agent1", "password": "Str0ng-pass-123"}, format="json").status_code, 400)
        me = get_user_model().objects.get(username="admin")
        self.assertEqual(self.c.delete(f"/api/admin/users/{me.id}/").status_code, 400)
        self.assertEqual(self.c.patch(f"/api/admin/users/{me.id}/", {"is_admin": False}, format="json").status_code, 400)
        self.assertEqual(self.c.post("/api/admin/users/", {"username": "weak", "password": "123"}, format="json").status_code, 400)

    def test_provider_and_plan_crud(self):
        self.assertEqual(self.login().status_code, 200)
        p = self.c.post("/api/admin/providers/", {"name": "Test Provider", "provider_type": "agent"})
        self.assertEqual(p.status_code, 201, p.data)
        plan = {
            "provider": p.data["id"], "name": "Test Plan", "policy_type": "funeral", "cover_type": "individual",
            "monthly_premium": "2.00", "currency": "USD", "benefit_type": "cash",
            "benefit_amount": "500", "people_covered": 1, "waiting_period_months": 3,
            "last_updated": "2026-01-01",
        }
        r = self.c.post("/api/admin/plans/", plan, format="json")
        self.assertEqual(r.status_code, 201, r.data)
        pid = r.data["id"]
        r = self.c.patch(f"/api/admin/plans/{pid}/", {"monthly_premium": "2.50"}, format="json")
        self.assertEqual(r.data["monthly_premium"], "2.50")

        # Toggle hides it from clients without deleting it
        self.assertFalse(self.c.post(f"/api/admin/plans/{pid}/toggle_active/").data["is_active"])
        self.assertEqual(self.c.get(f"/api/plans/{pid}/").status_code, 404)

        # A provider with plans cannot be deleted
        self.assertEqual(self.c.delete(f"/api/admin/providers/{p.data['id']}/").status_code, 409)
        self.assertEqual(self.c.delete(f"/api/admin/plans/{pid}/").status_code, 204)
        self.assertEqual(self.c.delete(f"/api/admin/providers/{p.data['id']}/").status_code, 204)

    def test_entry_age_validation(self):
        self.login()
        pid = self.c.get("/api/admin/plans/").data[0]["id"]
        r = self.c.patch(f"/api/admin/plans/{pid}/", {"min_entry_age": 70, "max_entry_age": 60}, format="json")
        self.assertEqual(r.status_code, 400)

    def test_platform_contact_details(self):
        self.assertEqual(self.c.put("/api/admin/settings/", {"phone": "1"}, format="json").status_code, 401)
        self.login()
        r = self.c.put("/api/admin/settings/", {
            "contact_person": "Sales desk", "phone": "+263 000 000 000", "email": "help@heritage.example",
            "website": "https://heritage.example", "address": "Harare", "whatsapp": "", "office_hours": "Mon-Fri",
        }, format="json")
        self.assertEqual(r.status_code, 200, r.data)
        pub = self.c.get("/api/contact/")
        self.assertEqual(pub.data["phone"], "+263 000 000 000")
        self.assertEqual(self.c.put("/api/admin/settings/", {"email": "not-an-email"}, format="json").status_code, 400)

    def test_term_life_needs_a_term(self):
        self.login()
        pid = self.c.get("/api/admin/plans/").data[0]["id"]
        r = self.c.patch(f"/api/admin/plans/{pid}/", {"policy_type": "term_life", "policy_term_years": None}, format="json")
        self.assertEqual(r.status_code, 400)
        self.assertIn("policy_term_years", r.data)

    def test_logout_revokes_token(self):
        self.login()
        self.assertEqual(self.c.post("/api/auth/logout/").status_code, 204)
        self.assertEqual(self.c.get("/api/admin/plans/").status_code, 401)


class DefaultAdminTests(TestCase):
    def test_root_user_is_created_on_migrate(self):
        c = APIClient()
        r = c.post("/api/auth/login/", {"username": "root", "password": "root"}, format="json")
        self.assertEqual(r.status_code, 200)
