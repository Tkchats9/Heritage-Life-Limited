# Heritage Life Limited

Life insurance comparison site for Zimbabwe (term life, whole of life, funeral). Clients filter plans by premium and cover, admins manage providers and plans.

- `backend/` - Django 5.2 + DRF, SQLite
- `frontend/` - Angular 20, PrimeNG 20, Bootstrap 5

Needs Python 3.10+ and Node 20.19+ / 22.12+.

## Running locally

Backend:

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
python manage.py migrate      # also creates admin user root/root
python manage.py seed_demo    # fake providers and plans
python manage.py runserver
```

Frontend (second terminal):

```powershell
cd frontend
npm install
npm start
```

Site is on http://localhost:4200, `/api` and `/media` get proxied to :8000 (`frontend/proxy.conf.json`).

Client pages are public. Admin pages are at `/login`, default login is `root` / `root`. Other accounts are added under Admin > Users. Django admin is at http://localhost:8000/admin/.

`seed_demo` can be re-run, it resets the demo providers and their plans and leaves everything else alone. All seed data is made up.

## Tests

```powershell
cd backend
python manage.py test catalog
```

## API

| Method | Path | Access |
|---|---|---|
| GET | `/api/options/` | public |
| GET | `/api/plans/` | public, filters via query string |
| GET | `/api/plans/{id}/` | public |
| GET | `/api/contact/` | public |
| POST | `/api/auth/login/`, `/api/auth/logout/` | |
| GET | `/api/auth/me/` | signed in |
| GET/PUT | `/api/admin/settings/` | admin |
| CRUD | `/api/admin/providers/`, `/api/admin/plans/`, `/api/admin/users/` | admin |
| POST | `/api/admin/plans/{id}/toggle_active/` | admin |

Matching/ranking logic is in `backend/catalog/matching.py`.

## TODO before going live

- change the root password (`python manage.py changepassword root`)
- set `DJANGO_SECRET_KEY`, `DJANGO_DEBUG=0`, `DJANGO_ALLOWED_HOSTS`, `CORS_ALLOWED_ORIGINS`
- move to Postgres or MySQL, HTTPS
- `npm run build` and serve `frontend/dist/frontend/browser`
- replace seed data with real provider info
- privacy notice, check IPEC requirements
