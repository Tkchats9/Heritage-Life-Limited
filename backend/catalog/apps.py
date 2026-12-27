from django.apps import AppConfig
from django.db.models.signals import post_migrate

DEFAULT_ADMIN_USERNAME = "root"
DEFAULT_ADMIN_PASSWORD = "root"


def create_default_admin(sender, using="default", **kwargs):
    # make root/root after migrate if it's missing. change it before going live
    from django.contrib.auth import get_user_model

    User = get_user_model()
    if User.objects.using(using).filter(username=DEFAULT_ADMIN_USERNAME).exists():
        return
    User.objects.db_manager(using).create_superuser(
        username=DEFAULT_ADMIN_USERNAME, email="", password=DEFAULT_ADMIN_PASSWORD
    )
    print(f"Created default administrator '{DEFAULT_ADMIN_USERNAME}' (password '{DEFAULT_ADMIN_PASSWORD}'). "
          "Change this password before going live.")


class CatalogConfig(AppConfig):
    default_auto_field = "django.db.models.BigAutoField"
    name = "catalog"

    def ready(self):
        post_migrate.connect(create_default_admin, sender=self)
