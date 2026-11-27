

https://github.com/user-attachments/assets/907d6432-7755-4581-b445-2c928e949c4a


# PulmoOncoScan — Windows Setup Guide

## Requirements
1. **Node.js 18+** → https://nodejs.org (download LTS)
2. **pnpm** → open PowerShell and run: `npm install -g pnpm`
3. **PostgreSQL** → https://www.postgresql.org/download/windows/
   - During install, set a password for the `postgres` user (remember it!)
   - Create a database: open pgAdmin or psql and run: `CREATE DATABASE pulmo_onco_scan;`

## Step 1 — Create .env file
Create a file named `.env` in the project root folder with this content:
```
DATABASE_URL=postgresql://postgres:YOURPASSWORD@localhost:5432/pulmo_onco_scan
SESSION_SECRET=mysecretkey123
```
Replace `YOURPASSWORD` with your PostgreSQL password.

## Step 2 — Rename the workspace file
Rename `pnpm-workspace-windows.yaml` to `pnpm-workspace.yaml`
(overwrite the existing one)

## Step 3 — Replace vite config
In the `artifacts/pulmo-onco-scan/` folder, replace `vite.config.ts` with the contents of `vite.config.windows.ts`

## Step 4 — Install dependencies
Open PowerShell in the project folder and run:
```powershell
pnpm install
```

## Step 5 — Push database schema
```powershell
pnpm --filter @workspace/db run push
```

## Step 6 — Start the backend
Open a new PowerShell window:
```powershell
.\start-backend.ps1
```
Or manually:
```powershell
$env:PORT="8080"; $env:NODE_ENV="development"; pnpm --filter @workspace/api-server run dev
```

## Step 7 — Start the frontend
Open another PowerShell window:
```powershell
.\start-frontend.ps1
```
Or manually:
```powershell
pnpm --filter @workspace/pulmo-onco-scan run dev
```

Then open: **http://localhost:3000**

## Disclaimer
For research use only. Not for clinical diagnosis.


## Project Documentation & Demo

### Thesis Report
[View / Download PulmoOncoSight Thesis Report (PDF)](THESIS%20REPORT.pdf)

### Project Demo Video
[Watch the PulmoOncoSight Demo](https://github.com/user-attachments/assets/907d6432-7755-4581-b445-2c928e949c4a)

