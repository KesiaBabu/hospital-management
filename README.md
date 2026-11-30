# Mediport – Hospital Management System 🏥

Django + Django REST Framework backend, MySQL database, and a modern **Next.js (React + Tailwind)** frontend.

```
hospitalmanagement/
├── manage.py, hospitalmanagement/   Django project (settings, root urls)
├── hospital/                        Django app – models, original views/templates (unchanged)
│   ├── api/                         ✨ NEW  REST API (Django REST Framework)
│   └── management/commands/seed_demo.py   optional demo accounts
├── frontend/                        ✨ NEW  Next.js app (the new UI)
├── requirements.txt                 backend dependencies
└── .env.example                     backend configuration template
```

The original Django models, migrations, views, URLs and templates are **not modified** – the classic
server-rendered site still works at <http://127.0.0.1:8000/>. The REST API lives under `/api/`
and the new UI at <http://localhost:3000/>.

---

## 1. Prerequisites

| Tool    | Version                    |
|---------|----------------------------|
| Python  | 3.10 or newer              |
| Node.js | 18.17 or newer (20+ best)  |
| MySQL   | 8.x (5.7 also works)       |

## 2. MySQL

Create the database (skip if you already have one from the old version – just reuse its name):

```sql
CREATE DATABASE hospital_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

Using `root` is fine locally. If you prefer a dedicated user:

```sql
CREATE USER 'hospital_user'@'localhost' IDENTIFIED BY 'choose-a-password';
GRANT ALL PRIVILEGES ON hospital_db.* TO 'hospital_user'@'localhost';
```

## 3. Backend (Django) – terminal #1

```bash
# from the project root (the folder containing manage.py)
python -m venv venv

# activate:   Windows (cmd)  venv\Scripts\activate      Windows (PowerShell) venv\Scripts\Activate.ps1
#             macOS / Linux  source venv/bin/activate

pip install -r requirements.txt

# configuration
copy .env.example .env        # Windows        (macOS/Linux: cp .env.example .env)
# now edit .env: set DJANGO_SECRET_KEY and DB_NAME / DB_USER / DB_PASSWORD

python manage.py migrate      # creates tables (safe on an existing database – no schema changes were made)
python manage.py createsuperuser   # this account logs in as RECEPTION (user_type defaults to 1)
python manage.py seed_demo    # OPTIONAL: demo reception/doctor/pharmacy accounts + sample data
python manage.py runserver    # http://127.0.0.1:8000
```

`seed_demo` creates (only if missing) – **local development only**:

| Role      | Username        | Password     |
|-----------|-----------------|--------------|
| Reception | `reception_demo`| `Demo@12345` |
| Doctor    | `doctor_demo`   | `Demo@12345` |
| Pharmacy  | `pharmacy_demo` | `Demo@12345` |

## 4. Frontend (Next.js) – terminal #2

```bash
cd frontend
npm install
npm run dev                   # http://localhost:3000
```

Open **<http://localhost:3000>** and log in. Django must be running on port 8000.
If Django runs elsewhere, copy `frontend/.env.example` to `frontend/.env.local` and change `DJANGO_API_URL`.

Production-style run of the frontend: `npm run build && npm start`.

## 5. How the roles work (unchanged from the original)

`CustomUser.user_type`: **1 = Reception**, **2 = Doctor**, **anything else = Pharmacy**.
After login the frontend sends each user to their own area (`/reception`, `/doctor`, `/pharmacy`) with the
matching menu, exactly like the three base templates of the old site. Doctors and pharmacies
register themselves from the landing page; a random password is e-mailed to them.

> With `EMAIL_BACKEND=...console...` (the default in `.env.example`) e-mails are **printed in the Django
> terminal** – look there for the generated password after a doctor/pharmacy sign-up, a patient
> registration, etc. Configure SMTP in `.env` for real e-mail.

## 6. How the frontend talks to Django

The browser only talks to `http://localhost:3000`. `frontend/next.config.mjs` proxies `/api/*` and `/media/*`
to Django, so the normal Django **session cookie + CSRF protection** work as before and no CORS setup is
needed. Authentication = Django sessions (`/api/auth/login/`, `/api/auth/me/`, `/api/auth/logout/`).

Main endpoints (all under `/api/`, JSON):

| Area | Endpoints |
|------|-----------|
| Auth | `auth/csrf/`, `auth/login/`, `auth/logout/`, `auth/me/`, `auth/forgot-password/`, `auth/change-password/`, `register/doctor/`, `register/pharmacy/` |
| Reception | `patients/`, `patients/<pk>/appointments/`, `patients/lookup/<patient_id>/`, `appointments/book/`, `appointments/<id>/cancel/`, `departments/`, `schedule/`, `schedule/overview/`, `consultations/<id>/download/` (PDF) |
| Doctor | `doctor/profile/`, `doctor/appointments/`, `appointments/<id>/consultation/`, `doctor/patients/<patient_id>/history/`, `doctor/reassign/`, `doctor/reassigned/`, `doctor/reassigned/<id>/consult/`, `doctor/notifications/` |
| Pharmacy | `pharmacy/prescriptions/`, `pharmacy/prescriptions/recent/`, `medicines/`, `medicines/<id>/`, `bills/`, `bills/<id>/`, `bills/<id>/download/` (PDF), `pharmacy/patients/<patient_id>/bills/` |

## 7. Tests

```bash
python manage.py test hospital.api     # 18 API tests (needs a MySQL user allowed to create a test database)
cd frontend && npm run typecheck && npm run build
```

## 8. Troubleshooting

* **`Access denied` / `Can't connect to MySQL`** – check `DB_*` in `.env` and that MySQL is running.
  For MySQL 8 the `cryptography` package (in requirements) is required.
* **`SECRET_KEY must not be empty`** – you have no `.env` file next to `manage.py`.
* **Login works but then "403 CSRF"** – keep `DEBUG=True` locally (this trusts `http://localhost:3000`), or add the
  frontend origin to `CSRF_TRUSTED_ORIGINS`. Open the app as `localhost:3000` consistently.
* **"Cannot reach the server"** in the UI – the Django server isn't running on port 8000.
* **Doctor photos missing** – photos are served by Django from `/media/` only while `DEBUG=True`.
* **PDF shows a box instead of ₹** – pre-existing xhtml2pdf font limitation of the original PDF templates.
* **Port already in use** – change with `python manage.py runserver 8001` (and `DJANGO_API_URL`) or `npm run dev -- -p 3001`.

## 9. Behaviour notes for the migration

* Business rules were reproduced 1:1 in the API (5 appointments per doctor per day in *Book Appointment*, cancel only
  future appointments, password rules, unique tokens, `RS` tokens for reassigned consultations, low stock = fewer than 10 in stock, …).
* Permissions mirror the original: pages with `@login_required` need a session; the ones without it stay public.
  See "Known pre-existing issues" in the hand-over notes before deploying.
* Deliberate small API differences: e-mail failures no longer crash a request after the data was saved (the UI warns
  instead); a bill is saved **atomically** (previously a "not enough stock" error on the 2nd medicine left the 1st medicine's
  stock reduced); sign-up forces the role (`2` doctor / `3` pharmacy) instead of trusting a form field.

Deployment settings (static files, production DB, `DEBUG=False`, HTTPS cookies, hosting) are intentionally left for later.
