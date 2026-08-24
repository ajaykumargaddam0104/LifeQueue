# LifeQueue

LifeQueue is a queue-management application with customer, staff, and admin workflows.

## Local development

From the repository root, install dependencies once:

```powershell
Push-Location backend; npm install; Pop-Location
Push-Location frontend; npm install; Pop-Location
```

Start the backend in one terminal:

```powershell
Push-Location backend; npm start; Pop-Location
```

Start the frontend in another terminal:

```powershell
Push-Location frontend; npm run dev; Pop-Location
```

Open `http://localhost:5173`.

## Environment

Copy `backend/.env.example` and `frontend/.env.example` to `.env` files appropriate for your hosting provider. Never commit real secrets. Production requires `AUTH_SECRET` and an explicit `FRONTEND_URL`.

Account setup scripts require passwords supplied through environment variables. They do not contain default passwords.

## Validation

```powershell
Push-Location backend; npm test; Pop-Location
Push-Location frontend; npm run lint; npm run build; Pop-Location
```

## Production notes

Use HTTPS, a persistent location for `DATABASE_PATH`, regular SQLite backups, and a restricted `FRONTEND_URL`. Do not run test-account setup scripts in production.

## Recommended deployment

### Backend on Render

1. Create a Render Web Service from this repository, or deploy the included `render.yaml` Blueprint.
2. The service uses `backend` as its root directory, `npm ci` as its build command, and `npm start` as its start command.
3. The Blueprint mounts persistent storage at `/var/data` and stores the database at `/var/data/lifequeue.db`.
4. After the service is created, copy its HTTPS URL for the frontend configuration.
5. Set `FRONTEND_URL` to the final Vercel URL.

Render must provide persistent disk storage for SQLite. Do not use an ephemeral filesystem for production queue data.

### Frontend on Vercel

1. Import this repository into Vercel.
2. Set the project root directory to `frontend`.
3. Set `VITE_API_URL` to the Render backend HTTPS URL, without a trailing slash.
4. Deploy. `frontend/vercel.json` keeps React Router routes working on refresh.

After both deployments, update Render's `FRONTEND_URL` with the Vercel domain and redeploy the backend. Verify `/api/health`, customer login, staff queue management, and admin actions on the deployed URLs.
