# GEM Explorer

**University Web Design Project | Grand Egyptian Museum–Inspired Educational Platform**

GEM Explorer is an independent educational website for exploring ancient Egyptian artifacts, planning a museum visit, saving favorite objects, and asking a source-grounded AI museum guide. It combines the work of four team members in a shared application and database.

> This student project is not affiliated with the Grand Egyptian Museum (GEM). All bookings are simulations, not official reservations or tickets. No payments are processed. Consult [the official museum website](https://gem.eg/) for current visitor information.

## Features

- **Museum discovery:** museum sections, 20 curated artifact records, search and filters, artifact details, and Arabic/English catalog content.
- **User accounts:** registration, login, profile, password-reset interface, and saved favorites using Supabase Auth.
- **Demo booking:** conversational booking assistant, booking confirmation, database persistence, and recent booking history.
- **AI Museum Guide (Egyxos):** Arabic and English conversational answers grounded in a curated museum knowledge base, with source links and an out-of-scope fallback.
- **Smart Visit Planner:** suggested itineraries based on available time and visitor interests.
- **Administration:** read-only live statistics for artifact records, profiles, demo bookings, and favorites, protected by server-side administrator checks.
- **Integrated navigation:** a common entry point and shared user session for the main site and AI/booking pages.
- **Windows launcher:** `START-GEM.bat` starts the three local services and checks their health before opening the site.

## Technology stack

| Layer | Technology |
| --- | --- |
| Frontend | HTML5, CSS3, vanilla JavaScript |
| Main backend | Node.js, Express |
| Booking and AI gateway | Node.js |
| AI service | Python, FastAPI, Uvicorn, HTTPX |
| Database and authentication | Supabase, PostgreSQL, Row Level Security |
| Retrieval-augmented generation (RAG) | pgvector and curated museum knowledge |
| AI provider | Google Gemini API (`gemini-3.1-flash-lite`) |
| Embedding model | `gemini-embedding-001`, 1536 dimensions |
| Testing | Node.js test runner, pytest |
| Version control | Git and GitHub |

## System architecture

```text
Browser (http://localhost:3000)
    |
    +-- Main Node.js / Express service (3000)
    |      +-- Accounts, collections, favorites, admin statistics
    |      +-- Serves the main frontend and /aya/ pages
    |
    +-- Booking and AI gateway (3001)
           +-- Demo booking workflow and history
           +-- AI Guide and Smart Visit Planner requests
                  |
                  +-- Python / FastAPI service (8001)
                         +-- Gemini API (generation and embeddings)
                         +-- RAG retrieval and response validation

All three services use the same Supabase project.
```

The main website and AI pages share the same browser origin so that their Supabase Auth sessions can be reused. Database credentials and the Gemini API key remain server-side. The booking workflow uses database functions to confirm, modify, or cancel demo records; modification and cancellation are not fully validated end-to-end in the integrated release.

## Repository structure

```text
GEM-Explorer/
├── frontend/                 Main website, collections, accounts and admin UI
├── backend/                  Express server, routes and middleware
├── database/                 Schema, booking migrations, seeds and image mappings
├── aya-ai/
│   ├── frontend/             AI Guide and Visit Planner interfaces
│   ├── backend/              Booking and AI gateway
│   ├── ai_service/           Python AI service, knowledge and SQL
│   └── tests/                Node.js automated tests
├── docs/                     Supporting project documentation and credits
├── START-GEM.bat             Windows startup launcher
└── README.md                 This guide
```

## Local setup (Windows)

### 1. Prerequisites

- Git and Node.js 20 or newer (with npm); Python 3.10 or newer.
- Access to a Supabase project and a valid Gemini API key from [Google AI Studio](https://aistudio.google.com/apikey).
- Internet access for Supabase, Gemini, and external frontend resources. The application is not fully offline.
- Local ports 3000, 3001 and 8001 available.

Open the repository root in VS Code. Run the following PowerShell commands from that root. Install dependencies only once, or when dependencies change.

```powershell
cd backend
npm.cmd install
cd ..\aya-ai\backend
npm.cmd ci
cd ..\ai_service
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements-dev.txt
cd ..\..
```

### 2. Database setup

For an existing, working team database, do not rerun migrations or ingestion unnecessarily. Obtain authorized access to its configuration privately.

For a **fresh** Supabase project, follow [`database/SETUP.md`](database/SETUP.md). In Supabase SQL Editor, execute the SQL scripts in this order:

1. `database/schema.sql`
2. `database/booking_schema_migration.sql`
3. `database/booking_rpc_migration.sql`
4. `database/seed_artifacts.sql`
5. `aya-ai/ai_service/sql/knowledge_base.sql`
6. Optional: `database/artifact_images_initial.sql` and `database/update_artifact_images.sql`, restricted to images that exist locally and for which reuse permission has been verified. Otherwise keep the placeholders.

This creates the application and knowledge tables, booking RPCs, and catalog seed. Supabase manages authentication records. Existing users, personal data, favorites, and bookings are not included in the seed scripts.

For a new local URL, review the Supabase Auth Site URL and redirect settings and allow the relevant local callback/reset-password URLs if used. Register a test account. To grant administrator access, run the following as the database owner, replacing the placeholder with the account's actual profile UUID:

```sql
UPDATE public.profiles
SET role = 'admin'
WHERE id = 'REPLACE_WITH_ADMIN_USER_UUID';
```

Do not expose role-changing functionality to the browser. The full rebuild procedure has not yet been validated from scratch against a second Supabase project.

### 3. Environment configuration

Create the following three separate `.env` files. Replace placeholders locally; do not commit these files. All services must use the same Supabase project URL and matching keys. The examples below contain no real credentials.

**`backend/.env`**

```dotenv
PORT=3000
SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
SUPABASE_SECRET_KEY=YOUR_SERVER_SECRET_KEY
OPENAI_API_KEY=
OPENAI_VECTOR_STORE_ID=
OPENAI_MODEL=gpt-4.1-mini
```

The original main-backend OpenAI route is not used by the integrated Gemini Guide.

**`aya-ai/backend/.env`**

```dotenv
PORT=3001
FRONTEND_ORIGIN=http://localhost:3000
SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
SUPABASE_SECRET_KEY=YOUR_SERVER_SECRET_KEY
SUPABASE_PUBLISHABLE_KEY=YOUR_PUBLIC_KEY
ALLOW_GUEST_USERS=false
ENABLE_DIRECT_BOOKING_API=false
GUIDE_ENABLED=true
GUIDE_URL=http://127.0.0.1:8001
GUIDE_TIMEOUT_MS=90000
PLANNER_ENABLED=true
PLANNER_URL=http://127.0.0.1:8001
PLANNER_TIMEOUT_MS=90000
```

**`aya-ai/ai_service/.env`**

```dotenv
FRONTEND_ORIGIN=http://localhost:3000
APP_ENV=development
ALLOW_GUEST_USERS=false
SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
SUPABASE_SECRET_KEY=YOUR_SERVER_SECRET_KEY
SUPABASE_PUBLISHABLE_KEY=YOUR_PUBLIC_KEY
OPENAI_API_KEY=
OPENAI_EMBEDDING_MODEL=text-embedding-3-small
OPENAI_CHAT_MODEL=
GEMINI_API_KEY=YOUR_GEMINI_API_KEY
GEMINI_CHAT_MODEL=gemini-3.1-flash-lite
GEMINI_EMBEDDING_MODEL=gemini-embedding-001
```

If switching to a different Supabase project, also update the public URL and publishable key in the browser scripts listed below. Never place a secret key or Gemini key in them.

- `frontend/js/auth.js`
- `frontend/js/profile.js`
- `frontend/js/reset-password.js`
- `frontend/js/artifact-favorites.js`
- `frontend/js/admin.js`
- `aya-ai/frontend/js/shared-auth.js`

### 4. Populate the AI knowledge base (fresh database only)

From the repository root:

```powershell
cd aya-ai\ai_service
.\.venv\Scripts\python.exe -m app.ingest
.\.venv\Scripts\python.exe -m app.ingest --apply
cd ..\..
```

The first command validates the dataset without uploading it. The second calls the configured embedding API and stores the vectors. API quota and usage limits apply. The integrated demonstration used 52 sources, 22 entities, and 72 knowledge chunks. Use the same embedding model for indexing and retrieval; do not mix embedding providers in one vector index.

Verify the result in SQL Editor:

```sql
SELECT embedding_model, COUNT(*) AS total_chunks,
       COUNT(embedding) AS embedded_chunks
FROM public.museum_chunks
GROUP BY embedding_model;
```

### 5. Start the application

Double-click `START-GEM.bat` in the project root and keep the three server windows open. The launcher assumes the preceding setup is complete.

Alternatively, run one command group in each of three separate PowerShell terminals, starting from the repository root:

```powershell
# Terminal 1: main website
cd backend
npm.cmd run dev
```

```powershell
# Terminal 2: booking gateway
cd aya-ai\backend
npm.cmd start
```

```powershell
# Terminal 3: AI service
cd aya-ai\ai_service
.\.venv\Scripts\python.exe -m uvicorn app.main:app --port 8001
```

Open **http://localhost:3000/**. Stop each service with Ctrl+C in its own window when finished.

## Main pages and health checks

| Page / service | Local URL |
| --- | --- |
| Home | http://localhost:3000/ |
| Collections | http://localhost:3000/collections.html |
| Register | http://localhost:3000/register.html |
| Login | http://localhost:3000/login.html |
| My Profile | http://localhost:3000/profile.html |
| AI Museum Guide | http://localhost:3000/aya/ai.html |
| Visit Planner and Booking | http://localhost:3000/aya/visit.html |
| Admin Dashboard | http://localhost:3000/admin.html |
| Main database health | http://localhost:3000/api/db-health |
| Booking gateway health | http://localhost:3001/api/health |
| Python AI health | http://localhost:8001/health |

The AI health response should show `ai_provider: gemini`, `gemini_configured: true`, `supabase_configured: true`, `guide_configured: true`, and `planner_configured: true`. A health response confirms readiness/configuration; it does not prove that all workflows or external API calls succeed.

## Testing and demonstration status

The original integrated booking and Python components passed **230 Node.js tests and 469 Python tests (699 total)** before the Gemini conversion and subsequent integration changes. The full suite must be rerun before claiming that the final revision passes all tests.

```powershell
# Run from repository root
cd aya-ai\backend
npm.cmd test
cd ..\ai_service
.\.venv\Scripts\python.exe -m pytest
cd ..\..\backend
npm.cmd run check
cd ..
```

The local demonstration confirmed registration and login, profile display, collection data, favorites creation and display, simulated booking persistence, Arabic AI answers with citations, visit planning (reported by the team), admin statistics, integrated navigation, and the Windows launcher. Admin requests without authentication were rejected; direct profile role insertion/update was denied by database grants. An authenticated non-admin access test and additional security regression checks remain advisable.

## Team contributions

| Team member | Primary contribution |
| --- | --- |
| Project lead | Main website, integration, database configuration, Gemini migration, admin dashboard, final testing and delivery |
| Ameen | Collections, artifact details, search and filters, artifact sources |
| Hend | Authentication, account/profile interfaces and favorites |
| Aya | Conversational booking, AI Guide, Smart Visit Planner and AI service |

## Security, licensing and limitations

- Keep `.env` files, tokens, private keys, virtual environments and `node_modules` out of Git. A previously exposed server credential should be rotated and revoked before sharing or deploying the application.
- The Supabase publishable key is intended for browser use with properly configured RLS. Privileged operations must be checked server-side. Do not distribute real credentials or user data with the source code.
- Gemini availability and quotas depend on the configured account; free-tier access is not guaranteed indefinitely. Avoid sending unnecessary personal data to AI services.
- All bookings are educational simulations. Modification and cancellation need further end-to-end validation. The administration page is a statistics dashboard, not a full CRUD management system.
- Image credits are documented in [`IMAGE_CREDITS.md`](IMAGE_CREDITS.md) and [`docs/ARTIFACT_IMAGE_CREDITS_BATCH2.md`](docs/ARTIFACT_IMAGE_CREDITS_BATCH2.md). Attribution alone is not reuse permission. Exclude images with unconfirmed redistribution rights from shared/public copies and use placeholders instead until permission is confirmed. Check individual image licenses and attribution before redistribution.
- This release is designed for local demonstration. GitHub Pages alone cannot run Node.js or FastAPI. A publicly accessible deployment would need hosted backends, appropriate production authentication/CORS settings, HTTPS, and separate security and operational review.

## Troubleshooting

| Symptom | Check |
| --- | --- |
| npm `ENOENT` / missing `package.json` | Run the command inside the intended backend folder. |
| `ERR_CONNECTION_REFUSED` | Check whether the relevant server is running. |
| `EADDRINUSE` / `WinError 10048` | Stop the old project instance occupying the port before restarting. |
| AI Guide unavailable | Check both the 3001 gateway and the 8001 AI service, including their URLs and enable flags. Restart the affected service after changing its `.env`. |
| Gemini `429` | Check the API quota and avoid immediately repeating requests. |
| Broken artifact image | Check the file name, extension, path and database `image_url`. |
| Admin access denied | Verify the logged-in user and their `profiles.role`; never bypass authorization. |

For educational use only. Historical content and visitor information should be checked against the linked sources and the official museum website.
